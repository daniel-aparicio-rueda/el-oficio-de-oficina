"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Plus, Search, Filter, FileText, Download,
  Eye, Trash2, ArrowUpRight, Calendar, ChevronDown,
} from "lucide-react";

// ============================================================
// LISTA DE OFICIOS
// ============================================================

const MOCK_DOCS = [
  { id: "1", folio: "OF-2026-000047", type: "OFICIO", status: "APROBADO", subject: "Solicitud de validación técnica del sistema informático", recipient: "Lic. Marco Antonio Reyes", entity: "Dir. de Sistemas", date: "2026-05-16", aiGenerated: true },
  { id: "2", folio: "OF-2026-000046", type: "CIRCULAR", status: "ENVIADO", subject: "Cambio en procedimiento administrativo de solicitudes", recipient: "Todo el Personal", entity: "Área Interna", date: "2026-05-16", aiGenerated: true },
  { id: "3", folio: "OF-2026-000045", type: "DICTAMEN", status: "BORRADOR", subject: "Dictamen técnico sobre propuesta de adquisición de equipo", recipient: "Comité de Adquisiciones", entity: "Comité de Compras", date: "2026-05-15", aiGenerated: false },
  { id: "4", folio: "OF-2026-000044", type: "RESPUESTA", status: "APROBADO", subject: "Respuesta a oficio No. DGAF-2026-892 sobre presupuesto", recipient: "Mtro. Luis Fernando Vega", entity: "DGAF", date: "2026-05-15", aiGenerated: true },
  { id: "5", folio: "OF-2026-000043", type: "MEMORANDUM", status: "ARCHIVADO", subject: "Lineamientos para el uso del sistema de gestión documental", recipient: "Personal adscrito", entity: "Área Interna", date: "2026-05-14", aiGenerated: true },
  { id: "6", folio: "OF-2026-000042", type: "OFICIO", status: "PENDIENTE", subject: "Solicitud de prórroga para entrega de informe trimestral", recipient: "Lic. Carmen Ortega Ruiz", entity: "Contraloría", date: "2026-05-13", aiGenerated: false },
];

const STATUS_CONFIG: Record<string, { label: string; classes: string }> = {
  APROBADO: { label: "Aprobado", classes: "bg-green-500/12 text-green-400" },
  ENVIADO: { label: "Enviado", classes: "bg-blue-500/12 text-blue-400" },
  BORRADOR: { label: "Borrador", classes: "bg-amber-500/12 text-amber-400" },
  ARCHIVADO: { label: "Archivado", classes: "bg-white/8 text-white/35" },
  PENDIENTE: { label: "Pendiente", classes: "bg-red-500/12 text-red-400" },
};

const TYPE_CONFIG: Record<string, string> = {
  OFICIO: "bg-blue-500/8 text-blue-300",
  CIRCULAR: "bg-violet-500/8 text-violet-300",
  DICTAMEN: "bg-indigo-500/8 text-indigo-300",
  RESPUESTA: "bg-sky-500/8 text-sky-300",
  MEMORANDUM: "bg-teal-500/8 text-teal-300",
  ACUERDO: "bg-pink-500/8 text-pink-300",
};

