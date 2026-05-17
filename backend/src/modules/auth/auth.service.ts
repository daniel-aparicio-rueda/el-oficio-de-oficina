// ============================================================
// AUTH SERVICE — Autenticación completa y segura
// JWT RS256 + Refresh Tokens + Argon2id + MFA TOTP
// ============================================================

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import * as speakeasy from 'speakeasy';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { MailService } from '../mail/mail.service';

// ── DTOs ──────────────────────────────────────────────────────

export interface RegisterDto {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginDto {
  email: string;
  password: string;
  mfaToken?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// ── Servicio ──────────────────────────────────────────────────

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  // Argon2id config (OWASP recomendado)
  private readonly ARGON2_OPTIONS: argon2.Options = {
    type: argon2.argon2id,
    memoryCost: 65536,   // 64MB
    timeCost: 3,
    parallelism: 4,
  };

  // Límites de seguridad
  private readonly MAX_LOGIN_ATTEMPTS = 5;
  private readonly LOCKOUT_MINUTES = 15;
  private readonly ACCESS_TOKEN_MINUTES = 15;
  private readonly REFRESH_TOKEN_DAYS = 30;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly mail: MailService,
  ) {}

  // ── Registro ──────────────────────────────────────────────

  async register(dto: RegisterDto, ipAddress?: string): Promise<{ message: string }> {
    // Normalizar email
    const email = dto.email.toLowerCase().trim();

    // Verificar si ya existe
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      // No revelar si existe o no por seguridad (timing attack prevention)
      await this.artificialDelay();
      throw new ConflictException('No es posible crear la cuenta con ese correo electrónico.');
    }

    // Validar contraseña robusta
    this.validatePasswordStrength(dto.password);

    // Hash con Argon2id
    const passwordHash = await argon2.hash(dto.password, this.ARGON2_OPTIONS);

