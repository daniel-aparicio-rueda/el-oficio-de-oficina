// ============================================================
// DOCUMENTS SERVICE — Gestión completa de oficios
// Generación, consecutivos, versiones, exportación
// ============================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { ExportService } from '../export/export.service';
import { LyraService } from '../lyra/lyra.service';

// ── Tipos ──────────────────────────────────────────────────────

export interface CreateDocumentDto {
  institutionId: string;
  type: string;
  formalityLevel: string;
  subject: string;
  place: string;
  documentDate?: string;
  recipientName: string;
  recipientTitle?: string;
  recipientEntity?: string;
  recipientEmail?: string;
  senderName: string;
  senderTitle?: string;
  content: {
    antecedente: string;
    exposicion: string;
    resolucion: string;
    plazo: string;
  };
  watermark?: string;
  dueDate?: string;
}

export interface UpdateDocumentDto extends Partial<CreateDocumentDto> {
  status?: string;
  changeNote?: string;
}

export interface DocumentFilters {
  institutionId?: string;
  type?: string;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

// ── Servicio ───────────────────────────────────────────────────

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly exportService: ExportService,
    private readonly lyraService: LyraService,
  ) {}

  // ── Crear documento ────────────────────────────────────────

  async create(userId: string, dto: CreateDocumentDto) {
    // Verificar que el usuario tiene acceso a la institución
    await this.verifyInstitutionAccess(userId, dto.institutionId);

    // Generar folio consecutivo (transacción atómica)
    const { folio, referenceCode } = await this.generateFolio(dto.institutionId, dto.type);

    // Calcular metadatos del documento
    const fullText = [
      dto.content.antecedente,
      dto.content.exposicion,
      dto.content.resolucion,
      dto.content.plazo,
    ].join(' ');

    const wordCount = fullText.split(/\s+/).filter(Boolean).length;
    const readingTime = Math.ceil(wordCount / 200);

    // Crear documento en BD
    const document = await this.prisma.document.create({
      data: {
        folio,
        referenceCode,
        type: dto.type as any,
        formalityLevel: dto.formalityLevel as any,
        subject: dto.subject,
        place: dto.place,
        documentDate: dto.documentDate ? new Date(dto.documentDate) : new Date(),
        recipientName: dto.recipientName,
        recipientTitle: dto.recipientTitle,
        recipientEntity: dto.recipientEntity,
        recipientEmail: dto.recipientEmail,
        senderName: dto.senderName,
        senderTitle: dto.senderTitle,
        content: dto.content,
        watermark: (dto.watermark || 'NONE') as any,
        wordCount,
        readingTime,
        userId,
        institutionId: dto.institutionId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        status: 'DRAFT',
      },
      include: {
        institution: {
          select: { name: true, logoUrl: true, primaryColor: true, consecutivePrefix: true },
        },
      },
    });

    // Crear versión inicial
    await this.createVersion(document.id, document.content, userId, 'Versión inicial');

    // Crear deadline si hay fecha límite
    if (dto.dueDate) {
      await this.createDeadlineForDocument(document, userId);
    }

    // Audit log
    await this.createAuditLog(userId, 'CREATE', 'documents', document.id);

    this.logger.log(`Documento creado: ${folio} por usuario ${userId}`);
    return document;
  }

  // ── Obtener documentos ─────────────────────────────────────

  async findAll(userId: string, filters: DocumentFilters) {
    const {
      institutionId,
      type,
      status,
      search,
      dateFrom,
      dateTo,
      page = 1,
      limit = 20,
    } = filters;

    const skip = (page - 1) * Math.min(limit, 100);
    const take = Math.min(limit, 100);

    const where: Record<string, any> = {
      userId,
      ...(institutionId && { institutionId }),
      ...(type && { type }),
      ...(status && { status }),
      ...(search && {
        OR: [
          { subject: { contains: search, mode: 'insensitive' } },
          { folio: { contains: search, mode: 'insensitive' } },
          { recipientName: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(dateFrom || dateTo
        ? {
            documentDate: {
              ...(dateFrom && { gte: new Date(dateFrom) }),
              ...(dateTo && { lte: new Date(dateTo) }),
            },
          }
        : {}),
    };

    const [documents, total] = await Promise.all([
      this.prisma.document.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          folio: true,
          type: true,
          status: true,
          formalityLevel: true,
          subject: true,
          recipientName: true,
          recipientTitle: true,
          recipientEntity: true,
          documentDate: true,
          dueDate: true,
          wordCount: true,
          aiGenerated: true,
          watermark: true,
          createdAt: true,
          updatedAt: true,
          institution: { select: { name: true, shortName: true } },
        },
      }),
      this.prisma.document.count({ where }),
    ]);

    return {
      data: documents,
      pagination: {
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasNext: skip + take < total,
        hasPrev: page > 1,
      },
    };
  }

  // ── Obtener un documento ───────────────────────────────────

  async findOne(documentId: string, userId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: {
        institution: true,
        versions: {
          orderBy: { version: 'desc' },
          take: 10,
        },
        deadline: true,
      },
    });

    if (!document) throw new NotFoundException('Documento no encontrado.');
    if (document.userId !== userId) {
      await this.verifyInstitutionAccess(userId, document.institutionId);
    }

    await this.createAuditLog(userId, 'READ', 'documents', documentId);
    return document;
  }

  // ── Actualizar documento ───────────────────────────────────

  async update(documentId: string, userId: string, dto: UpdateDocumentDto) {
    const document = await this.findOne(documentId, userId);

    if (document.status === 'SENT' || document.status === 'ARCHIVED') {
      throw new ForbiddenException('No se puede modificar un documento enviado o archivado.');
    }

    const updatedContent = dto.content || document.content;
    const fullText = typeof updatedContent === 'object'
      ? Object.values(updatedContent as Record<string, string>).join(' ')
      : '';
    const wordCount = fullText.split(/\s+/).filter(Boolean).length;

    const updated = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        ...(dto.subject && { subject: dto.subject }),
        ...(dto.formalityLevel && { formalityLevel: dto.formalityLevel as any }),
        ...(dto.recipientName && { recipientName: dto.recipientName }),
        ...(dto.recipientTitle !== undefined && { recipientTitle: dto.recipientTitle }),
        ...(dto.recipientEntity !== undefined && { recipientEntity: dto.recipientEntity }),
        ...(dto.senderName && { senderName: dto.senderName }),
        ...(dto.content && { content: dto.content, wordCount }),
        ...(dto.watermark && { watermark: dto.watermark as any }),
        ...(dto.status && { status: dto.status as any }),
        ...(dto.dueDate && { dueDate: new Date(dto.dueDate) }),
      },
    });

    // Guardar versión si el contenido cambió
    if (dto.content) {
      await this.createVersion(
        documentId,
        dto.content,
        userId,
        dto.changeNote || 'Actualización manual',
      );
    }

    await this.createAuditLog(userId, 'UPDATE', 'documents', documentId);
    return updated;
  }

  // ── Exportar PDF ──────────────────────────────────────────

  async exportPDF(documentId: string, userId: string): Promise<Buffer> {
    const document = await this.findOne(documentId, userId);
    await this.createAuditLog(userId, 'EXPORT', 'documents', documentId, { format: 'PDF' });
    return this.exportService.generatePDF(document as any);
  }

  // ── Exportar DOCX ─────────────────────────────────────────

  async exportDOCX(documentId: string, userId: string): Promise<Buffer> {
    const document = await this.findOne(documentId, userId);
    await this.createAuditLog(userId, 'EXPORT', 'documents', documentId, { format: 'DOCX' });
    return this.exportService.generateDOCX(document as any);
  }

  // ── Estadísticas ──────────────────────────────────────────

  async getStats(userId: string, institutionId?: string) {
    const where: Record<string, any> = { userId };
    if (institutionId) where.institutionId = institutionId;

    const [total, byStatus, byType, thisMonth, avgWordCount] = await Promise.all([
      this.prisma.document.count({ where }),
      this.prisma.document.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
      this.prisma.document.groupBy({
        by: ['type'],
        where,
        _count: true,
      }),
      this.prisma.document.count({
        where: {
          ...where,
          createdAt: { gte: new Date(new Date().setDate(1)) },
        },
      }),
      this.prisma.document.aggregate({
        where,
        _avg: { wordCount: true },
      }),
    ]);

    return {
      total,
      thisMonth,
      avgWordCount: Math.round(avgWordCount._avg.wordCount || 0),
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      byType: byType.reduce((acc, t) => ({ ...acc, [t.type]: t._count }), {}),
    };
  }

  // ── Métodos privados ──────────────────────────────────────

  private async generateFolio(
    institutionId: string,
    type: string,
  ): Promise<{ folio: string; referenceCode: string }> {
    // Transacción atómica para garantizar folio único
    return this.prisma.$transaction(async (tx) => {
      const institution = await tx.institution.update({
        where: { id: institutionId },
        data: { consecutiveCounter: { increment: 1 } },
        select: { consecutiveCounter: true, consecutivePrefix: true },
      });

      const year = new Date().getFullYear();
      const counter = String(institution.consecutiveCounter).padStart(6, '0');
      const folio = `${institution.consecutivePrefix}-${year}-${counter}`;

      // Código de verificación único (para QR)
      const referenceCode = crypto
        .createHash('sha256')
        .update(`${folio}:${Date.now()}:${crypto.randomBytes(8).toString('hex')}`)
        .digest('hex')
        .substring(0, 16)
        .toUpperCase();

      return { folio, referenceCode };
    });
  }

  private async createVersion(
    documentId: string,
    content: any,
    changedBy: string,
    changeNote: string,
  ) {
    const lastVersion = await this.prisma.documentVersion.findFirst({
      where: { documentId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });

    await this.prisma.documentVersion.create({
      data: {
        documentId,
        version: (lastVersion?.version || 0) + 1,
        content,
        changedBy,
        changeNote,
      },
    });
  }

  private async createDeadlineForDocument(document: any, userId: string) {
    await this.prisma.deadline.create({
      data: {
        title: `Seguimiento: ${document.subject}`,
        dueDate: new Date(document.dueDate),
        reminderDate: new Date(
          new Date(document.dueDate).getTime() - 24 * 60 * 60 * 1000,
        ),
        priority: 'MEDIUM',
        userId,
        institutionId: document.institutionId,
        documentId: document.id,
      },
    });
  }

  private async verifyInstitutionAccess(userId: string, institutionId: string) {
    const membership = await this.prisma.institutionMember.findFirst({
      where: { userId, institutionId },
    });
    if (!membership) {
      throw new ForbiddenException('No tienes acceso a esta institución.');
    }
    return membership;
  }

  private async createAuditLog(
    userId: string,
    action: string,
    resource: string,
    resourceId: string,
    metadata?: Record<string, any>,
  ) {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId,
          action: action as any,
          resource,
          resourceId,
          newData: metadata || null,
        },
      });
    } catch (_) {}
  }
}
