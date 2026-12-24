using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationsController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        private int GetUserId()
        {
            var uidClaim = User.FindFirst("uid");

            if (uidClaim == null)
                throw new Exception("JWT does not contain 'uid' claim.");

            return int.Parse(uidClaim.Value);
        }



        // ------------------------------------------------------------
        // 1. GET ALL NOTIFICATIONS FOR CURRENT USER
        // ---------------------------------------------------------m---
        [HttpGet("getMyNotifications")]
        public async Task<IActionResult> GetMyNotifications()
        {
            int userId = GetUserId();

            var notifications = await _notificationService.GetNotificationsAsync(userId);

            //var mapped = notifications.Select(NotificationDto.);

            return Ok(notifications);
        }

        // ------------------------------------------------------------
        // 2. GET UNREAD COUNT
        // ------------------------------------------------------------
        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            int userId = GetUserId();

            int count = await _notificationService.GetUnreadCountAsync(userId);

            return Ok(new { unread = count });
        }

        // ------------------------------------------------------------
        // 3. MARK AS READ
        // ------------------------------------------------------------
        [HttpPost("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            int userId = GetUserId();

            var result = await _notificationService.MarkAsReadAsync(id, userId);

            if (!result)
                return NotFound("Notification not found or unauthorized.");

            return Ok(new { message = "Notification marked as read." });
        }

        // ------------------------------------------------------------
        // 4. DELETE NOTIFICATION
        // ------------------------------------------------------------
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteNotification(int id)
        {
            int userId = GetUserId();

            var result = await _notificationService.DeleteAsync(id, userId);

            if (!result)
                return NotFound("Notification not found or unauthorized.");

            return Ok(new { message = "Notification deleted." });
        }


        //Testing for claims received by jwt 
        [HttpGet("debug-claims")]
        public IActionResult DebugClaims()
        {
            var claims = User.Claims.Select(c => new { c.Type, c.Value });
            return Ok(claims);
        }

    }
}
