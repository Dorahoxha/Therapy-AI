using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Services.Implementations
{
    /// <summary>
    /// The patient's private journal. Entries are private by default; the patient can share single entries
    /// with their psychologist, who then sees only those.
    /// </summary>
    public class JournalService : IJournalService
    {
        private const int MaxContent = 10000;
        private const int MaxTags = 5;
        private const int PreviewLength = 160;

        private readonly ApplicationDbContext _db;
        private readonly IPatientRepository _patientRepo;
        private readonly IMoodTestRepository _moodRepo;

        public JournalService(ApplicationDbContext db, IPatientRepository patientRepo, IMoodTestRepository moodRepo)
        {
            _db = db;
            _patientRepo = patientRepo;
            _moodRepo = moodRepo;
        }

        // ---------- patient ----------

        public async Task<List<JournalListItemDto>> GetMineAsync(int userId, string? search)
        {
            var patient = await GetPatientAsync(userId);
            var query = _db.Set<Journal>().AsNoTracking().Where(j => j.PatientId == patient.Id && !j.IsDeleted);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim();
                query = query.Where(j => j.Title.Contains(s) || j.Content.Contains(s) || (j.Tags != null && j.Tags.Contains(s)));
            }

            var list = await query.OrderByDescending(j => j.CreatedAt).Take(200).ToListAsync();
            return list.Select(j => Fill(new JournalListItemDto(), j)).ToList();
        }

        public async Task<JournalEntryDto> GetMineAsync(int userId, int id) => ToEntry(await GetOwnedAsync(userId, id));

        public async Task<JournalEntryDto> CreateAsync(int userId, SaveJournalRequest request)
        {
            var patient = await GetPatientAsync(userId);
            Validate(request);

            var entry = new Journal { PatientId = patient.Id };
            Apply(entry, request);
            _db.Set<Journal>().Add(entry);
            await _db.SaveChangesAsync();
            return ToEntry(entry);
        }

        public async Task<JournalEntryDto> UpdateAsync(int userId, int id, SaveJournalRequest request)
        {
            Validate(request);
            var entry = await GetOwnedAsync(userId, id, track: true);
            Apply(entry, request);
            entry.IsEdited = true;
            entry.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return ToEntry(entry);
        }

        public async Task DeleteAsync(int userId, int id)
        {
            var entry = await GetOwnedAsync(userId, id, track: true);
            entry.IsDeleted = true;
            entry.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        // ---------- psychologist / admin ----------

        public async Task<List<JournalEntryDto>> GetSharedForPatientAsync(int patientId, int userId, string role)
        {
            // only the patient's own psychologist (admins do not see clinical data)
            var allowed = role == "Psychologist" && await _moodRepo.IsPatientLinkedToPsychologistAsync(patientId, userId);
            if (!allowed) throw new JournalException(403, "You are not allowed to view this data.");

            var list = await _db.Set<Journal>().AsNoTracking()
                .Where(j => j.PatientId == patientId && !j.IsDeleted && j.IsSharedWithPsychologist)
                .OrderByDescending(j => j.SharedAt ?? j.CreatedAt)
                .Take(100)
                .ToListAsync();
            return list.Select(ToEntry).ToList();
        }

        // ---------- helpers ----------

        private static void Apply(Journal entry, SaveJournalRequest r)
        {
            var content = r.Content.Trim();
            var title = string.IsNullOrWhiteSpace(r.Title) ? AutoTitle(content) : r.Title.Trim();

            entry.Title = title;
            entry.Content = content;
            entry.MoodEmoji = string.IsNullOrWhiteSpace(r.MoodEmoji) ? null : r.MoodEmoji.Trim();
            entry.Tags = r.Tags.Count == 0 ? null : string.Join(",", r.Tags.Select(t => t.Trim()).Where(t => t.Length > 0).Distinct());

            if (r.IsShared && !entry.IsSharedWithPsychologist) entry.SharedAt = DateTime.UtcNow;
            if (!r.IsShared) entry.SharedAt = null;
            entry.IsSharedWithPsychologist = r.IsShared;
        }

        // "Couldn't sleep again last night…" → first words as the title when the patient gives none
        private static string AutoTitle(string content)
        {
            var firstLine = content.Split('\n', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault()?.Trim() ?? "";
            return firstLine.Length <= 60 ? firstLine : firstLine[..57].TrimEnd() + "…";
        }

        private static void Validate(SaveJournalRequest r)
        {
            if (string.IsNullOrWhiteSpace(r.Content))
                throw new JournalException(400, "Write something before saving.");
            if (r.Content.Trim().Length > MaxContent)
                throw new JournalException(400, $"An entry can be at most {MaxContent} characters.");
            if (r.Title != null && r.Title.Trim().Length > 200)
                throw new JournalException(400, "The title can be at most 200 characters.");
            if (r.MoodEmoji != null && r.MoodEmoji.Length > 20)
                throw new JournalException(400, "Invalid mood.");
            if (r.Tags.Count > MaxTags || r.Tags.Any(t => t.Length > 30) || string.Join(",", r.Tags).Length > 200)
                throw new JournalException(400, $"Use at most {MaxTags} short tags.");
            if (r.Tags.Any(t => t.Contains(',')))
                throw new JournalException(400, "Tags cannot contain commas.");
        }

        private async Task<Journal> GetOwnedAsync(int userId, int id, bool track = false)
        {
            var patient = await GetPatientAsync(userId);
            var set = track ? _db.Set<Journal>() : _db.Set<Journal>().AsNoTracking();
            return await set.FirstOrDefaultAsync(j => j.Id == id && j.PatientId == patient.Id && !j.IsDeleted)
                ?? throw new JournalException(404, "Entry not found.");
        }

        private async Task<Patient> GetPatientAsync(int userId) =>
            await _patientRepo.GetByUserIdAsync(userId) ?? throw new JournalException(403, "Only patients can do this.");

        private static T Fill<T>(T dto, Journal j) where T : JournalListItemDto
        {
            dto.Id = j.Id;
            dto.Title = j.Title;
            dto.Preview = j.Content.Length <= PreviewLength ? j.Content : j.Content[..PreviewLength].TrimEnd() + "…";
            dto.MoodEmoji = j.MoodEmoji;
            dto.Tags = string.IsNullOrEmpty(j.Tags) ? new() : j.Tags.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList();
            dto.IsShared = j.IsSharedWithPsychologist;
            dto.CreatedAt = DateTime.SpecifyKind(j.CreatedAt, DateTimeKind.Utc);
            dto.UpdatedAt = j.UpdatedAt.HasValue ? DateTime.SpecifyKind(j.UpdatedAt.Value, DateTimeKind.Utc) : null;
            return dto;
        }

        private static JournalEntryDto ToEntry(Journal j)
        {
            var dto = Fill(new JournalEntryDto(), j);
            dto.Content = j.Content;
            dto.SharedAt = j.SharedAt.HasValue ? DateTime.SpecifyKind(j.SharedAt.Value, DateTimeKind.Utc) : null;
            return dto;
        }
    }
}
