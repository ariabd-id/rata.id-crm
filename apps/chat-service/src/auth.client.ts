import { Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class AuthClient {
  private endpoint =
    process.env.AUTH_GQL_URL || 'http://localhost:3001/graphql';

  async validateBearer(
    authHeader?: string,
  ): Promise<{ userId: string; email: string }> {
    const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) throw new UnauthorizedException('Missing token');

    const query = `
      query Validate($token: String!) {
        validateToken(token: $token) {
          valid
          user { id email }
        }
      }
    `;

    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables: { token } }),
    });

    if (!res.ok) throw new UnauthorizedException('Auth service unavailable');
    const json = await res.json();

    const valid = json?.data?.validateToken?.valid;
    const user = json?.data?.validateToken?.user;
    if (!valid || !user?.id) throw new UnauthorizedException('Invalid token');

    return { userId: user.id, email: user.email };
  }
}
