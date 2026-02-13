import { Resolver, Mutation, Args } from '@nestjs/graphql';
import { RoomsService } from './rooms.service';
import { ChatRoom } from './chatroom.type';

@Resolver()
export class RoomsResolver {
  constructor(private rooms: RoomsService) {}

  @Mutation(() => ChatRoom)
  async createChatRoom(@Args('title') title: string) {
    return this.rooms.createChatRoom(title);
  }
}
