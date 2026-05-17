"use client";

import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Shield, Zap, FileText, Brain, Lock, CheckCircle } from "lucide-react";

// ============================================================
// LANDING PAGE — EL OFICIO DE OFICINA
// Inspiración: Apple.com + The General Muir
// Minimalismo premium, storytelling en scroll
// ============================================================

export default function LandingPage() {
  return (
    <main className="bg-[#0a0a0a] text-white overflow-x-hidden">
      <Nav />
      <HeroSection />
      <TrustBar />
      <BentoGrid />
      <FlowSection />
      <LyraSection />
      <SecuritySection />
      <CTAFinal />
      <Footer />
    </main>
  );
}

// ──────────────────────────────────────────
// NAVEGACIÓN
// ──────────────────────────────────────────
function Nav() {
  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5"
      style={{
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(10,10,10,0.75)",
      }}
    >
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center">
          <span className="text-xs font-bold text-white">L</span>
        </div>
        <span className="text-sm font-medium tracking-tight text-white/90">
          El Oficio de Oficina
        </span>
      </div>
      <div className="hidden md:flex items-center gap-8 text-sm text-white/50">
        <a href="#funciones" className="hover:text-white transition-colors duration-200">
          Funciones
        </a>
        <a href="#seguridad" className="hover:text-white transition-colors duration-200">
          Seguridad
        </a>
        <a href="#lyra" className="hover:text-white transition-colors duration-200">
          LYRA
        </a>
        <Link
          href="/login"
          className="text-white/70 hover:text-white transition-colors duration-200"
        >
          Acceder
        </Link>
      </div>
      <Link
        href="/register"
        className="text-sm px-4 py-2 rounded-full bg-white text-black font-medium hover:bg-white/90 transition-all duration-200"
      >
        Comenzar
      </Link>
    </nav>
  );
}

