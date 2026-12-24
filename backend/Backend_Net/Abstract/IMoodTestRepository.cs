using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IMoodTestRepository
    {
        // Templates
        Task<MoodTestTemplate?> GetActiveTemplateAsync();
        Task<MoodTestTemplate?> GetTemplateAsync(int id);
        Task<bool> AnyTemplateAsync();
        Task AddTemplateAsync(MoodTestTemplate template);
        Task DeactivateAllTemplatesExceptAsync(int? keepTemplateId);

        // Results
        Task<MoodTestResult?> GetTodayResultAsync(int patientId, int templateId, DateTime dayStartUtc);
        Task AddResultAsync(MoodTestResult result);
        Task<MoodTestResult?> GetResultAsync(int resultId);
        Task<List<MoodTestResult>> GetHistoryAsync(int patientId);

        // Access control: is this patient one of the psychologist's patients
        // (appointment, chat session or note)?
        Task<bool> IsPatientLinkedToPsychologistAsync(int patientId, int psychologistUserId);

        Task SaveChangesAsync();
    }
}
