namespace Backend_Net.Hubs
{
    public static class PresenceTracker
    {
        // userId → connectionIds
        private static readonly Dictionary<int, HashSet<string>> OnlineUsers = new();

        public static Task<bool> UserConnected(int userId, string connectionId)
        {
            lock (OnlineUsers)
            {
                if (!OnlineUsers.TryGetValue(userId, out var connections))
                {
                    connections = new HashSet<string>();
                    OnlineUsers[userId] = connections;
                }

                connections.Add(connectionId);

                // return true means "user just appeared online"
                return Task.FromResult(connections.Count == 1);
            }
        }

        public static Task<bool> UserDisconnected(int userId, string connectionId)
        {
            lock (OnlineUsers)
            {
                if (!OnlineUsers.TryGetValue(userId, out var connections))
                    return Task.FromResult(false);

                connections.Remove(connectionId);

                if (connections.Count == 0)
                {
                    OnlineUsers.Remove(userId);
                    return Task.FromResult(true); // user is now offline
                }

                return Task.FromResult(false);
            }
        }

        public static Task<bool> IsOnline(int userId)
        {
            lock (OnlineUsers)
            {
                return Task.FromResult(OnlineUsers.ContainsKey(userId));
            }
        }
    }

}
