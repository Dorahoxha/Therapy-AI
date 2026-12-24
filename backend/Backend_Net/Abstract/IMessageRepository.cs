using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IMessageRepository : IEntitiesRepository<Message>
    {
        //Task MarkAsRead(int messageId);  this will be called later 
        Task<List<Message>> GetMessagesBySessionAsync(int chatSessionId);
        //AI
        Task<List<Message>> GetAiMessagesBySessionAsync(int chatSessionId, int userId);


        // Trying to add context-aware 
        Task<List<Message>> GetLastMessagesBySessionAsync(
            int chatSessionId,
            int take,
            CancellationToken cancellationToken);


        // If the psychologist goes in the chat the uread messages will become read 
        Task MarkMessagesAsReadAsync(int chatSessionId, int userId);
    }

}