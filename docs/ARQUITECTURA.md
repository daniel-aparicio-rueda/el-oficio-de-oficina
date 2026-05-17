# EL OFICIO DE OFICINA — ARQUITECTURA COMPLETA DE SISTEMA
## Versión 1.0 — Production Ready 2026

---

## 1. VISIÓN GENERAL DEL SISTEMA

```
┌─────────────────────────────────────────────────────────────────┐
│                    EL OFICIO DE OFICINA                         │
│              Plataforma SaaS Institucional con IA               │
│                        LYRA v1.0                                │
└─────────────────────────────────────────────────────────────────┘

CAPAS ARQUITECTÓNICAS:

┌────────────────────────────────────────────────────────────┐
│  CDN / Edge (Vercel Edge Network / CloudFront)              │
│  WAF + DDoS Protection + Rate Limiting Global               │
└────────────────────────────────────────────────────────────┘
                              │
┌────────────────────────────────────────────────────────────┐
│  FRONTEND — Next.js 15 (App Router)                         │
│  React 18 + TypeScript + TailwindCSS + Framer Motion        │
│  Shadcn/UI + Zustand + PWA                                  │
│  Deploy: Vercel                                             │
└────────────────────────────────────────────────────────────┘
                              │
                    REST API / WebSocket
                              │
┌────────────────────────────────────────────────────────────┐
│  API GATEWAY / LOAD BALANCER                                │
│  Nginx + SSL Termination + CORS                             │
└────────────────────────────────────────────────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                    │
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  BACKEND CORE  │  │  AI ORCHESTRAT │  │  FILE PROCESS  │
│  NestJS        │  │  LAYER         │  │  WORKERS       │
│  REST + WS     │  │  LYRA Engine   │  │  Bull Queue    │
└────────────────┘  └────────────────┘  └────────────────┘
         │                    │                    │
┌────────────────────────────────────────────────────────────┐
│  SERVICIOS DE DATOS                                         │
│  PostgreSQL (Prisma) │ Redis │ Pinecone │ S3/R2 Storage     │
└────────────────────────────────────────────────────────────┘
                              │
┌────────────────────────────────────────────────────────────┐
│  SERVICIOS EXTERNOS                                         │
│  OpenAI API │ SendGrid │ Twilio │ Stripe                   │
└────────────────────────────────────────────────────────────┘
```

---

## 2. ESTRUCTURA DE DIRECTORIOS FRONTEND

```
oficio-de-oficina/
├── frontend/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── forgot-password/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── oficios/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── nuevo/page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── lyra/page.tsx
│   │   │   ├── perfiles/page.tsx
│   │   │   ├── plantillas/page.tsx
│   │   │   ├── deadlines/page.tsx
│   │   │   └── configuracion/page.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx          ← Landing page
│   │   └── globals.css
│   ├── components/
│   │   ├── landing/
│   │   │   ├── Hero.tsx
│   │   │   ├── BentoGrid.tsx
│   │   │   ├── FlowExplainer.tsx
│   │   │   ├── SecuritySection.tsx
│   │   │   └── Footer.tsx
│   │   ├── dashboard/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── DocumentCard.tsx
│   │   │   ├── StatsGrid.tsx
│   │   │   └── DeadlineAlert.tsx
│   │   ├── lyra/
│   │   │   ├── LyraOrb.tsx
│   │   │   ├── ChatInterface.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   └── ContextPanel.tsx
│   │   ├── documents/
│   │   │   ├── DocumentEditor.tsx
│   │   │   ├── DocumentPreview.tsx
│   │   │   └── ExportMenu.tsx
│   │   └── ui/           ← Shadcn + custom
│   ├── lib/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── store/
│   │   │   ├── useAuthStore.ts
│   │   │   ├── useLyraStore.ts
│   │   │   └── useDocumentStore.ts
│   │   └── utils.ts
│   └── public/
│       ├── manifest.json
│       └── sw.js

---

## 3. ESTRUCTURA DE DIRECTORIOS BACKEND

```
backend/
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.module.ts
│   │   │   ├── strategies/
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── refresh.strategy.ts
│   │   │   └── guards/
│   │   │       └── jwt-auth.guard.ts
│   │   ├── users/
│   │   ├── institutions/
│   │   ├── documents/
│   │   ├── lyra/
│   │   │   ├── lyra.controller.ts
│   │   │   ├── lyra.service.ts
│   │   │   ├── lyra.gateway.ts    ← WebSocket
│   │   │   ├── memory/
│   │   │   │   ├── working.memory.ts
│   │   │   │   ├── episodic.memory.ts
│   │   │   │   └── semantic.memory.ts
│   │   │   └── functions/
│   │   │       └── lyra.functions.ts
│   │   ├── files/
│   │   │   ├── files.controller.ts
│   │   │   ├── files.service.ts
│   │   │   └── processors/
│   │   │       ├── pdf.processor.ts
│   │   │       ├── docx.processor.ts
│   │   │       └── image.processor.ts
│   │   ├── notifications/
│   │   └── deadlines/
│   ├── common/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   └── middleware/
│   ├── config/
│   └── main.ts
```

---

## 4. FLUJO DE USUARIO COMPLETO

```
LANDING PAGE
     │
     ▼
[Registro] → Verificación email → MFA (opcional)
     │
     ▼
ONBOARDING
  1. Nombre institución
  2. Tipo de entidad
  3. Carga documentos anteriores (opcional)
  4. LYRA aprende el estilo
     │
     ▼
DASHBOARD PRINCIPAL
  ├── Crear oficio nuevo → Chat con LYRA → Preview → Export
  ├── Responder oficio recibido → Subir PDF → LYRA analiza → Genera respuesta
  ├── Gestionar deadlines
  ├── Ver historial documental
  └── Configurar perfiles/instituciones
```

---

## 5. MODELO DE SEGURIDAD

```
CAPAS DE SEGURIDAD:

1. Perimetral:   WAF + Rate Limiting + DDoS
2. Transporte:   HTTPS/TLS 1.3 obligatorio
3. Autenticación: JWT RS256 + Refresh Tokens + Blacklist
4. Autorización: RBAC (Admin/Editor/Viewer/Guest)
5. Datos:        Encryption at rest (AES-256)
6. Aplicación:   Input validation + Sanitization + CSP
7. Archivos:     MIME check + Hash rename + Antivirus scan
8. Auditoría:    Immutable audit logs + SIEM integration
```
