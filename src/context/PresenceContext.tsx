import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import * as SignalR from "@microsoft/signalr";
import { getToken } from "utils/auth";
import { isJwtExpired } from "utils/auth";
import { refreshAccessToken } from "utils/authRefresh";
import API from "api/axios";

type PresenceContextType = {
  presence: Record<number, boolean>;
  setUserOnline: (userId: number, isOnline: boolean) => void;
  connection: SignalR.HubConnection | null;
};

const PresenceContext = createContext<PresenceContextType | undefined>(
  undefined,
);

export const PresenceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [presence, setPresence] = useState<Record<number, boolean>>({});
  const hubRef = useRef<SignalR.HubConnection | null>(null);
  const instanceId = useRef(Math.random()); // For debugging

  console.log("🌍 PresenceProvider render");
  console.log("🧬 PresenceProvider instance", instanceId.current);

  const setUserOnline = (userId: number, isOnline: boolean) => {
    setPresence((prev) => {
      // Only update if value actually changed
      if (prev[userId] === isOnline) return prev;

      return {
        ...prev,
        [userId]: isOnline,
      };
    });
  };

  useEffect(() => {
    let connection: SignalR.HubConnection;
    let isMounted = true;

    async function startGlobalHub() {
      if (hubRef.current) {
        console.log("⚠️ Hub already exists, skipping creation");
        return;
      }

      const base = API.defaults.baseURL ?? "";
      const HUB_BASE = base.replace(/\/api\/?$/, "");

      console.log(
        "🔌 [PresenceProvider] Connecting to hub:",
        `${HUB_BASE}/chatHub`,
      );

      connection = new SignalR.HubConnectionBuilder()
        .withUrl(`${HUB_BASE}/chatHub`, {
          accessTokenFactory: async () => {
            let token = await getToken();
            console.log("🔐 accessTokenFactory token exists:", !!token);
            if (!token) {
              console.log("❌ No token found for SignalR.");
              return "";
            }

            if (isJwtExpired(token)) {
              console.log(
                "🔄 Token expired — refreshing before SignalR handshake...",
              );
              const newToken = await refreshAccessToken();
              if (newToken) {
                console.log("🟢 Token refreshed for SignalR.");
                token = newToken;
              } else {
                console.log(
                  "❌ Refresh token failed — cannot authenticate SignalR.",
                );
                return "";
              }
            }
            return token;
          },
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: (retryContext) => {
            // Exponential backoff with max 30s
            if (retryContext.elapsedMilliseconds < 60000) {
              return Math.min(
                1000 * Math.pow(2, retryContext.previousRetryCount),
                30000,
              );
            }
            // Stop retrying after 1 minute
            return null;
          },
        })
        .configureLogging(SignalR.LogLevel.Information) // Reduce logging noise
        .build();

      hubRef.current = connection;

      // --- Handle online/offline events ---
      connection.on("UserOnline", (id: string | number) => {
        if (!isMounted) return;
        const userId = Number(id);
        console.log("🟢 UserOnline:", userId);
        setUserOnline(userId, true);
      });

      connection.on("UserOffline", (id: string | number) => {
        if (!isMounted) return;
        const userId = Number(id);
        console.log("🔴 UserOffline:", userId);
        setUserOnline(userId, false);
      });

      // --- Handle reconnection events ---
      connection.onreconnecting((error) => {
        console.log("⚠️ SignalR reconnecting...", error?.message);
      });

      // connection.onreconnected((connectionId) => {
      //   console.log("✅ SignalR reconnected:", connectionId);
      // });
      connection.onreconnected(async (connectionId) => {
        console.log("✅ SignalR reconnected:", connectionId);

        try {
          await connection.invoke("NotifyOnline");
        } catch (err) {
          console.log("⚠ Failed to re-notify online:", err);
        }
      });

      connection.onclose((error) => {
        console.log("🔴 SignalR connection closed:", error?.message);
        if (isMounted) {
          hubRef.current = null;
        }
      });

      try {
        console.log("⏳ [PresenceProvider] Starting SignalR...");
        await connection.start();
        console.log("✅ [PresenceProvider] SignalR Connected!");
      } catch (err) {
        console.log("❌ [PresenceProvider] SignalR connection failed:", err);
        hubRef.current = null;
      }
    }

    startGlobalHub();

    // Cleanup on unmount
    return () => {
      isMounted = false;
      if (hubRef.current) {
        console.log("🧹 [PresenceProvider] Cleaning up SignalR connection");
        hubRef.current.off("UserOnline");
        hubRef.current.off("UserOffline");
        hubRef.current.stop().catch((err) => {
          console.log("⚠️ Error stopping SignalR:", err);
        });
        hubRef.current = null;
      }
    };
  }, []); // Empty dependency array - only run once

  return (
    <PresenceContext.Provider
      value={{ presence, setUserOnline, connection: hubRef.current }}
    >
      {children}
    </PresenceContext.Provider>
  );
};

export const usePresence = () => {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error("usePresence must be used within PresenceProvider");
  }
  return context;
};
