
using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;


using System.IdentityModel.Tokens.Jwt;
using Backend_Net.Services.Implementations;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ChatController : Controller
    {
        private readonly IChatService _chatService;
        private readonly IChatGroupService _chatGroupService;
        private readonly IPsychologistRepository _psychologistRepo;

        public ChatController(IChatService chatService, IPsychologistRepository psychologistRepo, IChatGroupService chatGroupService)
        {
            _chatService = chatService;
            _psychologistRepo = psychologistRepo;
            _chatGroupService = chatGroupService;
        }

        //       private int CurrentUserId =>    // Need later to implemented
        ////int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        //       int.Parse(User.FindFirst(JwtRegisteredClaimNames.Sub)!.Value);

        private int CurrentUserId =>
        int.Parse(User.FindFirst("uid")!.Value);


        // ------------------------------------------------------
        // Get all chat sessions of the user
        // ------------------------------------------------------
        [HttpGet("GetUserChatSessions")]   // this is not used anywhere need to fix this

        public async Task<IActionResult> GetUserChatSessions()
        {
            var sessions = await _chatService.GetUserSessionsAsync(CurrentUserId);

            var response = sessions.Select(s => new
            {
                chatSessionId = s.Id,
                partnerId = s.Patient.UserId == CurrentUserId
                            ? s.Psychologist.UserId
                            : s.Patient.UserId,
                partnerName = s.Patient.UserId == CurrentUserId
                            ? $"{s.Psychologist.User.FirstName} {s.Psychologist.User.LastName}"
                            : $"{s.Patient.User.FirstName} {s.Patient.User.LastName}",
                //lastMessage = s.Messages.OrderByDescending(m => m.SentAt).FirstOrDefault()?.Content,
                //lastMessageAt = s.Messages.OrderByDescending(m => m.SentAt).FirstOrDefault()?.SentAt   // this could be used later as a whatsapp message , if we have multiple sessions 
            });

            return Ok(response);
        }

        // ------------------------------------------------------
        // Get messages for one session
        // ------------------------------------------------------
        [HttpGet("GetMessages")]
        public async Task<IActionResult> GetMessages(int chatSessionId)
        {
            var messages = await _chatService.GetMessagesAsync(chatSessionId);
            return Ok(messages.Select(m => new
            {
                m.Id,
                m.ChatSessionId,
                m.SenderId,
                m.ReceiverId,
                m.ParentMessageId,
                text = m.Content,
                messageType = m.MessageType.ToString(),
                m.SentAt,
                m.IsRead,
                m.AttachmentUrl
            }));
        }

        // ------------------------------------------------------
        // Send message
        // ------------------------------------------------------
        [HttpPost("SendMessage")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDto dto)
        {
            var senderId = CurrentUserId;
            var msg = await _chatService.SendMessageAsync(senderId, dto);
            return Ok(new { messageId = msg.Id });
        }


        [HttpGet("debug-token")]
        public IActionResult DebugToken()
        {
            return Ok(new
            {
                token = Request.Headers["Authorization"].ToString(),
                claims = User.Claims.Select(c => new { c.Type, c.Value })
            });
        }


        // method for creating the whatsapp style for the patient 
        [Authorize(Roles = "Psychologist")]
        [HttpGet("my-conversations")]
        public async Task<IActionResult> GetMyConversations([FromQuery] int? groupId)
        {
            Console.WriteLine("Inbox endpoint hit");
            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();

            var conversations = await _chatService
                .GetMyConversationsAsync(psychologist.PsychologistId, groupId);

            return Ok(conversations);
        }

       

            [Authorize(Roles = "Psychologist")]
            

            [HttpPost("sessions/{chatSessionId}/read")]
            public async Task<IActionResult> MarkChatAsRead(int chatSessionId)
            {
                var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);

            if (psychologist == null)
            {
                return Unauthorized();
            }

                var success = await _chatService.MarkChatAsReadAsync(chatSessionId, psychologist.UserId);

                if (!success)
                    return NotFound("Chat session not found or unauthorized.");

                return Ok(new { message = "Messages marked as read." });
            }

        // Groups 
        // ChatGroup can be moved in another controller 
        /// <summary>
        /// Get chat groups for the logged-in psychologist
        /// </summary>
        /// 
        [Authorize(Roles = "Psychologist")]

        [HttpGet("groups")]
        public async Task<IActionResult> GetMyChatGroups()
        {

            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();
            var groups = await _chatGroupService.GetMyGroupsAsync(psychologist.PsychologistId);

            return Ok(groups);
        }

        [Authorize(Roles = "Psychologist")]
        [HttpPost("groups")]
        public async Task<IActionResult> CreateGroup([FromBody] CreateChatGroupDto dto)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();

            var group = await _chatGroupService.CreateGroupAsync(
                psychologist.PsychologistId,
                dto.Name
            );

            return Ok(group);
        }

        [Authorize(Roles = "Psychologist")]
        [HttpPut("groups/{id}")]
        public async Task<IActionResult> RenameGroup(int id, [FromBody] RenameChatGroupDto dto)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();

            var success = await _chatGroupService.RenameGroupAsync(
                id,
                psychologist.PsychologistId,
                dto.Name
            );

            if (!success)
                return NotFound();

            return Ok();
        }

        [Authorize(Roles ="Psychologist")]
        [HttpDelete("groups/{id}")]
        public async Task<IActionResult> DeleteGroup(int id)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();

            var success = await _chatGroupService.DeleteGroupAsync(
                id,
                psychologist.PsychologistId
            );

            if (!success)
                return NotFound();

            return Ok();
        }


        [Authorize(Roles = "Psychologist")]
        [HttpPut("sessions/{chatSessionId}/group")]
        public async Task<IActionResult> AssignChatToGroup( int chatSessionId,[FromBody] AssignChatGroupDto dto)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(CurrentUserId);
            if (psychologist == null)
                return Unauthorized();

            var success = await _chatService.AssignChatToGroupAsync(
                chatSessionId,
                psychologist.PsychologistId,
                dto.GroupId
            );

            if (!success)
                return NotFound();

            return Ok();
        }





    }


}


