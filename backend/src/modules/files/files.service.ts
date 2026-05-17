// ============================================================
// FILES SERVICE — Upload seguro + procesamiento multimodal
// MIME validation + Hash rename + Antivirus-ready + OCR
// ============================================================

import {
  Injectable,
  BadRequestException,
  Logger,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs/promises';
import { PrismaService } from '../../prisma/prisma.service';
import { PineconeService } from '../../pinecone/pinecone.service';
import { QueueService } from '../../queue/queue.service';

// ── Configuración de seguridad de archivos ───────────────────

const ALLOWED_MIMETYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/tiff',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.doc', '.jpg', '.jpeg', '.png', '.webp', '.tiff']);

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

// Magic bytes para validación real de tipo de archivo
const MAGIC_BYTES: Record<string, Buffer[]> = {
  'application/pdf': [Buffer.from([0x25, 0x50, 0x44, 0x46])], // %PDF
  'image/jpeg': [Buffer.from([0xff, 0xd8, 0xff])],
  'image/png': [Buffer.from([0x89, 0x50, 0x4e, 0x47])],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    Buffer.from([0x50, 0x4b, 0x03, 0x04]), // PK (ZIP container)
  ],
};

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  private readonly uploadDir: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly pinecone: PineconeService,
    private readonly queue: QueueService,
  ) {
    this.uploadDir = config.get<string>('UPLOAD_DIR') || '/tmp/uploads';
  }

  // ── Upload y validación ────────────────────────────────────

  async uploadFile(
    file: Express.Multer.File,
    userId: string,
    institutionId?: string,
    documentId?: string,
  ) {
    // 1. Validar tamaño
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(`El archivo no puede superar ${MAX_FILE_SIZE / 1024 / 1024}MB.`);
    }

    // 2. Validar extensión
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new UnsupportedMediaTypeException(`Tipo de archivo no permitido: ${ext}`);
    }

    // 3. Validar MIME type declarado
    if (!ALLOWED_MIMETYPES.has(file.mimetype)) {
      throw new UnsupportedMediaTypeException(`MIME type no permitido: ${file.mimetype}`);
    }

    // 4. Validar magic bytes (tipo real del archivo)
    await this.validateMagicBytes(file.buffer, file.mimetype);

    // 5. Calcular checksum SHA-256
    const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // 6. Verificar si ya existe (deduplicación)
    const existing = await this.prisma.fileUpload.findFirst({
      where: { checksum, userId },
    });
    if (existing) {
      return existing; // Retornar el existente en lugar de duplicar
    }

    // 7. Generar nombre hasheado (no revelar nombre original)
    const hashedName = `${crypto.randomUUID()}${ext}`;
    const storagePath = path.join(this.uploadDir, hashedName);

    // 8. Guardar archivo (en producción: S3/R2)
    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(storagePath, file.buffer, { mode: 0o600 }); // Solo lectura del propietario

    // 9. Crear registro en BD
    const fileRecord = await this.prisma.fileUpload.create({
      data: {
        originalName: this.sanitizeFilename(file.originalname),
        hashedName,
        mimeType: file.mimetype,
        size: file.size,
        storageUrl: `/files/${hashedName}`, // En prod: URL de S3
        storageKey: hashedName,
        checksum,
        status: 'PROCESSING',
        userId,
        institutionId,
        documentId,
        metadata: {
          uploadedAt: new Date().toISOString(),
          originalSize: file.size,
        },
      },
    });

    // 10. Encolar procesamiento asíncrono
    await this.queue.add('process-document', {
      fileId: fileRecord.id,
      filePath: storagePath,
      mimeType: file.mimetype,
      userId,
      institutionId,
    });

    this.logger.log(`Archivo subido: ${hashedName} por usuario ${userId}`);

    return {
      id: fileRecord.id,
      originalName: fileRecord.originalName,
      size: fileRecord.size,
      mimeType: fileRecord.mimeType,
      status: fileRecord.status,
      message: 'Archivo recibido. LYRA lo procesará en breve.',
    };
  }

  // ── Procesamiento de documento ────────────────────────────

  async processDocument(fileId: string, filePath: string, mimeType: string, userId: string, institutionId?: string) {
    try {
      let extractedText = '';

      // Extraer texto según tipo
      if (mimeType === 'application/pdf') {
        extractedText = await this.extractFromPDF(filePath);
      } else if (mimeType.includes('wordprocessingml') || mimeType === 'application/msword') {
        extractedText = await this.extractFromDOCX(filePath);
      } else if (mimeType.startsWith('image/')) {
        extractedText = await this.extractFromImage(filePath);
      }

      if (!extractedText.trim()) {
        await this.updateFileStatus(fileId, 'FAILED', 'No se pudo extraer texto del documento.');
        return;
      }

      // Limpiar y sanitizar texto
      extractedText = this.sanitizeText(extractedText);

      // Dividir en chunks para embedding (RAG)
      const chunks = this.chunkText(extractedText, 800, 100);

      // Generar embeddings y guardar en Pinecone
      for (let i = 0; i < chunks.length; i++) {
        const embeddingId = await this.pinecone.upsert(chunks[i], {
          fileId,
          userId,
          institutionId: institutionId || '',
          chunkIndex: i,
          totalChunks: chunks.length,
        });

        if (i === 0) {
          // Guardar referencia del primer embedding
          await this.prisma.fileUpload.update({
            where: { id: fileId },
            data: { embeddingId },
          });
        }
      }

      // Actualizar registro con texto extraído
      await this.prisma.fileUpload.update({
        where: { id: fileId },
        data: {
          extractedText: extractedText.substring(0, 50000), // Limitar a 50K chars en BD
          status: 'INDEXED',
          processedAt: new Date(),
        },
      });

      // Si hay institución, actualizar memoria institucional
      if (institutionId) {
        await this.updateInstitutionalMemory(extractedText, institutionId, fileId);
      }

      this.logger.log(`Documento procesado: ${fileId}`);
    } catch (err) {
      this.logger.error(`Error procesando ${fileId}: ${err.message}`);
      await this.updateFileStatus(fileId, 'FAILED', err.message);
    }
  }

  // ── Extracción de texto ────────────────────────────────────

  private async extractFromPDF(filePath: string): Promise<string> {
    try {
      // En producción usar: pdf-parse o pdfjs-dist
      const pdfParse = require('pdf-parse');
      const buffer = await fs.readFile(filePath);
      const data = await pdfParse(buffer);
      return data.text || '';
    } catch (err) {
      this.logger.warn(`PDF extraction falló: ${err.message}`);
      return '';
    }
  }

  private async extractFromDOCX(filePath: string): Promise<string> {
    try {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value || '';
    } catch (err) {
      this.logger.warn(`DOCX extraction falló: ${err.message}`);
      return '';
    }
  }

  private async extractFromImage(filePath: string): Promise<string> {
    try {
      // En producción: Tesseract.js o Google Vision API
      const Tesseract = require('tesseract.js');
      const { data: { text } } = await Tesseract.recognize(filePath, 'spa');
      return text || '';
    } catch (err) {
      this.logger.warn(`OCR falló: ${err.message}`);
      return '';
    }
  }

  // ── Memoria institucional ─────────────────────────────────

  private async updateInstitutionalMemory(text: string, institutionId: string, fileId: string) {
    // Detectar patrones de estilo institucional para LYRA
    const stylePatterns = this.detectStylePatterns(text);

    for (const pattern of stylePatterns) {
      await this.prisma.memory.create({
        data: {
          type: 'SEMANTIC',
          key: `style_pattern_${crypto.randomBytes(4).toString('hex')}`,
          content: pattern,
          institutionId,
          source: `document_upload:${fileId}`,
          metadata: { fileId },
        },
      });
    }
  }

  private detectStylePatterns(text: string): string[] {
    const patterns: string[] = [];

    // Detectar fórmulas de apertura institucionales
    const openingMatch = text.match(/(Por este conducto|Me permito|En atención|Por medio del presente)[^.]+\./gi);
    if (openingMatch) patterns.push(`APERTURA: ${openingMatch[0]}`);

    // Detectar fórmulas de cierre
    const closingMatch = text.match(/(Sin otro particular|Hago propicia|Lo anterior|Quedo de usted)[^.]+\./gi);
    if (closingMatch) patterns.push(`CIERRE: ${closingMatch[0]}`);

    // Detectar referencias legales frecuentes
    const legalRefs = text.match(/(?:artículo|fracción|inciso)\s+\d+[^,;]*/gi);
    if (legalRefs?.length) {
      patterns.push(`REFERENCIAS_LEGALES: ${legalRefs.slice(0, 3).join('; ')}`);
    }

    return patterns.filter(Boolean);
  }

  // ── Validación de seguridad ────────────────────────────────

  private async validateMagicBytes(buffer: Buffer, mimeType: string): Promise<void> {
    const expectedMagic = MAGIC_BYTES[mimeType];
    if (!expectedMagic) return; // Sin magic bytes definidos, pasar

    const isValid = expectedMagic.some((magic) =>
      buffer.slice(0, magic.length).equals(magic),
    );

    if (!isValid) {
      throw new UnsupportedMediaTypeException(
        'El archivo no corresponde al tipo declarado. Upload rechazado.',
      );
    }
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9._\- ]/g, '_')
      .substring(0, 255);
  }

  private sanitizeText(text: string): string {
    return text
      .replace(/\x00/g, '') // Null bytes
      .replace(/[^\x09\x0a\x0d\x20-\x7e\u00a0-\ufffd]/g, ' ') // Caracteres no imprimibles
      .replace(/\s+/g, ' ')
      .trim();
  }

  private chunkText(text: string, chunkSize: number, overlap: number): string[] {
    const words = text.split(/\s+/);
    const chunks: string[] = [];

    for (let i = 0; i < words.length; i += chunkSize - overlap) {
      const chunk = words.slice(i, i + chunkSize).join(' ');
      if (chunk.trim()) chunks.push(chunk);
    }

    return chunks;
  }

  private async updateFileStatus(fileId: string, status: string, error?: string): Promise<void> {
    await this.prisma.fileUpload.update({
      where: { id: fileId },
      data: {
        status: status as any,
        processedAt: new Date(),
        metadata: error ? { error: error.substring(0, 500) } : undefined,
      },
    });
  }
}
