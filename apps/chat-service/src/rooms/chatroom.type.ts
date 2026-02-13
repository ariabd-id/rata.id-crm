import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class ChatRoom {
  @Field()
  id: string;

  @Field()
  title: string;

  @Field()
  createdAt: Date;
}
