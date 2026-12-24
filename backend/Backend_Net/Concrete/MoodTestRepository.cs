using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Concrete
{
    public class MoodTestRepository : IMoodTestRepository
    {
        private readonly IApplicationDbContext _context;

        public MoodTestRepository(IApplicationDbContext context)
        {
            _context = context;
        }

        private IQueryable<MoodTestTemplate> TemplatesWithQuestions() =>
            _context.Set<MoodTestTemplate>()
                .Include(t => t.Questions.Where(q => q.RemovedAt == null).OrderBy(q => q.DisplayOrder).ThenBy(q => q.Id))
                    .ThenInclude(q => q.Options.OrderBy(o => o.DisplayOrder).ThenBy(o => o.Id));

        public Task<MoodTestTemplate?> GetActiveTemplateAsync() =>
            TemplatesWithQuestions()
                .Where(t => t.IsActive && t.RemovedAt == null)
                .OrderByDescending(t => t.CreatedAt)
                .FirstOrDefaultAsync();

        public Task<MoodTestTemplate?> GetTemplateAsync(int id) =>
            TemplatesWithQuestions()
                .FirstOrDefaultAsync(t => t.Id == id && t.RemovedAt == null);

        public Task<bool> AnyTemplateAsync() =>
            _context.Set<MoodTestTemplate>().AnyAsync(t => t.RemovedAt == null);

        public async Task AddTemplateAsync(MoodTestTemplate template)
        {
            await _context.Set<MoodTestTemplate>().AddAsync(template);
        }

        public async Task DeactivateAllTemplatesExceptAsync(int? keepTemplateId)
        {
            var others = await _context.Set<MoodTestTemplate>()
                .Where(t => t.IsActive && t.RemovedAt == null && t.Id != keepTemplateId)
                .ToListAsync();

            foreach (var t in others)
            {
                t.IsActive = false;
                t.UpdatedAt = DateTime.UtcNow;
            }
        }

        public Task<MoodTestResult?> GetTodayResultAsync(int patientId, int templateId, DateTime dayStartUtc) =>
            _context.Set<MoodTestResult>()
                .AsNoTracking()
                .Where(r => r.PatientId == patientId
                         && r.TemplateId == templateId
                         && r.StartTime >= dayStartUtc
                         && r.StartTime < dayStartUtc.AddDays(1))
                .OrderByDescending(r => r.StartTime)
                .FirstOrDefaultAsync();

        public async Task AddResultAsync(MoodTestResult result)
        {
            await _context.Set<MoodTestResult>().AddAsync(result);
        }

        public Task<MoodTestResult?> GetResultAsync(int resultId) =>
            _context.Set<MoodTestResult>()
                .AsNoTracking()
                .Include(r => r.Labels)
                .Include(r => r.Answers).ThenInclude(a => a.MoodQuestion)
                .Include(r => r.Answers).ThenInclude(a => a.SelectedOption)
                .AsSplitQuery()
                .FirstOrDefaultAsync(r => r.Id == resultId);

        public Task<List<MoodTestResult>> GetHistoryAsync(int patientId) =>
            _context.Set<MoodTestResult>()
                .AsNoTracking()
                .Include(r => r.Labels)
                .Where(r => r.PatientId == patientId)
                .OrderByDescending(r => r.StartTime)
                .ToListAsync();

        public async Task<bool> IsPatientLinkedToPsychologistAsync(int patientId, int psychologistUserId)
        {
            var psychologistId = await _context.Set<Psychologist>()
                .Where(p => p.UserId == psychologistUserId)
                .Select(p => p.PsychologistId)
                .FirstOrDefaultAsync();

            if (psychologistId == 0)
                return false;

            return await _context.Set<Patient>().AnyAsync(p => p.Id == patientId && p.AssignedPsychologistId == psychologistId)
                || await _context.Set<Appointment>().AnyAsync(a => a.PatientId == patientId && a.PsychologistId == psychologistId)
                || await _context.Set<ChatSession>().AnyAsync(c => c.PatientId == patientId && c.PsychologistId == psychologistId)
                || await _context.Set<Note>().AnyAsync(n => n.PatientId == patientId && n.PsychologistId == psychologistId);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}
