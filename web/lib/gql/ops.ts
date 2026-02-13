import { gql } from '@apollo/client';

export const GQL_REGISTER = gql`
  mutation Register($email: String!, $password: String!) {
    register(email: $email, password: $password) {
      id
      email
    }
  }
`;

export const GQL_LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      accessToken
      user {
        id
        email
      }
    }
  }
`;

export const GQL_LIST_CHATS = gql`
  query ListChats($limit: Int, $cursor: String) {
    listChats(limit: $limit, cursor: $cursor) {
      id
      title
      createdAt
    }
  }
`;

export const GQL_ROOM_MESSAGES = gql`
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

export const GQL_SEND_MESSAGE = gql`
  mutation SendMessage(
    $roomId: String!
    $content: String!
    $attachmentUrl: String
    $idempotencyKey: String
  ) {
    sendMessage(
      roomId: $roomId
      content: $content
      attachmentUrl: $attachmentUrl
      idempotencyKey: $idempotencyKey
    ) {
      accepted
      messageId
      sequence
    }
  }
`;
