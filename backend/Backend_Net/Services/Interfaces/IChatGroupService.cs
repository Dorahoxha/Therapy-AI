using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IChatGroupService
    {
        Task<List<ChatGroupDto>> GetMyGroupsAsync(int psychologistId);
        //Task<ChatGroupDto> CreateGroupAsync (ChatGroupDto chatGroupDto);
        Task<ChatGroupDto> CreateGroupAsync(int psychologistId, string name);

        Task<bool> RenameGroupAsync(int groupId , int psychologistId , string newName);

        Task<bool> DeleteGroupAsync(int groupId, int psychologistId);
    }

}
