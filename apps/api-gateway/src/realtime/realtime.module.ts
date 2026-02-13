import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeRedisSubscriber } from './realtime.redis.service';

@Module({
  imports: [ConfigModule],
  providers: [RealtimeRedisSubscriber, RealtimeGateway],
})
export class RealtimeModule {}
