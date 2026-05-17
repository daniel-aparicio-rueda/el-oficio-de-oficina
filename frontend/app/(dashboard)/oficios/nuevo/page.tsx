"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { LyraOrb } from "@/components/lyra/LyraOrb";
import {
  ArrowLeft,
  ArrowRight,
  Wand2,
  FileText,
  User,
  AlignLeft,
  Settings2,
  CheckCircle,
  AlertCircle,
  Send,
} from "lucide-react";

// ============================================================
// NUEVO OFICIO — Wizard de creación asistida por LYRA
// ============================================================

type Step = "tipo" | "destinatario" | "contenido" | "revision";
type OrbState = "idle" | "thinking" | "writing" | "analyzing";

const STEPS: { id: Step; label: string; icon: React.ElementType }[] = [
  { id: "tipo", label: "Tipo y tono", icon: Settings2 },
  { id: "destinatario", label: "Destinatario", icon: User },
  { id: "contenido", label: "Contenido", icon: AlignLeft },
  { id: "revision", label: "Revisión", icon: CheckCircle },
];

const DOCUMENT_TYPES = [
  { value: "OFICIO", label: "Oficio", desc: "Comunicación oficial externa" },
  { value: "CIRCULAR", label: "Circular", desc: "Comunicación interna masiva" },
  { value: "MEMORANDUM", label: "Memorándum", desc: "Comunicación interna formal" },
  { value: "DICTAMEN", label: "Dictamen", desc: "Opinión técnica o jurídica" },
  { value: "ACUERDO", label: "Acuerdo", desc: "Resolución administrativa" },
  { value: "RESOLUCION", label: "Resolución", desc: "Decisión oficial con efectos jurídicos" },
];

const FORMALITY_LEVELS = [
  {
    value: "SOLEMNE_DIPLOMATICO",
    label: "Solemne / Diplomático",
    desc: "Máximas autoridades, convenios internacionales",
    example: '"...seguridades de mi más alta consideración."',
  },
  {
    value: "EJECUTIVO_ADMINISTRATIVO",
    label: "Ejecutivo / Administrativo",
    desc: "Oficios gubernamentales cotidianos",
    example: '"...quedo de usted para cualquier aclaración."',
  },
  {
    value: "TECNICO_NOTIFICATORIO",
    label: "Técnico / Notificatorio",
    desc: "Notificaciones operativas y técnicas",
    example: '"Lo anterior para los efectos a que haya lugar."',
  },
];

interface FormData {
  type: string;
  formalityLevel: string;
  purpose: string;
  recipientName: string;
  recipientTitle: string;
  recipientEntity: string;
  watermark: string;
  dueDate: string;
  aiGenerating: boolean;
  generatedContent: {
    antecedente: string;
    exposicion: string;
    resolucion: string;
    plazo: string;
  } | null;
}

