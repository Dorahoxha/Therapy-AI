using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Services.Implementations
{
    public class MoodTestService : IMoodTestService
    {
        private readonly IMoodTestRepository _repo;
        private readonly IPatientRepository _patientRepo;
        private readonly bool _allowMultiplePerDay;

        public MoodTestService(IMoodTestRepository repo, IPatientRepository patientRepo, IConfiguration config)
        {
            _repo = repo;
            _patientRepo = patientRepo;
            // Set "MoodTest:AllowMultiplePerDay": true (e.g. in appsettings.Development.json) to test without waiting a day.
            _allowMultiplePerDay = config.GetValue<bool>("MoodTest:AllowMultiplePerDay");
        }

        // =====================================================
        // Templates
        // =====================================================

        public async Task<MoodTemplateDto?> GetActiveTemplateAsync()
        {
            var t = await _repo.GetActiveTemplateAsync();
            return t == null ? null : ToDto(t);
        }

        public async Task<int> CreateTemplateAsync(MoodTemplateUpsertDto dto)
        {
            Validate(dto);

            var template = new MoodTestTemplate
            {
                Title = dto.Title.Trim(),
                Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
                IsActive = dto.SetActive,
                CreatedAt = DateTime.UtcNow,
                Questions = BuildQuestions(dto)
            };

            await _repo.AddTemplateAsync(template);
            await _repo.SaveChangesAsync();

            if (dto.SetActive)
            {
                await _repo.DeactivateAllTemplatesExceptAsync(template.Id);
                await _repo.SaveChangesAsync();
            }

            return template.Id;
        }

        public async Task UpdateTemplateAsync(int id, MoodTemplateUpsertDto dto)
        {
            Validate(dto);

            var template = await _repo.GetTemplateAsync(id)
                ?? throw new MoodTestException(404, "Template not found.");

            var now = DateTime.UtcNow;

            // Old questions are soft-removed (not deleted) so earlier results keep their answers.
            foreach (var q in template.Questions)
                q.RemovedAt = now;

            foreach (var q in BuildQuestions(dto))
                template.Questions.Add(q);

            template.Title = dto.Title.Trim();
            template.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            template.IsActive = dto.SetActive;
            template.UpdatedAt = now;

            await _repo.SaveChangesAsync();

            if (dto.SetActive)
            {
                await _repo.DeactivateAllTemplatesExceptAsync(template.Id);
                await _repo.SaveChangesAsync();
            }
        }

        public async Task DeleteTemplateAsync(int id, int userId)
        {
            var template = await _repo.GetTemplateAsync(id)
                ?? throw new MoodTestException(404, "Template not found.");

            template.IsActive = false;
            template.RemovedAt = DateTime.UtcNow;
            template.RemovedById = userId;

            await _repo.SaveChangesAsync();
        }

        // =====================================================
        // Submit / today status
        // =====================================================

        public async Task<MoodTodayStatusDto> GetTodayStatusAsync(int userId, int templateId)
        {
            var patient = await GetPatientAsync(userId);
            var today = await _repo.GetTodayResultAsync(patient.Id, templateId, DateTime.UtcNow.Date);

            return new MoodTodayStatusDto
            {
                CanSubmit = today == null || _allowMultiplePerDay,
                TodayResultId = today?.Id
            };
        }

        public async Task<MoodSubmitResponseDto> SubmitAsync(int userId, MoodSubmitDto dto)
        {
            var patient = await GetPatientAsync(userId);

            var template = await _repo.GetTemplateAsync(dto.TemplateId);
            if (template == null || !template.IsActive)
                throw new MoodTestException(404, "Template not found or not active.");

            if (!_allowMultiplePerDay &&
                await _repo.GetTodayResultAsync(patient.Id, template.Id, DateTime.UtcNow.Date) != null)
                throw new MoodTestException(409, "You have already completed today's check-in.");

            var questions = template.Questions.ToDictionary(q => q.Id);

            foreach (var a in dto.Answers)
                if (!questions.ContainsKey(a.MoodQuestionId))
                    throw new MoodTestException(400, $"Question {a.MoodQuestionId} does not belong to this template.");

            var now = DateTime.UtcNow;
            var seconds = Math.Clamp(dto.DurationSeconds, 0, 24 * 60 * 60);
            var start = dto.StartTimeUtc?.ToUniversalTime() ?? now.AddSeconds(-seconds);

            var result = new MoodTestResult
            {
                PatientId = patient.Id,
                TemplateId = template.Id,
                StartTime = start,
                Duration = TimeSpan.FromSeconds(seconds)
            };

            var normalized = new List<double>();

            foreach (var q in template.Questions)
            {
                var given = dto.Answers.LastOrDefault(a => a.MoodQuestionId == q.Id);

                if (q.QuestionType == QuestionType.Text)
                {
                    var text = given?.ResponseText?.Trim();
                    if (string.IsNullOrEmpty(text)) continue;
                    if (text.Length > 2000) throw new MoodTestException(400, "Text answer is too long.");

                    result.Answers.Add(new MoodTestAnswer
                    {
                        PatientId = patient.Id,
                        MoodQuestionId = q.Id,
                        ResponseText = text,
                        SubmittedAt = now
                    });
                    continue;
                }

                // Choice / scale question: a value matching one of its options is required.
                if (given?.Score == null)
                    throw new MoodTestException(400, $"Question \"{q.QuestionText}\" must be answered.");

                var option = q.Options.FirstOrDefault(o => o.Value == given.Score.Value)
                    ?? throw new MoodTestException(400, $"Invalid answer for question \"{q.QuestionText}\".");

                result.Answers.Add(new MoodTestAnswer
                {
                    PatientId = patient.Id,
                    MoodQuestionId = q.Id,
                    SelectedOptionId = option.Id,
                    Score = option.Value,
                    SubmittedAt = now
                });

                var min = q.Options.Min(o => o.Value);
                var max = q.Options.Max(o => o.Value);
                if (max > min)
                {
                    var pct = (option.Value - min) * 100.0 / (max - min);
                    normalized.Add(q.IsInverted ? 100 - pct : pct);
                }
            }

            ApplyScoring(result, normalized);

            await _repo.AddResultAsync(result);
            await _repo.SaveChangesAsync();

            return new MoodSubmitResponseDto
            {
                ResultId = result.Id,
                Score = result.Score,
                Feedback = result.Feedback
            };
        }

        // =====================================================
        // Results / history
        // =====================================================

        public async Task<MoodResultDto> GetResultAsync(int resultId, int userId, string role)
        {
            var r = await _repo.GetResultAsync(resultId)
                ?? throw new MoodTestException(404, "Result not found.");

            await EnsureCanViewPatientAsync(r.PatientId, userId, role);

            return new MoodResultDto
            {
                ResultId = r.Id,
                TemplateId = r.TemplateId,
                PatientId = r.PatientId,
                StartTimeUtc = DateTime.SpecifyKind(r.StartTime, DateTimeKind.Utc),
                DurationSeconds = (int)r.Duration.TotalSeconds,
                Score = r.Score,
                Feedback = r.Feedback,
                Labels = r.Labels.Select(ToDto).ToList(),
                Answers = r.Answers
                    .OrderBy(a => a.MoodQuestion.DisplayOrder).ThenBy(a => a.Id)
                    .Select(a => new MoodResultAnswerDto
                    {
                        MoodQuestionId = a.MoodQuestionId,
                        QuestionText = a.MoodQuestion.QuestionText,
                        ResponseText = a.ResponseText,
                        SelectedOptionText = a.SelectedOption?.Text,
                        Score = a.Score
                    }).ToList()
            };
        }

        public async Task<List<MoodHistoryItemDto>> GetMyHistoryAsync(int userId)
        {
            var patient = await GetPatientAsync(userId);
            return await GetHistoryAsync(patient.Id, userId, "Patient");
        }

        public async Task<List<MoodHistoryItemDto>> GetHistoryAsync(int patientId, int userId, string role)
        {
            await EnsureCanViewPatientAsync(patientId, userId, role);

            var results = await _repo.GetHistoryAsync(patientId);

            return results.Select(r => new MoodHistoryItemDto
            {
                ResultId = r.Id,
                StartTimeUtc = DateTime.SpecifyKind(r.StartTime, DateTimeKind.Utc),
                DurationSeconds = (int)r.Duration.TotalSeconds,
                Score = r.Score,
                Feedback = r.Feedback,
                Labels = r.Labels.Select(ToDto).ToList()
            }).ToList();
        }

        // =====================================================
        // Helpers
        // =====================================================

        private async Task<Patient> GetPatientAsync(int userId) =>
            await _patientRepo.GetByUserIdAsync(userId)
                ?? throw new MoodTestException(403, "Only patients can do this.");

        private async Task EnsureCanViewPatientAsync(int? patientId, int userId, string role)
        {
            // Admins manage accounts, not clinical data: only the patient and their linked psychologist see results.
            if (patientId != null)
            {
                if (role == "Patient")
                {
                    var me = await _patientRepo.GetByUserIdAsync(userId);
                    if (me != null && me.Id == patientId) return;
                }
                else if (role == "Psychologist")
                {
                    if (await _repo.IsPatientLinkedToPsychologistAsync(patientId.Value, userId)) return;
                }
            }

            throw new MoodTestException(403, "You are not allowed to view this data.");
        }

        private static void Validate(MoodTemplateUpsertDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                throw new MoodTestException(400, "Title is required.");
            if (dto.Questions == null || dto.Questions.Count == 0)
                throw new MoodTestException(400, "At least one question is required.");

            for (int i = 0; i < dto.Questions.Count; i++)
            {
                var q = dto.Questions[i];
                var n = i + 1;

                if (string.IsNullOrWhiteSpace(q.Text))
                    throw new MoodTestException(400, $"Question #{n} text is required.");
                if (!Enum.TryParse<QuestionType>(q.QuestionType, true, out var type))
                    throw new MoodTestException(400, $"Question #{n} has an unknown type.");

                var options = q.Options ?? new();
                if (options.Any(o => string.IsNullOrWhiteSpace(o.Text)))
                    throw new MoodTestException(400, $"Question #{n}: option text cannot be empty.");

                switch (type)
                {
                    case QuestionType.Text:
                        break;
                    case QuestionType.Scale:
                        if (options.Count == 1)
                            throw new MoodTestException(400, $"Question #{n}: a scale needs 0 or at least 2 options.");
                        break;
                    default:
                        if (options.Count < 2)
                            throw new MoodTestException(400, $"Question #{n} needs at least 2 options.");
                        break;
                }

                if (options.Select(o => o.Value).Distinct().Count() != options.Count)
                    throw new MoodTestException(400, $"Question #{n}: option values must be unique.");
            }
        }

        private static List<MoodQuestion> BuildQuestions(MoodTemplateUpsertDto dto) =>
            dto.Questions
                .Select((q, i) => (q, i))
                .OrderBy(x => x.q.Order).ThenBy(x => x.i)
                .Select((x, idx) =>
                {
                    var type = Enum.Parse<QuestionType>(x.q.QuestionType, true);
                    return new MoodQuestion
                    {
                        QuestionText = x.q.Text.Trim(),
                        QuestionType = type,
                        DisplayOrder = idx + 1,
                        IsInverted = x.q.IsInverted,
                        AddedAt = DateTime.UtcNow,
                        Options = type == QuestionType.Text
                            ? new List<MoodQuestionOption>()
                            : (x.q.Options ?? new())
                                .OrderBy(o => o.Order)
                                .Select((o, oidx) => new MoodQuestionOption
                                {
                                    Text = o.Text.Trim(),
                                    Value = o.Value,
                                    DisplayOrder = oidx + 1
                                }).ToList()
                    };
                }).ToList();

        // Score: average of the answers normalised to 0-100 (higher = better mood, inverted questions flipped).
        // Labels: share of answers that were positive / neutral / low.
        private static void ApplyScoring(MoodTestResult result, List<double> normalized)
        {
            if (normalized.Count == 0)
                return;

            var score = (int)Math.Round(normalized.Average());
            result.Score = score;

            result.Feedback = score switch
            {
                >= 67 => "You seem to be in a good place today. Keep doing what works for you.",
                >= 34 => "A mixed day. Notice what helps and take it one step at a time.",
                _ => "Today looks hard. Consider talking to your therapist or someone you trust."
            };

            var groups = new[]
            {
                ("Positive", normalized.Count(v => v >= 67)),
                ("Neutral",  normalized.Count(v => v >= 34 && v < 67)),
                ("Low",      normalized.Count(v => v < 34)),
            };

            foreach (var (label, count) in groups.Where(g => g.Item2 > 0))
                result.Labels.Add(new MoodTestResultLabel
                {
                    Label = label,
                    Percentage = Math.Round(count * 100.0 / normalized.Count, 1)
                });
        }

        private static MoodLabelDto ToDto(MoodTestResultLabel l) =>
            new() { Label = l.Label, Percentage = l.Percentage };

        private static MoodTemplateDto ToDto(MoodTestTemplate t) => new()
        {
            Id = t.Id,
            Title = t.Title,
            Description = t.Description,
            Questions = t.Questions.Select(q => new MoodQuestionDto
            {
                Id = q.Id,
                QuestionText = q.QuestionText,
                QuestionType = q.QuestionType.ToString(),
                IsInverted = q.IsInverted,
                Options = q.Options.Select(o => new MoodOptionDto
                {
                    Id = o.Id,
                    Text = o.Text,
                    Value = o.Value,
                    DisplayOrder = o.DisplayOrder
                }).ToList()
            }).ToList()
        };
    }
}
