using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Services.Implementations
{
    public class ChatGroupService : IChatGroupService
    {
        private readonly IChatGroupRepository _chatGroupRepository;

        public ChatGroupService(IChatGroupRepository chatGroupRepository)
        {
            _chatGroupRepository = chatGroupRepository;
        }

        public async Task<List<ChatGroupDto>> GetMyGroupsAsync(int psychologistId)
        {
            return await _chatGroupRepository.GetGroupsForPsychologistAsync(psychologistId);
        }

        public async Task<ChatGroupDto> CreateGroupAsync(int psychologistId, string name)
        {
            var entity = new ChatGroup
            {
                Name = name,
                PsychologistId = psychologistId,
                CreatedAt = DateTime.UtcNow
            };

            await _chatGroupRepository.AddAsync(entity);

            return new ChatGroupDto
            {
                Id = entity.Id,
                Name = entity.Name,
                ChatCount = 0,
                UnreadCount = 0
            };
        }

        public async Task<bool> RenameGroupAsync(int groupId, int psychologistId, string newName)
        {
            var group = await _chatGroupRepository.GetByIdAsync(groupId);

            if (group == null || group.PsychologistId != psychologistId)
                return false;

            group.Name = newName;
            await _chatGroupRepository.SaveChangesAsync();

            return true;
        }

        public async Task<bool> DeleteGroupAsync(int groupId, int psychologistId)
        {
            var group = await _chatGroupRepository.GetByIdAsync(groupId);

            if (group == null || group.PsychologistId != psychologistId)
                return false;

            await _chatGroupRepository.RemoveAsync(group);

            return true;
        }



    }

}
