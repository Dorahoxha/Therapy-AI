using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IJournalService
    {
        Task<List<JournalListItemDto>> GetMineAsync(int userId, string? search);
        Task<JournalEntryDto> GetMineAsync(int userId, int id);
        Task<JournalEntryDto> CreateAsync(int userId, SaveJournalRequest request);
        Task<JournalEntryDto> UpdateAsync(int userId, int id, SaveJournalRequest request);
        Task DeleteAsync(int userId, int id);

        /// <summary>Only the entries the patient chose to share.</summary>
        Task<List<JournalEntryDto>> GetSharedForPatientAsync(int patientId, int userId, string role);
    }

    public class JournalException : Exception
    {
        public int StatusCode { get; }
        public JournalException(int statusCode, string message) : base(message) => StatusCode = statusCode;
    }
}
