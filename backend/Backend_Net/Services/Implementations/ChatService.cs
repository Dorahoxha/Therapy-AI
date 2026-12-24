using Backend_Net.Abstract;
using Backend_Net.Concrete;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Backend_Net.Hubs;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using static Backend_Net.Abstract.IChatSessionRepository;




namespace Backend_Net.Services.Implementations
{
    public class ChatService : IChatService
    {
        private readonly IMessageRepository _messageRepo;

        private readonly IPsychologistRepository _psychologistRepo;
        private readonly IChatSessionRepository _sessionRepo;
        private readonly IChatGroupRepository _chatGroupRepo;
        private readonly IHubContext<ChatHub> _hub;

        private readonly IApplicationDbContext _context;


        // fake data to see how will the UI , look 
        private static readonly string[] DummyMessages =
            {
                "I’ve been feeling anxious today…",
                "Thank you, that really helped.",
                "Can we reschedule our session?",
                "I tried the breathing exercise.",
                "I’m feeling better today 😊",
                "I didn’t sleep well last night.",
                "Looking forward to our next session.",
                "That makes a lot of sense, thanks.",
                "I feel overwhelmed lately.",
                "Today was a good day."
            };

            private string RandomMessage()
            {
                var rnd = new Random();
                return DummyMessages[rnd.Next(DummyMessages.Length)];
            }


        public ChatService(
            IMessageRepository messageRepo,
            IChatSessionRepository sessionRepo ,
            IHubContext<ChatHub> hub,
            IPsychologistRepository psychologistRepo,
            IChatGroupRepository chatGroupRepo,
            IApplicationDbContext context)
        {
            _messageRepo = messageRepo;
            _sessionRepo = sessionRepo;
            _hub = hub;
            _psychologistRepo = psychologistRepo;
            _chatGroupRepo = chatGroupRepo;
            _context = context;
        }

        // ------------------------------------------------------
        // 1. Get or create chat session
        // ------------------------------------------------------
        public async Task<ChatSession> GetOrCreateSessionAsync(int patientUserId, int psychologistUserId)
        {
            var existing = await _sessionRepo.GetBetweenUsersAsync(patientUserId, psychologistUserId);

            if (existing != null)
                return existing;

            var newSession = new ChatSession
            {
                PatientId = patientUserId,
                PsychologistId = psychologistUserId,
                SessionType = SessionType.Psychologist,
                Status = ChatStatus.Active,
                CreatedAt = DateTime.UtcNow
            };

            await _sessionRepo.AddAsync(newSession);
            return newSession;
        }

        // ------------------------------------------------------
        // 2. Get messages
        // ------------------------------------------------------
        public async Task<List<Message>> GetMessagesAsync(int chatSessionId)
        {
            return await _messageRepo.GetMessagesBySessionAsync(chatSessionId);
        }

        // ------------------------------------------------------
        // 3. Send message
        // ------------------------------------------------------
        public async Task<Message> SendMessageAsync(int senderId, SendMessageDto dto)
        {
            var session = await _sessionRepo.GetByIdWithUsersAsync(dto.ChatSessionId);

            if (session == null)
                throw new Exception("Chat session not found.");

            // Determine receiver
            int receiverId =
                session.Patient.UserId == senderId
                    ? session.Psychologist.UserId
                    : session.Patient.UserId;


            // Determine message type from enum
            var parsedType = Enum.TryParse<MessageType>(dto.MessageType, true, out var mt)
                ? mt
                : MessageType.UserToPsychologist;

            var msg = new Message
            {
                ChatSessionId = dto.ChatSessionId,
                SenderId = senderId,
                ReceiverId = receiverId,
                ParentMessageId = dto.ParentMessageId,
                Content = dto.Content,
                MessageType = parsedType,
                SentAt = DateTime.UtcNow,
                IsRead = false,
                AttachmentUrl = dto.AttachmentUrl
            };

            await _messageRepo.AddAsync(msg);

            // 🔥 Broadcast real-time update for SignalR
            await _hub.Clients.Group($"chat_{msg.ChatSessionId}")
                .SendAsync("ReceiveMessage", new
                {
                    id = msg.Id,
                    chatSessionId = msg.ChatSessionId,
                    senderId = msg.SenderId,
                    receiverId = msg.ReceiverId,
                    text = msg.Content,
                    //content = msg.Content,
                    sentAt = msg.SentAt,
                    messageType = msg.MessageType.ToString()
                });


            return msg;
        }

