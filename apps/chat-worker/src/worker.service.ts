import { Injectable, OnModuleInit } from '@nestjs/common';
import amqp from 'amqplib';
import Redis from 'ioredis';
import { PrismaService } from './prisma.service';

type MsgPayload = {
  messageId: string;
  roomId: string;
  senderId: string;
  content: string;
  attachmentUrl?: string | null;
  sequence: number;
  idempotencyKey: string;
  createdAt: string;
};

@Injectable()
export class WorkerService implements OnModuleInit {
  private url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
  private queue = process.env.RABBITMQ_QUEUE || 'chat.message.created';
  private readonly redis: Redis;

  constructor(private prisma: PrismaService) {
    const redisUrl =
      process.env.REDIS_URL ||
      process.env.REDIS_HOST ||
      'redis://localhost:6379';
    const normalized = redisUrl.startsWith('redis://')
      ? redisUrl
      : `redis://${redisUrl}`;
    this.redis = new Redis(normalized);
  }

  async onModuleInit() {
    const conn: any = await amqp.connect(this.url);
    const ch: any = await conn.createChannel();

    // IMPORTANT:
    // Do NOT assertQueue here with different DLX args (can cause PRECONDITION_FAILED).
    // chat-service is responsible for declaring queue + DLX/DLQ.
    await ch.prefetch(20);

    console.log(`chat-worker consuming queue: ${this.queue}`);

    await ch.consume(
      this.queue,
      async (msg: any) => {
        if (!msg) return;

        let payload: MsgPayload;
        try {
          payload = JSON.parse(msg.content.toString('utf8')) as MsgPayload;
        } catch (e) {
          console.error('Invalid JSON payload -> DLQ');
          ch.nack(msg, false, false); // no requeue => DLQ
          return;
        }

        try {
          // Ensure room exists (optional): create if missing
          await this.prisma.chatRoom.upsert({
            where: { id: payload.roomId },
            update: {},
            create: {
              id: payload.roomId,
              title: 'Room ' + payload.roomId.slice(0, 6),
            },
          });

          // Insert message (idempotencyKey unique)
          await this.prisma.message.create({
            data: {
              id: payload.messageId,
              roomId: payload.roomId,
              senderId: payload.senderId,
              content: payload.content,
              attachmentUrl: payload.attachmentUrl ?? null,
              sequence: payload.sequence,
              idempotencyKey: payload.idempotencyKey,
              createdAt: new Date(payload.createdAt),
            },
          });

          // REALTIME: publish event to Redis -> Gateway will broadcast WebSocket
          try {
            const evt = {
              roomId: payload.roomId,
              message: {
                id: payload.messageId,
                roomId: payload.roomId,
                senderId: payload.senderId,
                content: payload.content,
                attachmentUrl: payload.attachmentUrl ?? null,
                sequence: payload.sequence,
                idempotencyKey: payload.idempotencyKey ?? null,
                createdAt: payload.createdAt,
              },
            };
            await this.redis.publish(
              'chat:message:created',
              JSON.stringify(evt),
            );
          } catch (e) {
            // publish failure should not break persistence
            console.error('Redis publish error', e);
          }

          ch.ack(msg);
        } catch (e: any) {
          const prismaCode = e?.code;

          // Duplicate => idempotent OK
          if (prismaCode === 'P2002') {
            ch.ack(msg);
            return;
          }

          console.error('Worker insert failed -> DLQ', e?.message || e);
          ch.nack(msg, false, false); // no requeue => DLQ
        }
      },
      { noAck: false },
    );
  }
}
