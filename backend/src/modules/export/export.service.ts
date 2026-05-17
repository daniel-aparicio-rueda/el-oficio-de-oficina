// ============================================================
// EXPORT SERVICE — Generación PDF y DOCX
// PDFKit + docx library + Membrete institucional
// ============================================================

import { Injectable, Logger } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import {
  Document as DocxDocument,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
  Header,
  Footer,
  ImageRun,
  SectionType,
  convertInchesToTwip,
} from 'docx';

// ── Tipo DocumentData ─────────────────────────────────────────

export interface DocumentData {
  folio: string;
  referenceCode: string;
  type: string;
  formalityLevel: string;
  subject: string;
  place: string;
  documentDate: Date;
  recipientName: string;
  recipientTitle?: string;
  recipientEntity?: string;
  senderName: string;
  senderTitle?: string;
  content: {
    antecedente: string;
    exposicion: string;
    resolucion: string;
    plazo: string;
  };
  watermark?: string;
  institution: {
    name: string;
    shortName?: string;
    logoUrl?: string;
    letterheadUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    address?: string;
    phone?: string;
    website?: string;
  };
}

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);

  // ── Generación PDF ─────────────────────────────────────────

  async generatePDF(data: DocumentData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];

      const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: 72, bottom: 72, left: 72, right: 72 },
        info: {
          Title: `${data.folio} — ${data.subject}`,
          Author: data.senderName,
          Creator: 'El Oficio de Oficina — LYRA',
          Producer: 'El Oficio de Oficina v1.0',
          Keywords: `${data.type}, ${data.institution.name}`,
        },
      });

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const primaryColor = data.institution.primaryColor || '#1a1a2e';
      const pageWidth = doc.page.width - 144; // Ancho útil

      // ── MEMBRETE ──────────────────────────────────────────

      // Línea decorativa superior
      doc
        .rect(72, 50, pageWidth, 3)
        .fill(primaryColor);

      // Nombre de la institución
      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor(primaryColor)
        .text(data.institution.name.toUpperCase(), 72, 65, { align: 'center' });

      if (data.institution.shortName) {
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#555555')
          .text(data.institution.shortName, 72, 82, { align: 'center' });
      }

      if (data.institution.address) {
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#888888')
          .text(data.institution.address, 72, 96, { align: 'center' });
      }

      // Línea separadora
      doc
        .moveTo(72, 115)
        .lineTo(72 + pageWidth, 115)
        .strokeColor('#dddddd')
        .lineWidth(0.5)
        .stroke();

      // ── TIPO DE DOCUMENTO ─────────────────────────────────

      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(primaryColor)
        .text(this.getDocumentTypeLabel(data.type), 72, 125, { align: 'center' });

      // ── FOLIO Y FECHA ─────────────────────────────────────

      const dateStr = this.formatDate(data.documentDate);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#333333')
        .text(`Folio: ${data.folio}`, 72, 145)
        .text(`${data.place}, a ${dateStr}`, 72, 145, { align: 'right' });

      // ── DESTINATARIO ──────────────────────────────────────

      let y = 175;
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#1a1a1a')
        .text(data.recipientName, 72, y);

      y += 14;
      if (data.recipientTitle) {
        doc.font('Helvetica').fontSize(9).fillColor('#444444').text(data.recipientTitle, 72, y);
        y += 12;
      }
      if (data.recipientEntity) {
        doc.font('Helvetica').fontSize(9).fillColor('#444444').text(data.recipientEntity, 72, y);
        y += 12;
      }

      y += 5;
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#1a1a1a')
        .text('P R E S E N T E', 72, y);

      // ── ASUNTO ────────────────────────────────────────────

      y += 22;
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#1a1a1a').text('ASUNTO: ', 72, y, { continued: true });
      doc.font('Helvetica').text(data.subject, { continued: false });

      // ── CUERPO DEL DOCUMENTO ──────────────────────────────

      y = doc.y + 16;

      const bodyStyle = {
        align: 'justify' as const,
        lineGap: 5,
      };

      const textStyle = {
        font: 'Helvetica',
        fontSize: 10,
        fillColor: '#1a1a1a',
      };

      // Antecedente
      doc.font('Helvetica').fontSize(10).fillColor('#1a1a1a');
      doc.text(this.indentParagraph(data.content.antecedente), 72, y, { ...bodyStyle, width: pageWidth });

      y = doc.y + 12;
      doc.text(this.indentParagraph(data.content.exposicion), 72, y, { ...bodyStyle, width: pageWidth });

      y = doc.y + 12;
      doc.text(this.indentParagraph(data.content.resolucion), 72, y, { ...bodyStyle, width: pageWidth });

      y = doc.y + 12;
      doc.text(this.indentParagraph(data.content.plazo), 72, y, { ...bodyStyle, width: pageWidth });

      // ── FÓRMULA DE CIERRE ─────────────────────────────────

      y = doc.y + 20;
      const closingFormula = this.getClosingFormula(data.formalityLevel);
      doc.font('Helvetica').fontSize(10).fillColor('#1a1a1a');
      doc.text(closingFormula, 72, y, { align: 'justify', width: pageWidth });

      // ── FIRMA ─────────────────────────────────────────────

      y = doc.y + 50;
      const signatureX = 72 + pageWidth / 2;

      doc
        .moveTo(signatureX - 80, y)
        .lineTo(signatureX + 80, y)
        .strokeColor('#666666')
        .lineWidth(0.5)
        .stroke();

      y += 8;
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#1a1a1a').text(data.senderName, 72, y, { align: 'center' });
      if (data.senderTitle) {
        y += 13;
        doc.font('Helvetica').fontSize(9).fillColor('#444444').text(data.senderTitle, 72, y, { align: 'center' });
      }
      y += 13;
      doc.font('Helvetica').fontSize(9).fillColor('#444444').text(data.institution.name, 72, y, { align: 'center' });

      // ── PIE DE PÁGINA ─────────────────────────────────────

      const pageBottom = doc.page.height - 50;

      doc
        .moveTo(72, pageBottom - 15)
        .lineTo(72 + pageWidth, pageBottom - 15)
        .strokeColor('#dddddd')
        .lineWidth(0.5)
        .stroke();

      doc
        .font('Helvetica')
        .fontSize(7)
        .fillColor('#aaaaaa')
        .text(
          `Documento generado por El Oficio de Oficina · Código de verificación: ${data.referenceCode} · Folio: ${data.folio}`,
          72,
          pageBottom - 10,
          { align: 'center', width: pageWidth },
        );

      // ── MARCA DE AGUA ─────────────────────────────────────

      if (data.watermark && data.watermark !== 'NONE') {
        doc.save();
        doc.opacity(0.07);
        doc.font('Helvetica-Bold').fontSize(80).fillColor('#000000');
        doc.rotate(-45, { origin: [doc.page.width / 2, doc.page.height / 2] });
        doc.text(data.watermark, -200, doc.page.height / 2 - 40, {
          align: 'center',
          width: doc.page.width + 400,
        });
        doc.restore();
      }

      doc.end();
    });
  }

  // ── Generación DOCX ────────────────────────────────────────

  async generateDOCX(data: DocumentData): Promise<Buffer> {
    const primaryColor = (data.institution.primaryColor || '#1a1a2e').replace('#', '');

    const children: Paragraph[] = [
      // Membrete
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: data.institution.name.toUpperCase(),
            bold: true,
            size: 28,
            color: primaryColor,
          }),
        ],
      }),

      // Separador
      new Paragraph({
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: primaryColor },
        },
        spacing: { after: 200 },
      }),

      // Tipo de documento
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: this.getDocumentTypeLabel(data.type),
            bold: true,
            size: 22,
            color: primaryColor,
          }),
        ],
      }),

      // Folio y lugar/fecha
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: `Folio: ${data.folio}`, size: 18, bold: true }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 320 },
        children: [
          new TextRun({
            text: `${data.place}, a ${this.formatDate(data.documentDate)}`,
            size: 20,
          }),
        ],
      }),

      // Destinatario
      new Paragraph({
        children: [new TextRun({ text: data.recipientName, bold: true, size: 22 })],
      }),
      ...(data.recipientTitle
        ? [new Paragraph({ children: [new TextRun({ text: data.recipientTitle, size: 20 })] })]
        : []),
      ...(data.recipientEntity
        ? [new Paragraph({ children: [new TextRun({ text: data.recipientEntity, size: 20 })] })]
        : []),
      new Paragraph({
        spacing: { after: 200 },
        children: [new TextRun({ text: 'P R E S E N T E', bold: true, size: 22 })],
      }),

      // Asunto
      new Paragraph({
        spacing: { after: 320 },
        children: [
          new TextRun({ text: 'ASUNTO: ', bold: true, size: 20 }),
          new TextRun({ text: data.subject, size: 20 }),
        ],
      }),

      // Cuerpo
      ...this.createBodyParagraphs(data.content),

      // Cierre
      new Paragraph({
        spacing: { before: 320, after: 480 },
        alignment: AlignmentType.BOTH,
        children: [
          new TextRun({ text: this.getClosingFormula(data.formalityLevel), size: 20 }),
        ],
      }),

      // Firma
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 960, after: 120 },
        children: [new TextRun({ text: '_'.repeat(40), size: 20 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: data.senderName, bold: true, size: 22 })],
      }),
      ...(data.senderTitle
        ? [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: data.senderTitle, size: 20 })],
            }),
          ]
        : []),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: data.institution.name, size: 20 })],
      }),

      // Código de verificación
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 480 },
        children: [
          new TextRun({
            text: `Código de verificación: ${data.referenceCode}`,
            size: 16,
            color: '888888',
          }),
        ],
      }),
    ];

    const docx = new DocxDocument({
      sections: [
        {
          properties: {
            page: {
              size: { width: convertInchesToTwip(8.5), height: convertInchesToTwip(11) },
              margin: {
                top: convertInchesToTwip(1),
                bottom: convertInchesToTwip(1),
                left: convertInchesToTwip(1.25),
                right: convertInchesToTwip(1.25),
              },
            },
          },
          children,
        },
      ],
    });

    return Packer.toBuffer(docx);
  }

  // ── Helpers ────────────────────────────────────────────────

  private createBodyParagraphs(content: DocumentData['content']): Paragraph[] {
    const sections = [
      content.antecedente,
      content.exposicion,
      content.resolucion,
      content.plazo,
    ];

    return sections.map(
      (text) =>
        new Paragraph({
          alignment: AlignmentType.BOTH,
          spacing: { after: 200 },
          indent: { firstLine: convertInchesToTwip(0.5) },
          children: [new TextRun({ text, size: 20 })],
        }),
    );
  }

  private getDocumentTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      OFICIO: 'OFICIO',
      CIRCULAR: 'CIRCULAR',
      MEMORANDUM: 'MEMORÁNDUM',
      DICTAMEN: 'DICTAMEN',
      ACUERDO: 'ACUERDO',
      RESOLUCION: 'RESOLUCIÓN',
      NOTIFICACION: 'NOTIFICACIÓN',
      RESPUESTA: 'OFICIO DE RESPUESTA',
      CONVOCATORIA: 'CONVOCATORIA',
    };
    return labels[type] || type;
  }

  private getClosingFormula(formalityLevel: string): string {
    const formulas: Record<string, string> = {
      SOLEMNE_DIPLOMATICO:
        'Hago propicia la oportunidad para reiterarle las seguridades de mi más alta y distinguida consideración.',
      EJECUTIVO_ADMINISTRATIVO:
        'Sin otro particular por el momento, quedo de usted para cualquier aclaración al respecto.',
      TECNICO_NOTIFICATORIO:
        'Lo anterior para los efectos a que haya lugar.',
    };
    return formulas[formalityLevel] || formulas['EJECUTIVO_ADMINISTRATIVO'];
  }

  private formatDate(date: Date): string {
    const months = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
    ];
    const d = new Date(date);
    return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
  }

  private indentParagraph(text: string): string {
    return `    ${text}`;
  }
}
