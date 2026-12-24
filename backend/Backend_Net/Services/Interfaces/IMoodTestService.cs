using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IMoodTestService
    {
        Task<MoodTemplateDto?> GetActiveTemplateAsync();
        Task<int> CreateTemplateAsync(MoodTemplateUpsertDto dto);
        Task UpdateTemplateAsync(int id, MoodTemplateUpsertDto dto);
        Task DeleteTemplateAsync(int id, int userId);

        Task<MoodTodayStatusDto> GetTodayStatusAsync(int userId, int templateId);
        Task<MoodSubmitResponseDto> SubmitAsync(int userId, MoodSubmitDto dto);

        Task<MoodResultDto> GetResultAsync(int resultId, int userId, string role);
        Task<List<MoodHistoryItemDto>> GetHistoryAsync(int patientId, int userId, string role);
        Task<List<MoodHistoryItemDto>> GetMyHistoryAsync(int userId);
    }

    /// <summary>Business-rule failure carrying the HTTP status the controller should return.</summary>
    public class MoodTestException : Exception
    {
        public int StatusCode { get; }
        public MoodTestException(int statusCode, string message) : base(message) => StatusCode = statusCode;
    }
}
