using Backend_Net.DTO;
using Backend_Net.Entities;

namespace Backend_Net.Services.OpenAI.Chat
{
    public interface IAIChatService
    {
        Task<ChatAIResponseDto> SendUserMessageToAIAsync(
       int userId,
       int chatSessionId,
       string message,
       CancellationToken cancellationToken);


        // need a getmessages function for this controller , 
        Task<ChatSession> GetOrCreateAiSessionAsync(int patientUserId);
        Task<List<Message>> GetAiMessagesAsync(int chatSessionId, int userId);
    }



}
