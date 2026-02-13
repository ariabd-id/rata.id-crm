import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';

import { PrismaService } from './prisma.service';
import { RedisService } from './redis.service';
import { RabbitService } from './rabbit.service';

import { ChatResolver } from './chat.resolver';
import { ChatService } from './chat.service';
import { AuthClient } from './auth.client';
import { RoomsResolver } from './rooms/rooms.resolver';
import { RoomsService } from './rooms/rooms.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'apps/chat-service/schema.gql'),
      playground: true,
      context: ({ req }) => ({ req }),
    }),
  ],
  providers: [
    PrismaService,
    RedisService,
    RabbitService,
    AuthClient,
    ChatService,
    ChatResolver,
    RoomsService,
    RoomsResolver,
  ],
})
export class AppModule {}
