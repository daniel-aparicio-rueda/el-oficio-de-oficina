"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Building2,
  Edit3,
  Trash2,
  CheckCircle,
  Upload,
  Palette,
  FileSignature,
  ChevronRight,
  Globe,
  Phone,
  Mail,
} from "lucide-react";

// ============================================================
// PERFILES / INSTITUCIONES — Gestión multiperfil
// ============================================================

interface Institution {
  id: string;
  name: string;
  shortName: string;
  type: string;
  primaryColor: string;
  documentCount: number;
  isDefault: boolean;
  role: string;
}

const MOCK_INSTITUTIONS: Institution[] = [
  {
    id: "1",
    name: "Dirección General de Administración",
    shortName: "DGA",
    type: "GOBIERNO_FEDERAL",
    primaryColor: "#1a1a2e",
    documentCount: 47,
    isDefault: true,
    role: "ADMIN",
  },
  {
    id: "2",
    name: "Subdirección de Recursos Humanos",
    shortName: "SRH",
    type: "GOBIERNO_FEDERAL",
    primaryColor: "#1d3557",
    documentCount: 12,
    isDefault: false,
    role: "EDITOR",
  },
];

export default function PerfilesPage() {
  const [institutions, setInstitutions] = useState<Institution[]>(MOCK_INSTITUTIONS);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInstitution, setSelectedInstitution] = useState<Institution | null>(null);

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Instituciones
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Gestiona múltiples perfiles institucionales desde una sola cuenta.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-400 transition-all"
        >
          <Plus size={16} />
          Nueva institución
        </button>
      </motion.div>

      {/* Lista de instituciones */}
      <div className="grid md:grid-cols-2 gap-4">
        {institutions.map((inst, i) => (
          <motion.div
            key={inst.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <InstitutionCard
              institution={inst}
              onSelect={() => setSelectedInstitution(inst)}
              onSetDefault={() => {
                setInstitutions((prev) =>
                  prev.map((p) => ({
                    ...p,
                    isDefault: p.id === inst.id,
                  }))
                );
              }}
            />
          </motion.div>
        ))}

        {/* Card "Agregar" */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: institutions.length * 0.1 }}
          onClick={() => setShowCreateModal(true)}
          className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border border-dashed border-white/10 text-white/25 hover:border-white/20 hover:text-white/40 hover:bg-white/2 transition-all duration-300 min-h-[200px]"
        >
          <Plus size={24} />
          <span className="text-sm">Agregar institución</span>
        </motion.button>
      </div>

      {/* Panel de configuración */}
      {selectedInstitution && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <InstitutionConfig institution={selectedInstitution} />
        </motion.div>
      )}

      {/* Modal crear */}
      {showCreateModal && (
        <CreateInstitutionModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}

// ──────────────────────────────────────────
// INSTITUTION CARD
// ──────────────────────────────────────────
function InstitutionCard({
  institution,
  onSelect,
  onSetDefault,
}: {
  institution: Institution;
  onSelect: () => void;
  onSetDefault: () => void;
}) {
  const typeLabels: Record<string, string> = {
    GOBIERNO_FEDERAL: "Gobierno Federal",
    ESTADO: "Gobierno Estatal",
    MUNICIPIO: "Municipio",
    PRIVADA: "Empresa Privada",
    ONG: "Organización Civil",
  };

  return (
    <div className="group relative p-5 rounded-2xl border border-white/5 bg-white/2 hover:bg-white/3 hover:border-white/10 transition-all duration-300">
      {/* Default badge */}
      {institution.isDefault && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-[10px] text-green-400">
          <CheckCircle size={11} />
          Predeterminado
        </div>
      )}

      {/* Icono y nombre */}
      <div className="flex items-start gap-4 mb-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
          style={{ backgroundColor: institution.primaryColor }}
        >
          {institution.shortName.charAt(0)}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-white/90 leading-tight mb-1">
            {institution.name}
          </h3>
          <p className="text-xs text-white/35">{typeLabels[institution.type] || institution.type}</p>
          <p className="text-xs text-white/25 mt-0.5">{institution.documentCount} documentos</p>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-2">
        <button
          onClick={onSelect}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/6 text-white/50 hover:bg-white/10 hover:text-white/80 text-xs transition-colors"
        >
          <Edit3 size={12} />
          Configurar
        </button>
        {!institution.isDefault && (
          <button
            onClick={onSetDefault}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/6 text-white/35 hover:border-white/12 hover:text-white/60 text-xs transition-colors"
          >
            Predeterminar
          </button>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// INSTITUTION CONFIG
// ──────────────────────────────────────────
function InstitutionConfig({ institution }: { institution: Institution }) {
  const [activeTab, setActiveTab] = useState<"identidad" | "membrete" | "firma" | "estilo">(
    "identidad"
  );

  const tabs = [
    { id: "identidad", label: "Identidad", icon: Building2 },
    { id: "membrete", label: "Membrete", icon: FileSignature },
    { id: "firma", label: "Firma y sello", icon: Edit3 },
    { id: "estilo", label: "Estilo LYRA", icon: Palette },
  ];

  return (
    <div className="rounded-2xl border border-white/5 overflow-hidden">
      <div className="flex items-center gap-4 px-5 py-4 border-b border-white/5">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
          style={{ backgroundColor: institution.primaryColor }}
        >
          {institution.shortName.charAt(0)}
        </div>
        <h2 className="text-sm font-semibold text-white/80">{institution.name}</h2>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-5 py-3 text-xs transition-colors ${
              activeTab === tab.id
                ? "text-white border-b-2 border-blue-400"
                : "text-white/35 hover:text-white/60"
            }`}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contenido del tab */}
      <div className="p-6">
        {activeTab === "identidad" && <TabIdentidad institution={institution} />}
        {activeTab === "membrete" && <TabMembrete />}
        {activeTab === "firma" && <TabFirma />}
        {activeTab === "estilo" && <TabEstilo />}
      </div>
    </div>
  );
}

function TabIdentidad({ institution }: { institution: Institution }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {[
        { label: "Nombre oficial", value: institution.name, placeholder: institution.name },
        { label: "Nombre corto / Siglas", value: institution.shortName, placeholder: institution.shortName },
        { label: "RFC institucional", value: "", placeholder: "INST930512XXX" },
        { label: "Sitio web", value: "", placeholder: "https://www.institucion.gob.mx" },
        { label: "Teléfono", value: "", placeholder: "(55) 1234-5678" },
        { label: "Correo institucional", value: "", placeholder: "contacto@institucion.gob.mx" },
      ].map((field) => (
        <div key={field.label}>
          <label className="block text-xs text-white/35 mb-1.5">{field.label}</label>
          <input
            type="text"
            defaultValue={field.value}
            placeholder={field.placeholder}
            className="w-full bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/40 transition-colors"
          />
        </div>
      ))}
      <div className="md:col-span-2">
        <label className="block text-xs text-white/35 mb-1.5">Dirección institucional</label>
        <textarea
          rows={2}
          placeholder="Av. Insurgentes Sur 1234, Col. Del Valle, C.P. 03100, Ciudad de México"
          className="w-full bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:border-blue-500/40 transition-colors"
        />
      </div>
      <div className="md:col-span-2 flex justify-end">
        <button className="px-5 py-2 rounded-lg bg-blue-500 text-white text-sm hover:bg-blue-400 transition-colors">
          Guardar cambios
        </button>
      </div>
    </div>
  );
}

function TabMembrete() {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <UploadZone label="Logotipo institucional" desc="PNG, SVG — máx 2MB · Fondo transparente recomendado" />
        <UploadZone label="Membrete completo" desc="PNG, PDF — máx 5MB · Resolución mínima 300dpi" />
      </div>
      <div>
        <label className="block text-xs text-white/35 mb-3">Colores institucionales</label>
        <div className="flex gap-4">
          {[
            { label: "Color primario", name: "primary", default: "#1a1a2e" },
            { label: "Color secundario", name: "secondary", default: "#ffffff" },
            { label: "Color de acento", name: "accent", default: "#0070f3" },
          ].map((color) => (
            <div key={color.name} className="flex items-center gap-2">
              <input type="color" defaultValue={color.default} className="w-8 h-8 rounded cursor-pointer border-none bg-transparent" />
              <span className="text-xs text-white/40">{color.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs text-white/35 mb-2">Tipografía del documento</label>
        <select className="bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/40 transition-colors">
          {["Times New Roman", "Arial", "Calibri", "Garamond", "Cambria"].map((f) => (
            <option key={f} value={f} className="bg-[#1a1a1a]">{f}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function TabFirma() {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <UploadZone label="Firma digitalizada" desc="PNG con fondo transparente · máx 1MB" />
        <UploadZone label="Sello oficial" desc="PNG con fondo transparente · máx 1MB" />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-white/35 mb-1.5">Nombre del firmante</label>
          <input type="text" placeholder="Lic. Ana González Torres" className="w-full bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/40 transition-colors" />
        </div>
        <div>
          <label className="block text-xs text-white/35 mb-1.5">Cargo del firmante</label>
          <input type="text" placeholder="Directora General de Administración" className="w-full bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/40 transition-colors" />
        </div>
      </div>
    </div>
  );
}

function TabEstilo() {
  return (
    <div className="space-y-5">
      <p className="text-xs text-white/40">
        Personaliza cómo LYRA redactará para esta institución. Estos ajustes se aprenden progresivamente de tus documentos.
      </p>
      {[
        { label: "Longitud preferida de párrafos", options: ["Cortos (1-2 oraciones)", "Medios (3-4 oraciones)", "Extensos (5+ oraciones)"] },
        { label: "Uso de vocabulario jurídico", options: ["Mínimo", "Moderado", "Extenso"] },
        { label: "Referencias legales automáticas", options: ["Desactivado", "Solo cuando sea necesario", "Siempre incluir"] },
        { label: "Tono institucional detectado", options: ["Formal conservador", "Formal moderno", "Técnico preciso"] },
      ].map((setting) => (
        <div key={setting.label}>
          <label className="block text-xs text-white/40 mb-2">{setting.label}</label>
          <div className="flex gap-2 flex-wrap">
            {setting.options.map((opt, i) => (
              <button
                key={opt}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                  i === 1
                    ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                    : "bg-white/4 text-white/35 border border-transparent hover:bg-white/8"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function UploadZone({ label, desc }: { label: string; desc: string }) {
  return (
    <div className="border border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center gap-3 hover:border-white/20 hover:bg-white/2 transition-all cursor-pointer text-center">
      <Upload size={20} className="text-white/25" />
      <div>
        <p className="text-xs text-white/50 font-medium">{label}</p>
        <p className="text-[10px] text-white/25 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function CreateInstitutionModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-md"
      >
        <h2 className="text-base font-semibold text-white mb-5">Nueva institución</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Nombre oficial</label>
            <input type="text" placeholder="Dirección General de..." className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/40 transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Tipo de entidad</label>
            <select className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/40 transition-colors">
              <option className="bg-[#111]" value="GOBIERNO_FEDERAL">Gobierno Federal</option>
              <option className="bg-[#111]" value="ESTADO">Gobierno Estatal</option>
              <option className="bg-[#111]" value="MUNICIPIO">Municipio</option>
              <option className="bg-[#111]" value="PRIVADA">Empresa Privada</option>
              <option className="bg-[#111]" value="ONG">Organización Civil</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-white/8 text-white/50 text-sm hover:bg-white/4 transition-colors">
              Cancelar
            </button>
            <button className="flex-1 py-2.5 rounded-xl bg-blue-500 text-white text-sm hover:bg-blue-400 transition-colors">
              Crear institución
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
