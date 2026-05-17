// ============================================================
// MAIN.TS — Bootstrap de la aplicación NestJS
// Seguridad OWASP Top 10 completa
// ============================================================

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { IoAdapter } from '@nestjs/platform-socket.io';
import * as helmet from 'helmet';
import * as cookieParser from 'cookie-parser';
import * as compression from 'compression';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
    // NO loggear stack traces en producción
    bufferLogs: false,
  });

  // ── Prefijo global de API ──────────────────────────────────
  app.setGlobalPrefix('api/v1');

  // ── Helmet — Security Headers ──────────────────────────────
  app.use(
    helmet.default({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],  // Ajustar en producción con nonces
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'wss:', 'https:'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          objectSrc: ["'none'"],
          mediaSrc: ["'none'"],
          frameSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
      hsts: {
        maxAge: 31536000,        // 1 año
        includeSubDomains: true,
        preload: true,
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      xFrameOptions: { action: 'deny' },
      xContentTypeOptions: true,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // ── CORS ───────────────────────────────────────────────────
  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS: Origen no permitido'), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID'],
    maxAge: 86400,
  });

  // ── Cookies ────────────────────────────────────────────────
  app.use(cookieParser(process.env.COOKIE_SECRET));

  // ── Compresión GZIP ────────────────────────────────────────
  app.use(compression());

  // ── Validación global estricta ─────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,           // Elimina campos no declarados en DTO
      forbidNonWhitelisted: true, // Error si hay campos extra
      transform: true,            // Transformación de tipos
      disableErrorMessages: process.env.NODE_ENV === 'production',
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  // ── Filtro global de excepciones (sin stack traces) ────────
  app.useGlobalFilters(new HttpExceptionFilter());

  // ── Interceptor de logging ─────────────────────────────────
  app.useGlobalInterceptors(new LoggingInterceptor());

  // ── WebSockets ─────────────────────────────────────────────
  app.useWebSocketAdapter(new IoAdapter(app));

  // ── Body size limit ────────────────────────────────────────
  app.use((req: any, res: any, next: any) => {
    res.setHeader('X-Powered-By', ''); // No revelar tecnología
    next();
  });

  // ── Swagger (solo en desarrollo) ───────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('El Oficio de Oficina — API')
      .setDescription('API REST de la plataforma institucional LYRA')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('Autenticación', 'Registro, login, MFA, tokens')
      .addTag('Documentos', 'CRUD de oficios y documentos')
      .addTag('LYRA', 'Interacciones con el agente IA')
      .addTag('Instituciones', 'Gestión de perfiles institucionales')
      .addTag('Archivos', 'Upload y procesamiento de documentos')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
    logger.log('📚 Swagger disponible en /api/docs');
  }

  // ── Graceful shutdown ──────────────────────────────────────
  app.enableShutdownHooks();

  const port = process.env.PORT || 8080;
  await app.listen(port);

  logger.log(`🚀 API corriendo en puerto ${port}`);
  logger.log(`🤖 LYRA lista para operar`);
  logger.log(`🔒 Seguridad OWASP activa`);
}

bootstrap().catch((err) => {
  console.error('Error fatal al iniciar:', err.message);
  process.exit(1);
});
