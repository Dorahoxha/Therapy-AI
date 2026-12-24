using System.Text.Json;
using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Services.Implementations
{
    public class DayPlanService : IDayPlanService
    {
        public const int MaxTasks = 5;
        private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

        private readonly ApplicationDbContext _db;
        private readonly IPatientRepository _patientRepo;
        private readonly IMoodTestRepository _moodRepo;

        public DayPlanService(ApplicationDbContext db, IPatientRepository patientRepo, IMoodTestRepository moodRepo)
        {
            _db = db;
            _patientRepo = patientRepo;
            _moodRepo = moodRepo;
        }

        // ---------- patient ----------

        public async Task<DayPlanDto> GetMineAsync(int userId, DateOnly date)
        {
            var patient = await GetPatientAsync(userId);
            var plan = await _db.Set<DayPlan>().AsNoTracking()
                .FirstOrDefaultAsync(p => p.PatientId == patient.Id && p.Date == date && !p.IsDeleted);

            var mood = await MoodScoresAsync(patient.Id, date, date);
            return ToDto(plan, date, mood);
        }

        public async Task<DayPlanDto> SaveMineAsync(int userId, DateOnly date, SaveDayPlanRequest request)
        {
            // The app sends the patient's local day; allow a day of clock difference, and a week back for late reflections.
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (date > today.AddDays(1) || date < today.AddDays(-7))
                throw new DayPlanException(400, "You can only change plans from the last 7 days.");

            Validate(request);
            var patient = await GetPatientAsync(userId);

            var plan = await _db.Set<DayPlan>()
                .FirstOrDefaultAsync(p => p.PatientId == patient.Id && p.Date == date);

            if (plan == null)
            {
                plan = new DayPlan { PatientId = patient.Id, Date = date };
                _db.Set<DayPlan>().Add(plan);
            }
            else
            {
                plan.UpdatedAt = DateTime.UtcNow;
                plan.IsDeleted = false;
            }

            plan.Intention = string.IsNullOrWhiteSpace(request.Intention) ? null : request.Intention.Trim();
            plan.TasksJson = JsonSerializer.Serialize(
                request.Tasks.Select(t => new DayPlanTaskDto { Id = t.Id, Text = t.Text.Trim(), Done = t.Done }), Json);

            if (request.EveningRating != plan.EveningRating || request.EveningNote != plan.EveningNote)
                plan.ReflectedAt = request.EveningRating == null ? null : DateTime.UtcNow;
            plan.EveningRating = request.EveningRating;
            plan.EveningNote = string.IsNullOrWhiteSpace(request.EveningNote) ? null : request.EveningNote.Trim();

            await _db.SaveChangesAsync();

            var mood = await MoodScoresAsync(patient.Id, date, date);
            return ToDto(plan, date, mood);
        }

        public async Task<DayPlanSummaryDto> GetMySummaryAsync(int userId, int days)
        {
            var patient = await GetPatientAsync(userId);
            return await SummaryAsync(patient.Id, days);
        }

        // ---------- psychologist / admin ----------

        public async Task<DayPlanSummaryDto> GetPatientSummaryAsync(int patientId, int userId, string role, int days)
        {
            // only the patient's own psychologist (admins do not see clinical data)
            var allowed = role == "Psychologist" && await _moodRepo.IsPatientLinkedToPsychologistAsync(patientId, userId);
            if (!allowed) throw new DayPlanException(403, "You are not allowed to view this data.");
            return await SummaryAsync(patientId, days);
        }

        // ---------- helpers ----------

        private async Task<DayPlanSummaryDto> SummaryAsync(int patientId, int days)
        {
            days = Math.Clamp(days, 7, 90);
            var to = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
            var from = to.AddDays(-days);

            var plans = await _db.Set<DayPlan>().AsNoTracking()
                .Where(p => p.PatientId == patientId && !p.IsDeleted && p.Date >= from && p.Date <= to)
                .OrderByDescending(p => p.Date)
                .ToListAsync();

            var mood = await MoodScoresAsync(patientId, from, to);
            var dtos = plans.Select(p => ToDto(p, p.Date, mood)).ToList();

            // A day counts as planned when it has an intention or at least one step.
            var planned = dtos.Where(d => !string.IsNullOrEmpty(d.Intention) || d.Tasks.Count > 0).ToList();
            var plannedDates = planned.Select(d => d.Date).ToHashSet();

            var withTasks = planned.Where(d => d.Tasks.Count > 0).ToList();
            var ratings = dtos.Where(d => d.EveningRating != null).Select(d => (double)d.EveningRating!.Value).ToList();

            var moodPlanned = mood.Where(m => plannedDates.Contains(m.Key.ToString("yyyy-MM-dd"))).Select(m => (double)m.Value).ToList();
            var moodOther = mood.Where(m => !plannedDates.Contains(m.Key.ToString("yyyy-MM-dd"))).Select(m => (double)m.Value).ToList();

            return new DayPlanSummaryDto
            {
                Days = days,
                PlannedDays = planned.Count,
                AverageCompletionPercent = withTasks.Count == 0 ? null
                    : (int)Math.Round(withTasks.Average(d => 100.0 * d.Tasks.Count(t => t.Done) / d.Tasks.Count)),
                AverageEveningRating = ratings.Count == 0 ? null : Math.Round(ratings.Average(), 1),
                AverageMoodOnPlannedDays = moodPlanned.Count == 0 ? null : Math.Round(moodPlanned.Average(), 1),
                AverageMoodOnOtherDays = moodOther.Count == 0 ? null : Math.Round(moodOther.Average(), 1),
                MoodDaysPlanned = moodPlanned.Count,
                MoodDaysOther = moodOther.Count,
                Recent = dtos.Take(30).ToList()
            };
        }

        // Check-in score per day (the day's last result). Results are stored in UTC, so the day is the UTC day.
        private async Task<Dictionary<DateOnly, int>> MoodScoresAsync(int patientId, DateOnly from, DateOnly to)
        {
            var start = from.ToDateTime(TimeOnly.MinValue);
            var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue);

            var results = await _db.Set<MoodTestResult>().AsNoTracking()
                .Where(r => r.PatientId == patientId && r.Score != null && r.StartTime >= start && r.StartTime < end)
                .Select(r => new { r.StartTime, r.Score })
                .ToListAsync();

            return results
                .GroupBy(r => DateOnly.FromDateTime(r.StartTime))
                .ToDictionary(g => g.Key, g => g.OrderBy(r => r.StartTime).Last().Score!.Value);
        }

        private static DayPlanDto ToDto(DayPlan? plan, DateOnly date, Dictionary<DateOnly, int> mood)
        {
            var tasks = new List<DayPlanTaskDto>();
            if (plan != null)
            {
                try { tasks = JsonSerializer.Deserialize<List<DayPlanTaskDto>>(plan.TasksJson, Json) ?? new(); }
                catch (JsonException) { tasks = new(); }
            }

            return new DayPlanDto
            {
                Date = date.ToString("yyyy-MM-dd"),
                Intention = plan?.Intention,
                Tasks = tasks,
                EveningRating = plan?.EveningRating,
                EveningNote = plan?.EveningNote,
                MoodScore = mood.TryGetValue(date, out var score) ? score : null
            };
        }

        private static void Validate(SaveDayPlanRequest r)
        {
            if (r.Intention != null && r.Intention.Trim().Length > 200)
                throw new DayPlanException(400, "The intention can be at most 200 characters.");
            if (r.Tasks.Count > MaxTasks)
                throw new DayPlanException(400, $"A day can have at most {MaxTasks} steps.");
            if (r.Tasks.Any(t => string.IsNullOrWhiteSpace(t.Text) || t.Text.Trim().Length > 80 || t.Id.Length > 40))
                throw new DayPlanException(400, "Each step needs a text of at most 80 characters.");
            if (r.EveningRating is < 1 or > 5)
                throw new DayPlanException(400, "The evening rating must be between 1 and 5.");
            if (r.EveningNote != null && r.EveningNote.Trim().Length > 500)
                throw new DayPlanException(400, "The evening note can be at most 500 characters.");
        }

        private async Task<Patient> GetPatientAsync(int userId) =>
            await _patientRepo.GetByUserIdAsync(userId)
                ?? throw new DayPlanException(403, "Only patients can do this.");
    }
}
