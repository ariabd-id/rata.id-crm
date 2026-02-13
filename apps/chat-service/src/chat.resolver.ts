import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ChatService } from './chat.service';
import { AuthClient } from './auth.client';
import { ChatRoomGQL, MessageGQL, SendMessageResult } from './chat.types';

@Resolver()
export class ChatResolver {
  constructor(
    private chat: ChatService,
    private auth: AuthClient,
  ) {}

  @Query(() => [ChatRoomGQL])
  async listChats(
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
    @Args('cursor', { type: () => String, nullable: true })
    cursor: string | null,
    @Context() ctx?: any,
  ) {
    const authHeader = ctx?.req?.headers?.authorization;
    await this.auth.validateBearer(authHeader);
    return this.chat.listChats(limit ?? 20, cursor ?? undefined);
  }

  @Query(() => [MessageGQL])
  async roomMessages(
    @Args('roomId', { type: () => String }) roomId: string,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
    @Args('cursor', { type: () => String, nullable: true })
    cursor: string | null,
    @Context() ctx?: any,
  ) {
    const authHeader = ctx?.req?.headers?.authorization;
    await this.auth.validateBearer(authHeader);
    return this.chat.roomMessages(roomId, limit ?? 30, cursor ?? undefined);
  }

  @Mutation(() => SendMessageResult)
  async sendMessage(
    @Args('roomId', { type: () => String }) roomId: string,
    @Args('content', { type: () => String }) content: string,
    @Args('attachmentUrl', { type: () => String, nullable: true })
    attachmentUrl: string | null,
    @Args('idempotencyKey', { type: () => String, nullable: true })
    idempotencyKey: string | null,
    @Context() ctx?: any,
  ) {
    const authHeader = ctx?.req?.headers?.authorization;
    const user = await this.auth.validateBearer(authHeader);

    return this.chat.sendMessage({
      roomId,
      senderId: user.userId,
      content,
      attachmentUrl: attachmentUrl ?? undefined,
      idempotencyKey: idempotencyKey ?? undefined,
    });
  }
}