// ──────────────────────────────────────────
// HERO SECTION
// ──────────────────────────────────────────
function HeroSection() {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, -120]);
  const opacity = useTransform(scrollY, [0, 400], [1, 0]);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16">
      {/* Fondo gradiente animado */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-20"
          style={{
            background:
              "radial-gradient(circle, rgba(59,130,246,0.4) 0%, rgba(139,92,246,0.2) 40%, transparent 70%)",
            filter: "blur(80px)",
            animation: "pulse-slow 8s ease-in-out infinite",
          }}
        />
        <div
          className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full opacity-10"
          style={{
            background:
              "radial-gradient(circle, rgba(139,92,246,0.5) 0%, transparent 70%)",
            filter: "blur(60px)",
            animation: "pulse-slow 12s ease-in-out infinite reverse",
          }}
        />
      </div>

      {/* Grilla sutil de fondo */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      <motion.div
        style={{ y, opacity }}
        className="relative z-10 flex flex-col items-center text-center max-w-4xl"
      >
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-8 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 text-xs text-white/60"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Tecnología de redacción institucional · Powered by LYRA
        </motion.div>

        {/* H1 principal — único en la página */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
          style={{ letterSpacing: "-0.03em" }}
        >
          Tus oficios ya no
          <br />
          <span
            className="bg-gradient-to-r from-blue-400 via-violet-400 to-indigo-300 bg-clip-text text-transparent"
          >
            empiezan desde cero.
          </span>
        </motion.h1>

        {/* Subtexto */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="text-lg md:text-xl text-white/50 max-w-2xl leading-relaxed mb-10"
        >
          LYRA aprende cómo redacta tu institución y automatiza documentos
          con precisión administrativa, memoria organizacional y coherencia institucional.
        </motion.p>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="flex flex-col items-center gap-4"
        >
          <Link
            href="/register"
            className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-white/95 transition-all duration-300 shadow-[0_0_60px_rgba(255,255,255,0.1)]"
          >
            Crear mi espacio institucional
            <ArrowRight
              size={18}
              className="group-hover:translate-x-1 transition-transform duration-200"
            />
          </Link>
          <p className="text-xs text-white/30">
            Sin tarjeta · Configuración inicial en menos de 5 minutos
          </p>
        </motion.div>

        {/* Preview documento */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="mt-20 w-full max-w-3xl"
        >
          <DocumentPreviewMockup />
        </motion.div>
      </motion.div>

      <style jsx global>{`
        @keyframes pulse-slow {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.2; }
          50% { transform: translate(-50%, -50%) scale(1.15); opacity: 0.3; }
        }
      `}</style>
    </section>
  );
}

// ──────────────────────────────────────────
// MOCKUP DOCUMENTO
// ──────────────────────────────────────────
function DocumentPreviewMockup() {
  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-white/10"
      style={{
        background: "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)",
        boxShadow: "0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)",
      }}
    >
      {/* Barra de ventana */}
      <div className="flex items-center gap-2 px-5 py-4 border-b border-white/5">
        <div className="w-3 h-3 rounded-full bg-red-500/60" />
        <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
        <div className="w-3 h-3 rounded-full bg-green-500/60" />
        <div className="flex-1 mx-4 h-6 rounded-md bg-white/5 flex items-center justify-center">
          <span className="text-xs text-white/20">El Oficio de Oficina · Dashboard</span>
        </div>
      </div>

      {/* Contenido del dashboard */}
      <div className="grid grid-cols-3 divide-x divide-white/5" style={{ minHeight: "340px" }}>
        {/* Sidebar */}
        <div className="col-span-1 p-5 space-y-3">
          <div className="text-xs text-white/20 uppercase tracking-widest mb-4">Navegación</div>
          {["Dashboard", "Mis Oficios", "Chat con LYRA", "Plantillas", "Alertas"].map(
            (item, i) => (
              <div
                key={item}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${
                  i === 0
                    ? "bg-white/8 text-white"
                    : "text-white/30 hover:text-white/60"
                }`}
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    i === 0 ? "bg-blue-400" : "bg-white/20"
                  }`}
                />
                {item}
              </div>
            )
          )}
        </div>

        {/* Contenido principal */}
        <div className="col-span-2 p-5 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/70 font-medium">Oficio en redacción</span>
            <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300">
              IA generando...
            </span>
          </div>
          {/* Líneas simuladas de documento */}
          {[90, 70, 85, 60, 75, 50, 80].map((w, i) => (
            <div
              key={i}
              className="h-2 rounded-full bg-white/8"
              style={{
                width: `${w}%`,
                animation: i < 3 ? `shimmer 2s ${i * 0.3}s infinite` : "none",
              }}
            />
          ))}
          {/* LYRA respondiendo */}
          <div className="mt-6 flex items-start gap-3 p-3 rounded-xl bg-blue-500/8 border border-blue-500/15">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold">L</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-white/15 w-48" />
              <div className="h-2 rounded-full bg-white/10 w-32" />
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% { background-color: rgba(255,255,255,0.05); }
          50% { background-color: rgba(59,130,246,0.15); }
          100% { background-color: rgba(255,255,255,0.05); }
        }
      `}</style>
    </div>
  );
}

// ──────────────────────────────────────────
// TRUST BAR
// ──────────────────────────────────────────
function TrustBar() {
  const items = [
    "Cifrado AES-256",
    "OWASP Top 10",
    "JWT + MFA",
    "HTTPS obligatorio",
    "Argon2id",
    "Auditoría inmutable",
  ];

  return (
    <div className="border-y border-white/5 py-5 overflow-hidden">
      <div className="flex gap-12 items-center justify-center flex-wrap px-8">
        {items.map((item) => (
          <div key={item} className="flex items-center gap-2 text-xs text-white/30">
            <CheckCircle size={12} className="text-green-500/60" />
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────
// BENTO GRID DE FUNCIONALIDADES
// ──────────────────────────────────────────
function BentoGrid() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const items = [
    {
      title: "Redacción inteligente",
      desc: "LYRA genera oficios completos según el estilo de tu institución. Estructura, tono, formalidad y consecutivo automáticos.",
      icon: <FileText size={20} className="text-blue-400" />,
      size: "col-span-2 row-span-2",
      gradient: "from-blue-500/10 to-violet-500/5",
    },
    {
      title: "Memoria organizacional",
      desc: "Aprende de cada documento. Construye una base de conocimiento institucional que mejora con el tiempo.",
      icon: <Brain size={20} className="text-violet-400" />,
      size: "col-span-1",
      gradient: "from-violet-500/10 to-purple-500/5",
    },
    {
      title: "Respuesta automática",
      desc: "Sube el oficio recibido. LYRA lo analiza y redacta la contestación institucional.",
      icon: <Zap size={20} className="text-amber-400" />,
      size: "col-span-1",
      gradient: "from-amber-500/10 to-orange-500/5",
    },
    {
      title: "Seguridad institucional",
      desc: "Cifrado de extremo a extremo. Cada documento protegido con estándares gubernamentales.",
      icon: <Shield size={20} className="text-green-400" />,
      size: "col-span-1",
      gradient: "from-green-500/10 to-emerald-500/5",
    },
    {
      title: "Exportación PDF y DOCX",
      desc: "Con membrete, folio, sello y firma digital. Listo para envío oficial.",
      icon: <FileText size={20} className="text-sky-400" />,
      size: "col-span-1 row-span-2",
      gradient: "from-sky-500/10 to-cyan-500/5",
    },
    {
      title: "Multi-institución",
      desc: "Gestiona múltiples dependencias desde una sola cuenta.",
      icon: <Lock size={20} className="text-pink-400" />,
      size: "col-span-1",
      gradient: "from-pink-500/10 to-rose-500/5",
    },
  ];

  return (
    <section id="funciones" className="px-6 md:px-16 py-32" ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7 }}
        className="text-center mb-16"
      >
        <p className="text-xs text-white/30 uppercase tracking-widest mb-4">
          Funcionalidades
        </p>
        <h2 className="text-3xl md:text-5xl font-bold tracking-tight" style={{ letterSpacing: "-0.02em" }}>
          Todo lo que necesitas.
          <br />
          <span className="text-white/40">Nada de lo que no.</span>
        </h2>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
        {items.map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 40 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            className={`${item.size} group relative rounded-2xl p-6 border border-white/5 bg-gradient-to-br ${item.gradient} hover:border-white/10 transition-all duration-500 cursor-default`}
            style={{ backdropFilter: "blur(8px)" }}
          >
            <div className="mb-4">{item.icon}</div>
            <h3 className="text-sm font-semibold text-white/90 mb-2">{item.title}</h3>
            <p className="text-xs text-white/40 leading-relaxed">{item.desc}</p>
            {/* Glow hover */}
            <div
              className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.03) 0%, transparent 60%)",
              }}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ──────────────────────────────────────────
// FLOW SECTION
// ──────────────────────────────────────────
function FlowSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const steps = [
    {
      num: "01",
      title: "Configura tu institución",
      desc: "Carga tu membrete, define tu estilo documental y sube tus oficios anteriores para que LYRA aprenda tu forma de redactar.",
    },
    {
      num: "02",
      title: "LYRA analiza tu ADN documental",
      desc: "Extrae patrones de redacción, detecta tu tono institucional, aprende tu estructura jurídica y construye tu memoria organizacional.",
    },
    {
      num: "03",
      title: "Genera oficios en minutos",
      desc: "Describe el objetivo del documento. LYRA lo redacta completo: folio, destinatario, cuerpo estructurado, plazo y firma.",
    },
    {
      num: "04",
      title: "Exporta y envía",
      desc: "Descarga en PDF o DOCX con tu membrete institucional, código de verificación y marcas de agua opcionales.",
    },
  ];

  return (
    <section className="px-6 md:px-16 py-24 border-t border-white/5" ref={ref}>
      <div className="max-w-5xl mx-auto">
        <motion.p
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          className="text-xs text-white/30 uppercase tracking-widest mb-16 text-center"
        >
          Flujo de trabajo
        </motion.p>
        <div className="grid md:grid-cols-2 gap-12">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.7, delay: i * 0.15 }}
              className="flex gap-6"
            >
              <div className="flex-shrink-0">
                <span
                  className="text-4xl font-bold"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {step.num}
                </span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-white/90 mb-2">{step.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ──────────────────────────────────────────
// SECCIÓN LYRA
// ──────────────────────────────────────────
function LyraSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="lyra" className="px-6 md:px-16 py-32 border-t border-white/5" ref={ref}>
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
        {/* Orb animado */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={isInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 1, ease: "easeOut" }}
          className="flex items-center justify-center"
        >
          <LyraOrbStatic />
        </motion.div>

        {/* Texto */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <p className="text-xs text-white/30 uppercase tracking-widest mb-4">
            Agente de IA
          </p>
          <h2
            className="text-3xl md:text-4xl font-bold tracking-tight mb-6"
            style={{ letterSpacing: "-0.02em" }}
          >
            Conoce a LYRA.
          </h2>
          <p className="text-white/50 text-base leading-relaxed mb-8">
            Un agente de inteligencia artificial diseñado exclusivamente para la
            redacción institucional. No es un chatbot genérico — es un especialista
            en documentos administrativos, jurídicos y ejecutivos que aprende el
            lenguaje único de tu organización.
          </p>
          <div className="space-y-3">
            {[
              "Memoria de tres capas: trabajo, episódica y semántica",
              "Razonamiento estructurado sobre documentos institucionales",
              "Detección de ambigüedad y escalado a revisión humana",
              "Function calling para automatización completa",
            ].map((feat) => (
              <div key={feat} className="flex items-start gap-3">
                <CheckCircle size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-white/60">{feat}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ──────────────────────────────────────────
// LYRA ORB ESTÁTICO (versión landing)
// ──────────────────────────────────────────
function LyraOrbStatic() {
  return (
    <div className="relative w-64 h-64 flex items-center justify-center">
      {/* Anillo exterior */}
      <div
        className="absolute inset-0 rounded-full border border-blue-500/20"
        style={{ animation: "spin 20s linear infinite" }}
      />
      <div
        className="absolute inset-4 rounded-full border border-violet-500/15"
        style={{ animation: "spin 15s linear infinite reverse" }}
      />
      {/* Orb principal */}
      <div
        className="relative w-40 h-40 rounded-full flex items-center justify-center"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, rgba(99,102,241,0.8), rgba(59,130,246,0.6) 40%, rgba(139,92,246,0.4) 70%, rgba(17,17,34,0.9))",
          boxShadow:
            "0 0 60px rgba(99,102,241,0.4), 0 0 120px rgba(59,130,246,0.2), inset 0 0 40px rgba(139,92,246,0.3)",
          animation: "orb-breathe 4s ease-in-out infinite",
        }}
      >
        <span className="text-white font-bold text-2xl" style={{ textShadow: "0 0 20px rgba(255,255,255,0.5)" }}>
          L
        </span>
      </div>

      {/* Partículas orbitando */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <div
          key={deg}
          className="absolute w-1.5 h-1.5 rounded-full bg-blue-400/60"
          style={{
            top: "50%",
            left: "50%",
            transform: `rotate(${deg}deg) translateX(80px) translateY(-50%)`,
            animation: `orbit 8s ${deg * 0.02}s linear infinite`,
          }}
        />
      ))}

      <style jsx>{`
        @keyframes orb-breathe {
          0%, 100% { transform: scale(1); box-shadow: 0 0 60px rgba(99,102,241,0.4), 0 0 120px rgba(59,130,246,0.2); }
          50% { transform: scale(1.05); box-shadow: 0 0 80px rgba(99,102,241,0.6), 0 0 160px rgba(59,130,246,0.3); }
        }
        @keyframes orbit {
          from { transform: rotate(0deg) translateX(80px) translateY(-50%); }
          to { transform: rotate(360deg) translateX(80px) translateY(-50%); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ──────────────────────────────────────────
// SEGURIDAD SECTION
// ──────────────────────────────────────────
function SecuritySection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="seguridad" className="px-6 md:px-16 py-24 border-t border-white/5" ref={ref}>
      <div className="max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          <Shield size={32} className="text-green-400/70 mx-auto mb-6" />
          <h2
            className="text-3xl md:text-4xl font-bold tracking-tight mb-4"
            style={{ letterSpacing: "-0.02em" }}
          >
            Seguridad sin compromisos.
          </h2>
          <p className="text-white/40 max-w-xl mx-auto text-base mb-12">
            Cada documento, cada sesión, cada byte — protegido con los estándares
            de seguridad más rigurosos de la industria.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "OWASP Top 10", sub: "Implementado" },
            { label: "Argon2id", sub: "Hash de contraseñas" },
            { label: "AES-256", sub: "Cifrado en reposo" },
            { label: "TLS 1.3", sub: "Cifrado en tránsito" },
            { label: "JWT RS256", sub: "Autenticación" },
            { label: "CSP Headers", sub: "XSS Protection" },
            { label: "Rate Limiting", sub: "Anti-brute force" },
            { label: "Audit Logs", sub: "Inmutables" },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="p-4 rounded-xl border border-white/5 bg-green-500/3"
            >
              <div className="text-sm font-semibold text-white/80 mb-1">{item.label}</div>
              <div className="text-xs text-white/30">{item.sub}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ──────────────────────────────────────────
// CTA FINAL
// ──────────────────────────────────────────
function CTAFinal() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  return (
    <section className="px-6 md:px-16 py-32" ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
        className="max-w-2xl mx-auto text-center"
      >
        <h2
          className="text-4xl md:text-5xl font-bold tracking-tight mb-6"
          style={{ letterSpacing: "-0.03em" }}
        >
          Tu institución merece documentos
          <span className="text-white/30"> a la altura.</span>
        </h2>
        <p className="text-white/40 mb-10">
          Únete a las instituciones que ya automatizan su gestión documental con LYRA.
        </p>
        <Link
          href="/register"
          className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-white/90 transition-all duration-300"
        >
          Crear mi espacio institucional
          <ArrowRight size={18} />
        </Link>
        <p className="mt-4 text-xs text-white/25">
          Sin tarjeta de crédito · Acceso inmediato
        </p>
      </motion.div>
    </section>
  );
}

// ──────────────────────────────────────────
// FOOTER
// ──────────────────────────────────────────
function Footer() {
  return (
    <footer className="border-t border-white/5 px-6 md:px-16 py-12">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">L</span>
          </div>
          <span className="text-sm text-white/40">El Oficio de Oficina</span>
        </div>
        <div className="flex gap-8 text-xs text-white/25">
          <a href="/privacy" className="hover:text-white/50 transition-colors">
            Privacidad
          </a>
          <a href="/terms" className="hover:text-white/50 transition-colors">
            Términos
          </a>
          <a href="/security" className="hover:text-white/50 transition-colors">
            Seguridad
          </a>
        </div>
        <p className="text-xs text-white/20">© 2026 El Oficio de Oficina</p>
      </div>
    </footer>
  );
}
