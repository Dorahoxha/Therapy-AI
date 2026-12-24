import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Message } from "constants/types";
import MessageBubble from "components/chat/MessageBubble";
import MessageInput from "components/inputs/MessageInput";
import ChatHeader from "components/chat/ChatHeader";
import FocusedStatusBar from "components/ui/FocusedStatusBar";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { colors, font, spacing, weight } from "styles/theme";
import { localDateKey, chatDayLabel, parseServerTime } from "utils/dates";

import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  PatientHomeStackParams,
  PsychologistStackParams,
} from "navigation/types/navigation";
import { getLoggedInUserId, getToken } from "utils/auth";
import { refreshAccessToken } from "utils/authRefresh";
import { isJwtExpired } from "utils/auth";

// import * as SignalR from "@microsoft/signalr";
import API from "api/axios";

import { usePresence } from "context/PresenceContext";

type Props = NativeStackScreenProps<
  PatientHomeStackParams & PsychologistStackParams,
  "TherapistChat"
>;

type ChatListItem =
  | Message
  | { type: "separator"; id: "unread-separator"; unreadCount: number }
  | { type: "day"; id: string; label: string };

export default function ChatTherapistScreen({ route }: Props) {
  const { chatSessionId, partnerId, partnerName } = route.params;

  const [messages, setMessages] = useState<Message[]>([]);
  const { presence, connection , setUserOnline } = usePresence();
  const partnerOnline = presence[partnerId] === true;

  const [loggedInUserId, setLoggedInUserId] = useState<number | null>(null);

  const flatListRef = useRef<FlatList>(null);
  // The keyboard does not resize the window on edge-to-edge Android, so lift the input bar by hand.
  const { ref: chatAreaRef, overlap: keyboardOverlap } = useKeyboardOverlap();
  // const hubRef = useRef<SignalR.HubConnection | null>(null);

  // Smooth scroll
  const scrollToBottom = () => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  // async function getToken() {
  //   return await SecureStore.getItemAsync("jwtToken");
  // }

  // Now it shows 20 messages unread
  const firstUnreadIndex = messages.findIndex(
    (m) => !m.isRead && m.senderId === partnerId,
  );

  // To remove the separator after the user scrolls
  const [hideUnreadSeparator, setHideUnreadSeparator] = useState(false);

  
const handleScroll = (e: any) => {
  const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;

  // how far from bottom (px)
  const distanceFromBottom =
    contentSize.height - (layoutMeasurement.height + contentOffset.y);

  // if user is very close to bottom, hide separator
  if (distanceFromBottom < 40) {
    setHideUnreadSeparator(true);
  }
};
  const messagesWithSeparator = useMemo<ChatListItem[]>(() => {
    const items: ChatListItem[] = [];
    const unreadCount = messages.filter((m) => !m.isRead && m.senderId === partnerId).length;
    let lastDay = "";

    messages.forEach((m, index) => {
      const d = parseServerTime(m.sentAt);
      if (!isNaN(d.getTime())) {
        const day = localDateKey(d);
        if (day !== lastDay) {
          lastDay = day;
          items.push({ type: "day", id: `day-${day}`, label: chatDayLabel(d) });
        }
      }
      if (!hideUnreadSeparator && index === firstUnreadIndex) {
        items.push({ type: "separator", id: "unread-separator", unreadCount });
      }
      items.push(m);
    });
    return items;
  }, [messages, firstUnreadIndex, partnerId, hideUnreadSeparator]);

  // Load initial messages
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  async function loadMessages() {
    try {
      const token = await getToken();

      const res = await API.get(`/Chat/GetMessages`, {
        params: { chatSessionId },
        headers: { Authorization: `Bearer ${token}` },
      });

      const normalized: Message[] = res.data.map((m: any) => ({
        id: m.id,
        chatSessionId: m.chatSessionId,
        senderId: m.senderId,
        receiverId: m.receiverId,
        parentMessageId: m.parentMessageId,
        text: m.text ?? m.content ?? "",
        messageType: m.messageType,
        sentAt: m.sentAt,
        isRead: m.isRead,
        attachmentUrl: m.attachmentUrl,
      }));

      console.log("✅ Loaded", normalized.length, "messages");
      setMessages(normalized);
      setMessagesLoaded(true);
      console.log("Messages Loaded");
      scrollToBottom();
    } catch (err) {
      console.log("❌ Error loading messages:", err);
    }
  }

  useEffect(() => {
    async function loadUser() {
      const id = await getLoggedInUserId();
      if (id) setLoggedInUserId(id);
    }
    loadUser();
  }, []);

  // Load messages once
  useEffect(() => {
    loadMessages();
  }, []);

  // Calling the markMessagesAsRead API when ChatTherapistScreen is opened by Psychologist
  //-----------This needs to be loaded in the loadappointments because it becomes a race , because it makes them read which remove

  const didMarkReadRef = useRef(false);
  useEffect(() => {
    if (!chatSessionId) return;
    if (!messagesLoaded) return;
    if (didMarkReadRef.current) return;

    const hasUnreadIncoming = messages.some(
      (m) => !m.isRead && m.senderId === partnerId
    );
    if (!hasUnreadIncoming) return;

    didMarkReadRef.current = true;

  //  wait for UI to render separator first
  requestAnimationFrame(() => {
    setTimeout(async () => {
      try {
        await API.post(`/chat/sessions/${chatSessionId}/read`);

        //  optional: update local state AFTER you already showed separator , it is too fast 
        // setMessages((prev) =>
        //   prev.map((m) =>
        //     m.senderId === partnerId ? { ...m, isRead: true } : m
        //   )
        // );
      } catch (err) {
        console.log("❌ Failed to mark chat as read", err);
        didMarkReadRef.current = false; // allow retry if you want
      }
    }, 200); // 150–300ms is enough
  });
}, [chatSessionId, messagesLoaded]); 

  // Debug presence changes
  useEffect(() => {
    console.log("📡 Presence updated in chat:", presence);
    console.log("🎯 Partner", partnerId, "online status:", partnerOnline);
  }, [presence, partnerId, partnerOnline]);

  // Debug connection status
  useEffect(() => {
    if (connection) {
      console.log("✅ SignalR connection available in chat screen");
    } else {
      console.log("⚠️ No SignalR connection available yet");
    }
  }, [connection]);


  const handleSendMessage = async (text: string) => {
    if (!loggedInUserId) return;

    const temp: Message = {
      id: Date.now(),
      chatSessionId,
      senderId: loggedInUserId,
      receiverId: partnerId,
      parentMessageId: null,
      text,
      messageType: "UserToPsychologist",
      sentAt: new Date().toISOString(),
      isRead: false,
      attachmentUrl: null,
    };

    setMessages((prev) => [...prev, temp]);
    scrollToBottom();

    try {
      const token = await getToken();

      await API.post(
        "/Chat/SendMessage",
        {
          chatSessionId,
          content: text,
          messageType: "UserToPsychologist",
        },
        {
          headers: { Authorization: token ? `Bearer ${token}` : undefined },
        },
      );
    } catch (err) {
      console.log("❌ Error sending message:", err);
    }
  };

  useEffect(() => {
    if (!connection) return;

    connection.invoke("JoinChatSession", chatSessionId);

    return () => {
      connection.invoke("LeaveChatSession", chatSessionId);
    };
  }, [connection, chatSessionId]);

  useEffect(() => {
    if (!connection) return;

    const onReceive = (msg: any) => {
      const normalized: Message = {
        id: msg.id,
        chatSessionId: msg.chatSessionId,
        senderId: msg.senderId,
        receiverId: msg.receiverId,
        parentMessageId: msg.parentMessageId ?? null,
        text: msg.text ?? msg.content ?? "",
        messageType: msg.messageType,
        sentAt: msg.sentAt,
        isRead: msg.isRead ?? false,
        attachmentUrl: msg.attachmentUrl ?? null,
      };

      // setMessages((prev) => [...prev, normalized]);
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some((m) => m.id === normalized.id)) {
          console.log("⚠️ Duplicate message detected, skipping");
          return prev;
        }
        return [...prev, normalized];
      });
      scrollToBottom();
    };

    console.log("👂 Setting up ReceiveMessage listener");
    connection.on("ReceiveMessage", onReceive);

    return () => {
      console.log("🔇 Removing ReceiveMessage listener");
      connection.off("ReceiveMessage", onReceive);
    };
  }, [connection]);


  // use the setonline to be later used by patientlist 
  useEffect(() => {
  if (!connection) return;

  let cancelled = false;

  const bootstrapPartnerStatus = async () => {
    try {
      const online = await connection.invoke<boolean>("IsOnline", partnerId);
      if (!cancelled) {
        // update presence map so dot works everywhere
        setUserOnline(partnerId, online);
      }
    } catch (e) {
      console.log("⚠️ Failed to bootstrap partner online status:", e);
    }
  };

  bootstrapPartnerStatus();

  return () => {
    cancelled = true;
  };
}, [connection, partnerId]);


  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.container}>
      <FocusedStatusBar style="dark" />
      {loggedInUserId === null ? (
        <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 50 }} />
      ) : (
        <>
          <ChatHeader partnerName={partnerName} partnerOnline={partnerOnline} />

          <View ref={chatAreaRef} style={[styles.chatContainer, { paddingBottom: keyboardOverlap }]}>
            <FlatList
              ref={flatListRef}
              data={messagesWithSeparator}
              keyExtractor={(item) => (typeof item.id === "string" ? item.id : item.id.toString())}
              renderItem={({ item }) => {
                if ("type" in item && item.type === "day") {
                  return (
                    <View style={styles.dayWrap}>
                      <Text style={styles.dayText}>{item.label}</Text>
                    </View>
                  );
                }
                if ("type" in item && item.type === "separator") {
                  return (
                    <View style={styles.unreadSeparator}>
                      <View style={styles.unreadLine} />
                      <Text style={styles.unreadText}>
                        {item.unreadCount} unread {item.unreadCount === 1 ? "message" : "messages"}
                      </Text>
                      <View style={styles.unreadLine} />
                    </View>
                  );
                }

                return <MessageBubble message={item as Message} currentUserId={loggedInUserId} />;
              }}
              contentContainerStyle={styles.messagesList}
              onContentSizeChange={scrollToBottom}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                messagesLoaded ? (
                  <View style={styles.empty}>
                    <Text style={styles.emptyTitle}>No messages yet</Text>
                    <Text style={styles.emptyText}>Say hello to {partnerName ?? "your psychologist"}.</Text>
                  </View>
                ) : null
              }
            />

            <MessageInput onSend={handleSendMessage} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  chatContainer: { flex: 1 },
  messagesList: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md, flexGrow: 1 },
  dayWrap: { alignItems: "center", marginVertical: spacing.md },
  dayText: {
    fontSize: font.caption,
    fontWeight: weight.semibold,
    color: colors.muted,
    backgroundColor: colors.surfaceSunken,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
  unreadSeparator: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: spacing.md },
  unreadText: {
    backgroundColor: colors.brandSoft,
    color: colors.brand,
    fontSize: font.caption,
    fontWeight: weight.semibold,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 999,
    marginHorizontal: spacing.sm,
    overflow: "hidden",
  },
  unreadLine: { flex: 1, height: 1, backgroundColor: colors.border },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 60 },
  emptyTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { fontSize: font.body, color: colors.muted, marginTop: 4 },
});