        // ------------------------------------------------------
        // 4. Get chat sessions for user
        // ------------------------------------------------------
        public async Task<List<ChatSession>> GetUserSessionsAsync(int userId)
        {
            return await _sessionRepo.GetUserSessionAsync(userId);
        }

        // ------------------------------------------------------
        // 5. Mark messages as read       // this can be removed is not connected to any endpoints 
        // ------------------------------------------------------
        public async Task MarkMessagesAsReadAsync(int chatSessionId, int userId)
        {
            var msgs = await _messageRepo.GetMessagesBySessionAsync(chatSessionId);

            foreach (var m in msgs.Where(m => m.ReceiverId == userId))
                m.IsRead = true;

            await _messageRepo.SaveChangesAsync();
        }

        public async Task<bool> MarkChatAsReadAsync(int chatSessionId, int psychologistUserId)
        {
            // 1️. Verify chat session exists & belongs to this psychologist
            var chatSession = await _context.Set<ChatSession>()
                .AsNoTracking()
                .Where(cs => cs.Id == chatSessionId)
                .Select(cs => new
                {
                    cs.Id,
                    PsychologistUserId = cs.Psychologist.UserId
                })
                .FirstOrDefaultAsync();

            if (chatSession == null)
                return false;

            if (chatSession.PsychologistUserId != psychologistUserId)
                return false;

            // 2️. Mark messages as read
            await _messageRepo.MarkMessagesAsReadAsync(
                chatSessionId,
                psychologistUserId
            );

            return true;
        }
        


        public async Task<List<ConversationSummaryDto>> GetMyConversationsAsync(int psychologistId , int? groupId = null)
        {
            var conversations = (await _sessionRepo.GetPsychologistConversationsAsync(psychologistId , groupId ))
                 .Select(c => new ConversationSummaryDto
                 {
                     ChatSessionId = c.ChatSessionId,
                     PatientId = c.PatientId,
                     PatientUserId = c.PatientUserId,
                     PatientName = c.PatientName,
                     PatientAvatarUrl = c.PatientAvatarUrl,
                     LastMessage = c.LastMessage,
                     LastMessageTime = c.LastMessageTime,
                     UnreadCount = c.UnreadCount
                 })
             .ToList();



            // UI padding logic (optional)
            const int targetCount = 8;

            foreach (var c in conversations)
            {
                if (string.IsNullOrWhiteSpace(c.LastMessage))
                    c.LastMessage = RandomMessage();
            }


            if (conversations.Count < targetCount)
            {
                int missing = targetCount - conversations.Count;
                int seed = conversations.Count + 1;

                for (int i = 0; i < missing; i++)
                {
                    conversations.Add(new ConversationSummaryDto
                    {
                        ChatSessionId = 9000 + seed + i,
                        PatientId = 7000 + seed + i,
                        PatientName = $"Patient {seed + i}",
                        PatientAvatarUrl = null,
                        LastMessage = RandomMessage(),
                        LastMessageTime = DateTime.Now.AddMinutes(-((seed + i) * 6)),
                        UnreadCount = (seed + i) % 3
                    });
                }
            }

            return conversations;
        }

        // Assign or remove chats from group
        public async Task<bool> AssignChatToGroupAsync(
            int chatSessionId,
            int psychologistId,
            int? groupId)
                {
                    var chat = await _sessionRepo.GetByIdAsync(chatSessionId);
                    if (chat == null || chat.PsychologistId != psychologistId)
                        return false;

                    chat.ChatGroupId = groupId;
                    await _sessionRepo.SaveChangesAsync();

                    return true;
                }





    }
}
