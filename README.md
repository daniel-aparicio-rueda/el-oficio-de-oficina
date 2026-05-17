# El Oficio de Oficina

> Plataforma SaaS de redacción documental institucional impulsada por **LYRA**, agente de inteligencia artificial especializado en documentos administrativos, jurídicos y ejecutivos.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-10-red?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o-green?logo=openai)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?logo=postgresql)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

---

## ¿Qué es?

**El Oficio de Oficina** permite que usuarios institucionales generen, analicen y gestionen oficios en minutos. LYRA aprende el estilo documental de cada institución y automatiza la redacción con precisión administrativa.

### Capacidades principales

- ✍️ **Redacción automática** de oficios, circulares, memorandos, dictámenes y más
- 🧠 **Memoria organizacional** de tres capas: trabajo, episódica y semántica
- 📄 **Exportación** PDF y DOCX con membrete institucional y folio consecutivo
- 🔄 **Respuesta automática** a oficios recibidos mediante análisis de intención
- 🏛️ **Multi-institución** — múltiples perfiles desde una sola cuenta
- 🔔 **Alertas y deadlines** — detección automática de fechas límite
- 🔒 **Seguridad OWASP Top 10** completa

---

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 15, React, TypeScript, TailwindCSS, Framer Motion |
| Backend | NestJS, Node.js, TypeScript |
| Base de datos | PostgreSQL 16 + Prisma ORM |
| Caché | Redis 7 |
| IA | OpenAI GPT-4o, text-embedding-3-small |
| Vector DB | Pinecone (RAG) |
| Auth | JWT RS256, Argon2id, MFA TOTP |
| WebSockets | Socket.io |
| Exportación | PDFKit, docx |
| Contenedores | Docker + Docker Compose |

---

## Inicio rápido

```bash
# 1. Clonar
git clone https://github.com/daniel-aparicio-rueda/el-oficio-de-oficina.git
cd el-oficio-de-oficina

# 2. Variables de entorno
cp .env.example .env
# Editar .env con tus claves (ver docs/GUIA_DESPLIEGUE.md)

# 3. Levantar con Docker
docker compose up -d --build

# 4. Migraciones
cd backend && npx prisma migrate deploy

# 5. Abrir
# Frontend: http://localhost:3000
# API:      http://localhost:8080/api/v1
# Docs API: http://localhost:8080/api/docs
```

---

## Estructura del proyecto

```
el-oficio-de-oficina/
├── frontend/                 # Next.js 15
│   ├── app/
│   │   ├── page.tsx          # Landing page
│   │   ├── login/            # Autenticación
│   │   ├── register/         # Registro
│   │   └── (dashboard)/      # App protegida
│   │       ├── dashboard/    # Dashboard principal
│   │       ├── oficios/      # Lista y creación
│   │       ├── lyra/         # Chat con LYRA
│   │       └── perfiles/     # Multi-institución
│   └── components/lyra/
│       └── LyraOrb.tsx       # Orb animado GPU
│
├── backend/                  # NestJS
│   └── src/modules/
│       ├── auth/             # JWT + Argon2id + MFA
│       ├── documents/        # CRUD + consecutivos
│       ├── lyra/             # IA + WebSocket + RAG
│       ├── files/            # Upload seguro + OCR
│       └── export/           # PDF + DOCX
│
├── database/
│   └── schema.prisma         # 14 modelos
│
├── docs/
│   ├── ARQUITECTURA.md
│   └── GUIA_DESPLIEGUE.md
│
├── docker-compose.yml
└── .env.example
```

---

## Documentación

- [Arquitectura del sistema](docs/ARQUITECTURA.md)
- [Guía de despliegue](docs/GUIA_DESPLIEGUE.md)

---

## Seguridad

- Argon2id para hashing de contraseñas
- JWT RS256 con rotación de refresh tokens
- MFA TOTP opcional
- CSP Headers, HSTS, X-Frame-Options
- Rate limiting por IP
- Validación MIME + magic bytes en uploads
- Audit logs inmutables
- Sin stack traces en producción

---

## Licencia

MIT © 2026 El Oficio de Oficina
