using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using System;
using Microsoft.EntityFrameworkCore;


namespace Backend_Net.Concrete
{
    public class ChatGroupRepository : EntitiesRepository<ChatGroup>,IChatGroupRepository
    {
        private readonly IApplicationDbContext _context;

        public ChatGroupRepository(IApplicationDbContext context) : base(context)
        {
            _context = context;
        }


        public async Task<List<ChatGroupDto>> GetGroupsForPsychologistAsync(int psychologistId)
        {
            return await _context.Set<ChatGroup>()
                .Where(g => g.Psychologist.PsychologistId == psychologistId)
                .Select(g => new ChatGroupDto
                {
                    Id = g.Id,
                    Name = g.Name,

                    ChatCount = _context.Set<ChatSession>().Count(cs => cs.ChatGroupId.HasValue && cs.ChatGroupId == g.Id),

                    //UnreadCount = g.ChatSessions
                    //    .SelectMany(cs => cs.Messages)
                    //    .Count(m =>
                    //        m.ReceiverId == psychologistUserId &&
                    //        !m.IsRead)
                })
                .OrderBy(g => g.Name)
                .ToListAsync();
        }

        public async Task<ChatGroup?> GetByIdAsync(int groupId)
        {
            return await _context.Set<ChatGroup>()
                
                .FirstOrDefaultAsync(c => c.Id == groupId);
        }
    }

}
