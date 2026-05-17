"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Check, X, Shield } from "lucide-react";

// ============================================================
// REGISTRO — El Oficio de Oficina
// ============================================================

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
  checks: { label: string; passed: boolean }[];
}

function analyzePassword(password: string): PasswordStrength {
  const checks = [
    { label: "Mínimo 12 caracteres", passed: password.length >= 12 },
    { label: "Letra mayúscula", passed: /[A-Z]/.test(password) },
    { label: "Letra minúscula", passed: /[a-z]/.test(password) },
    { label: "Número", passed: /\d/.test(password) },
    { label: "Carácter especial (!@#$...)", passed: /[^A-Za-z0-9]/.test(password) },
  ];

  const passed = checks.filter((c) => c.passed).length;

  const strengthMap = [
    { score: 0, label: "", color: "" },
    { score: 1, label: "Muy débil", color: "#ef4444" },
    { score: 2, label: "Débil", color: "#f97316" },
    { score: 3, label: "Regular", color: "#eab308" },
    { score: 4, label: "Fuerte", color: "#22c55e" },
    { score: 5, label: "Muy fuerte", color: "#10b981" },
  ];

  const s = strengthMap[passed];
  return { ...s, checks };
}

export default function RegisterPage() {
  const [form, setForm] = useState({
    email: "",
    fullName: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const passwordStrength = analyzePassword(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (passwordStrength.score < 4) {
      setError("La contraseña no es lo suficientemente segura.");
      return;
    }

    if (!form.acceptTerms) {
      setError("Debes aceptar los términos de servicio.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          fullName: form.fullName,
          password: form.password,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "No fue posible crear la cuenta.");
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-sm"
        >
          <div className="w-16 h-16 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center mx-auto mb-6">
            <Check size={28} className="text-green-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Revisa tu correo</h2>
          <p className="text-sm text-white/45 mb-6 leading-relaxed">
            Enviamos un enlace de verificación a{" "}
            <span className="text-white/70">{form.email}</span>. Úsalo para
            activar tu cuenta.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-black text-sm font-medium hover:bg-white/90 transition-colors"
          >
            Ir al acceso
            <ArrowRight size={14} />
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-violet-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">L</span>
          </div>
          <span className="text-sm font-semibold text-white/90">El Oficio de Oficina</span>
        </div>

        <h1 className="text-2xl font-bold text-white mb-1" style={{ letterSpacing: "-0.02em" }}>
          Crear espacio institucional
        </h1>
        <p className="text-sm text-white/40 mb-7">
          Sin tarjeta de crédito · Configuración en 5 minutos.
        </p>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-5"
          >
            <X size={13} className="text-red-400 flex-shrink-0" />
            <p className="text-xs text-red-400">{error}</p>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Nombre */}
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Nombre completo</label>
            <input
              type="text"
              autoComplete="name"
              required
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              placeholder="Lic. Ana González Torres"
              className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 transition-all"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Correo institucional</label>
            <input
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="usuario@institucion.gob.mx"
              className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 transition-all"
            />
          </div>

          {/* Contraseña */}
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Contraseña</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Mínimo 12 caracteres"
                className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white/60 transition-colors"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {/* Indicador de fortaleza */}
            {form.password && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(passwordStrength.score / 5) * 100}%`,
                        backgroundColor: passwordStrength.color,
                      }}
                    />
                  </div>
                  <span
                    className="text-[10px] font-medium"
                    style={{ color: passwordStrength.color || "transparent" }}
                  >
                    {passwordStrength.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {passwordStrength.checks.map((check) => (
                    <div key={check.label} className="flex items-center gap-1.5">
                      {check.passed ? (
                        <Check size={10} className="text-green-400 flex-shrink-0" />
                      ) : (
                        <X size={10} className="text-white/20 flex-shrink-0" />
                      )}
                      <span
                        className={`text-[10px] ${
                          check.passed ? "text-white/50" : "text-white/20"
                        }`}
                      >
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Confirmar contraseña */}
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Confirmar contraseña</label>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              placeholder="Repite la contraseña"
              className={`w-full bg-white/4 border rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none transition-all ${
                form.confirmPassword && form.password !== form.confirmPassword
                  ? "border-red-500/40 focus:border-red-500/60"
                  : "border-white/8 focus:border-blue-500/50"
              }`}
            />
            {form.confirmPassword && form.password !== form.confirmPassword && (
              <p className="text-[10px] text-red-400 mt-1">Las contraseñas no coinciden.</p>
            )}
          </div>

          {/* Términos */}
          <label className="flex items-start gap-3 cursor-pointer">
            <div className="relative mt-0.5">
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm((p) => ({ ...p, acceptTerms: e.target.checked }))}
                className="sr-only"
              />
              <div
                className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                  form.acceptTerms
                    ? "bg-blue-500 border-blue-500"
                    : "border-white/20 bg-transparent"
                }`}
              >
                {form.acceptTerms && <Check size={10} className="text-white" />}
              </div>
            </div>
            <span className="text-xs text-white/35 leading-relaxed">
              Acepto los{" "}
              <Link href="/terms" className="text-white/60 hover:text-white underline">
                Términos de Servicio
              </Link>{" "}
              y la{" "}
              <Link href="/privacy" className="text-white/60 hover:text-white underline">
                Política de Privacidad
              </Link>
            </span>
          </label>

          {/* Submit */}
          <button
            type="submit"
            disabled={
              loading ||
              !form.email ||
              !form.fullName ||
              !form.password ||
              !form.acceptTerms ||
              passwordStrength.score < 4
            }
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-black text-sm font-semibold hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-1"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            ) : (
              <>
                Crear mi espacio institucional
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-white/25 mt-6">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-white/50 hover:text-white transition-colors">
            Acceder
          </Link>
        </p>

        <div className="flex items-center justify-center gap-1.5 mt-6 text-[10px] text-white/15">
          <Shield size={10} />
          Argon2id · TLS 1.3 · OWASP Top 10
        </div>
      </motion.div>
    </div>
  );
}
