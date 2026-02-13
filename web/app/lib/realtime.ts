import { io, type Socket } from 'socket.io-client';

export const WS_EVENT_JOIN_ROOM = 'room:join';
export const WS_EVENT_LEAVE_ROOM = 'room:leave';
export const WS_EVENT_MESSAGE_NEW = 'message:new';

export function createSocket(token?: string | null): Socket {
  const url = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';
  // Jika kamu mau auth di websocket, bisa kirim token di auth/header (opsional)
  return io(url, {
    transports: ['websocket'],
    autoConnect: true,
    reconnection: true,
    auth: token ? { token } : undefined,
  });
}
