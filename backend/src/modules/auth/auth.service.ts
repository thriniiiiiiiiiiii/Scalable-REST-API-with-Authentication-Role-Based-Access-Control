import { prisma } from '../../config/prisma';
import { hashPassword, comparePassword, hashToken } from '../../utils/hash';
import { signTokenPair, verifyRefreshToken } from '../../utils/jwt';
import { Role } from '@prisma/client';

interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: Role;
  };
}

export class AuthService {
  async register(email: string, password: string): Promise<AuthResult> {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw Object.assign(new Error('Email already registered'), { statusCode: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
      },
    });

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const tokens = signTokenPair(tokenPayload);

    // Store hashed refresh token in DB
    const hashedRefreshToken = hashToken(tokens.refreshToken);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: hashedRefreshToken },
    });

    return {
      ...tokens,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
    }

    const isValidPassword = await comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
    }

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const tokens = signTokenPair(tokenPayload);

    // Rotate: store new hashed refresh token
    const hashedRefreshToken = hashToken(tokens.refreshToken);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: hashedRefreshToken },
    });

    return {
      ...tokens,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    // Verify the refresh token JWT
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw Object.assign(new Error('Invalid or expired refresh token'), { statusCode: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user || !user.refreshToken) {
      throw Object.assign(new Error('Invalid refresh token'), { statusCode: 401 });
    }

    // Compare hashed token with stored hash
    const hashedIncoming = hashToken(refreshToken);
    if (hashedIncoming !== user.refreshToken) {
      // Token reuse detected — invalidate all sessions for security
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: null },
      });
      throw Object.assign(new Error('Refresh token reuse detected. All sessions invalidated.'), { statusCode: 401 });
    }

    // Rotate: issue new pair, invalidate old
    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const newTokens = signTokenPair(tokenPayload);
    const newHashedRefreshToken = hashToken(newTokens.refreshToken);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newHashedRefreshToken },
    });

    return {
      ...newTokens,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async logout(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }

    return user;
  }
}

export const authService = new AuthService();
