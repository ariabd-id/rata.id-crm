import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import { AuthPayload, UserSafe, ValidateTokenResult } from './auth.types';

@Resolver()
export class AuthResolver {
  constructor(private auth: AuthService) {}

  @Mutation(() => UserSafe)
  async register(
    @Args('email') email: string,
    @Args('password') password: string,
  ): Promise<UserSafe> {
    return this.auth.register(email, password);
  }

  @Mutation(() => AuthPayload)
  async login(
    @Args('email') email: string,
    @Args('password') password: string,
  ): Promise<AuthPayload> {
    return this.auth.login(email, password);
  }

  @Query(() => ValidateTokenResult)
  async validateToken(
    @Args('token') token: string,
  ): Promise<ValidateTokenResult> {
    const res = await this.auth.validateToken(token);
    return { valid: res.valid, user: res.user ?? undefined };
  }

  @Query(() => [UserSafe])
  async users() {
    return this.auth.getAllUsers();
  }
}
