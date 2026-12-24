using Backend_Net.Abstract;
using Backend_Net.Entities;
using Backend_Net.Context;
using Microsoft.EntityFrameworkCore;
using Backend_Net.Enums;


namespace Backend_Net.Concrete
{
    public class MessageRepository : EntitiesRepository<Message>, IMessageRepository
    {

        public MessageRepository(IApplicationDbContext context) : base(context)
        {
        }

        // 1. Get all messages for a chat session
        public async Task<List<Message>> GetMessagesBySessionAsync(int chatSessionId)
        {
            return await _table
                .Where(m => m.ChatSessionId == chatSessionId && (m.MessageType == Enums.MessageType.UserToPsychologist || m.MessageType == Enums.MessageType.PsychologistToUser))
                //.Where(m => m.ChatSessionId == chatSessionId)
                .OrderBy(m => m.SentAt)
                .ToListAsync();
        }

        // User ↔ AI messages ONLY
        public async Task<List<Message>> GetAiMessagesBySessionAsync(
            int chatSessionId,
            int userId)
        {
            return await _table
                .Where(m =>
                    m.ChatSessionId == chatSessionId &&
                    (m.SenderId == userId || m.ReceiverId == userId) &&
                    (m.MessageType == MessageType.UserToAI ||
                     m.MessageType == MessageType.AItoUser)
                )
                .OrderBy(m => m.SentAt)
                .ToListAsync();
        }

        public async Task<List<Message>> GetLastMessagesBySessionAsync(
            int chatSessionId,
            int take,
            CancellationToken cancellationToken)
                {
                    return await _table
                        .Where(m => m.ChatSessionId == chatSessionId)
                        .OrderByDescending(m => m.SentAt)
                        .Take(take)
                        .OrderBy(m => m.SentAt)
                        .ToListAsync(cancellationToken);
        }

        
        public async Task MarkMessagesAsReadAsync(int chatSessionId, int receiverUserId)
        {
            await _context.Set<Message>()
                .Where(m =>
                    m.ChatSessionId == chatSessionId &&
                    m.ReceiverId == receiverUserId &&
                    !m.IsRead
                )
                .ExecuteUpdateAsync(setters =>
                    setters.SetProperty(m => m.IsRead, true)
                );
        }





    }
}
