import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private redis: Redis;

  constructor() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.redis = new Redis(url);
  }

  async incr(key: string): Promise<number> {
    return this.redis.incr(key);
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