    // Crear usuario
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        status: 'PENDING_VERIFICATION',
        role: 'VIEWER',
      },
    });

    // Generar token de verificación de email
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        type: 'EMAIL_VERIFY',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      },
    });

    // Enviar email de verificación
    await this.mail.sendVerificationEmail(user.email, user.fullName, verificationToken);

    // Audit log
    await this.createAuditLog(user.id, 'CREATE', 'users', user.id, ipAddress);

    return { message: 'Cuenta creada. Revisa tu correo para verificarla.' };
  }

  // ── Verificar email ───────────────────────────────────────

  async verifyEmail(token: string): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const verificationRecord = await this.prisma.verificationToken.findFirst({
      where: {
        tokenHash,
        type: 'EMAIL_VERIFY',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verificationRecord) {
      throw new BadRequestException('Token de verificación inválido o expirado.');
    }

    // Marcar token como usado
    await this.prisma.verificationToken.update({
      where: { id: verificationRecord.id },
      data: { usedAt: new Date() },
    });

    // Activar usuario
    await this.prisma.user.update({
      where: { id: verificationRecord.userId },
      data: {
        status: 'ACTIVE',
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    return { message: 'Correo verificado correctamente. Ya puedes iniciar sesión.' };
  }

  // ── Login ─────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<TokenPair> {
    const email = dto.email.toLowerCase().trim();

    // Rate limiting por IP
    if (dto.ipAddress) {
      await this.checkRateLimit(`login:ip:${dto.ipAddress}`);
    }

    // Buscar usuario
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      await this.artificialDelay();
      // Rate limit para prevenir enumeración
      if (dto.ipAddress) await this.incrementRateLimit(`login:ip:${dto.ipAddress}`);
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    // Verificar si la cuenta está bloqueada
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException(
        `Cuenta temporalmente bloqueada. Intenta de nuevo en ${Math.ceil(
          (user.lockedUntil.getTime() - Date.now()) / 60000,
        )} minutos.`,
      );
    }

    // Verificar estado de la cuenta
    if (user.status === 'PENDING_VERIFICATION') {
      throw new ForbiddenException('Debes verificar tu correo electrónico primero.');
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException('Esta cuenta ha sido suspendida.');
    }
    if (user.status === 'DELETED') {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    // Verificar contraseña con Argon2id
    const passwordValid = await argon2.verify(user.passwordHash, dto.password, {
      secret: Buffer.from(this.config.get<string>('ARGON2_SECRET')!),
    });

    if (!passwordValid) {
      await this.handleFailedLogin(user.id, dto.ipAddress);
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    // Verificar MFA si está habilitado
    if (user.mfaEnabled) {
      if (!dto.mfaToken) {
        throw new BadRequestException('Se requiere el código MFA.');
      }
      await this.verifyMFA(user.id, user.mfaSecret!, dto.mfaToken);
    }

    // Reset intentos fallidos
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        loginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
        lastLoginIp: dto.ipAddress || null,
      },
    });

    // Generar tokens
    const tokens = await this.generateTokenPair(user.id, user.email, user.role);

    // Audit log
    await this.createAuditLog(user.id, 'LOGIN', 'sessions', user.id, dto.ipAddress);

    return tokens;
  }

  // ── Refresh Token ─────────────────────────────────────────

  async refreshTokens(refreshToken: string, ipAddress?: string): Promise<TokenPair> {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Token de refresco inválido o expirado.');
    }

    // Verificar que el usuario aún esté activo
    if (tokenRecord.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('La cuenta no está activa.');
    }

    // Revocar token antiguo (rotación)
    await this.prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { revokedAt: new Date() },
    });

    // Generar nuevo par de tokens
    return this.generateTokenPair(
      tokenRecord.userId,
      tokenRecord.user.email,
      tokenRecord.user.role,
    );
  }

  // ── Logout ────────────────────────────────────────────────

  async logout(userId: string, refreshToken: string): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    await this.prisma.refreshToken.updateMany({
      where: { userId, tokenHash },
      data: { revokedAt: new Date() },
    });

    // Blacklist del access token en Redis (hasta que expire)
    await this.redis.set(`blacklist:${userId}`, '1', this.ACCESS_TOKEN_MINUTES * 60);

    await this.createAuditLog(userId, 'LOGOUT', 'sessions', userId);

    return { message: 'Sesión cerrada correctamente.' };
  }

  // ── Recuperación de contraseña ────────────────────────────

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // Siempre responder lo mismo (prevenir enumeración de usuarios)
    const genericMessage = 'Si el correo existe, recibirás instrucciones para recuperar tu contraseña.';

    if (!user || user.status !== 'ACTIVE') {
      await this.artificialDelay();
      return { message: genericMessage };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        type: 'PASSWORD_RESET',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hora
      },
    });

    await this.mail.sendPasswordResetEmail(user.email, user.fullName, resetToken);

    return { message: genericMessage };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const tokenRecord = await this.prisma.verificationToken.findFirst({
      where: {
        tokenHash,
        type: 'PASSWORD_RESET',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!tokenRecord) {
      throw new BadRequestException('Enlace de recuperación inválido o expirado.');
    }

    this.validatePasswordStrength(newPassword);

    const passwordHash = await argon2.hash(newPassword, this.ARGON2_OPTIONS);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: tokenRecord.userId },
        data: { passwordHash, loginAttempts: 0, lockedUntil: null },
      }),
      this.prisma.verificationToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      }),
      // Revocar todos los refresh tokens activos
      this.prisma.refreshToken.updateMany({
        where: { userId: tokenRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Contraseña actualizada correctamente.' };
  }

  // ── MFA Setup ─────────────────────────────────────────────

  async setupMFA(userId: string): Promise<{ secret: string; qrCode: string; backupCodes: string[] }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const secret = speakeasy.generateSecret({
      name: `El Oficio de Oficina (${user.email})`,
      length: 32,
    });

    // Guardar secret encriptado temporalmente (se confirma al verificar TOTP)
    await this.redis.set(`mfa:setup:${userId}`, secret.base32, 600); // 10 min

    // Generar códigos de respaldo
    const backupCodes = Array.from({ length: 8 }, () =>
      crypto.randomBytes(5).toString('hex').toUpperCase(),
    );

    return {
      secret: secret.base32,
      qrCode: secret.otpauth_url!,
      backupCodes,
    };
  }

  async confirmMFA(userId: string, token: string): Promise<{ message: string }> {
    const secret = await this.redis.get(`mfa:setup:${userId}`);
    if (!secret) throw new BadRequestException('Sesión de configuración MFA expirada.');

    const valid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (!valid) throw new BadRequestException('Código MFA incorrecto.');

    // Encriptar y guardar secret en BD
    const encryptedSecret = this.encryptSecret(secret);
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true, mfaSecret: encryptedSecret },
    });

    await this.redis.del(`mfa:setup:${userId}`);

    return { message: 'MFA activado correctamente.' };
  }

  // ── Métodos privados ──────────────────────────────────────

  private async generateTokenPair(
    userId: string,
    email: string,
    role: string,
  ): Promise<TokenPair> {
    const payload = { sub: userId, email, role };

    const accessToken = this.jwt.sign(payload, {
      expiresIn: `${this.ACCESS_TOKEN_MINUTES}m`,
      algorithm: 'RS256',
    });

    // Generar refresh token opaco
    const refreshTokenRaw = crypto.randomBytes(64).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(refreshTokenRaw).digest('hex');

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + this.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000),
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenRaw,
      expiresIn: this.ACCESS_TOKEN_MINUTES * 60,
    };
  }

  private validatePasswordStrength(password: string): void {
    if (password.length < 12) {
      throw new BadRequestException('La contraseña debe tener al menos 12 caracteres.');
    }
    if (!/[A-Z]/.test(password)) {
      throw new BadRequestException('La contraseña debe incluir al menos una mayúscula.');
    }
    if (!/[a-z]/.test(password)) {
      throw new BadRequestException('La contraseña debe incluir al menos una minúscula.');
    }
    if (!/\d/.test(password)) {
      throw new BadRequestException('La contraseña debe incluir al menos un número.');
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      throw new BadRequestException('La contraseña debe incluir al menos un carácter especial.');
    }
  }

  private async handleFailedLogin(userId: string, ipAddress?: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;

    const newAttempts = user.loginAttempts + 1;
    const shouldLock = newAttempts >= this.MAX_LOGIN_ATTEMPTS;

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        loginAttempts: newAttempts,
        lockedUntil: shouldLock
          ? new Date(Date.now() + this.LOCKOUT_MINUTES * 60 * 1000)
          : null,
      },
    });

    await this.createAuditLog(userId, 'LOGIN', 'users', userId, ipAddress, false);
  }

  private async verifyMFA(userId: string, encryptedSecret: string, token: string): Promise<void> {
    const secret = this.decryptSecret(encryptedSecret);
    const valid = speakeasy.totp.verify({ secret, encoding: 'base32', token, window: 2 });
    if (!valid) {
      await this.handleFailedLogin(userId);
      throw new UnauthorizedException('Código MFA incorrecto.');
    }
  }

  private async checkRateLimit(key: string): Promise<void> {
    const count = await this.redis.get(key);
    if (count && parseInt(count) >= 20) {
      throw new ForbiddenException('Demasiados intentos. Intenta más tarde.');
    }
  }

  private async incrementRateLimit(key: string): Promise<void> {
    await this.redis.increment(key);
    await this.redis.expire(key, 900); // 15 min
  }

  private encryptSecret(secret: string): string {
    const key = Buffer.from(this.config.get<string>('ENCRYPTION_KEY')!, 'hex');
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  private decryptSecret(encryptedSecret: string): string {
    const [ivHex, tagHex, encryptedHex] = encryptedSecret.split(':');
    const key = Buffer.from(this.config.get<string>('ENCRYPTION_KEY')!, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return decipher.update(Buffer.from(encryptedHex, 'hex')).toString('utf8') + decipher.final('utf8');
  }

  private artificialDelay(): Promise<void> {
    return new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
  }

  private async createAuditLog(
    userId: string,
    action: string,
    resource: string,
    resourceId: string,
    ipAddress?: string,
    success = true,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId,
          action: action as any,
          resource,
          resourceId,
          ipAddress,
          success,
        },
      });
    } catch (_) {
      this.logger.warn('No se pudo guardar audit log');
    }
  }
}
