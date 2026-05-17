// ============================================================
// LYRA SERVICE — Orquestador principal del agente IA
// NestJS + OpenAI API + RAG + Memoria persistente
// ============================================================

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { PineconeService } from '../../pinecone/pinecone.service';
import { LyraMemoryService } from './memory/lyra-memory.service';
import { LyraFunctionsService } from './functions/lyra-functions.service';
import { LYRA_SYSTEM_PROMPT } from './lyra.prompts';

// ── Tipos ────────────────────────────────────────────────────

export interface LyraMessage {
  role: 'user' | 'assistant' | 'system' | 'function';
  content: string;
  function_call?: { name: string; arguments: string };
  name?: string;
}

export interface LyraContext {
  userId: string;
  institutionId?: string;
  conversationId: string;
  currentDocumentId?: string;
}

export interface GenerateOfficeParams {
  purpose: string;
  recipientName: string;
  recipientTitle?: string;
  recipientEntity?: string;
  formalityLevel: 'SOLEMNE_DIPLOMATICO' | 'EJECUTIVO_ADMINISTRATIVO' | 'TECNICO_NOTIFICATORIO';
  urgency?: boolean;
  deadline?: string;
  contextualNotes?: string;
}

export interface LyraResponse {
  content: string;
  functionExecuted?: string;
  functionResult?: Record<string, unknown>;
  tokensUsed?: number;
  documentDraft?: Record<string, unknown>;
}

// ── Definición de tools/funciones disponibles ────────────────

