import { io } from 'socket.io-client';

export const socket = io('http://localhost:3000', {
  transports: ['websocket'],
});

export const joinRoom = (id: string) =>
  socket.emit('room:join', { roomId: id });
export const onNewMessage = (cb: any) => socket.on('message:new', cb);
export const onRoomCreated = (cb: any) => socket.on('room:created', cb);
