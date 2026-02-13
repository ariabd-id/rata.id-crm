import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class UserSafe {
  @Field()
  id!: string;

  @Field()
  email!: string;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken!: string;

  @Field(() => UserSafe)
  user!: UserSafe;
}

@ObjectType()
export class ValidateTokenResult {
  @Field()
  valid!: boolean;

  @Field(() => UserSafe, { nullable: true })
  user?: UserSafe;
}