const LYRA_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'generate_office',
      description: 'Genera un oficio institucional completo con estructura formal correcta',
      parameters: {
        type: 'object',
        properties: {
          purpose: { type: 'string', description: 'Propósito o objetivo del oficio' },
          recipientName: { type: 'string', description: 'Nombre completo del destinatario' },
          recipientTitle: { type: 'string', description: 'Cargo del destinatario' },
          recipientEntity: { type: 'string', description: 'Dependencia del destinatario' },
          formalityLevel: {
            type: 'string',
            enum: ['SOLEMNE_DIPLOMATICO', 'EJECUTIVO_ADMINISTRATIVO', 'TECNICO_NOTIFICATORIO'],
            description: 'Nivel de formalidad del documento',
          },
          documentType: {
            type: 'string',
            enum: ['OFICIO', 'CIRCULAR', 'MEMORANDUM', 'DICTAMEN', 'ACUERDO', 'RESOLUCION'],
          },
          urgency: { type: 'boolean', description: 'Si el documento es urgente' },
          deadline: { type: 'string', description: 'Fecha límite de respuesta o seguimiento' },
          additionalContext: { type: 'string', description: 'Información adicional relevante' },
        },
        required: ['purpose', 'recipientName', 'formalityLevel'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_uploaded_document',
      description: 'Analiza un documento subido para extraer intención, estructura y generar respuesta',
      parameters: {
        type: 'object',
        properties: {
          fileUploadId: { type: 'string', description: 'ID del archivo subido' },
          analysisType: {
            type: 'string',
            enum: ['STYLE_LEARNING', 'INTENT_DETECTION', 'REPLY_GENERATION', 'FORMAT_VALIDATION'],
          },
        },
        required: ['fileUploadId', 'analysisType'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_reply',
      description: 'Genera una respuesta oficial a un oficio recibido',
      parameters: {
        type: 'object',
        properties: {
          originalDocumentSummary: { type: 'string' },
          replyType: { type: 'string', enum: ['AFIRMATIVA', 'NEGATIVA', 'PARCIAL', 'INFORMATIVA'] },
          keyPoints: { type: 'array', items: { type: 'string' } },
        },
        required: ['originalDocumentSummary', 'replyType'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'suggest_improvements',
      description: 'Sugiere mejoras al documento actual en cuanto a redacción, estructura y formalidad',
      parameters: {
        type: 'object',
        properties: {
          documentContent: { type: 'string' },
          aspect: {
            type: 'string',
            enum: ['REDACCION', 'ESTRUCTURA', 'FORMALIDAD', 'JURIDICO', 'COMPLETO'],
          },
        },
        required: ['documentContent'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_deadline',
      description: 'Crea un recordatorio o deadline para seguimiento documental',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          dueDate: { type: 'string', description: 'ISO date string' },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
          documentId: { type: 'string' },
        },
        required: ['title', 'dueDate'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_reference_code',
      description: 'Genera un folio y código de verificación para el documento',
      parameters: {
        type: 'object',
        properties: {
          institutionId: { type: 'string' },
          documentType: { type: 'string' },
        },
        required: ['institutionId', 'documentType'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'detect_missing_fields',
      description: 'Detecta campos obligatorios faltantes en el documento',
      parameters: {
        type: 'object',
        properties: {
          documentContent: { type: 'object' },
          documentType: { type: 'string' },
        },
        required: ['documentContent', 'documentType'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_institutional_memory',
      description: 'Actualiza la memoria organizacional con nuevos patrones aprendidos',
      parameters: {
        type: 'object',
        properties: {
          memoryType: { type: 'string', enum: ['STYLE', 'VOCABULARY', 'STRUCTURE', 'PREFERENCE'] },
          content: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['memoryType', 'content'],
      },
    },
  },
];

// ── Servicio principal ────────────────────────────────────────

@Injectable()
export class LyraService {
  private readonly logger = new Logger(LyraService.name);
  private readonly openai: OpenAI;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly pinecone: PineconeService,
    private readonly memory: LyraMemoryService,
    private readonly functions: LyraFunctionsService,
  ) {
    this.openai = new OpenAI({
      apiKey: this.config.get<string>('OPENAI_API_KEY'),
    });
  }

  // ── Chat principal ──────────────────────────────────────────

  async chat(
    userMessage: string,
    context: LyraContext,
    conversationHistory: LyraMessage[],
  ): Promise<LyraResponse> {
    const startTime = Date.now();

    try {
      // 1. Recuperar contexto institucional de la memoria
      const institutionalContext = await this.memory.getWorkingContext(context);

      // 2. Recuperar documentos relevantes vía RAG
      const ragContext = await this.retrieveRAGContext(userMessage, context);

      // 3. Construir el system prompt dinámico
      const systemPrompt = this.buildSystemPrompt(institutionalContext, ragContext);

      // 4. Preparar mensajes para la API
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-20).map((m) => ({
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        })),
        { role: 'user', content: userMessage },
      ];

      // 5. Primera llamada a la API con function calling
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages,
        tools: LYRA_TOOLS,
        tool_choice: 'auto',
        temperature: 0.3,       // Bajo para precisión documental
        max_tokens: 4096,
        top_p: 0.9,
      });

      const choice = completion.choices[0];
      const responseMessage = choice.message;

      // 6. Manejar function calling
      if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
        return await this.handleToolCalls(
          responseMessage,
          messages,
          context,
          completion.usage,
          startTime,
        );
      }

      // 7. Respuesta directa (sin función)
      const responseContent = responseMessage.content || '';

      // 8. Guardar en base de datos e historial
      await this.saveInteraction(context, userMessage, responseContent, completion.usage, startTime);

      // 9. Actualizar memoria episódica
      await this.memory.updateEpisodicMemory(context, userMessage, responseContent);

      return {
        content: responseContent,
        tokensUsed: completion.usage?.total_tokens,
      };
    } catch (error) {
      this.logger.error(`Error en LYRA chat: ${error.message}`, error.stack);
      // Retornar error genérico (nunca exponer stack trace)
      return {
        content: 'En este momento no puedo procesar la solicitud. Por favor intenta de nuevo en unos momentos.',
      };
    }
  }

  // ── Manejo de tool calls ────────────────────────────────────

  private async handleToolCalls(
    responseMessage: OpenAI.Chat.Completions.ChatCompletionMessage,
    messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
    context: LyraContext,
    usage: OpenAI.CompletionUsage | undefined,
    startTime: number,
  ): Promise<LyraResponse> {
    const toolCall = responseMessage.tool_calls![0];
    const functionName = toolCall.function.name;
    let functionArgs: Record<string, unknown>;

    try {
      functionArgs = JSON.parse(toolCall.function.arguments);
    } catch {
      functionArgs = {};
    }

    this.logger.log(`LYRA ejecutando función: ${functionName}`);

    // Ejecutar la función correspondiente
    let functionResult: Record<string, unknown>;
    try {
      functionResult = await this.functions.execute(functionName, functionArgs, context);
    } catch (err) {
      functionResult = { error: 'No se pudo ejecutar la función solicitada.' };
    }

    // Segunda llamada con el resultado de la función
    const messagesWithToolResult: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      ...messages,
      { role: 'assistant', content: null, tool_calls: responseMessage.tool_calls },
      {
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(functionResult),
      },
    ];

    const finalCompletion = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      messages: messagesWithToolResult,
      temperature: 0.3,
      max_tokens: 4096,
    });

    const finalContent = finalCompletion.choices[0].message.content || '';

    await this.saveInteraction(
      context,
      JSON.stringify(functionArgs),
      finalContent,
      finalCompletion.usage,
      startTime,
      functionName,
    );

    return {
      content: finalContent,
      functionExecuted: functionName,
      functionResult,
      tokensUsed: (usage?.total_tokens || 0) + (finalCompletion.usage?.total_tokens || 0),
      documentDraft: functionName.includes('generate') ? functionResult : undefined,
    };
  }

  // ── RAG Context Retrieval ───────────────────────────────────

  private async retrieveRAGContext(
    query: string,
    context: LyraContext,
  ): Promise<string> {
    try {
      // Generar embedding de la consulta
      const embeddingResponse = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: query,
      });

      const queryVector = embeddingResponse.data[0].embedding;

      // Buscar documentos similares en Pinecone
      const results = await this.pinecone.query(queryVector, {
        institutionId: context.institutionId,
        topK: 5,
      });

      if (!results.matches?.length) return '';

      const contextParts = results.matches
        .filter((m) => m.score && m.score > 0.75)
        .map((m) => m.metadata?.text as string || '')
        .filter(Boolean)
        .slice(0, 3);

      if (!contextParts.length) return '';

      return `\n\n## Documentos institucionales relevantes (memoria semántica):\n${contextParts.join('\n\n---\n\n')}`;
    } catch (err) {
      this.logger.warn(`RAG retrieval falló: ${err.message}`);
      return '';
    }
  }

  // ── System Prompt dinámico ──────────────────────────────────

  private buildSystemPrompt(
    institutionalContext: string,
    ragContext: string,
  ): string {
    return `${LYRA_SYSTEM_PROMPT}

## Contexto institucional activo:
${institutionalContext || 'Sin perfil institucional configurado. Solicitar al usuario que complete la configuración.'}

${ragContext}`;
  }

  // ── Guardar interacción en BD ───────────────────────────────

  private async saveInteraction(
    context: LyraContext,
    input: string,
    output: string,
    usage: OpenAI.CompletionUsage | undefined,
    startTime: number,
    functionName?: string,
  ): Promise<void> {
    try {
      await this.prisma.aIInteraction.create({
        data: {
          conversationId: context.conversationId,
          institutionId: context.institutionId,
          functionName: functionName || 'chat',
          inputData: { content: input.substring(0, 1000) },
          outputData: { content: output.substring(0, 2000) },
          model: 'gpt-4o',
          promptTokens: usage?.prompt_tokens,
          completionTokens: usage?.completion_tokens,
          totalTokens: usage?.total_tokens,
          latency: Date.now() - startTime,
          success: true,
          cost: this.estimateCost(usage),
        },
      });
    } catch (err) {
      this.logger.warn(`No se pudo guardar interacción: ${err.message}`);
    }
  }

  private estimateCost(usage: OpenAI.CompletionUsage | undefined): number {
    if (!usage) return 0;
    // GPT-4o pricing: $5/1M input, $15/1M output
    const inputCost = (usage.prompt_tokens / 1_000_000) * 5;
    const outputCost = (usage.completion_tokens / 1_000_000) * 15;
    return Math.round((inputCost + outputCost) * 10000) / 10000;
  }
}
