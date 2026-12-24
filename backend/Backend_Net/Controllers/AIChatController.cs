using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using  Backend_Net.Services.OpenAI.Chat;
using Backend_Net.Enums;
namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AIChatController : Controller
    {

        private readonly IAIChatService _chatService;
        private readonly ILogger<AIChatController> _logger;

        public AIChatController(
            IAIChatService chatService,
            ILogger<AIChatController> logger)
        {
            _chatService = chatService;
            _logger = logger;
        }


        // Get messages like in the chatcontroller
   
        // 1️. Get or implicitly create session (optional endpoint)
        [HttpGet("session")]
        public async Task<IActionResult> GetOrCreateSession()
        {
            var CurrentUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var session = await _chatService.GetOrCreateAiSessionAsync(CurrentUserId);

            return Ok(new
            {
                chatSessionId = session.Id,
                createdAt = session.CreatedAt
            });
        }

        [HttpGet("messages")]
        public async Task<IActionResult> GetAiMessages(int chatSessionId)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var messages = await _chatService.GetAiMessagesAsync(
                chatSessionId,
                userId
            );

            return Ok(messages.Select(m => new
            {
                m.Id,
                m.ChatSessionId,
                m.SenderId,
                m.ReceiverId,
                text = m.Content,
                messageType = m.MessageType.ToString(),
                m.SentAt,
                m.IsRead
            }));
        }



        // The send method

        [HttpPost("send")]
        public async Task<ActionResult<ChatAIResponseDto>> SendToAi(
            [FromBody] ChatAIRequestDto dto,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(dto.Message))
                return BadRequest("Message cannot be empty.");

            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            try
            {
                var response = await _chatService.SendUserMessageToAIAsync(
                    userId,
                    dto.ChatSessionId,
                    dto.Message.Trim(),
                    cancellationToken
                );

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AI chat failed.");
                return StatusCode(500, "Chat service unavailable.");
            }
        }
    }
}

