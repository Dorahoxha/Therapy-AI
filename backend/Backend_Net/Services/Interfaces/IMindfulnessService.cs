using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IMindfulnessService
    {
        // Patient / everyone signed in
        Task<List<MindfulnessExerciseListDto>> GetPublishedAsync(string baseUrl);
        Task<MindfulnessExerciseDetailsDto> GetDetailsAsync(int id, string role, string baseUrl);

        // Management
        Task<List<MindfulnessExerciseAdminDto>> GetForManagementAsync(int userId, string role, bool mine, string baseUrl);
        Task<MindfulnessExerciseAdminDto> CreateAsync(int userId, SaveMindfulnessExerciseRequest request, string baseUrl);
        Task<MindfulnessExerciseAdminDto> UpdateAsync(int id, int userId, string role, SaveMindfulnessExerciseRequest request, string baseUrl);
        Task SetPublishedAsync(int id, int userId, bool publish);
        Task DeleteAsync(int id, int userId, string role);
        Task<MindfulnessExerciseAdminDto> UploadMediaAsync(int id, int userId, string role, IFormFile file, string baseUrl);

        // Sessions (patient)
        Task<StartMindfulSessionResponse> StartSessionAsync(int exerciseId, int userId);
        Task CompleteSessionAsync(int sessionId, int userId, CompleteMindfulSessionRequest request);
        Task<List<MindfulSessionListItemDto>> GetMySessionsAsync(int userId, DateTime? from, DateTime? to);
        Task<MyProgressDto> GetMyProgressAsync(int userId, DateTime? from, DateTime? to);
    }

    public class MindfulnessException : Exception
    {
        public int StatusCode { get; }
        public MindfulnessException(int statusCode, string message) : base(message) => StatusCode = statusCode;
    }
}
