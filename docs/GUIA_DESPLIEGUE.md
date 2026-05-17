# EL OFICIO DE OFICINA — GUÍA DE DESPLIEGUE COMPLETA
## Versión 1.0 · Producción Ready · Mayo 2026

---

## PREREQUISITOS

```bash
Node.js >= 20.x
PostgreSQL >= 16
Redis >= 7
Docker + Docker Compose v2
OpenAI API Key (GPT-4o)
Pinecone Account (free tier suficiente para iniciar)
SendGrid Account
```

---

## 1. CLONAR Y CONFIGURAR

```bash
# Clonar repositorio
git clone https://github.com/tu-org/oficio-de-oficina.git
cd oficio-de-oficina

# Copiar variables de entorno
cp .env.example .env

# Editar .env con tus valores reales
nano .env
```

---

## 2. GENERAR CLAVES JWT (RS256)

```bash
# Generar par de claves RSA 2048
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem

# Ver la clave privada (copiar al .env como JWT_PRIVATE_KEY)
cat private.pem

# Ver la clave pública (copiar al .env como JWT_PUBLIC_KEY)
cat public.pem

# Eliminar archivos locales después de copiar
rm private.pem public.pem
```

---

## 3. GENERAR SECRETOS SEGUROS

```bash
# COOKIE_SECRET (128 chars hex)
openssl rand -hex 64

# ENCRYPTION_KEY (exactamente 64 chars hex = 32 bytes AES-256)
openssl rand -hex 32

# ARGON2_SECRET
openssl rand -base64 32

# POSTGRES_PASSWORD
openssl rand -base64 32

# REDIS_PASSWORD
openssl rand -base64 32
```

---

## 4. INICIALIZAR BASE DE DATOS

```bash
cd backend

# Instalar dependencias
npm install

# Generar cliente Prisma
npx prisma generate

# Ejecutar migraciones
npx prisma migrate deploy

# Seed inicial (plantillas del sistema)
npx prisma db seed
```

---

## 5. CONFIGURAR PINECONE

```bash
# 1. Crear cuenta en pinecone.io
# 2. Crear índice:
#    - Nombre: oficio-de-oficina
#    - Dimensiones: 1536 (text-embedding-3-small)
#    - Métrica: cosine
#    - Cloud: AWS us-east-1
# 3. Copiar API Key al .env
```

---

## 6. DESPLIEGUE CON DOCKER

```bash
# Desarrollo completo
docker compose --profile development up -d

# Producción
docker compose up -d --build

# Ver logs
docker compose logs -f backend
docker compose logs -f frontend

# Reiniciar servicio específico
docker compose restart backend
```

---

## 7. DESPLIEGUE EN VERCEL (FRONTEND)

```bash
cd frontend

# Instalar Vercel CLI
npm i -g vercel

# Login
vercel login

# Desplegar
vercel --prod

# Variables de entorno en Vercel Dashboard:
# NEXT_PUBLIC_API_URL=https://api.tudominio.com
# NEXT_PUBLIC_WS_URL=wss://api.tudominio.com
```

---

## 8. NGINX SSL (PRODUCCIÓN)

```nginx
# /etc/nginx/sites-available/oficio-de-oficina
server {
    listen 443 ssl http2;
    server_name eloficiodeoficina.com www.eloficiodeoficina.com;

    # SSL (Certbot / Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/eloficiodeoficina.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eloficiodeoficina.com/privkey.pem;
    ssl_protocols TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:10m;
    ssl_stapling on;
    ssl_stapling_verify on;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API Backend
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 30M;
    }

    # WebSocket (LYRA)
    location /socket.io/ {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }

    # Redirect HTTP → HTTPS
    listen 80;
    if ($scheme != "https") {
        return 301 https://$host$request_uri;
    }
}
```

---

## 9. CERTIFICADO SSL CON CERTBOT

```bash
apt install certbot python3-certbot-nginx

certbot --nginx -d eloficiodeoficina.com -d www.eloficiodeoficina.com

# Auto-renovación
echo "0 12 * * * /usr/bin/certbot renew --quiet" | crontab -
```

---

## 10. VERIFICAR DESPLIEGUE

```bash
# Health check API
curl https://api.eloficiodeoficina.com/api/v1/health

# Verificar headers de seguridad
curl -I https://eloficiodeoficina.com

# Test de autenticación
curl -X POST https://api.eloficiodeoficina.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"TestPassword123!"}'
```

---

## ESTRUCTURA FINAL DE ARCHIVOS

```
oficio-de-oficina/
├── frontend/                 ← Next.js 15 (Vercel)
│   ├── app/
│   │   ├── page.tsx          ← Landing page
│   │   ├── layout.tsx        ← Root layout + SEO
│   │   ├── globals.css       ← Design system
│   │   ├── login/            ← Auth pages
│   │   ├── register/
│   │   └── (dashboard)/      ← App protegida
│   │       ├── layout.tsx    ← Sidebar + nav
│   │       ├── dashboard/    ← Dashboard principal
│   │       ├── oficios/      ← Lista + nuevo
│   │       ├── lyra/         ← Chat con LYRA
│   │       └── perfiles/     ← Instituciones
│   └── components/
│       └── lyra/LyraOrb.tsx  ← Orb animado GPU
│
├── backend/                  ← NestJS (Docker/VPS)
│   └── src/
│       ├── main.ts           ← Bootstrap + seguridad
│       ├── modules/
│       │   ├── auth/         ← JWT + Argon2id + MFA
│       │   ├── documents/    ← CRUD + consecutivos
│       │   ├── lyra/         ← IA + WebSocket + RAG
│       │   ├── files/        ← Upload seguro + OCR
│       │   └── export/       ← PDF + DOCX
│       └── common/
│           └── filters/      ← Error handling seguro
│
├── database/
│   └── schema.prisma         ← 14 modelos completos
│
├── docs/
│   ├── ARQUITECTURA.md       ← Diagrama completo
│   └── GUIA_DESPLIEGUE.md    ← Este archivo
│
├── docker-compose.yml        ← Stack completo
└── .env.example              ← Variables documentadas
```

---

## CHECKLIST DE SEGURIDAD PRE-PRODUCCIÓN

- [ ] Todas las variables de entorno configuradas con valores fuertes
- [ ] JWT con claves RSA reales (no defaults)
- [ ] HTTPS habilitado con TLS 1.3
- [ ] Rate limiting configurado en Nginx + NestJS
- [ ] CORS restringido solo a dominios propios
- [ ] Cookies HttpOnly + Secure + SameSite=Strict
- [ ] Headers de seguridad verificados (securityheaders.com)
- [ ] Logs de auditoría funcionando
- [ ] Backups automáticos de PostgreSQL
- [ ] MFA habilitado para cuentas de administrador
- [ ] Escaneo de uploads configurado (ClamAV o servicio externo)
- [ ] Pinecone con índice dedicado por ambiente (dev/prod)
- [ ] SendGrid con dominio verificado y DKIM/SPF
- [ ] Monitoreo activo (Sentry o equivalente)
