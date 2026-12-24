using Backend_Net.DTO;
using Backend_Net.Entities;



namespace Backend_Net.Abstract
{
    public interface IChatSessionRepository : IEntitiesRepository<ChatSession>
    {
        Task<ChatSession?> GetBetweenUsersAsync(int patientUserId, int psychologistUserId);
        Task<ChatSession?> GetByIdWithUsersAsync(int sessionId);


        /// <summary>
        /// Is similar to GetMessageAsync , but its different because it shows all the session , counts , last message for chatList .
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        Task<List<ChatSession>> GetUserSessionAsync(int userId);

        // AI 
        Task<ChatSession?> GetAiSessionByPatientAsync(int patientId);

        // UI patient page
        Task<List<ConversationSummaryDto>> GetPsychologistConversationsAsync(
        int psychologistId ,
        int? groupId
    );
        // patient page groups functionalities 


        Task<ChatSession?> GetByIdAsync(int chatSessionId);
 


    }
}
