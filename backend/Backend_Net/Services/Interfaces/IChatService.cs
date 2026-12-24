using Backend_Net.DTO;
using Backend_Net.Entities;

namespace Backend_Net.Services.Interfaces
{
    public interface IChatService 
    {
        Task<ChatSession> GetOrCreateSessionAsync(int patientUserId, int psychologistUserId);

        Task<List<Message>> GetMessagesAsync(int chatSessionId);

        Task<Message> SendMessageAsync(int senderId, SendMessageDto dto);

        Task<List<ChatSession>> GetUserSessionsAsync(int userId);

        Task MarkMessagesAsReadAsync(int chatSessionId, int userId);

        //
        Task<List<ConversationSummaryDto>> GetMyConversationsAsync(int userId , int? groupId);

        // Need to make the functionality with unread count messages ,and when psychologist open chat the messages become read like whatsapp 
        Task<bool> MarkChatAsReadAsync(int chatSessionId, int psychologistUserId);

        // Assign or remove chats from group 
        Task<bool> AssignChatToGroupAsync(int chatSessionId, int psychologistId, int? groupId);



    }
}
