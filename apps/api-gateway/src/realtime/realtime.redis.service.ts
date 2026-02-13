import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';
import { REDIS_PUBSUB_CHANNEL } from './realtime.constants';

@Injectable()
export class RealtimeRedisSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RealtimeRedisSubscriber.name);

  private sub?: Redis;
  private pub?: Redis;

  private handlers: Array<(payloadRaw: string) => void> = [];
  private listenerAttached = false;

  constructor(private readonly config: ConfigService) {}

  getPublisher(): Redis | undefined {
    return this.pub;
  }

  private attachListenerOnce() {
    if (this.listenerAttached) return;
    if (!this.sub) return;

    this.listenerAttached = true;

    this.sub.on('message', (channel, message) => {
      if (channel !== REDIS_PUBSUB_CHANNEL) return;
      for (const h of this.handlers) {
        try {
          h(message);
        } catch (e) {
          // jangan sampai 1 handler crash ngerusak yang lain
        }
      }
    });

    this.logger.log(
      `Redis listener attached for channel: ${REDIS_PUBSUB_CHANNEL}`,
    );
  }

  async onModuleInit() {
    const redisUrl =
      this.config.get<string>('REDIS_URL') ||
      this.config.get<string>('REDIS_HOST') ||
      'redis://localhost:6379';

    const normalized = redisUrl.startsWith('redis://')
      ? redisUrl
      : `redis://${redisUrl}`;

    this.sub = new Redis(normalized);
    this.pub = new Redis(normalized);

    await this.sub.subscribe(REDIS_PUBSUB_CHANNEL);
    this.logger.log(`Subscribed Redis channel: ${REDIS_PUBSUB_CHANNEL}`);

    // attach listener setelah sub siap
    this.attachListenerOnce();
  }

  async onModuleDestroy() {
    try {
      await this.sub?.quit();
      await this.pub?.quit();
    } catch (_) {
      // ignore
    }
  }

  /**
   * Register handler aman walau dipanggil sebelum onModuleInit selesai.
   */
  onMessage(handler: (payloadRaw: string) => void) {
    this.handlers.push(handler);
    // kalau sub sudah siap, langsung attach listener
    this.attachListenerOnce();
  }
}
