import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  async createChatRoom(title: string) {
    return this.prisma.chatRoom.create({
      data: { title },
    });
  }

  async listChats(limit: number) {
    return this.prisma.chatRoom.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
