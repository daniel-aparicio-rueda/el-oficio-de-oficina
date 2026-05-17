"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  FileText,
  Plus,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Brain,
  Upload,
} from "lucide-react";

// ============================================================
// DASHBOARD PRINCIPAL — El Oficio de Oficina
// ============================================================

export default function DashboardPage() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <DashboardHeader />

      {/* Stats grid */}
      <StatsSection />

      {/* Main grid: documentos recientes + LYRA */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <RecentDocuments />
        </div>
        <div className="space-y-4">
          <LyraPanel />
          <DeadlinesPanel />
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// HEADER
// ──────────────────────────────────────────
function DashboardHeader() {
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex items-start justify-between"
    >
      <div>
        <p className="text-sm text-white/30 mb-1">{greeting}</p>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Dashboard institucional
        </h1>
        <p className="text-sm text-white/40 mt-1">
          {new Date().toLocaleDateString("es-MX", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>
      <Link
        href="/oficios/nuevo"
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-400 transition-all duration-200 shadow-lg shadow-blue-500/20"
      >
        <Plus size={16} />
        Nuevo oficio
      </Link>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// STATS
// ──────────────────────────────────────────
function StatsSection() {
  const stats = [
    {
      label: "Oficios este mes",
      value: "47",
      delta: "+12%",
      positive: true,
      icon: <FileText size={16} className="text-blue-400" />,
      color: "blue",
    },
    {
      label: "Tiempo promedio",
      value: "3.2 min",
      delta: "-68%",
      positive: true,
      icon: <Clock size={16} className="text-violet-400" />,
      color: "violet",
    },
    {
      label: "Aprobados",
      value: "41",
      delta: "87%",
      positive: true,
      icon: <CheckCircle size={16} className="text-green-400" />,
      color: "green",
    },
    {
      label: "Pendientes",
      value: "6",
      delta: "Requieren atención",
      positive: false,
      icon: <AlertCircle size={16} className="text-amber-400" />,
      color: "amber",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: i * 0.08 }}
          className="p-5 rounded-2xl border border-white/5 bg-white/2 hover:bg-white/3 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 rounded-lg bg-white/5">{stat.icon}</div>
            <span
              className={`text-xs ${
                stat.positive ? "text-green-400" : "text-amber-400"
              }`}
            >
              {stat.delta}
            </span>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
          <div className="text-xs text-white/35">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
}

// ──────────────────────────────────────────
// DOCUMENTOS RECIENTES
// ──────────────────────────────────────────
function RecentDocuments() {
  const docs = [
    {
      folio: "OF-2026-000047",
      subject: "Solicitud de validación técnica del sistema informático",
      recipient: "Lic. Marco Antonio Reyes",
      status: "APROBADO",
      type: "OFICIO",
      date: "Hoy, 14:32",
    },
    {
      folio: "OF-2026-000046",
      subject: "Notificación de cambio en procedimiento administrativo",
      recipient: "Dirección de Sistemas",
      status: "ENVIADO",
      type: "CIRCULAR",
      date: "Hoy, 11:15",
    },
    {
      folio: "OF-2026-000045",
      subject: "Dictamen técnico sobre propuesta de adquisición",
      recipient: "Comité de Adquisiciones",
      status: "BORRADOR",
      type: "DICTAMEN",
      date: "Ayer, 16:48",
    },
    {
      folio: "OF-2026-000044",
      subject: "Respuesta a oficio No. DGAF-2026-892",
      recipient: "Mtro. Luis Fernando Vega",
      status: "APROBADO",
      type: "RESPUESTA",
      date: "Ayer, 09:20",
    },
  ];

  const statusConfig = {
    APROBADO: "bg-green-500/15 text-green-400",
    ENVIADO: "bg-blue-500/15 text-blue-400",
    BORRADOR: "bg-amber-500/15 text-amber-400",
    PENDIENTE: "bg-red-500/15 text-red-400",
  };

  const typeConfig = {
    OFICIO: "bg-blue-500/8 text-blue-300",
    CIRCULAR: "bg-violet-500/8 text-violet-300",
    DICTAMEN: "bg-indigo-500/8 text-indigo-300",
    RESPUESTA: "bg-sky-500/8 text-sky-300",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white/80">Actividad reciente</h2>
        <Link
          href="/oficios"
          className="text-xs text-white/35 hover:text-white/60 flex items-center gap-1 transition-colors"
        >
          Ver todos <ArrowRight size={12} />
        </Link>
      </div>

      <div className="space-y-2">
        {docs.map((doc, i) => (
          <motion.div
            key={doc.folio}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + i * 0.06 }}
          >
            <Link
              href={`/oficios/${doc.folio}`}
              className="group flex items-start gap-4 p-4 rounded-xl border border-white/4 bg-white/2 hover:bg-white/4 hover:border-white/8 transition-all duration-200"
            >
              <div className="p-2 rounded-lg bg-white/4 mt-0.5">
                <FileText size={14} className="text-white/40" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-[10px] font-mono text-white/30">
                    {doc.folio}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      typeConfig[doc.type as keyof typeof typeConfig]
                    }`}
                  >
                    {doc.type}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      statusConfig[doc.status as keyof typeof statusConfig]
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
                <p className="text-sm text-white/75 truncate mb-1 group-hover:text-white transition-colors">
                  {doc.subject}
                </p>
                <p className="text-xs text-white/30">
                  Para: {doc.recipient} · {doc.date}
                </p>
              </div>
              <ArrowRight
                size={14}
                className="text-white/20 group-hover:text-white/50 mt-1 flex-shrink-0 transition-colors"
              />
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Link
          href="/oficios/nuevo"
          className="flex items-center gap-3 p-4 rounded-xl border border-blue-500/15 bg-blue-500/5 hover:bg-blue-500/8 transition-colors group"
        >
          <Plus size={16} className="text-blue-400" />
          <span className="text-sm text-blue-300/80">Crear oficio</span>
        </Link>
        <Link
          href="/lyra?mode=responder"
          className="flex items-center gap-3 p-4 rounded-xl border border-violet-500/15 bg-violet-500/5 hover:bg-violet-500/8 transition-colors group"
        >
          <Upload size={16} className="text-violet-400" />
          <span className="text-sm text-violet-300/80">Responder oficio</span>
        </Link>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// LYRA PANEL (sidebar derecho)
// ──────────────────────────────────────────
function LyraPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="rounded-2xl border border-white/5 overflow-hidden"
    >
      <div className="p-5 bg-gradient-to-br from-blue-500/8 to-violet-500/4">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative">
            <div
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center"
              style={{
                boxShadow: "0 0 20px rgba(99,102,241,0.4)",
              }}
            >
              <span className="text-sm font-bold text-white">L</span>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2 border-[#0a0a0a]" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">LYRA</div>
            <div className="text-[10px] text-green-400">Activa · Aprendiendo</div>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          {[
            { icon: <Brain size={11} />, text: "Analizó 47 documentos este mes" },
            { icon: <TrendingUp size={11} />, text: "Precisión del 94.2%" },
            { icon: <CheckCircle size={11} />, text: "Estilo institucional calibrado" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-[11px] text-white/45">
              <span className="text-blue-400/70">{item.icon}</span>
              {item.text}
            </div>
          ))}
        </div>

        <Link
          href="/lyra"
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white/8 hover:bg-white/12 transition-colors text-sm text-white/70 hover:text-white"
        >
          Conversar con LYRA
          <ArrowRight size={13} />
        </Link>
      </div>
    </motion.div>
  );
}

// ──────────────────────────────────────────
// DEADLINES PANEL
// ──────────────────────────────────────────
function DeadlinesPanel() {
  const deadlines = [
    { title: "Responder dictamen DGAF", due: "Hoy 17:00", urgent: true },
    { title: "Enviar informe mensual", due: "Mañana 12:00", urgent: false },
    { title: "Circular interna Q2", due: "23 May", urgent: false },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="p-5 rounded-2xl border border-white/5 bg-white/2"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold text-white/70">Próximas fechas</h3>
        <Link href="/deadlines" className="text-[10px] text-white/30 hover:text-white/55 transition-colors">
          Ver todas
        </Link>
      </div>

      <div className="space-y-2.5">
        {deadlines.map((item, i) => (
          <div key={i} className="flex items-start gap-3">
            <div
              className={`w-1 h-1 rounded-full mt-1.5 flex-shrink-0 ${
                item.urgent ? "bg-red-400" : "bg-white/25"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white/65 truncate">{item.title}</p>
              <p
                className={`text-[10px] ${
                  item.urgent ? "text-red-400" : "text-white/30"
                }`}
              >
                {item.due}
              </p>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
