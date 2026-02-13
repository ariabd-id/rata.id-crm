export type MessageCreatedEvent = {
  roomId: string;
  message: {
    id: string;
    roomId: string;
    senderId: string;
    content: string;
    attachmentUrl?: string | null;
    sequence: number;
    createdAt: string; // ISO
    idempotencyKey?: string | null;
  };
};