export default function NuevoOficioPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<Step>("tipo");
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [lyraMessage, setLyraMessage] = useState(
    "Cuéntame qué necesitas comunicar y yo me encargo del resto."
  );

  const [form, setForm] = useState<FormData>({
    type: "OFICIO",
    formalityLevel: "EJECUTIVO_ADMINISTRATIVO",
    purpose: "",
    recipientName: "",
    recipientTitle: "",
    recipientEntity: "",
    watermark: "NONE",
    dueDate: "",
    aiGenerating: false,
    generatedContent: null,
  });

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);

  const updateForm = (updates: Partial<FormData>) => {
    setForm((prev) => ({ ...prev, ...updates }));
  };

  const handleNext = () => {
    const steps = STEPS.map((s) => s.id);
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    }
  };

  const handleBack = () => {
    const steps = STEPS.map((s) => s.id);
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const handleGenerateWithLYRA = async () => {
    if (!form.purpose.trim()) return;

    updateForm({ aiGenerating: true });
    setOrbState("thinking");
    setLyraMessage("Analizando el contexto institucional...");

    await new Promise((r) => setTimeout(r, 800));
    setOrbState("writing");
    setLyraMessage("Redactando el oficio con tu estilo documental...");

    await new Promise((r) => setTimeout(r, 2000));

    // Contenido simulado (en producción: llamada a LYRA API)
    const mockContent = {
      antecedente: `En atención a la necesidad institucional planteada de ${form.purpose.toLowerCase()}, y de conformidad con las atribuciones conferidas a esta dependencia en términos de la normatividad aplicable.`,
      exposicion: `Al respecto, esta Dirección General hace del conocimiento de ${form.recipientName || "usted"} que, previo análisis de los antecedentes y la documentación soporte correspondiente, se han verificado los elementos necesarios para emitir la presente comunicación oficial.`,
      resolucion: `Por lo anterior expuesto, y en ejercicio de las facultades que me confiere el marco normativo vigente, esta Dirección General comunica formalmente a ${form.recipientEntity || "esa dependencia"} la decisión institucional respecto al asunto de mérito.`,
      plazo: `Se solicita atentamente acuse de recibo y, en su caso, respuesta mediante oficio en un plazo no mayor a diez días hábiles contados a partir de la recepción del presente instrumento.`,
    };

    updateForm({
      aiGenerating: false,
      generatedContent: mockContent,
    });
    setOrbState("idle");
    setLyraMessage("Listo. Revisa el borrador y ajusta lo que necesites antes de guardar.");
    setCurrentStep("revision");
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-5 border-b border-white/5">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-sm font-semibold text-white">Nuevo oficio</h1>
          <p className="text-xs text-white/30">Asistido por LYRA</p>
        </div>
        {/* Stepper */}
        <div className="ml-auto flex items-center gap-2">
          {STEPS.map((step, i) => {
            const isDone = i < currentStepIndex;
            const isActive = step.id === currentStep;
            return (
              <div key={step.id} className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                    isDone
                      ? "bg-green-500 text-white"
                      : isActive
                      ? "bg-blue-500 text-white"
                      : "bg-white/8 text-white/30"
                  }`}
                >
                  {isDone ? <CheckCircle size={12} /> : i + 1}
                </div>
                <span
                  className={`text-xs hidden md:block ${
                    isActive ? "text-white/70" : "text-white/25"
                  }`}
                >
                  {step.label}
                </span>
                {i < STEPS.length - 1 && (
                  <div className={`w-8 h-px ${isDone ? "bg-green-500/50" : "bg-white/10"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* PANEL PRINCIPAL */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto px-6 py-8">
            <AnimatePresence mode="wait">
              {currentStep === "tipo" && (
                <StepTipo key="tipo" form={form} updateForm={updateForm} />
              )}
              {currentStep === "destinatario" && (
                <StepDestinatario key="dest" form={form} updateForm={updateForm} />
              )}
              {currentStep === "contenido" && (
                <StepContenido
                  key="cont"
                  form={form}
                  updateForm={updateForm}
                  onGenerate={handleGenerateWithLYRA}
                  orbState={orbState}
                />
              )}
              {currentStep === "revision" && (
                <StepRevision key="rev" form={form} updateForm={updateForm} />
              )}
            </AnimatePresence>

            {/* Navegación */}
            <div className="flex justify-between mt-8 pt-6 border-t border-white/5">
              <button
                onClick={handleBack}
                disabled={currentStepIndex === 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/8 text-white/50 hover:text-white hover:border-white/15 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sm"
              >
                <ArrowLeft size={15} />
                Anterior
              </button>

              {currentStep === "revision" ? (
                <button className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-green-500 text-white text-sm font-medium hover:bg-green-400 transition-all">
                  <CheckCircle size={15} />
                  Guardar oficio
                </button>
              ) : currentStep === "contenido" ? (
                <button
                  onClick={handleGenerateWithLYRA}
                  disabled={!form.purpose.trim() || form.aiGenerating}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Wand2 size={15} />
                  {form.aiGenerating ? "Generando..." : "Generar con LYRA"}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-400 transition-all"
                >
                  Siguiente
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* PANEL LYRA */}
        <div className="hidden lg:flex flex-col w-72 border-l border-white/5 p-6 gap-6">
          <div className="flex flex-col items-center gap-4 py-6">
            <LyraOrb state={orbState} size={80} />
            <div className="text-center">
              <p className="text-xs font-medium text-white/70 mb-1">LYRA</p>
              <p className="text-xs text-white/40 text-center leading-relaxed">
                {lyraMessage}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] text-white/25 uppercase tracking-widest">
              Contexto activo
            </p>
            {[
              { label: "Institución", value: "Dir. Gral. Administración" },
              { label: "Firmante", value: "Lic. Ana González T." },
              { label: "Tipo seleccionado", value: form.type },
              { label: "Formalidad", value: form.formalityLevel.replace(/_/g, " ") },
            ].map((item) => (
              <div key={item.label} className="py-1.5 border-b border-white/4">
                <div className="text-[10px] text-white/25">{item.label}</div>
                <div className="text-xs text-white/55 truncate">{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// STEP 1 — Tipo y formalidad
// ──────────────────────────────────────────
function StepTipo({
  form,
  updateForm,
}: {
  form: FormData;
  updateForm: (u: Partial<FormData>) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Tipo de documento</h2>
        <p className="text-sm text-white/40">¿Qué tipo de comunicación necesitas emitir?</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {DOCUMENT_TYPES.map((type) => (
          <button
            key={type.value}
            onClick={() => updateForm({ type: type.value })}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              form.type === type.value
                ? "border-blue-500/50 bg-blue-500/10 text-white"
                : "border-white/6 bg-white/2 text-white/50 hover:border-white/12 hover:bg-white/4"
            }`}
          >
            <div className="text-sm font-medium mb-1">{type.label}</div>
            <div className="text-[11px] text-white/35">{type.desc}</div>
          </button>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white/80 mb-4">Nivel de formalidad</h3>
        <div className="space-y-3">
          {FORMALITY_LEVELS.map((level) => (
            <button
              key={level.value}
              onClick={() => updateForm({ formalityLevel: level.value })}
              className={`w-full p-4 rounded-xl border text-left transition-all duration-200 ${
                form.formalityLevel === level.value
                  ? "border-violet-500/50 bg-violet-500/8"
                  : "border-white/6 bg-white/2 hover:border-white/10"
              }`}
            >
              <div className="flex items-center gap-3 mb-1">
                <div
                  className={`w-3 h-3 rounded-full border-2 flex-shrink-0 ${
                    form.formalityLevel === level.value
                      ? "border-violet-400 bg-violet-400"
                      : "border-white/20"
                  }`}
                />
                <span
                  className={`text-sm font-medium ${
                    form.formalityLevel === level.value ? "text-white" : "text-white/55"
                  }`}
                >
                  {level.label}
                </span>
              </div>
              <p className="text-xs text-white/30 ml-6">{level.desc}</p>
              <p className="text-[11px] text-white/20 ml-6 mt-1 italic">{level.example}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white/80 mb-3">Marca de agua</h3>
        <div className="flex gap-2">
          {["NONE", "BORRADOR", "CONFIDENCIAL", "URGENTE"].map((wm) => (
            <button
              key={wm}
              onClick={() => updateForm({ watermark: wm })}
              className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                form.watermark === wm
                  ? "bg-white/15 text-white border border-white/20"
                  : "bg-white/4 text-white/35 border border-transparent hover:bg-white/8"
              }`}
            >
              {wm === "NONE" ? "Sin marca" : wm}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// STEP 2 — Destinatario
// ──────────────────────────────────────────
function StepDestinatario({
  form,
  updateForm,
}: {
  form: FormData;
  updateForm: (u: Partial<FormData>) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Destinatario</h2>
        <p className="text-sm text-white/40">¿A quién va dirigido este documento?</p>
      </div>

      <div className="space-y-4">
        <Field
          label="Nombre completo *"
          placeholder="Lic. Juan Carlos Mendoza Herrera"
          value={form.recipientName}
          onChange={(v) => updateForm({ recipientName: v })}
        />
        <Field
          label="Cargo o puesto"
          placeholder="Director General de Administración"
          value={form.recipientTitle}
          onChange={(v) => updateForm({ recipientTitle: v })}
        />
        <Field
          label="Institución o dependencia"
          placeholder="Secretaría de Finanzas del Estado"
          value={form.recipientEntity}
          onChange={(v) => updateForm({ recipientEntity: v })}
        />
        <div>
          <label className="block text-xs text-white/40 mb-2">Fecha límite de respuesta</label>
          <input
            type="date"
            value={form.dueDate}
            onChange={(e) => updateForm({ dueDate: e.target.value })}
            className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500/40 transition-colors"
          />
        </div>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// STEP 3 — Contenido con LYRA
// ──────────────────────────────────────────
function StepContenido({
  form,
  updateForm,
  onGenerate,
  orbState,
}: {
  form: FormData;
  updateForm: (u: Partial<FormData>) => void;
  onGenerate: () => void;
  orbState: OrbState;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-bold text-white mb-1">¿Qué necesitas comunicar?</h2>
        <p className="text-sm text-white/40">
          Describe el objetivo del oficio y LYRA redactará el documento completo.
        </p>
      </div>

      <div>
        <label className="block text-xs text-white/40 mb-2">Propósito del oficio *</label>
        <textarea
          value={form.purpose}
          onChange={(e) => updateForm({ purpose: e.target.value })}
          placeholder="Ej: Notificar al director de sistemas la aprobación del presupuesto para la adquisición del software de gestión documental, con vigencia a partir del 1 de junio de 2026..."
          rows={5}
          className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:border-blue-500/40 transition-colors leading-relaxed"
        />
        <p className="text-[11px] text-white/25 mt-1.5">
          Sé específico. LYRA generará: antecedente, exposición, resolución y plazo.
        </p>
      </div>

      {form.aiGenerating && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-4 p-4 rounded-xl bg-blue-500/8 border border-blue-500/15"
        >
          <LyraOrb state={orbState} size={40} />
          <div>
            <p className="text-sm text-blue-300">LYRA está redactando...</p>
            <p className="text-xs text-blue-400/60">
              Aplicando tu estilo institucional
            </p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ──────────────────────────────────────────
// STEP 4 — Revisión final
// ──────────────────────────────────────────
function StepRevision({
  form,
  updateForm,
}: {
  form: FormData;
  updateForm: (u: Partial<FormData>) => void;
}) {
  if (!form.generatedContent) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-16"
      >
        <AlertCircle size={32} className="text-amber-400/60 mx-auto mb-4" />
        <p className="text-white/50 text-sm">
          Primero necesitas generar el contenido con LYRA.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Revisión del borrador</h2>
        <p className="text-sm text-white/40">
          Edita directamente el contenido antes de guardar.
        </p>
      </div>

      <div className="p-5 rounded-xl border border-white/6 bg-white/2 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
          <FileText size={14} className="text-blue-400" />
          <span className="text-xs text-white/40 font-mono">OFICIO-2026-XXXXXX</span>
          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
            Borrador IA
          </span>
        </div>

        {[
          { key: "antecedente", label: "Antecedente" },
          { key: "exposicion", label: "Exposición de motivos" },
          { key: "resolucion", label: "Resolución" },
          { key: "plazo", label: "Plazo y seguimiento" },
        ].map((section) => (
          <div key={section.key}>
            <label className="block text-[10px] text-white/30 uppercase tracking-widest mb-1.5">
              {section.label}
            </label>
            <textarea
              value={form.generatedContent![section.key as keyof typeof form.generatedContent]}
              onChange={(e) =>
                updateForm({
                  generatedContent: {
                    ...form.generatedContent!,
                    [section.key]: e.target.value,
                  },
                })
              }
              rows={3}
              className="w-full bg-white/3 border border-white/5 rounded-lg px-3 py-2.5 text-xs text-white/70 resize-none focus:outline-none focus:border-blue-500/30 transition-colors leading-relaxed"
            />
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// COMPONENTE: Field
// ──────────────────────────────────────────
function Field({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs text-white/40 mb-2">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/40 transition-colors"
      />
    </div>
  );
}
