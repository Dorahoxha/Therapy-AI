import { Message } from "constants/types";

export const mockMessages: Message[] = [
  {
    id: "1",
    text: "Përshëndetje! Si po ndihesh sot?",
    sender: "psychologist",
    senderId: "psy123",
    senderRole: "psychologist",
    createdAt: Date.now() - 1000 * 60 * 20, // 20 min ago
    isSeen: true,
  },
  {
    id: "2",
    text: "Jam pak i lodhur dhe i stresuar.",
    sender: "user",
    senderId: "user1",
    senderRole: "user",
    createdAt: Date.now() - 1000 * 60 * 18, // 18 min ago
    isSeen: true,
  },
  {
    id: "3",
    text: "Faleminderit që ndave këtë. Çfarë mendon se të ka stresuar më shumë?",
    sender: "psychologist",
    senderId: "psy123",
    senderRole: "psychologist",
    createdAt: Date.now() - 1000 * 60 * 12, // 12 min ago
    isSeen: true,
  },
  {
    id: "4",
    text: "Mendoj puna dhe disa gjëra personale.",
    sender: "user",
    senderId: "user1",
    senderRole: "user",
    createdAt: Date.now() - 1000 * 60 * 9, // 9 min ago
    isSeen: true,
  },
];
