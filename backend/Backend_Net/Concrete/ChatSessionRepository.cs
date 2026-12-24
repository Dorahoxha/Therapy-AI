using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Concrete
{
    public class ChatSessionRepository : EntitiesRepository<ChatSession>, IChatSessionRepository
    {
        private readonly IApplicationDbContext _context;

        public ChatSessionRepository(IApplicationDbContext context) : base(context)
        {
            _context = context;
        }

 

        public async Task<ChatSession?> GetByIdWithUsersAsync(int sessionId)
        {
            return await _context.Set<ChatSession>()
                .Include(s => s.Patient)
                .Include(s => s.Psychologist)
                .Include(m => m.Messages)
                .FirstOrDefaultAsync(s => s.Id == sessionId);
        }

        public async Task<ChatSession?> GetBetweenUsersAsync(int patientUserId, int psychologistUserId)
        {
            return await _context.Set<ChatSession>()
                .Include(s => s.Patient)
                .Include(s => s.Psychologist)
                .FirstOrDefaultAsync(s =>
                    s.Patient.UserId == patientUserId &&
                    s.Psychologist.UserId == psychologistUserId);
        }

        public async Task<List<ChatSession>> GetUserSessionAsync(int userId)
        {
            return await _context.Set<ChatSession>()
                .Include(s => s.Patient)
                    .ThenInclude(p => p.User)
                .Include(s => s.Psychologist)
                    .ThenInclude(p => p.User)
                .Include(s => s.Messages)
                .Where(s =>
                    s.SessionType == SessionType.Psychologist &&
                    (
                        s.Patient.UserId == userId ||
                        (s.Psychologist != null && s.Psychologist.UserId == userId)
                    )
                )
                .ToListAsync();
        }


        // AI
        public async Task<ChatSession?> GetAiSessionByPatientAsync(int patientId)
        {
            return await _context.Set<ChatSession>()
                .Include(s => s.Messages)
                .FirstOrDefaultAsync(s =>
                    s.Patient.Id == patientId &&
                    s.SessionType == SessionType.AI &&
                    s.Status == ChatStatus.Active
                );
        }

        public async Task<List<ConversationSummaryDto>> GetPsychologistConversationsAsync(int psychologistId, int? groupId)
        {

            var query = _context.Set<ChatSession>()
        .AsNoTracking()
        .Include(cs => cs.Patient)
            .ThenInclude(p => p.User)
        .Where(cs => cs.PsychologistId == psychologistId);

            //  GROUP FILTER
            if (groupId.HasValue)
            {
                query = query.Where(cs => cs.ChatGroupId == groupId.Value);
            }


            return await query
            .Select(cs => new ConversationSummaryDto
            {
                ChatSessionId = cs.Id,

                PatientId = cs.PatientId,
                PatientUserId = cs.Patient.UserId,
                PatientName = cs.Patient.User.FullName,
                    //PatientAvatarUrl = cs.Patient.User.ProfilePicture == null
                    //    ? null
                    //    : $"{_config.ApiBaseUrl}/uploads/avatars/{cs.Patient.User.ProfilePicture}",
                    PatientAvatarUrl = cs.Patient.User.ProfilePicture, // 👈 use web URL directly

                    LastMessage = cs.Messages
                        .OrderByDescending(m => m.SentAt)
                        .Select(m => m.Content)
                        .FirstOrDefault() ?? "",

                    LastMessageTime = cs.Messages
                        .OrderByDescending(m => m.SentAt)
                        .Select(m => m.SentAt)
                        .FirstOrDefault(),

                    UnreadCount = cs.Messages.Count(m =>
                        !m.IsRead &&
                        m.ReceiverId == cs.Psychologist.UserId &&
                        m.MessageType == MessageType.UserToPsychologist

                    ),
                    ChatGroupId = cs.ChatGroupId
            })
                .OrderByDescending(c => c.LastMessageTime)
                .ToListAsync();
        }

        public async Task<ChatSession?>GetByIdAsync(int chatSessionId)
        {
            return  await _context.Set<ChatSession>().FirstOrDefaultAsync(cs => cs.Id == chatSessionId );
        }
        


    }
}
