// ============================================================
// HTTP EXCEPTION FILTER — Errores genéricos sin stack traces
// OWASP: No exponer información interna
// ============================================================

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import * as crypto from 'crypto';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = crypto.randomBytes(8).toString('hex');
    const isProduction = process.env.NODE_ENV === 'production';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Error interno del servidor.';
    let validationErrors: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as Record<string, any>;

        // Errores de validación de DTO
        if (Array.isArray(resp.message)) {
          if (isProduction) {
            message = 'Los datos enviados son inválidos.';
          } else {
            message = 'Error de validación.';
            validationErrors = resp.message;
          }
        } else {
          // Usar el mensaje de la excepción solo para errores controlados (< 500)
          if (status < 500) {
            message = typeof resp.message === 'string' ? resp.message : message;
          }
        }
      }
    }

    // Log del error real (con detalles completos) — solo para el servidor
    if (status >= 500) {
      this.logger.error(
        `[${requestId}] ${request.method} ${request.url} → ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else if (status >= 400) {
      this.logger.warn(
        `[${requestId}] ${request.method} ${request.url} → ${status}: ${message}`,
      );
    }

    // Respuesta sanitizada (NUNCA incluir stack trace)
    const responseBody: Record<string, any> = {
      statusCode: status,
      message,
      requestId,
      timestamp: new Date().toISOString(),
    };

    // Solo incluir errores de validación en desarrollo
    if (validationErrors && !isProduction) {
      responseBody.errors = validationErrors;
    }

    response.status(status).json(responseBody);
  }
}
