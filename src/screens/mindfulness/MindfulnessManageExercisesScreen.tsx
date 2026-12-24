import React, { useCallback, useState } from "react";
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import ExerciseArt from "components/mindfulness/ExerciseArt";
import { deleteExercise, getManageExercises, MindfulnessExerciseAdminDto, publishExercise } from "api/dto/mindfulness";
import { categoryLabel, isAudio } from "constants/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

/**
 * Exercises a psychologist created (admin: all of them). Psychologists create and edit;
 * only an admin publishes, so a new exercise waits as a draft until then.
 */
export default function MindfulnessManageExercisesScreen({ navigation, route }: any) {
  const isAdmin = route?.params?.isAdmin === true;
  const [mineOnly, setMineOnly] = useState(!isAdmin);
  // admins open it from "waiting to be published" on their home
  const [waitingOnly, setWaitingOnly] = useState(route?.params?.waitingOnly === true);
  const [items, setItems] = useState<MindfulnessExerciseAdminDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      setItems(await getManageExercises(isAdmin ? mineOnly : true));
    } catch (e: any) {
      console.log("manage exercises error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, mineOnly]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const togglePublish = async (x: MindfulnessExerciseAdminDto) => {
    try {
      await publishExercise(x.id, !x.isPublished);
      await load();
    } catch (e: any) {
      Alert.alert("Couldn't change it", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
    }
  };

  const remove = (x: MindfulnessExerciseAdminDto) =>
    Alert.alert("Delete this exercise?", `“${x.title}” will no longer be shown to patients.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteExercise(x.id);
            await load();
          } catch (e: any) {
            Alert.alert("Couldn't delete", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
          }
        },
      },
    ]);

  const hasMedia = (x: MindfulnessExerciseAdminDto) => !!x.mediaUrl || (!!x.mediaProvider && x.mediaProvider !== "None");

  const renderItem = ({ item }: { item: MindfulnessExerciseAdminDto }) => {
    const media = hasMedia(item);
    const youtube = item.mediaProvider === "YouTube";
    return (
      <Card style={styles.card}>
        <View style={styles.top}>
          <ExerciseArt category={item.category} thumbnailUrl={item.thumbnailUrl} iconSize={s(24)} style={styles.art} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.meta}>
              {categoryLabel(item.category)} · {item.level} · {item.durationInMinutes} min
            </Text>
            <View style={styles.badges}>
              <Badge text={item.isPublished ? "Published" : isAdmin ? "Draft" : "Waiting for admin"} kind={item.isPublished ? "good" : "neutral"} />
              <View style={styles.mediaTag}>
                <Ionicons
                  name={!media ? "alert-circle-outline" : youtube ? "logo-youtube" : isAudio(item.mediaType) ? "headset-outline" : "videocam-outline"}
                  size={s(13)}
                  color={media ? colors.muted : colors.warning}
                />
                <Text style={[styles.mediaText, !media && { color: colors.warning }]}>{!media ? "No media yet" : youtube ? "YouTube" : "Uploaded file"}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <Action icon="create-outline" label="Edit" onPress={() => navigation.navigate("MindfulnessExerciseForm", { mode: "edit", exercise: item })} />
          {!youtube && (
            <Action
              icon="cloud-upload-outline"
              label={media ? "Replace file" : "Add file"}
              onPress={() => navigation.navigate("MindfulnessExerciseUpload", { exerciseId: item.id, title: item.title, mediaType: item.mediaType })}
            />
          )}
          {isAdmin && (
            <Action
              icon={item.isPublished ? "eye-off-outline" : "megaphone-outline"}
              label={item.isPublished ? "Unpublish" : "Publish"}
              onPress={() => togglePublish(item)}
              disabled={!item.isPublished && !media}
            />
          )}
          <TouchableOpacity onPress={() => remove(item)} hitSlop={8} style={styles.trash} accessibilityLabel="Delete exercise">
            <Ionicons name="trash-outline" size={s(18)} color={colors.dangerStrong} />
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  const drafts = items.filter((x) => !x.isPublished).length;

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading exercises…" />;
  else if (error && items.length === 0)
    body = (
      <EmptyState
        message="We couldn't load the exercises."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  else
    body = (
      <FlatList
        data={waitingOnly ? items.filter((x) => !x.isPublished) : items}
        keyExtractor={(x) => String(x.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          <View>
            {isAdmin && (
              <View style={styles.filters}>
                <Chip label="Mine" active={mineOnly} onPress={() => setMineOnly(true)} />
                <Chip label="All psychologists" active={!mineOnly} onPress={() => setMineOnly(false)} />
                <Chip label="Waiting" active={waitingOnly} onPress={() => setWaitingOnly((w) => !w)} />
              </View>
            )}
            {items.length > 0 && (
              <Text style={styles.summary}>
                {items.length} {items.length === 1 ? "exercise" : "exercises"}
                {drafts ? ` · ${drafts} not published` : ""}
              </Text>
            )}
            {!isAdmin && drafts > 0 && (
              <View style={styles.notice}>
                <Ionicons name="information-circle-outline" size={s(16)} color={colors.brand} />
                <Text style={styles.noticeText}>New exercises are checked and published by an admin before patients can see them.</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="leaf-outline" size={s(44)} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>{waitingOnly ? "Nothing waiting" : "No exercises yet"}</Text>
            <Text style={styles.emptyText}>Create a breathing, relaxation or sleep exercise with a video, audio file or YouTube link.</Text>
          </View>
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Exercises"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={() => navigation.navigate("MindfulnessExerciseForm", { mode: "create" })} hitSlop={10} accessibilityLabel="New exercise">
            <Ionicons name="add-circle-outline" size={s(23)} color={colors.brand} />
          </TouchableOpacity>
        }
      />
      {body}
    </AppSaveView>
  );
}

function Action({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity style={[styles.action, disabled && { opacity: 0.4 }]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(15)} color={colors.brand} />
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  filters: { flexDirection: "row", gap: spacing.sm, marginBottom: vs(10) },
  summary: { fontSize: font.small, color: colors.muted, fontWeight: weight.semibold, marginBottom: vs(8) },
  notice: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.brandSoft, marginBottom: vs(10) },
  noticeText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.inkSoft },

  card: { marginBottom: vs(10), padding: s(12) },
  top: { flexDirection: "row", gap: spacing.md },
  art: { width: s(68), height: s(68), borderRadius: radius.md },
  title: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  meta: { marginTop: 2, fontSize: font.small, color: colors.muted },
  badges: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(6) },
  mediaTag: { flexDirection: "row", alignItems: "center", gap: 3 },
  mediaText: { fontSize: font.caption, color: colors.muted, fontWeight: weight.semibold },

  actions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(12), paddingTop: vs(10), borderTopWidth: 1, borderTopColor: colors.border },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: s(10),
    paddingVertical: vs(6),
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  actionText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
  trash: { marginLeft: "auto" },

  empty: { alignItems: "center", paddingVertical: vs(50), paddingHorizontal: spacing.lg },
  emptyTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 6, fontSize: font.body, lineHeight: s(20), color: colors.muted, textAlign: "center" },
});
