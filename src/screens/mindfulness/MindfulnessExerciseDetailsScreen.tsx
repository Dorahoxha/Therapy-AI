import React, { useCallback, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as Linking from "expo-linking";
import { AVPlaybackStatus, ResizeMode, Video } from "expo-av";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { EmptyState, LoadingView, ScreenHeader } from "components/ui";
import ExerciseArt from "components/mindfulness/ExerciseArt";
import {
  completeMindfulSession,
  getMindfulnessExerciseById,
  MindfulnessExerciseDetailsDto,
  startMindfulSession,
} from "api/dto/mindfulness";
import { categoryLabel, isAudio } from "constants/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Phase = "intro" | "playing" | "done";

const DESC_LINES = 3; // description lines shown before "...more"

/**
 * One exercise: what it is, then the player. Starting records a session; finishing (or "I'm done") completes it,
 * which feeds My progress and the streak on Home. YouTube exercises open in the YouTube app.
 */
export default function MindfulnessExerciseDetailsScreen({ route, navigation }: any) {
  const { id } = route.params;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<MindfulnessExerciseDetailsDto | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);

  const videoRef = useRef<Video | null>(null);
  const watched = useRef(0); // seconds
  const completing = useRef(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      setData(await getMindfulnessExerciseById(id));
    } catch (e: any) {
      console.log("exercise error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (!data) load();
    }, [load, data])
  );

  const isDirectFile = String(data?.mediaProvider ?? "") === "DirectFile";
  const playbackUrl = data?.playbackUrl || data?.watchUrl || null;

  const start = async () => {
    if (!data || busy) return;
    if (!playbackUrl) {
      Alert.alert("Not available yet", "This exercise has no media yet. Please try another one.");
      return;
    }
    setBusy(true);
    try {
      const res = await startMindfulSession(id);
      setSessionId(res.sessionId);
      if (isDirectFile) {
        setPhase("playing");
      } else {
        // YouTube: watch in the YouTube app, then come back and mark it done
        await Linking.openURL(data.watchUrl ?? data.playbackUrl);
        setPhase("playing");
      }
    } catch (e) {
      console.log("start error:", e);
      Alert.alert("Couldn't start", "Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const complete = async (percent: number, seconds: number | null) => {
    if (!sessionId || completing.current) return;
    completing.current = true;
    setBusy(true);
    try {
      await completeMindfulSession(sessionId, { completionPercent: percent, actualDurationSeconds: seconds, userFeedback: null });
      await videoRef.current?.pauseAsync().catch(() => {});
      setPhase("done");
    } catch (e) {
      console.log("complete error:", e);
      completing.current = false;
      Alert.alert("Couldn't save", "Your session was not saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    watched.current = Math.floor((status.positionMillis ?? 0) / 1000);
    if (status.didJustFinish) {
      const total = Math.floor((status.durationMillis ?? 0) / 1000);
      complete(total > 0 ? Math.min(100, Math.round((watched.current / total) * 100)) : 100, watched.current);
    }
  };

  const header = <ScreenHeader title="Exercise" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />;

  if (loading)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <LoadingView message="Loading exercise…" />
      </AppSaveView>
    );

  if (error || !data)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <EmptyState
          message="We couldn't load this exercise."
          actionLabel="Retry"
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      </AppSaveView>
    );

  const audio = isAudio(data.mediaType);

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {phase === "playing" && isDirectFile ? (
          <View style={[styles.player, audio && styles.playerAudio]}>
            {audio && <ExerciseArt category={data.category} thumbnailUrl={data.thumbnailUrl} iconSize={s(48)} style={StyleSheet.absoluteFill} />}
            <Video
              ref={videoRef}
              source={{ uri: playbackUrl! }}
              style={audio ? styles.audioControls : StyleSheet.absoluteFill}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay
              onPlaybackStatusUpdate={onStatus}
              onError={(err) => console.log("player error:", err)}
            />
          </View>
        ) : (
          <ExerciseArt category={data.category} thumbnailUrl={data.thumbnailUrl} iconSize={s(56)} style={styles.hero} />
        )}

        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          {data.title}
        </Text>

        <View style={styles.tags}>
          <Tag icon={audio ? "headset-outline" : "play-circle-outline"} text={`${data.durationInMinutes} min ${audio ? "audio" : "video"}`} />
          <Tag icon="pricetag-outline" text={categoryLabel(data.category)} />
          <Tag icon="speedometer-outline" text={data.level} />
        </View>

        {!!data.description && (
          <>
            <Text
              style={styles.desc}
              numberOfLines={expanded ? undefined : DESC_LINES}
              onTextLayout={(e) => {
                if (!expanded && e.nativeEvent.lines.length >= DESC_LINES) setCanExpand(true);
              }}
            >
              {data.description}
            </Text>
            {canExpand && (
              <Text style={styles.more} onPress={() => setExpanded((x) => !x)}>
                {expanded ? "Show less" : "...more"}
              </Text>
            )}
          </>
        )}

        {phase === "intro" && (
          <>
            <View style={styles.tip}>
              <Ionicons name="information-circle-outline" size={s(18)} color={colors.brand} />
              <Text style={styles.tipText}>Find a quiet spot{audio ? " and use headphones if you can" : ""}. You can stop at any time.</Text>
            </View>
          </>
        )}

        {phase === "done" && (
          <View style={styles.doneCard}>
            <Ionicons name="sparkles" size={s(26)} color={colors.brand} />
            <Text style={styles.doneTitle}>Well done</Text>
            <Text style={styles.doneText}>Your session is saved. It counts toward your streak and progress.</Text>
            <View style={styles.doneRow}>
              <TouchableOpacity style={[styles.primary, styles.secondary, styles.half]} onPress={() => navigation.navigate("MindfulnessProgress")}>
                <Text style={[styles.primaryText, { color: colors.brand }]}>My progress</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primary, styles.half]} onPress={() => navigation.goBack()}>
                <Text style={styles.primaryText}>Finish</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Always visible, whatever the length of the description */}
      {phase !== "done" && (
        <View style={styles.footer}>
          {phase === "intro" ? (
            <TouchableOpacity style={[styles.primary, styles.footerBtn]} onPress={start} disabled={busy} activeOpacity={0.85}>
              <Ionicons name={isDirectFile ? "play" : "logo-youtube"} size={s(18)} color="#fff" />
              <Text style={styles.primaryText}>{busy ? "Starting…" : isDirectFile ? "Start exercise" : "Watch on YouTube"}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primary, styles.secondary, styles.footerBtn]}
              onPress={() => complete(100, watched.current || null)}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark" size={s(18)} color={colors.brand} />
              <Text style={[styles.primaryText, { color: colors.brand }]}>{busy ? "Saving…" : "I'm done"}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </AppSaveView>
  );
}

function Tag({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>["name"]; text: string }) {
  return (
    <View style={styles.tag}>
      <Ionicons name={icon} size={s(14)} color={colors.brand} />
      <Text style={styles.tagText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(24) },

  hero: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg },
  player: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#000" },
  playerAudio: { justifyContent: "flex-end" },
  audioControls: { width: "100%", height: vs(56) },

  title: { marginTop: vs(16), fontSize: s(22), fontWeight: weight.black, color: colors.ink },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(10) },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: s(10),
    paddingVertical: vs(5),
  },
  tagText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
  more: { marginTop: 4, fontSize: font.body, fontWeight: weight.bold, color: colors.brandAccent },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: vs(10),
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerBtn: { marginTop: 0 },
  desc: { marginTop: vs(14), fontSize: font.body, lineHeight: s(21), color: colors.inkSoft },

  tip: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: vs(16),
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tipText: { flex: 1, fontSize: font.small, lineHeight: s(19), color: colors.inkSoft },

  primary: {
    marginTop: vs(18),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  secondary: { backgroundColor: colors.brandSoft },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },

  doneCard: {
    marginTop: vs(18),
    alignItems: "center",
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "#D3E6EC",
  },
  doneTitle: { marginTop: vs(6), fontSize: font.heading, fontWeight: weight.heavy, color: colors.brand },
  doneText: { marginTop: 4, fontSize: font.body, color: colors.muted, textAlign: "center" },
  doneRow: { flexDirection: "row", gap: spacing.md, alignSelf: "stretch" },
  half: { flex: 1 },
});
