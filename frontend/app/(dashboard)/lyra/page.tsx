"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LyraOrb } from "@/components/lyra/LyraOrb";
import {
  Send,
  Upload,
  FileText,
  Download,
  Copy,
  RefreshCw,
  ChevronDown,
  Paperclip,
  X,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

// ============================================================
// CHAT CON LYRA — Interfaz conversacional premium
// ============================================================

type OrbState = "idle" | "thinking" | "writing" | "analyzing" | "learning";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  contentType?: "text" | "document" | "suggestion";
  document?: DocumentDraft;
  timestamp: Date;
  functionCall?: string;
}

interface DocumentDraft {
  folio?: string;
  subject?: string;
  content?: {
    antecedente: string;
    exposicion: string;
    resolucion: string;
    plazo: string;
  };
  recipient?: string;
  formalityLevel?: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: "sys-1",
    role: "assistant",
    content:
      "Hola. Soy LYRA, tu asistente institucional de redacción documental.\n\nPuedo ayudarte a crear oficios, analizar documentos recibidos, generar respuestas automáticas y construir la memoria organizacional de tu institución.\n\n¿Qué necesitas hoy?",
    timestamp: new Date(),
  },
];

const QUICK_ACTIONS = [
  "Crear un oficio de notificación",
  "Responder un oficio recibido",
  "Generar una circular interna",
  "Analizar un documento",
];

