"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

// ============================================================
// LYRA ORB — Animación dinámica del agente
// GPU accelerated, inspiración Siri Dynamic Orb
// ============================================================

type OrbState = "idle" | "thinking" | "writing" | "analyzing" | "learning";

interface LyraOrbProps {
  state?: OrbState;
  size?: number;
}

export function LyraOrb({ state = "idle", size = 80 }: LyraOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const center = size / 2;
    const radius = size / 2 - 6;

    // Configuración por estado
    const stateConfig: Record<OrbState, { speed: number; intensity: number; colors: string[] }> = {
      idle: {
        speed: 0.008,
        intensity: 0.3,
        colors: ["#4f46e5", "#7c3aed", "#2563eb", "#6d28d9"],
      },
      thinking: {
        speed: 0.025,
        intensity: 0.7,
        colors: ["#3b82f6", "#8b5cf6", "#6366f1", "#a78bfa"],
      },
      writing: {
        speed: 0.018,
        intensity: 0.5,
        colors: ["#2563eb", "#4f46e5", "#7c3aed", "#60a5fa"],
      },
      analyzing: {
        speed: 0.035,
        intensity: 0.9,
        colors: ["#6366f1", "#8b5cf6", "#ec4899", "#a78bfa"],
      },
      learning: {
        speed: 0.020,
        intensity: 0.6,
        colors: ["#10b981", "#3b82f6", "#6366f1", "#34d399"],
      },
    };

    const config = stateConfig[state];

    function drawFrame() {
      timeRef.current += config.speed;
      const t = timeRef.current;

      ctx.clearRect(0, 0, size, size);

      // Fondo base oscuro
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(17, 12, 34, 0.95)";
      ctx.fill();
      ctx.restore();

      // Capas de gradiente líquido animado
      const layers = [
        { offset: [Math.sin(t) * 0.25, Math.cos(t * 0.7) * 0.25], colorIdx: 0, alpha: 0.6 },
        { offset: [Math.cos(t * 0.8) * 0.3, Math.sin(t * 1.1) * 0.3], colorIdx: 1, alpha: 0.5 },
        { offset: [Math.sin(t * 1.3) * 0.2, Math.cos(t * 0.9) * 0.2], colorIdx: 2, alpha: 0.4 },
        { offset: [Math.cos(t * 0.6) * 0.35, Math.sin(t * 0.5) * 0.35], colorIdx: 3, alpha: 0.3 },
      ];

      for (const layer of layers) {
        const gx = center + layer.offset[0] * radius * config.intensity;
        const gy = center + layer.offset[1] * radius * config.intensity;

        const grad = ctx.createRadialGradient(
          gx, gy, 0,
          center, center, radius
        );

        const baseColor = config.colors[layer.colorIdx];
        grad.addColorStop(0, `${baseColor}${Math.round(layer.alpha * 255).toString(16).padStart(2, "0")}`);
        grad.addColorStop(0.5, `${baseColor}40`);
        grad.addColorStop(1, "transparent");

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.beginPath();
        ctx.arc(center, center, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }

      // Highlight especular superior izquierdo
      const highlightGrad = ctx.createRadialGradient(
        center * 0.7, center * 0.7, 0,
        center * 0.7, center * 0.7, radius * 0.5
      );
      highlightGrad.addColorStop(0, "rgba(255,255,255,0.18)");
      highlightGrad.addColorStop(1, "transparent");
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = highlightGrad;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();

      // Borde sutil con glow
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(139, 92, 246, ${0.3 + Math.sin(t * 2) * 0.15})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Pulso exterior cuando está "pensando"
      if (state === "thinking" || state === "analyzing") {
        const pulseRadius = radius + 4 + Math.sin(t * 3) * 4;
        ctx.save();
        ctx.beginPath();
        ctx.arc(center, center, pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 + Math.sin(t * 3) * 0.1})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(drawFrame);
    }

    drawFrame();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [state, size]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Glow externo */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)`,
          filter: "blur(12px)",
          animation: state !== "idle" ? "pulse-glow 1.5s ease-in-out infinite" : "none",
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          willChange: "transform",
        }}
        aria-label={`LYRA está ${state === "idle" ? "lista" : state === "thinking" ? "pensando" : "activa"}`}
      />
    </div>
  );
}
