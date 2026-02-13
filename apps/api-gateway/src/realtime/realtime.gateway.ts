import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import type { Server, Socket } from 'socket.io';
import {
  WS_EVENT_JOIN_ROOM,
  WS_EVENT_LEAVE_ROOM,
  WS_EVENT_MESSAGE_NEW,
  REDIS_PUBSUB_CHANNEL,
} from './realtime.constants';
import { RealtimeRedisSubscriber } from './realtime.redis.service';
import type { MessageCreatedEvent } from './realtime.types';

@WebSocketGateway({
  cors: { origin: '*', credentials: false },
  transports: ['websocket'],
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(private readonly redisSub: RealtimeRedisSubscriber) {}

  afterInit() {
    // Subscribe Redis -> broadcast WS
    this.redisSub.onMessage((raw) => {
      try {
        const obj = JSON.parse(raw);

        // room:created event (has id + title, no message)
        if (obj?.id && obj?.title && !obj?.message) {
          this.server.emit('room:created', obj);
          this.logger.log(`Broadcast room:created id=${obj.id}`);
          return;
        }

        const evt = obj as MessageCreatedEvent;
        if (!evt?.roomId || !evt?.message) return;

        // emit ke roomId (socket.io room)
        this.server.to(evt.roomId).emit(WS_EVENT_MESSAGE_NEW, evt);

        this.logger.log(
          `Broadcast ${WS_EVENT_MESSAGE_NEW} room=${evt.roomId} seq=${evt.message.sequence} msgId=${evt.message.id}`,
        );
      } catch (e) {
        this.logger.warn(
          `Invalid redis payload on ${REDIS_PUBSUB_CHANNEL}: ${(e as Error).message}`,
        );
      }
    });
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(WS_EVENT_JOIN_ROOM)
  onJoinRoom(
    @MessageBody() body: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = body?.roomId;
    if (!roomId) return { ok: false };
    client.join(roomId);
    this.logger.log(`Client ${client.id} join room ${roomId}`);
    return { ok: true };
  }

  @SubscribeMessage(WS_EVENT_LEAVE_ROOM)
  onLeaveRoom(
    @MessageBody() body: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = body?.roomId;
    if (!roomId) return { ok: false };
    client.leave(roomId);
    this.logger.log(`Client ${client.id} leave room ${roomId}`);
    return { ok: true };
  }
}
