export const GQL_REGISTER = `
mutation Register($email: String!, $password: String!) {
  register(email: $email, password: $password) {
    id
    email
  }
}
`;

export const GQL_LOGIN = `
mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    accessToken
  }
}
`;

export const GQL_LIST_CHATS = `
query ListChats($limit: Int, $cursor: String) {
  listChats(limit: $limit, cursor: $cursor) {
    id
    title
    createdAt
  }
}
`;

export const GQL_ROOM_MESSAGES = `
query RoomMessages($roomId: String!, $limit: Int, $cursor: String) {
  roomMessages(roomId: $roomId, limit: $limit, cursor: $cursor) {
    id
    roomId
    senderId
    content
    sequence
    createdAt
  }
}
`;

export const GQL_SEND_MESSAGE = `
mutation SendMessage($roomId: String!, $content: String!, $attachmentUrl: String, $idempotencyKey: String) {
  sendMessage(roomId: $roomId, content: $content, attachmentUrl: $attachmentUrl, idempotencyKey: $idempotencyKey) {
    accepted
    messageId
    sequence
  }
}
`;

export const GQL_CREATE_ROOM = `
mutation CreateRoom($title: String!) {
  createRoom(title: $title) {
    id
    title
    createdAt
  }
}
`;

export const GQL_USERS = `
query Users {
  users {
    id
    email
    createdAt
  }
}
`;
