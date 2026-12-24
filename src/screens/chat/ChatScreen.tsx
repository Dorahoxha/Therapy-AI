import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import { IMAGES } from "constants/images-paths";
import API from "api/axios";
import { getToken } from "utils/auth";
import { BRAND_GRADIENT, BrandShapes } from "components/auth/BrandBackground";
import FocusedStatusBar from "components/ui/FocusedStatusBar";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { colors, font, radius, spacing, weight } from "styles/theme";
import { chatDayLabel, clockTime, localDateKey, parseServerTime } from "utils/dates";

type ChatMessage = {
  id: number | string;
  text: string;
  messageType: "UserToAI" | "AItoUser";
  sentAt: string;
  /** a local notice (e.g. the reply failed), never sent to or stored by the server */
  failed?: boolean;
};

type ListItem = ChatMessage | { type: "day"; id: string; label: string };

const STARTERS = ["I'm feeling anxious", "Help me sleep better", "I had a rough day", "Plan a calm routine"];

/* --------------------------------------------------
   Pieces
-------------------------------------------------- */

const AiAvatar = () => (
  <View style={styles.miniAvatar}>
    <Image source={IMAGES.logo} style={styles.miniLogo} resizeMode="contain" />
  </View>
);

const MessageBubble = React.memo(({ message }: { message: ChatMessage }) => {
  const isUser = message.messageType === "UserToAI";
  const sent = parseServerTime(message.sentAt);
  const time = isNaN(sent.getTime()) ? "" : clockTime(sent);

  if (isUser) {
    return (
      <View style={[styles.row, styles.rowUser]}>
        <View style={[styles.bubble, styles.userBubble]}>
          <Text style={styles.userText}>{message.text}</Text>
          {!!time && <Text style={[styles.time, styles.timeUser]}>{time}</Text>}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, styles.rowAi]}>
      <AiAvatar />
      <View style={[styles.bubble, styles.aiBubble, message.failed && styles.failedBubble]}>
        <Text style={[styles.aiText, message.failed && styles.failedText]}>{message.text}</Text>
        {!!time && <Text style={[styles.time, styles.timeAi]}>{time}</Text>}
      </View>
    </View>
  );
});

/** Three softly pulsing dots shown while the AI is writing its reply. */
function TypingBubble() {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;

  useEffect(() => {
    const loops = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 350, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);

  return (
    <View style={[styles.row, styles.rowAi]}>
      <AiAvatar />
      <View style={[styles.bubble, styles.aiBubble, styles.typing]}>
        {dots.map((v, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: v }]} />
        ))}
      </View>
    </View>
  );
}

