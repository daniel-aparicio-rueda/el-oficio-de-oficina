"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Shield, AlertCircle } from "lucide-react";

// ============================================================
// LOGIN PAGE — El Oficio de Oficina
// ============================================================

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "", mfaToken: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showMFA, setShowMFA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          ...(form.mfaToken && { mfaToken: form.mfaToken }),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        if (data.message?.includes("MFA")) {
          setShowMFA(true);
          setLoading(false);
          return;
        }
        setError(data.message || "Credenciales incorrectas.");
        setLoading(false);
        return;
      }

      const { accessToken } = await res.json();
      // Guardar access token en memoria (no localStorage por seguridad)
      sessionStorage.setItem("access_token", accessToken);
      window.location.href = "/dashboard";
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex">
      {/* Panel izquierdo — decorativo */}
      <div className="hidden lg:flex flex-col w-1/2 p-12 relative overflow-hidden">
        {/* Fondo */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 30% 50%, rgba(59,130,246,0.12) 0%, rgba(139,92,246,0.08) 40%, transparent 70%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3 mb-auto">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center">
            <span className="text-sm font-bold text-white">L</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-white/90">El Oficio de Oficina</div>
            <div className="text-[10px] text-white/30">Powered by LYRA</div>
          </div>
        </div>

        {/* Quote */}
        <div className="relative z-10">
          <blockquote className="text-3xl font-bold text-white/15 leading-tight mb-6" style={{ letterSpacing: "-0.02em" }}>
            "La precisión documental no es un detalle. Es la institución."
          </blockquote>
          <div className="flex items-center gap-4">
            {[
              { num: "47+", label: "oficios/mes promedio" },
              { num: "94%", label: "precisión documental" },
              { num: "3 min", label: "por oficio generado" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-lg font-bold text-white/30">{stat.num}</div>
                <div className="text-[10px] text-white/20">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm"
        >
          {/* Logo móvil */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center">
              <span className="text-xs font-bold text-white">L</span>
            </div>
            <span className="text-sm font-semibold text-white/90">El Oficio de Oficina</span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1" style={{ letterSpacing: "-0.02em" }}>
            Acceder
          </h1>
          <p className="text-sm text-white/40 mb-8">
            Ingresa a tu espacio institucional.
          </p>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-5"
            >
              <AlertCircle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-400">{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <label className="block text-xs text-white/40 mb-1.5">
                Correo institucional
              </label>
              <input
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="usuario@institucion.gob.mx"
                className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 focus:bg-white/6 transition-all"
              />
            </div>

            {/* Contraseña */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-white/40">Contraseña</label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-white/25 hover:text-white/50 transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••••••"
                  className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 focus:bg-white/6 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white/60 transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* MFA (aparece si se requiere) */}
            {showMFA && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
              >
                <label className="block text-xs text-white/40 mb-1.5">
                  Código de verificación (MFA)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={form.mfaToken}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      mfaToken: e.target.value.replace(/\D/g, "").substring(0, 6),
                    }))
                  }
                  placeholder="000000"
                  className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 tracking-widest text-center font-mono transition-all"
                />
                <p className="text-[10px] text-white/25 mt-1.5">
                  Ingresa el código de tu app de autenticación.
                </p>
              </motion.div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !form.email || !form.password}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-black text-sm font-semibold hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>
                  Ingresar
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-white/6" />
            <span className="text-xs text-white/20">o</span>
            <div className="flex-1 h-px bg-white/6" />
          </div>

          {/* Register link */}
          <p className="text-center text-xs text-white/30">
            ¿Sin cuenta aún?{" "}
            <Link href="/register" className="text-white/60 hover:text-white transition-colors">
              Crear espacio institucional
            </Link>
          </p>

          {/* Seguridad */}
          <div className="flex items-center justify-center gap-1.5 mt-8 text-[10px] text-white/15">
            <Shield size={11} />
            Conexión cifrada TLS 1.3 · Argon2id · JWT RS256
          </div>
        </motion.div>
      </div>
    </div>
  );
}
