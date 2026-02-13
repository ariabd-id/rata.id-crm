import { Field, ObjectType, Int } from '@nestjs/graphql';

@ObjectType()
export class ChatRoomGQL {
  @Field()
  id!: string;

  @Field()
  title!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class MessageGQL {
  @Field()
  id!: string;

  @Field()
  roomId!: string;

  @Field()
  senderId!: string;

  @Field()
  content!: string;

  @Field({ nullable: true })
  attachmentUrl?: string;

  @Field(() => Int)
  sequence!: number;

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class SendMessageResult {
  @Field()
  accepted!: boolean;

  @Field()
  messageId!: string;

  @Field(() => Int)
  sequence!: number;
}