export default function LyraPage() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [showContext, setShowContext] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(async (text?: string) => {
    const content = text || input.trim();
    if (!content && !attachedFile) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: attachedFile
        ? `[Archivo adjunto: ${attachedFile.name}]\n${content}`
        : content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setAttachedFile(null);
    setIsLoading(true);
    setOrbState("thinking");

    // Simular respuesta de LYRA (en producción: WebSocket / SSE)
    await new Promise((r) => setTimeout(r, 800));
    setOrbState("writing");
    await new Promise((r) => setTimeout(r, 1200));

    const isDocumentRequest =
      content.toLowerCase().includes("oficio") ||
      content.toLowerCase().includes("circular") ||
      content.toLowerCase().includes("generar") ||
      content.toLowerCase().includes("redactar");

    const lyraResponse: Message = isDocumentRequest
      ? {
          id: `msg-${Date.now()}-lyra`,
          role: "assistant",
          contentType: "document",
          content:
            "He generado el borrador del oficio con base en el estilo documental de tu institución. Revisa el contenido y dime si deseas ajustar el tono, agregar destinatarios o modificar alguna sección.",
          document: {
            folio: "OF-2026-000048",
            subject: "Respuesta a solicitud de información técnica",
            formalityLevel: "EJECUTIVO_ADMINISTRATIVO",
            recipient: "Lic. Carlos Mendoza Herrera",
            content: {
              antecedente:
                "En atención al oficio número DGAF-2026-0847 de fecha 12 de mayo de 2026, mediante el cual se solicita información técnica relativa al proyecto de implementación del sistema de gestión documental institucional.",
              exposicion:
                "Al respecto, esta Dirección General informa que, previo análisis de la documentación técnica correspondiente y conforme a las disposiciones del Reglamento Interior, se han verificado los requisitos técnicos y administrativos señalados en la solicitud referida.",
              resolucion:
                "Por lo anterior, esta Dirección General emite respuesta favorable a la solicitud de información técnica, adjuntando la documentación respectiva para los efectos procedentes.",
              plazo:
                "Se solicita acuse de recibo en un plazo no mayor a cinco días hábiles contados a partir de la recepción del presente.",
            },
          },
          timestamp: new Date(),
        }
      : {
          id: `msg-${Date.now()}-lyra`,
          role: "assistant",
          content: generateLyraResponse(content),
          timestamp: new Date(),
        };

    setMessages((prev) => [...prev, lyraResponse]);
    setIsLoading(false);
    setOrbState("idle");
  }, [input, attachedFile]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setAttachedFile(file);
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  return (
    <div className="flex h-screen bg-[#0a0a0a]">
      {/* PANEL PRINCIPAL DE CHAT */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b border-white/5"
          style={{ backdropFilter: "blur(12px)", background: "rgba(10,10,10,0.8)" }}
        >
          <div className="flex items-center gap-4">
            <LyraOrb state={orbState} size={40} />
            <div>
              <div className="text-sm font-semibold text-white">LYRA</div>
              <div className="flex items-center gap-1.5 text-[10px] text-green-400">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                {orbState === "idle"
                  ? "Lista para redactar"
                  : orbState === "thinking"
                  ? "Analizando..."
                  : orbState === "writing"
                  ? "Redactando..."
                  : orbState === "analyzing"
                  ? "Procesando documento..."
                  : "Aprendiendo contexto..."}
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowContext(!showContext)}
            className="flex items-center gap-2 text-xs text-white/35 hover:text-white/60 transition-colors"
          >
            Contexto activo
            <ChevronDown
              size={13}
              className={`transition-transform ${showContext ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {/* Quick actions (solo al inicio) */}
          {messages.length === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap gap-2 mb-6"
            >
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  onClick={() => handleSend(action)}
                  className="text-xs px-3 py-1.5 rounded-full border border-white/8 text-white/45 hover:text-white/70 hover:border-white/15 hover:bg-white/4 transition-all"
                >
                  {action}
                </button>
              ))}
            </motion.div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3"
            >
              <LyraOrb state={orbState} size={30} />
              <div className="flex gap-1.5 px-4 py-3 rounded-2xl rounded-tl-sm bg-white/4 border border-white/5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-white/30"
                    style={{
                      animation: `bounce 1.2s ${i * 0.2}s ease-in-out infinite`,
                    }}
                  />
                ))}
              </div>
              <style jsx>{`
                @keyframes bounce {
                  0%, 80%, 100% { transform: scale(0.8); opacity: 0.4; }
                  40% { transform: scale(1); opacity: 1; }
                }
              `}</style>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* INPUT AREA */}
        <div className="border-t border-white/5 px-6 py-4 space-y-3">
          {/* Archivo adjunto preview */}
          {attachedFile && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20"
            >
              <FileText size={14} className="text-blue-400" />
              <span className="text-xs text-blue-300 flex-1">{attachedFile.name}</span>
              <button
                onClick={() => setAttachedFile(null)}
                className="text-blue-400/60 hover:text-blue-300"
              >
                <X size={12} />
              </button>
            </motion.div>
          )}

          <div className="flex items-end gap-3">
            {/* Upload file */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.png,.jpg,.jpeg"
              className="hidden"
              onChange={handleFileAttach}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 p-2.5 rounded-xl text-white/30 hover:text-white/60 hover:bg-white/5 transition-all"
              title="Adjuntar documento"
            >
              <Paperclip size={18} />
            </button>

            {/* Textarea */}
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe el oficio que necesitas o haz una pregunta..."
                rows={1}
                className="w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-blue-500/40 focus:bg-white/6 transition-all"
                style={{ maxHeight: "120px" }}
              />
            </div>

            {/* Send button */}
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() && !attachedFile}
              className="flex-shrink-0 p-2.5 rounded-xl bg-blue-500 text-white hover:bg-blue-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-500/20"
            >
              <Send size={18} />
            </button>
          </div>

          <p className="text-[10px] text-white/20 text-center">
            LYRA recuerda el contexto de toda la conversación · Presiona Enter para enviar
          </p>
        </div>
      </div>

      {/* PANEL DE CONTEXTO (derecho) */}
      <AnimatePresence>
        {showContext && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="border-l border-white/5 overflow-hidden flex-shrink-0"
          >
            <ContextPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ──────────────────────────────────────────
// MESSAGE BUBBLE
// ──────────────────────────────────────────
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  if (message.contentType === "document" && message.document) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-3"
      >
        {/* Mensaje de LYRA */}
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="text-[10px] font-bold text-white">L</span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed">{message.content}</p>
        </div>

        {/* Documento generado */}
        <DocumentPreview doc={message.document} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      {!isUser && (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-[10px] font-bold text-white">L</span>
        </div>
      )}
      <div
        className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-white/8 border border-white/8 text-white/85 rounded-tr-sm"
            : "bg-indigo-500/8 border border-indigo-500/12 text-white/80 rounded-tl-sm"
        }`}
      >
        {message.content}
        <div className="mt-1 text-[10px] text-white/20">
          {message.timestamp.toLocaleTimeString("es-MX", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// DOCUMENTO PREVIEW EN CHAT
// ──────────────────────────────────────────
function DocumentPreview({ doc }: { doc: DocumentDraft }) {
  return (
    <div className="ml-9 rounded-xl border border-white/8 overflow-hidden">
      {/* Header del documento */}
      <div className="flex items-center justify-between px-4 py-3 bg-white/4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-blue-400" />
          <span className="text-xs font-mono text-white/50">{doc.folio}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-400">
            Borrador IA
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors" title="Copiar">
            <Copy size={12} />
          </button>
          <button className="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors" title="Regenerar">
            <RefreshCw size={12} />
          </button>
          <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 transition-colors text-xs">
            <Download size={11} />
            Exportar
          </button>
        </div>
      </div>

      {/* Contenido del documento */}
      <div className="p-5 bg-white/1 space-y-3">
        <div>
          <div className="text-[10px] text-white/25 uppercase tracking-widest mb-1">Asunto</div>
          <div className="text-sm text-white/80 font-medium">{doc.subject}</div>
        </div>
        <div>
          <div className="text-[10px] text-white/25 uppercase tracking-widest mb-1">Destinatario</div>
          <div className="text-xs text-white/55">{doc.recipient}</div>
        </div>
        {doc.content && (
          <>
            {[
              { key: "antecedente", label: "Antecedente" },
              { key: "exposicion", label: "Exposición de motivos" },
              { key: "resolucion", label: "Resolución" },
              { key: "plazo", label: "Plazo" },
            ].map((section) => (
              <div key={section.key} className="py-2 border-t border-white/4">
                <div className="text-[10px] text-white/25 uppercase tracking-widest mb-1.5">
                  {section.label}
                </div>
                <p className="text-xs text-white/55 leading-relaxed">
                  {doc.content![section.key as keyof typeof doc.content]}
                </p>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 p-3 border-t border-white/5 bg-white/2">
        <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-500 text-white text-xs font-medium hover:bg-blue-400 transition-colors">
          <CheckCircle size={13} />
          Aprobar y guardar
        </button>
        <button className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/8 text-white/50 text-xs hover:bg-white/5 transition-colors">
          <AlertCircle size={13} />
          Solicitar ajustes
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// CONTEXT PANEL
// ──────────────────────────────────────────
function ContextPanel() {
  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      <div>
        <p className="text-[10px] text-white/25 uppercase tracking-widest mb-3">
          Contexto activo
        </p>
        <div className="space-y-2">
          {[
            { label: "Institución", value: "Dirección General de Administración" },
            { label: "Firmante", value: "Lic. Ana González Torres" },
            { label: "Cargo", value: "Directora General" },
            { label: "Tono detectado", value: "Ejecutivo formal" },
          ].map((item) => (
            <div key={item.label} className="py-2 border-b border-white/4">
              <div className="text-[10px] text-white/25 mb-0.5">{item.label}</div>
              <div className="text-xs text-white/60">{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] text-white/25 uppercase tracking-widest mb-3">
          Memoria institucional
        </p>
        <div className="space-y-1.5">
          {[
            "47 oficios analizados",
            "Estructura jurídica detectada",
            "Vocabulario institucional indexado",
            "3 plantillas aprendidas",
          ].map((item) => (
            <div key={item} className="flex items-center gap-2 text-[11px] text-white/40">
              <div className="w-1 h-1 rounded-full bg-green-400/60" />
              {item}
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] text-white/25 uppercase tracking-widest mb-3">
          Funciones disponibles
        </p>
        <div className="space-y-1">
          {[
            "generate_office()",
            "generate_reply()",
            "analyze_document()",
            "generate_pdf()",
            "create_deadline()",
            "validate_format()",
          ].map((fn) => (
            <div key={fn} className="text-[10px] font-mono text-white/25 hover:text-white/45 transition-colors cursor-default">
              {fn}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
function generateLyraResponse(input: string): string {
  const lower = input.toLowerCase();
  if (lower.includes("hola") || lower.includes("buenos"))
    return "Listo para trabajar. ¿En qué documento te puedo ayudar hoy?";
  if (lower.includes("gracias"))
    return "Con gusto. Quedo a la espera si necesitas ajustar algo del documento.";
  if (lower.includes("tono"))
    return "Puedo ajustar el tono a tres niveles: Solemne/Diplomático, Ejecutivo/Administrativo o Técnico/Notificatorio. ¿Cuál prefieres para este documento?";
  return "Entendido. Dame un momento para analizar el contexto y preparar la redacción correspondiente.";
}
