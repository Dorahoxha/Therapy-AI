using Backend_Net.DTO;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Abstract
{
    public interface IChatGroupRepository : IEntitiesRepository<ChatGroup>
    {
        Task<List<ChatGroupDto>> GetGroupsForPsychologistAsync(int psychologistUserId);
        Task<ChatGroup?> GetByIdAsync(int groupId);
       
    }

}