export default function OficiosPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("TODOS");
  const [filterType, setFilterType] = useState("TODOS");
  const [view, setView] = useState<"table" | "cards">("table");

  const filtered = MOCK_DOCS.filter((doc) => {
    const matchSearch =
      !search ||
      doc.subject.toLowerCase().includes(search.toLowerCase()) ||
      doc.folio.toLowerCase().includes(search.toLowerCase()) ||
      doc.recipient.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "TODOS" || doc.status === filterStatus;
    const matchType = filterType === "TODOS" || doc.type === filterType;
    return matchSearch && matchStatus && matchType;
  });

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Mis Oficios</h1>
          <p className="text-sm text-white/35 mt-1">{MOCK_DOCS.length} documentos en total</p>
        </div>
        <Link
          href="/oficios/nuevo"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus size={15} />
          Nuevo oficio
        </Link>
      </motion.div>

      {/* Filtros */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap gap-3"
      >
        {/* Búsqueda */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
          <input
            type="text"
            placeholder="Buscar por asunto, folio o destinatario..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/4 border border-white/8 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-blue-500/40 transition-all"
          />
        </div>

        {/* Filtro estado */}
        <div className="relative">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="appearance-none bg-white/4 border border-white/8 rounded-xl px-4 py-2.5 pr-8 text-sm text-white/60 focus:outline-none focus:border-white/15 transition-all cursor-pointer"
          >
            <option value="TODOS" className="bg-[#111]">Todos los estados</option>
            {Object.keys(STATUS_CONFIG).map((s) => (
              <option key={s} value={s} className="bg-[#111]">{STATUS_CONFIG[s].label}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
        </div>

        {/* Filtro tipo */}
        <div className="relative">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="appearance-none bg-white/4 border border-white/8 rounded-xl px-4 py-2.5 pr-8 text-sm text-white/60 focus:outline-none focus:border-white/15 transition-all cursor-pointer"
          >
            <option value="TODOS" className="bg-[#111]">Todos los tipos</option>
            {["OFICIO","CIRCULAR","DICTAMEN","RESPUESTA","MEMORANDUM","ACUERDO"].map((t) => (
              <option key={t} value={t} className="bg-[#111]">{t}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
        </div>
      </motion.div>

      {/* Tabla */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-2xl border border-white/5 overflow-hidden"
      >
        {/* Table header */}
        <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-white/5 text-[11px] text-white/30 uppercase tracking-widest">
          <span>Tipo</span>
          <span>Asunto / Destinatario</span>
          <span>Estado</span>
          <span className="hidden md:block">Fecha</span>
          <span className="hidden lg:block">IA</span>
          <span>Acciones</span>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-white/25">
            <FileText size={28} className="mb-3 opacity-40" />
            <p className="text-sm">No se encontraron documentos</p>
          </div>
        ) : (
          <div className="divide-y divide-white/4">
            {filtered.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.04 }}
                className="group grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-4 items-center px-5 py-3.5 hover:bg-white/2 transition-colors"
              >
                {/* Tipo */}
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${TYPE_CONFIG[doc.type] || "bg-white/8 text-white/40"}`}>
                  {doc.type}
                </span>

                {/* Asunto */}
                <div className="min-w-0">
                  <p className="text-sm text-white/80 truncate group-hover:text-white transition-colors">
                    {doc.subject}
                  </p>
                  <p className="text-xs text-white/30 truncate mt-0.5">
                    {doc.recipient} · {doc.entity}
                  </p>
                </div>

                {/* Estado */}
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${STATUS_CONFIG[doc.status]?.classes}`}>
                  {STATUS_CONFIG[doc.status]?.label}
                </span>

                {/* Fecha */}
                <span className="hidden md:block text-xs text-white/30 whitespace-nowrap">
                  {new Date(doc.date).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                </span>

                {/* IA badge */}
                <span className={`hidden lg:block text-[10px] px-1.5 py-0.5 rounded font-mono ${doc.aiGenerated ? "text-violet-400/70 bg-violet-500/8" : "text-white/20"}`}>
                  {doc.aiGenerated ? "LYRA" : "—"}
                </span>

                {/* Acciones */}
                <div className="flex items-center gap-1">
                  <Link
                    href={`/oficios/${doc.id}`}
                    className="p-1.5 rounded-lg text-white/25 hover:text-white/70 hover:bg-white/6 transition-all"
                    title="Ver"
                  >
                    <Eye size={13} />
                  </Link>
                  <button
                    className="p-1.5 rounded-lg text-white/25 hover:text-white/70 hover:bg-white/6 transition-all"
                    title="Exportar"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/8 transition-all"
                    title="Eliminar"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Paginación */}
      <div className="flex items-center justify-between text-xs text-white/25">
        <span>Mostrando {filtered.length} de {MOCK_DOCS.length} documentos</span>
        <div className="flex gap-1">
          {[1, 2, 3].map((p) => (
            <button
              key={p}
              className={`w-7 h-7 rounded-lg text-xs transition-colors ${p === 1 ? "bg-white/10 text-white/70" : "hover:bg-white/5 text-white/30"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
