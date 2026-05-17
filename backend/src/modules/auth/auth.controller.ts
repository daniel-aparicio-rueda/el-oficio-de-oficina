// ============================================================
// AUTH CONTROLLER — Endpoints de autenticación
// Seguridad: Rate limiting, CSRF, validación estricta
// ============================================================

import {
  Controller,
  Post,
  Body,
  Get,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

// ── DTOs con validación estricta ──────────────────────────────

export class RegisterDto {
  @IsEmail({}, { message: 'Correo electrónico inválido.' })
  @MaxLength(254)
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(12, { message: 'La contraseña debe tener al menos 12 caracteres.' })
  @MaxLength(128)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Transform(({ value }) => value?.trim())
  fullName: string;
}

export class LoginDto {
  @IsEmail()
  @MaxLength(254)
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'El código MFA debe ser de 6 dígitos.' })
  mfaToken?: string;
}

export class RefreshDto {
  @IsString()
  @MinLength(1)
  refreshToken: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  @MaxLength(254)
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(64)
  @MaxLength(64)
  token: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  newPassword: string;
}

export class VerifyEmailDto {
  @IsString()
  @MinLength(64)
  @MaxLength(64)
  token: string;
}

export class ConfirmMFADto {
  @IsString()
  @Matches(/^\d{6}$/)
  token: string;
}

// ── Controlador ───────────────────────────────────────────────

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ── Registro ────────────────────────────────────────────────

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 3600000 } }) // 5/hora por IP
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar nueva cuenta' })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.authService.register(dto, req.ip);
  }

  // ── Verificar email ─────────────────────────────────────────

  @Post('verify-email')
  @Throttle({ default: { limit: 10, ttl: 3600000 } })
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  // ── Login ───────────────────────────────────────────────────

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 900000 } }) // 10/15min por IP
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.login({
      ...dto,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Refresh token en cookie HttpOnly + Secure + SameSite=Strict
    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 días
      path: '/auth/refresh',
    });

    return {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
      tokenType: 'Bearer',
    };
  }

  // ── Refresh ─────────────────────────────────────────────────

  @Post('refresh')
  @Throttle({ default: { limit: 30, ttl: 3600000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken =
      req.cookies?.['refresh_token'] ||
      (req.body as RefreshDto)?.refreshToken;

    if (!refreshToken) {
      throw { statusCode: 401, message: 'Token de refresco no proporcionado.' };
    }

    const tokens = await this.authService.refreshTokens(refreshToken, req.ip);

    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/auth/refresh',
    });

    return {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
      tokenType: 'Bearer',
    };
  }

  // ── Logout ──────────────────────────────────────────────────

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request & { user: { sub: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.['refresh_token'] || '';

    res.clearCookie('refresh_token', { path: '/auth/refresh' });

    return this.authService.logout(req.user.sub, refreshToken);
  }

  // ── Recuperación de contraseña ───────────────────────────────

  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 3600000 } }) // 3/hora
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 3600000 } })
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  // ── MFA ──────────────────────────────────────────────────────

  @Get('mfa/setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async setupMFA(@Req() req: Request & { user: { sub: string } }) {
    return this.authService.setupMFA(req.user.sub);
  }

  @Post('mfa/confirm')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async confirmMFA(
    @Req() req: Request & { user: { sub: string } },
    @Body() dto: ConfirmMFADto,
  ) {
    return this.authService.confirmMFA(req.user.sub, dto.token);
  }

  // ── Perfil actual ────────────────────────────────────────────

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getMe(@Req() req: Request & { user: { sub: string } }) {
    return { userId: req.user.sub };
  }
}
