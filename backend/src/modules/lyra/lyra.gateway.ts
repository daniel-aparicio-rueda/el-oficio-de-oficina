// ============================================================
// LYRA GATEWAY — WebSocket en tiempo real
// NestJS WebSockets + Socket.io
// ============================================================

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { UseGuards, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { LyraService, LyraContext } from './lyra.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

interface AuthenticatedSocket extends Socket {
  userId: string;
  institutionId?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/lyra',
  transports: ['websocket', 'polling'],
})
export class LyraGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LyraGateway.name);
  private readonly activeStreams = new Map<string, boolean>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly lyraService: LyraService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // ── Conexión ──────────────────────────────────────────────

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = this.jwtService.verify(token);
      client.userId = payload.sub;
      client.institutionId = payload.institutionId;

      // Rate limit: máximo 5 conexiones simultáneas por usuario
      const connectionCount = await this.redis.increment(`ws:connections:${client.userId}`);
      await this.redis.expire(`ws:connections:${client.userId}`, 3600);

      if (connectionCount > 5) {
        client.emit('error', { code: 'TOO_MANY_CONNECTIONS', message: 'Límite de conexiones alcanzado' });
        client.disconnect(true);
        return;
      }

      client.join(`user:${client.userId}`);
      if (client.institutionId) {
        client.join(`institution:${client.institutionId}`);
      }

      this.logger.log(`Cliente conectado: ${client.userId}`);
      client.emit('connected', { status: 'ready', agentName: 'LYRA' });
    } catch (err) {
      this.logger.warn(`Conexión rechazada: token inválido`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      await this.redis.decrement(`ws:connections:${client.userId}`);
      this.activeStreams.delete(client.id);
      this.logger.log(`Cliente desconectado: ${client.userId}`);
    }
  }

  // ── Eventos principales ───────────────────────────────────

  @SubscribeMessage('message')
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    data: {
      content: string;
      conversationId: string;
      institutionId?: string;
      fileUploadId?: string;
    },
  ) {
    const { content, conversationId, institutionId, fileUploadId } = data;

    // Validaciones básicas
    if (!content?.trim() || content.length > 8000) {
      client.emit('error', { code: 'INVALID_MESSAGE', message: 'Mensaje inválido o demasiado largo' });
      return;
    }

    // Prevenir streams simultáneos del mismo cliente
    if (this.activeStreams.get(client.id)) {
      client.emit('error', { code: 'STREAM_ACTIVE', message: 'Espera a que LYRA termine de responder' });
      return;
    }

    this.activeStreams.set(client.id, true);
    client.emit('lyra:thinking', { conversationId });

    try {
      // Guardar mensaje del usuario en BD
      const userMsg = await this.saveMessage(conversationId, 'user', content);

      // Recuperar historial de conversación
      const history = await this.getConversationHistory(conversationId);

      const context: LyraContext = {
        userId: client.userId,
        institutionId: institutionId || client.institutionId,
        conversationId,
      };

      // Llamar al servicio de LYRA con streaming simulado
      client.emit('lyra:writing', { conversationId });

      const response = await this.lyraService.chat(content, context, history);

      // Guardar respuesta de LYRA
      const assistantMsg = await this.saveMessage(
        conversationId,
        'assistant',
        response.content,
        response.functionExecuted,
        response.functionResult,
      );

      // Emitir respuesta completa
      client.emit('lyra:response', {
        conversationId,
        messageId: assistantMsg.id,
        content: response.content,
        functionExecuted: response.functionExecuted,
        documentDraft: response.documentDraft,
        tokensUsed: response.tokensUsed,
      });

      // Si hay documento generado, emitir evento especial
      if (response.documentDraft) {
        client.emit('lyra:document_ready', {
          conversationId,
          document: response.documentDraft,
        });
      }
    } catch (err) {
      this.logger.error(`Error procesando mensaje: ${err.message}`);
      client.emit('lyra:error', {
        conversationId,
        message: 'Error interno al procesar tu solicitud. Intenta de nuevo.',
      });
    } finally {
      this.activeStreams.delete(client.id);
      client.emit('lyra:done', { conversationId });
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    // Notificar a otros miembros del equipo (colaboración futura)
    client.to(`institution:${client.institutionId}`).emit('user:typing', {
      userId: client.userId,
      conversationId: data.conversationId,
    });
  }

  @SubscribeMessage('stop_generation')
  handleStopGeneration(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    this.activeStreams.delete(client.id);
    client.emit('lyra:stopped', { conversationId: data.conversationId });
  }

  // ── Métodos auxiliares ────────────────────────────────────

  private async saveMessage(
    conversationId: string,
    role: string,
    content: string,
    functionCall?: string,
    functionResult?: Record<string, unknown>,
  ) {
    return this.prisma.message.create({
      data: {
        conversationId,
        role,
        content: content.substring(0, 50000),
        contentType: 'text',
        functionCall: functionCall ? { name: functionCall } : undefined,
        functionResult: functionResult || undefined,
      },
    });
  }

  private async getConversationHistory(conversationId: string) {
    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: 30,
      select: { role: true, content: true },
    });

    return messages.map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));
  }

  // ── Notificaciones del sistema ────────────────────────────

  async notifyUser(userId: string, event: string, data: Record<string, unknown>) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  async notifyInstitution(institutionId: string, event: string, data: Record<string, unknown>) {
    this.server.to(`institution:${institutionId}`).emit(event, data);
  }
}
