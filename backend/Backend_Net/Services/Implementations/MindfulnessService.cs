using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Backend_Net.Services.Interfaces;
using System.Text.RegularExpressions;

namespace Backend_Net.Services.Implementations
{
    public class MindfulnessService : IMindfulnessService
    {
        private static readonly Dictionary<string, MediaType> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            [".mp4"] = MediaType.Video, [".m4v"] = MediaType.Video, [".mov"] = MediaType.Video, [".webm"] = MediaType.Video,
            [".mp3"] = MediaType.Audio, [".m4a"] = MediaType.Audio, [".wav"] = MediaType.Audio,
            [".aac"] = MediaType.Audio, [".ogg"] = MediaType.Audio,
        };

        private static readonly Regex YouTubeId = new(
            @"^(?:https?://)?(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        private readonly IMindfulnessRepository _repo;
        private readonly IMediaStorage _storage;

        public MindfulnessService(IMindfulnessRepository repo, IMediaStorage storage)
        {
            _repo = repo;
            _storage = storage;
        }

        // =====================================================
        // Browsing
        // =====================================================

        public async Task<List<MindfulnessExerciseListDto>> GetPublishedAsync(string baseUrl) =>
            (await _repo.GetPublishedAsync()).Select(e => ToListDto(e, baseUrl)).ToList();

        public async Task<MindfulnessExerciseDetailsDto> GetDetailsAsync(int id, string role, string baseUrl)
        {
            var e = await _repo.GetAsync(id) ?? throw new MindfulnessException(404, "Exercise not found.");

            // Drafts are only visible to staff.
            if (!e.IsPublished && !IsStaff(role))
                throw new MindfulnessException(404, "Exercise not found.");

            var (playback, embed, watch) = MediaLinks(e, baseUrl);

            return new MindfulnessExerciseDetailsDto
            {
                Id = e.Id,
                Title = e.Title,
                Description = e.Description,
                ThumbnailUrl = Absolute(e.ThumbnailUrl, baseUrl),
                DurationInMinutes = e.DurationInMinutes,
                Category = e.Category.ToString(),
                Level = e.Level.ToString(),
                MediaType = e.MediaType.ToString(),
                MediaProvider = e.MediaProvider.ToString(),
                PlaybackUrl = playback,
                EmbedUrl = embed,
                WatchUrl = watch
            };
        }

        // =====================================================
        // Management
        // =====================================================

        public async Task<List<MindfulnessExerciseAdminDto>> GetForManagementAsync(int userId, string role, bool mine, string baseUrl)
        {
            // Psychologists only ever see their own; admins can see everyone's.
            var onlyMine = role != "Admin" || mine;
            var list = await _repo.GetForManagementAsync(onlyMine ? userId : null);
            return list.Select(e => ToAdminDto(e, baseUrl)).ToList();
        }

        public async Task<MindfulnessExerciseAdminDto> CreateAsync(int userId, SaveMindfulnessExerciseRequest request, string baseUrl)
        {
            Validate(request);

            var e = new MindfulnessExercise
            {
                SuggestedById = userId,
                IsPublished = false // an admin publishes it
            };
            Apply(e, request);

            await _repo.AddAsync(e);
            await _repo.SaveChangesAsync();
            return ToAdminDto(e, baseUrl);
        }

        public async Task<MindfulnessExerciseAdminDto> UpdateAsync(int id, int userId, string role, SaveMindfulnessExerciseRequest request, string baseUrl)
        {
            Validate(request);

            var e = await GetOwnedAsync(id, userId, role);
            Apply(e, request);
            e.LastUpdatedById = userId;
            e.UpdatedAt = DateTime.UtcNow;

            if (role == "Admin" && request.IsPublished.HasValue)
                e.IsPublished = request.IsPublished.Value;

            await _repo.SaveChangesAsync();
            return ToAdminDto(e, baseUrl);
        }

        public async Task SetPublishedAsync(int id, int userId, bool publish)
        {
            var e = await _repo.GetAsync(id) ?? throw new MindfulnessException(404, "Exercise not found.");

            if (publish && e.MediaProvider == MediaProvider.None)
                throw new MindfulnessException(400, "Add media (upload a file or a YouTube link) before publishing.");

            e.IsPublished = publish;
            e.LastUpdatedById = userId;
            e.UpdatedAt = DateTime.UtcNow;
            await _repo.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id, int userId, string role)
        {
            var e = await GetOwnedAsync(id, userId, role);

            e.IsDeleted = true;
            e.IsPublished = false;
            e.DeletedById = userId;
            e.UpdatedAt = DateTime.UtcNow;
            await _repo.SaveChangesAsync();

            // Sessions keep their history; the file itself is no longer needed.
            if (e.MediaProvider == MediaProvider.DirectFile && e.MediaUrl != null)
                _storage.Delete(e.MediaUrl);
        }

        public async Task<MindfulnessExerciseAdminDto> UploadMediaAsync(int id, int userId, string role, IFormFile file, string baseUrl)
        {
            var e = await GetOwnedAsync(id, userId, role);

            if (file == null || file.Length == 0)
                throw new MindfulnessException(400, "No file was uploaded.");

            var ext = Path.GetExtension(file.FileName);
            if (string.IsNullOrEmpty(ext) || !AllowedExtensions.TryGetValue(ext, out var type))
                throw new MindfulnessException(400, "Unsupported file type. Use mp4, m4v, mov, webm, mp3, m4a, wav, aac or ogg.");

            var contentType = file.ContentType ?? "";
            if (contentType != "application/octet-stream" && !contentType.StartsWith("video/") && !contentType.StartsWith("audio/"))
                throw new MindfulnessException(400, "The file must be a video or audio file.");

            var previous = e.MediaProvider == MediaProvider.DirectFile ? e.MediaUrl : null;

            e.MediaUrl = await _storage.SaveAsync(file, ext.ToLowerInvariant());
            e.MediaProvider = MediaProvider.DirectFile;
            e.MediaType = type;
            e.LastUpdatedById = userId;
            e.UpdatedAt = DateTime.UtcNow;

            await _repo.SaveChangesAsync();

            if (previous != null)
                _storage.Delete(previous);

            return ToAdminDto(e, baseUrl);
        }

        // =====================================================
        // Sessions
        // =====================================================

        public async Task<StartMindfulSessionResponse> StartSessionAsync(int exerciseId, int userId)
        {
            var e = await _repo.GetAsync(exerciseId);
            if (e == null || !e.IsPublished)
                throw new MindfulnessException(404, "Exercise not found.");

            var session = new MindfulSession
            {
                PatientId = userId,
                ExerciseId = e.Id,
                StartedAt = DateTime.UtcNow
            };

            await _repo.AddSessionAsync(session);
            await _repo.SaveChangesAsync();

            return new StartMindfulSessionResponse { SessionId = session.Id, StartedAt = session.StartedAt };
        }

        public async Task CompleteSessionAsync(int sessionId, int userId, CompleteMindfulSessionRequest request)
        {
            var s = await _repo.GetSessionAsync(sessionId);
            if (s == null || s.PatientId != userId)
                throw new MindfulnessException(404, "Session not found.");

            if (request.CompletionPercent is < 0 or > 100)
                throw new MindfulnessException(400, "completionPercent must be between 0 and 100.");
            if (request.ActualDurationSeconds is < 0)
                throw new MindfulnessException(400, "actualDurationSeconds cannot be negative.");

            // Completing twice (e.g. auto-complete then a tap) keeps the first completion time.
            s.CompletedAt ??= DateTime.UtcNow;
            s.CompletionPercent = request.CompletionPercent ?? 100;
            s.ActualDurationSeconds = request.ActualDurationSeconds;
            s.UserFeedback = string.IsNullOrWhiteSpace(request.UserFeedback)
                ? null
                : request.UserFeedback.Trim()[..Math.Min(2000, request.UserFeedback.Trim().Length)];
            s.UpdatedAt = DateTime.UtcNow;

            await _repo.SaveChangesAsync();
        }

        public async Task<List<MindfulSessionListItemDto>> GetMySessionsAsync(int userId, DateTime? from, DateTime? to)
        {
            var sessions = await _repo.GetSessionsAsync(userId, from?.ToUniversalTime(), to?.ToUniversalTime());

            return sessions.Select(s => new MindfulSessionListItemDto
            {
                Id = s.Id,
                ExerciseId = s.ExerciseId,
                ExerciseTitle = s.Exercise.Title,
                Category = s.Exercise.Category.ToString(),
                StartedAt = Utc(s.StartedAt),
                CompletedAt = s.CompletedAt.HasValue ? Utc(s.CompletedAt.Value) : null,
                IsCompleted = s.CompletedAt != null,
                ActualDurationSeconds = s.ActualDurationSeconds,
                CompletionPercent = s.CompletionPercent
            }).ToList();
        }

        public async Task<MyProgressDto> GetMyProgressAsync(int userId, DateTime? from, DateTime? to)
        {
            var sessions = await _repo.GetSessionsAsync(userId, from?.ToUniversalTime(), to?.ToUniversalTime());
            var completed = sessions.Where(s => s.CompletedAt != null).ToList();

            // Minutes actually spent when known, otherwise the exercise's length.
            var minutes = completed.Sum(s => s.ActualDurationSeconds.HasValue
                ? s.ActualDurationSeconds.Value / 60.0
                : s.Exercise.DurationInMinutes);

            var days = completed.Select(s => s.CompletedAt!.Value.Date).Distinct().OrderBy(d => d).ToList();
            var (current, best) = Streaks(days, DateTime.UtcNow.Date);

            return new MyProgressDto
            {
                TotalSessions = sessions.Count,
                CompletedSessions = completed.Count,
                TotalMinutesCompleted = (int)Math.Round(minutes),
                CurrentStreakDays = current,
                BestStreakDays = best,
                CompletedByCategory = completed
                    .GroupBy(s => s.Exercise.Category.ToString())
                    .ToDictionary(g => g.Key, g => g.Count())
            };
        }

        // =====================================================
        // Helpers
        // =====================================================

        private static bool IsStaff(string role) => role is "Psychologist" or "Admin";

        private async Task<MindfulnessExercise> GetOwnedAsync(int id, int userId, string role)
        {
            var e = await _repo.GetAsync(id) ?? throw new MindfulnessException(404, "Exercise not found.");

            if (role != "Admin" && e.SuggestedById != userId)
                throw new MindfulnessException(403, "You can only change your own exercises.");

            return e;
        }

        private static void Validate(SaveMindfulnessExerciseRequest r)
        {
            if (string.IsNullOrWhiteSpace(r.Title) || r.Title.Trim().Length > 200)
                throw new MindfulnessException(400, "Title is required (max 200 characters).");
            if (string.IsNullOrWhiteSpace(r.Description) || r.Description.Trim().Length > 2000)
                throw new MindfulnessException(400, "Description is required (max 2000 characters).");
            if (r.DurationInMinutes is < 1 or > 600)
                throw new MindfulnessException(400, "Duration must be between 1 and 600 minutes.");
            if (!Enum.IsDefined(typeof(Category), r.Category))
                throw new MindfulnessException(400, "Unknown category.");
            if (!Enum.IsDefined(typeof(ExerciseLevel), r.Level))
                throw new MindfulnessException(400, "Unknown level.");
            if (!Enum.IsDefined(typeof(MediaType), r.MediaType))
                throw new MindfulnessException(400, "Unknown media type.");
            if (r.ThumbnailUrl?.Length > 500)
                throw new MindfulnessException(400, "Thumbnail URL is too long.");
            if (!string.IsNullOrWhiteSpace(r.MediaUrl) && YouTubeVideoId(r.MediaUrl) == null)
                throw new MindfulnessException(400, "Only YouTube links are supported here. Use the upload for files.");
        }

        private static void Apply(MindfulnessExercise e, SaveMindfulnessExerciseRequest r)
        {
            e.Title = r.Title.Trim();
            e.Description = r.Description.Trim();
            e.Category = (Category)r.Category;
            e.Level = (ExerciseLevel)r.Level;
            e.DurationInMinutes = r.DurationInMinutes;
            e.MediaType = (MediaType)r.MediaType;
            e.ThumbnailUrl = string.IsNullOrWhiteSpace(r.ThumbnailUrl) ? null : r.ThumbnailUrl.Trim();

            // A YouTube link replaces the media; no link leaves the current media untouched.
            if (!string.IsNullOrWhiteSpace(r.MediaUrl))
            {
                e.MediaUrl = r.MediaUrl.Trim();
                e.MediaProvider = MediaProvider.YouTube;
            }
        }

        private static string? YouTubeVideoId(string url)
        {
            var m = YouTubeId.Match(url.Trim());
            return m.Success ? m.Groups[1].Value : null;
        }

        private static string? Absolute(string? url, string baseUrl)
        {
            if (string.IsNullOrWhiteSpace(url)) return null;
            return url.StartsWith("/") ? baseUrl + url : url;
        }

        private static (string playback, string? embed, string? watch) MediaLinks(MindfulnessExercise e, string baseUrl)
        {
            switch (e.MediaProvider)
            {
                case MediaProvider.DirectFile:
                    return (Absolute(e.MediaUrl, baseUrl) ?? "", null, null);

                case MediaProvider.YouTube:
                    var id = e.MediaUrl == null ? null : YouTubeVideoId(e.MediaUrl);
                    if (id == null) return ("", null, null);
                    var watch = $"https://www.youtube.com/watch?v={id}";
                    return (watch, $"https://www.youtube.com/embed/{id}", watch);

                default:
                    return ("", null, null);
            }
        }

        // current = consecutive days ending today (or yesterday); best = longest run ever.
        private static (int current, int best) Streaks(List<DateTime> days, DateTime today)
        {
            if (days.Count == 0) return (0, 0);

            int best = 1, run = 1;
            for (int i = 1; i < days.Count; i++)
            {
                run = (days[i] - days[i - 1]).Days == 1 ? run + 1 : 1;
                best = Math.Max(best, run);
            }

            var last = days[^1];
            if ((today - last).Days > 1) return (0, best);

            int current = 1;
            for (int i = days.Count - 1; i > 0 && (days[i] - days[i - 1]).Days == 1; i--)
                current++;

            return (current, best);
        }

        private static DateTime Utc(DateTime d) => DateTime.SpecifyKind(d, DateTimeKind.Utc);

        private static MindfulnessExerciseListDto ToListDto(MindfulnessExercise e, string baseUrl) => new()
        {
            Id = e.Id,
            Title = e.Title,
            ThumbnailUrl = Absolute(e.ThumbnailUrl, baseUrl),
            DurationInMinutes = e.DurationInMinutes,
            Category = e.Category.ToString(),
            Level = e.Level.ToString(),
            MediaType = e.MediaType.ToString(),
            MediaProvider = e.MediaProvider.ToString()
        };

        private static MindfulnessExerciseAdminDto ToAdminDto(MindfulnessExercise e, string baseUrl) => new()
        {
            Id = e.Id,
            Title = e.Title,
            Description = e.Description,
            Category = e.Category.ToString(),
            Level = e.Level.ToString(),
            DurationInMinutes = e.DurationInMinutes,
            MediaType = e.MediaType.ToString(),
            MediaProvider = e.MediaProvider.ToString(),
            MediaUrl = Absolute(e.MediaUrl, baseUrl),
            ThumbnailUrl = Absolute(e.ThumbnailUrl, baseUrl),
            IsPublished = e.IsPublished,
            CreatedAt = Utc(e.CreatedAt)
        };
    }
}