/** First visit: a short greeting and a few ways to begin, so nobody faces a blank screen. */
function Welcome({ onPick, disabled }: { onPick: (text: string) => void; disabled: boolean }) {
  return (
    <View style={styles.welcome}>
      <View style={styles.welcomeLogo}>
        <Image source={IMAGES.logo} style={styles.welcomeLogoImg} resizeMode="contain" />
      </View>
      <Text style={styles.welcomeTitle}>Hi, I’m Terapi AI</Text>
      <Text style={styles.welcomeText}>A calm place to talk things through. What’s on your mind today?</Text>

      <View style={styles.starters}>
        {STARTERS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.starter, disabled && { opacity: 0.5 }]}
            activeOpacity={0.85}
            disabled={disabled}
            onPress={() => onPick(t)}
          >
            <Text style={styles.starterText}>{t}</Text>
            <Ionicons name="chevron-forward" size={s(16)} color={colors.brandAccent} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

/* --------------------------------------------------
   Screen
-------------------------------------------------- */

const ChatScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ListItem>>(null);
  // The keyboard does not resize the window on edge-to-edge Android, so lift the input bar by hand.
  const { ref: chatAreaRef, overlap: keyboardOverlap } = useKeyboardOverlap();

  const [message, setMessage] = useState("");
  const [chatSessionId, setChatSessionId] = useState<number | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [waiting, setWaiting] = useState(false); // waiting for the AI's reply

  /* Create / load the AI session */
  const initSession = useCallback(async () => {
    try {
      setSessionError(false);
      const token = await getToken();
      const res = await API.get("/AIChat/session", { headers: { Authorization: `Bearer ${token}` } });
      setChatSessionId(res.data.chatSessionId);
    } catch (err) {
      console.log("Failed to load AI session", err);
      setSessionError(true);
    }
  }, []);

  useEffect(() => {
    initSession();
  }, [initSession]);

  /* Load messages once the session exists */
  useEffect(() => {
    if (!chatSessionId) return;

    (async () => {
      try {
        const token = await getToken();
        const res = await API.get("/AIChat/messages", {
          params: { chatSessionId },
          headers: { Authorization: `Bearer ${token}` },
        });
        setMessages(res.data ?? []);
      } catch (err) {
        console.log("Failed to load AI messages", err);
      } finally {
        setMessagesLoaded(true);
      }
    })();
  }, [chatSessionId]);

  /* Send a message to the AI */
  const handleSend = async (override?: string) => {
    const userText = (override ?? message).trim();
    if (!userText || !chatSessionId || waiting) return;

    setMessage("");
    Keyboard.dismiss();

    const userMsg: ChatMessage = {
      id: `temp-user-${Date.now()}-${Math.random()}`,
      text: userText,
      messageType: "UserToAI",
      sentAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setWaiting(true);

    try {
      const token = await getToken();
      const res = await API.post(
        "/AIChat/send",
        { chatSessionId, message: userText },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const aiMsg: ChatMessage = {
        id: res.data?.messageId || `ai-${Date.now()}-${Math.random()}`,
        text: res.data?.reply ?? res.data?.content ?? "",
        messageType: "AItoUser",
        sentAt: res.data?.sentAt || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.log("AI send failed", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `fail-${Date.now()}`,
          text: "I couldn’t reply just now. Please try again in a moment.",
          messageType: "AItoUser",
          sentAt: new Date().toISOString(),
          failed: true,
        },
      ]);
    } finally {
      setWaiting(false);
    }
  };

  /* Messages with a "Today / Yesterday / Last Friday" label before the first message of each day */
  const items = useMemo<ListItem[]>(() => {
    const out: ListItem[] = [];
    let lastDay = "";
    for (const m of messages) {
      const d = parseServerTime(m.sentAt);
      if (!isNaN(d.getTime())) {
        const day = localDateKey(d);
        if (day !== lastDay) {
          lastDay = day;
          out.push({ type: "day", id: `day-${day}`, label: chatDayLabel(d) });
        }
      }
      out.push(m);
    }
    return out;
  }, [messages]);

  /* Keep the newest message in view */
  useEffect(() => {
    if (messages.length === 0 && !waiting) return;
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(timer);
  }, [messages.length, waiting]);

  const openCrisisHelp = () => navigation.getParent()?.navigate("HomeStack", { screen: "CrisisHelp" });

  const canSend = message.trim().length > 0 && !!chatSessionId && !waiting;
  const showWelcome = messagesLoaded && messages.length === 0;

  return (
    <View style={styles.screen}>
      <FocusedStatusBar style="light" />

      {/* Branded header: the same teal as the sign-in screens */}
      <LinearGradient colors={BRAND_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + vs(10) }]}>
        <BrandShapes />
        <View style={styles.logoTile}>
          <Image source={IMAGES.logo} style={styles.logo} resizeMode="contain" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Terapi AI</Text>
          <Text style={styles.headerSub}>Here for you, anytime</Text>
        </View>
      </LinearGradient>

      <View ref={chatAreaRef} style={[styles.body, { paddingBottom: keyboardOverlap }]}>
        {sessionError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>We couldn’t connect to Terapi AI.</Text>
            <TouchableOpacity style={styles.retry} onPress={initSession} activeOpacity={0.85}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(item) => String(item.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) =>
              "type" in item ? (
                <View style={styles.dayWrap}>
                  <Text style={styles.dayText}>{item.label}</Text>
                </View>
              ) : (
                <MessageBubble message={item} />
              )
            }
            ListEmptyComponent={showWelcome ? <Welcome onPick={handleSend} disabled={!chatSessionId || waiting} /> : null}
            ListFooterComponent={waiting ? <TypingBubble /> : null}
          />
        )}

        <View style={styles.inputBar}>
          <View style={styles.field}>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Write a message…"
              placeholderTextColor={colors.subtle}
              style={styles.input}
              multiline
              maxLength={1000}
              textAlignVertical="center"
            />
            <TouchableOpacity
              onPress={() => handleSend()}
              style={[styles.send, !canSend && styles.sendOff]}
              disabled={!canSend}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Ionicons name="send" size={s(18)} color="#fff" style={{ marginLeft: 2 }} />
            </TouchableOpacity>
          </View>
          <Text style={styles.note}>
            AI can make mistakes · not a substitute for therapy ·{" "}
            <Text style={styles.noteLink} onPress={openCrisisHelp}>
              Crisis help
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
};

