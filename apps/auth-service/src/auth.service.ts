/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  private normEmail(v?: string) {
    return (v ?? '').trim().toLowerCase();
  }

  private normPass(v?: string) {
    return (v ?? '').trim();
  }

  async register(email: string, password: string) {
    const emailNorm = this.normEmail(email);
    const passNorm = this.normPass(password);
    if (!emailNorm || !passNorm) {
      throw new BadRequestException('Email dan password wajib diisi');
    }

    const passwordHash = await bcrypt.hash(passNorm, 10);
    try {
      const user = await this.prisma.user.create({
        data: { email: emailNorm, passwordHash },
      });
      return user;
    } catch (e: any) {
      // Prisma unique constraint (email sudah ada)
      if (e?.code === 'P2002') {
        throw new ConflictException('Email sudah terdaftar');
      }
      throw e;
    }
  }

  async login(email: string, password: string) {
    const emailNorm = this.normEmail(email);
    const passNorm = this.normPass(password);
    if (!emailNorm || !passNorm) {
      throw new BadRequestException('Email dan password wajib diisi');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: emailNorm },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(passNorm, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
    });
    return { accessToken, user };
  }

  async validateToken(token: string) {
    try {
      const payload = await this.jwt.verifyAsync(token);
      const user = await this.prisma.user.findUnique({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        where: { id: payload.sub },
      });
      if (!user) return { valid: false, user: null };
      return { valid: true, user };
    } catch {
      return { valid: false, user: null };
    }
  }

  async getAllUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
