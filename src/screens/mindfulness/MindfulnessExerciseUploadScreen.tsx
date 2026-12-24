import React, { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, ScreenHeader } from "components/ui";
import { uploadExerciseMedia } from "api/dto/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Picked = { uri: string; name: string; type: string; size?: number };

const sizeLabel = (bytes?: number) =>
  bytes == null ? "" : bytes > 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Choose the video or audio file of an exercise from the phone and upload it. */
export default function MindfulnessExerciseUploadScreen({ navigation, route }: any) {
  const exerciseId: number = route?.params?.exerciseId;
  const title: string = route?.params?.title ?? "Exercise";
  const audio = String(route?.params?.mediaType ?? "").toLowerCase() === "audio";

  const [file, setFile] = useState<Picked | null>(null);
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: audio ? ["audio/*"] : ["video/*", "audio/*"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (res.canceled) return;
    const a = res.assets[0];
    setFile({ uri: a.uri, name: a.name ?? "media", type: a.mimeType ?? "application/octet-stream", size: a.size });
  };

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      await uploadExerciseMedia(exerciseId, { uri: file.uri, name: file.name, type: file.type });
      Alert.alert("Uploaded", "The media is attached. An admin publishes the exercise so patients can see it.");
      navigation.goBack();
    } catch (e: any) {
      Alert.alert("Upload failed", typeof e?.response?.data === "string" ? e.response.data : "Check the file and your connection, then try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Add media" leftAction={{ type: "close", onPress: () => navigation.goBack() }} />
      <View style={styles.content}>
        <Text style={styles.exercise} numberOfLines={2}>
          {title}
        </Text>

        <TouchableOpacity style={styles.drop} onPress={pick} activeOpacity={0.85} disabled={uploading}>
          <Ionicons name={audio ? "headset-outline" : "film-outline"} size={s(40)} color={colors.brandAccent} />
          <Text style={styles.dropTitle}>{file ? "Choose another file" : `Choose ${audio ? "an audio" : "a video or audio"} file`}</Text>
          <Text style={styles.dropText}>From your phone's files. Large videos take a while to upload.</Text>
        </TouchableOpacity>

        {file && (
          <Card style={styles.file}>
            <Ionicons name={file.type.startsWith("audio") ? "musical-notes-outline" : "videocam-outline"} size={s(22)} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.fileName} numberOfLines={1}>
                {file.name}
              </Text>
              <Text style={styles.fileMeta}>
                {file.type}
                {file.size ? ` · ${sizeLabel(file.size)}` : ""}
              </Text>
            </View>
            {!uploading && (
              <TouchableOpacity onPress={() => setFile(null)} hitSlop={8} accessibilityLabel="Remove file">
                <Ionicons name="close-circle" size={s(20)} color={colors.subtle} />
              </TouchableOpacity>
            )}
          </Card>
        )}

        <TouchableOpacity style={[styles.primary, (!file || uploading) && { opacity: 0.5 }]} onPress={upload} disabled={!file || uploading}>
          {uploading ? <ActivityIndicator color="#fff" /> : <Ionicons name="cloud-upload-outline" size={s(18)} color="#fff" />}
          <Text style={styles.primaryText}>{uploading ? "Uploading…" : "Upload"}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} disabled={uploading} style={styles.later}>
          <Text style={styles.laterText}>Do it later</Text>
        </TouchableOpacity>
      </View>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg },
  exercise: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(14) },
  drop: {
    alignItems: "center",
    paddingVertical: vs(30),
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg + 4,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.brandAccent,
    backgroundColor: colors.brandSoft,
  },
  dropTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.brand },
  dropText: { marginTop: 4, fontSize: font.small, color: colors.inkSoft, textAlign: "center" },
  file: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: vs(14) },
  fileName: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  fileMeta: { marginTop: 2, fontSize: font.caption, color: colors.muted },
  primary: {
    marginTop: vs(20),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
  later: { alignItems: "center", paddingVertical: vs(14) },
  laterText: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
});
