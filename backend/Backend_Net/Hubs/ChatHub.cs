using Backend_Net.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Backend_Net.Hubs
{
    [Authorize]
    public class ChatHub : Hub
    {

        private static readonly HashSet<string> OnlineUsers = new();

        // So in the Hubs/ there is the presenceTracker that return bool with the function to check the status of the presence in the chat
        public override async Task OnConnectedAsync()
        {
            Console.WriteLine("🔌 Client connected to ChatHub");

            if (!Context.User.Identity.IsAuthenticated)
            {
                Console.WriteLine("❌ User NOT authenticated in SignalR!");
                return;
            }

            Console.WriteLine("👤 Authenticated user:");
            Console.WriteLine($"UserIdentifier = {Context.UserIdentifier}");

            foreach (var claim in Context.User.Claims)
                Console.WriteLine($" - {claim.Type} = {claim.Value}");


            var userId = Context.User.FindFirst("uid")?.Value;

            // Sending the status of the partner
            if (!string.IsNullOrEmpty(userId))
            {
                Console.WriteLine($"🟢 Sending UserOnline for user {userId}");
                await Clients.All.SendAsync("UserOnline", userId);

                await base.OnConnectedAsync();
            }
        }


        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            if (Context.UserIdentifier == null)
            {
                Console.WriteLine("⚠️ OnDisconnected: UserIdentifier was null (likely failed authentication or negotiation).");
                return;
            }

            if (!int.TryParse(Context.UserIdentifier, out var userId))
            {
                Console.WriteLine($"⚠️ OnDisconnected: Could not parse UserIdentifier: {Context.UserIdentifier}");
                return;
            }

            var isOffline = await PresenceTracker.UserDisconnected(userId, Context.ConnectionId);

            if (isOffline)
            {
                await Clients.All.SendAsync("UserOffline", userId);



                if (!string.IsNullOrEmpty(userId.ToString()))
                {
                    Console.WriteLine($"🔴 Sending UserOffline for user {userId}");
                    await Clients.All.SendAsync("UserOffline", userId);
                }

                await base.OnDisconnectedAsync(exception);
            }
        }




        /// <summary>
        /// Join a chat session room , this makes it to connect user together 
        /// </summary>
        /// <param name="sessionId"></param>
        /// <returns></returns>

        // Join a chat session room
        public async Task JoinChatSession(int sessionId)
        {
            try
            {
                Console.WriteLine($"➡️ JoinChatSession called by User {Context.UserIdentifier}, session {sessionId}");

                await Groups.AddToGroupAsync(Context.ConnectionId, $"chat_{sessionId}");

                Console.WriteLine($"✔️ User {Context.UserIdentifier} joined group chat_{sessionId}");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ JoinChatSession error: {ex.Message}");
                throw; // important so client sees the error
            }
        }


        // Leave chat session room
        public async Task LeaveChatSession(int sessionId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"chat_{sessionId}");
        }

        // Broadcast new message to users in the session
        public async Task BroadcastMessage(int sessionId, object message)
        {
            await Clients.Group($"chat_{sessionId}")
                .SendAsync("ReceiveMessage", message);
        }

        // Methods for the notification , since is real time should be done by signalR , hence in the hub
        public async Task SendNotification(int userId, NotificationDto notification)
        {
            await Clients.User(userId.ToString())
                .SendAsync("ReceiveNotification", notification);
        }

        public async Task SendCriticalAlert(int userId, NotificationDto notification)
        {
            await Clients.User(userId.ToString())
                .SendAsync("ReceiveCriticalAlert", notification);
        }


        public async Task NotifyOffline()
        {
            var userId = Context.User?.FindFirst("uid")?.Value;
            if (int.TryParse(userId, out var id))
                await Clients.All.SendAsync("UserOffline", id);
        }


        public async Task SendUnreadCount(int userId, int count)
        {
            await Clients.User(userId.ToString())
                .SendAsync("ReceiveUnreadCount", count);
        }
    }
}
