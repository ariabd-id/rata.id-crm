import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { RealtimeModule } from './realtime/realtime.module';

type GqlResult<T> = { data?: T; errors?: any[] };

function pickAuthHeader(ctx: any): Record<string, string> {
  const raw = ctx?.req?.headers?.authorization;
  if (!raw) return {};
  return { Authorization: String(raw) };
}

async function callRemote<TData>(
  url: string,
  query: string,
  variables: Record<string, any>,
  headers: Record<string, string>,
): Promise<TData> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ query, variables }),
  });

  const json = (await res.json()) as GqlResult<TData>;
  if (!res.ok || json.errors?.length) {
    const msg =
      json.errors?.[0]?.message ||
      `Remote GraphQL error from ${url} (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return json.data as TData;
}

const typeDefs = /* GraphQL */ `
  scalar DateTime

  type UserSafe {
    id: String!
    email: String!
  }

  type AuthPayload {
    accessToken: String!
    user: UserSafe!
  }

  type ValidateTokenResult {
    valid: Boolean!
    user: UserSafe
  }

  type ChatRoom {
    id: String!
    title: String!
    createdAt: DateTime!
  }

  type Message {
    id: String!
    roomId: String!
    senderId: String!
    content: String!
    attachmentUrl: String
    sequence: Int!
    createdAt: DateTime!
  }

  type SendMessageResult {
    accepted: Boolean!
    messageId: String!
    sequence: Int!
  }

  type Query {
    validateToken(token: String!): ValidateTokenResult!
    listChats(limit: Int, cursor: String): [ChatRoom!]!
    roomMessages(roomId: String!, limit: Int, cursor: String): [Message!]!
  }

  type Mutation {
    register(email: String!, password: String!): UserSafe!
    login(email: String!, password: String!): AuthPayload!

    createChatRoom(title: String!): ChatRoom!

    sendMessage(
      roomId: String!
      content: String!
      attachmentUrl: String
      idempotencyKey: String
    ): SendMessageResult!
  }
`;

@Module({
  imports: [
    RealtimeModule,
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      typeDefs,
      playground: true,
      context: ({ req }) => ({ req }),
      resolvers: {
        DateTime: {
          __parseValue(value: any) {
            return new Date(value);
          },
          __serialize(value: any) {
            return value instanceof Date ? value.toISOString() : value;
          },
          __parseLiteral(ast: any) {
            return ast.value;
          },
        },

        Query: {
          validateToken: async (_: any, args: any) => {
            const AUTH_URL =
              process.env.AUTH_GQL_URL || 'http://localhost:3001/graphql';
            const query = `
              query Validate($token: String!) {
                validateToken(token: $token) {
                  valid
                  user { id email }
                }
              }
            `;
            const data = await callRemote<{ validateToken: any }>(
              AUTH_URL,
              query,
              { token: args.token },
              {},
            );
            return data.validateToken;
          },

          listChats: async (_: any, args: any, ctx: any) => {
            const CHAT_URL =
              process.env.CHAT_GQL_URL || 'http://localhost:3002/graphql';
            const query = `
              query ListChats($limit: Int, $cursor: String) {
                listChats(limit: $limit, cursor: $cursor) { id title createdAt }
              }
            `;
            const data = await callRemote<{ listChats: any[] }>(
              CHAT_URL,
              query,
              { limit: args.limit ?? null, cursor: args.cursor ?? null },
              pickAuthHeader(ctx),
            );
            return data.listChats;
          },

          roomMessages: async (_: any, args: any, ctx: any) => {
            const CHAT_URL =
              process.env.CHAT_GQL_URL || 'http://localhost:3002/graphql';
            const query = `
              query RoomMessages($roomId: String!, $limit: Int, $cursor: String) {
                roomMessages(roomId: $roomId, limit: $limit, cursor: $cursor) {
                  id roomId senderId content attachmentUrl sequence createdAt
                }
              }
            `;
            const data = await callRemote<{ roomMessages: any[] }>(
              CHAT_URL,
              query,
              {
                roomId: args.roomId,
                limit: args.limit ?? null,
                cursor: args.cursor ?? null,
              },
              pickAuthHeader(ctx),
            );
            return data.roomMessages;
          },
        },

        Mutation: {
          register: async (_: any, args: any) => {
            const AUTH_URL =
              process.env.AUTH_GQL_URL || 'http://localhost:3001/graphql';
            const query = `
              mutation Register($email: String!, $password: String!) {
                register(email: $email, password: $password) { id email }
              }
            `;
            const data = await callRemote<{ register: any }>(
              AUTH_URL,
              query,
              { email: args.email, password: args.password },
              {},
            );
            return data.register;
          },

          login: async (_: any, args: any) => {
            const AUTH_URL =
              process.env.AUTH_GQL_URL || 'http://localhost:3001/graphql';
            const query = `
              mutation Login($email: String!, $password: String!) {
                login(email: $email, password: $password) {
                  accessToken
                  user { id email }
                }
              }
            `;
            const data = await callRemote<{ login: any }>(
              AUTH_URL,
              query,
              { email: args.email, password: args.password },
              {},
            );
            return data.login;
          },

          createChatRoom: async (_: any, args: any, ctx: any) => {
            const CHAT_URL =
              process.env.CHAT_GQL_URL || 'http://localhost:3002/graphql';
            const query = `
              mutation CreateChatRoom($title: String!) {
                createChatRoom(title: $title) {
                  id
                  title
                  createdAt
                }
              }
            `;
            const data = await callRemote<{ createChatRoom: any }>(
              CHAT_URL,
              query,
              { title: args.title },
              pickAuthHeader(ctx),
            );
            return data.createChatRoom;
          },

          sendMessage: async (_: any, args: any, ctx: any) => {
            const CHAT_URL =
              process.env.CHAT_GQL_URL || 'http://localhost:3002/graphql';
            const query = `
              mutation Send(
                $roomId: String!,
                $content: String!,
                $attachmentUrl: String,
                $idempotencyKey: String
              ) {
                sendMessage(
                  roomId: $roomId,
                  content: $content,
                  attachmentUrl: $attachmentUrl,
                  idempotencyKey: $idempotencyKey
                ) {
                  accepted
                  messageId
                  sequence
                }
              }
            `;
            const data = await callRemote<{ sendMessage: any }>(
              CHAT_URL,
              query,
              {
                roomId: args.roomId,
                content: args.content,
                attachmentUrl: args.attachmentUrl ?? null,
                idempotencyKey: args.idempotencyKey ?? null,
              },
              pickAuthHeader(ctx),
            );
            return data.sendMessage;
          },
        },
      },
    }),
  ],
})
export class AppModule {}