export default ChatScreen;

/* --------------------------------------------------
   Styles
-------------------------------------------------- */

const LOGO_TILE = s(46);
const SEND = s(42);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: vs(22),
    overflow: "hidden",
  },
  logoTile: {
    width: LOGO_TILE,
    height: LOGO_TILE,
    borderRadius: s(14),
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: LOGO_TILE - s(8), height: LOGO_TILE - s(8) },
  headerTitle: { fontSize: s(18), fontWeight: weight.heavy, color: "#fff" },
  headerSub: { fontSize: font.small, color: "rgba(255,255,255,0.9)", marginTop: 1 },

  // light body that overlaps the header with rounded top corners
  body: {
    flex: 1,
    marginTop: -vs(14),
    backgroundColor: colors.canvas,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    overflow: "hidden",
  },
  list: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.md },

  row: { flexDirection: "row", alignItems: "flex-end", marginBottom: vs(10), gap: spacing.sm },
  rowUser: { justifyContent: "flex-end" },
  rowAi: { justifyContent: "flex-start" },
  bubble: { maxWidth: "82%", paddingHorizontal: spacing.md, paddingVertical: vs(9), borderRadius: radius.lg },
  userBubble: { backgroundColor: colors.brand, borderBottomRightRadius: s(4) },
  aiBubble: { backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: "#D3E6EC", borderBottomLeftRadius: s(4) },
  failedBubble: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
  time: { fontSize: s(10.5), marginTop: 2, alignSelf: "flex-end" },
  timeUser: { color: "rgba(255,255,255,0.7)" },
  timeAi: { color: colors.muted },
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
  userText: { color: "#fff", fontSize: font.title - 1, lineHeight: s(21) },
  aiText: { color: colors.ink, fontSize: font.title - 1, lineHeight: s(21) },
  failedText: { color: colors.danger },

  miniAvatar: {
    width: s(26),
    height: s(26),
    borderRadius: s(9),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  miniLogo: { width: s(20), height: s(20) },

  typing: { flexDirection: "row", gap: 5, paddingVertical: vs(13) },
  dot: { width: s(7), height: s(7), borderRadius: s(4), backgroundColor: colors.brandAccent },

  welcome: { alignItems: "center", paddingTop: vs(14) },
  welcomeLogo: {
    width: s(72),
    height: s(72),
    borderRadius: s(22),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: vs(12),
  },
  welcomeLogoImg: { width: s(58), height: s(58) },
  welcomeTitle: { fontSize: font.heading + 1, fontWeight: weight.heavy, color: colors.brand },
  welcomeText: { marginTop: 6, fontSize: font.body, lineHeight: s(20), color: colors.muted, textAlign: "center", paddingHorizontal: s(16) },
  starters: { alignSelf: "stretch", gap: vs(9), marginTop: vs(20) },
  starter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md + 2,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: vs(12),
  },
  starterText: { fontSize: font.body, fontWeight: weight.semibold, color: colors.brand },

  errorBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  errorText: { color: colors.inkSoft, fontSize: font.body, textAlign: "center" },
  retry: { marginTop: spacing.md, backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: s(22), paddingVertical: vs(10) },
  retryText: { color: "#fff", fontWeight: weight.bold, fontSize: font.body },

  inputBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: vs(8),
    paddingBottom: vs(6),
  },
  field: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: SEND,
    maxHeight: vs(120),
    backgroundColor: colors.surfaceSunken,
    borderRadius: SEND / 2,
    paddingHorizontal: spacing.lg,
    paddingTop: vs(10),
    paddingBottom: vs(10),
    fontSize: font.title - 1,
    color: colors.ink,
  },
  send: { width: SEND, height: SEND, borderRadius: SEND / 2, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  sendOff: { backgroundColor: colors.borderStrong },
  note: { marginTop: vs(6), fontSize: s(10.5), color: colors.subtle, textAlign: "center" },
  noteLink: { color: colors.brandAccent, fontWeight: weight.semibold },
});
