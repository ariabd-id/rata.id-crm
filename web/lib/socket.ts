import { io, Socket } from "socket.io-client";
import { WS_URL } from "./env";

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(WS_URL, { transports: ["websocket"] });
  }
  return socket;
}

export function joinRoom(roomId: string) {
  const s = getSocket();
  s.emit("room:join", { roomId });
}

export function leaveRoom(roomId: string) {
  const s = getSocket();
  s.emit("room:leave", { roomId });
}

export function onMessageNew(cb: (evt: any) => void) {
  const s = getSocket();
  s.off("message:new");
  s.on("message:new", cb);
}
