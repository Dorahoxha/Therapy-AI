export interface Message {
  id: number;
  chatSessionId: number;
  senderId: number;
  receiverId: number;
  parentMessageId?: number | null;

  text: string;
  messageType: string;
  sentAt: string;
  isRead: boolean;

  attachmentUrl?: string | null;
}
