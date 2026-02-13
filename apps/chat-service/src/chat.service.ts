import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from './prisma.service';
import { RedisService } from './redis.service';
import { RabbitService } from './rabbit.service';

@Injectable()
export class ChatService {
  private routingKey = process.env.RABBITMQ_QUEUE || 'chat.message.created';

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private rabbit: RabbitService,
  ) {}

  // reads are OK from DB
  async listChats(limit = 20, cursor?: string) {
    return this.prisma.chatRoom.findMany({
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: 'desc' },
    });
  }

  async roomMessages(roomId: string, limit = 30, cursor?: string) {
    return this.prisma.message.findMany({
      where: { roomId },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { sequence: 'desc' }, // newest first
    });
  }

  // IMPORTANT: do NOT insert DB here
  async sendMessage(params: {
    roomId: string;
    senderId: string;
    content: string;
    attachmentUrl?: string;
    idempotencyKey?: string;
  }) {
    const messageId = randomUUID();
    const idempotencyKey = params.idempotencyKey || randomUUID();

    // ordering per room
    const seqKey = `room:${params.roomId}:seq`;
    const sequence = await this.redis.incr(seqKey);

    const payload = {
      messageId,
      roomId: params.roomId,
      senderId: params.senderId,
      content: params.content,
      attachmentUrl: params.attachmentUrl ?? null,
      sequence,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };

    await this.rabbit.publish(this.routingKey, payload);

    return { accepted: true, messageId, sequence };
  }
}
