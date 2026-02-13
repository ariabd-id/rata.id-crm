export type ChatRoom = {
  id: string;
  title: string;
  createdAt?: string;
};

export type Message = {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
  sequence: number;
  createdAt: string;
};

export type LoginResult = { accessToken: string };
