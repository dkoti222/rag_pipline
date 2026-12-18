import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { ScreenHeader } from "../../components/ScreenHeader";
import { FileBadge } from "../../components/ui";
import {
  deleteDocument,
  listDocuments,
  uploadDocument,
  type DocumentInfo,
} from "../../lib/api";
import { colors, shadow } from "../../lib/theme";

const ALLOWED_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"];

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// Alert.alert with buttons doesn't work on web, so fall back to confirm().
function confirmDelete(name: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`Delete ${name}?`));
  }
  return new Promise((resolve) =>
    Alert.alert(
      "Delete document?",
      `${name} will be removed and can no longer be searched.`,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: "Delete", style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

export default function DocumentsScreen() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); // what we're doing right now
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const load = useCallback(async () => {
    try {
      setDocuments(await listDocuments());
    } catch (error) {
      setMessage({ text: (error as Error).message, isError: true });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload every time this tab is opened.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function handleUpload() {
    setMessage(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*", // Android often labels .md files oddly, so check the name ourselves.
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    const lowerName = asset.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      setMessage({ text: "Only PDF, Word (.docx), .txt and .md files are supported.", isError: true });
      return;
    }

    setBusy(`Uploading ${asset.name}…`);
    try {
      const { document } = await uploadDocument(asset);
      setMessage({
        text: `${document.name} added (${plural(document.paragraphs, "paragraph")}). Suggested questions on the Ask tab update in a few seconds.`,
        isError: false,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await load();
    } catch (error) {
      setMessage({ text: (error as Error).message, isError: true });
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(name: string) {
    if (!(await confirmDelete(name))) return;
    setMessage(null);
    setBusy(`Deleting ${name}…`);
    try {
      await deleteDocument(name);
      setMessage({ text: `${name} deleted.`, isError: false });
      await load();
    } catch (error) {
      setMessage({ text: (error as Error).message, isError: true });
    } finally {
      setBusy(null);
    }
  }

  const totalParagraphs = documents.reduce((sum, d) => sum + d.paragraphs, 0);

  return (
    <View style={styles.flex}>
      <ScreenHeader title="Documents" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <Pressable
          style={({ pressed }) => [styles.upload, pressed && { opacity: 0.75 }]}
          onPress={handleUpload}
          disabled={busy !== null}
          accessibilityRole="button"
          accessibilityLabel="Upload a document"
        >
          <View style={styles.uploadIcon}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Ionicons name="cloud-upload-outline" size={24} color="#fff" />
            )}
          </View>
          <Text style={styles.uploadTitle}>{busy ?? "Upload a document"}</Text>
          <Text style={styles.uploadHint}>PDF, Word, TXT or Markdown · up to 10 MB</Text>
        </Pressable>

        {message && (
          <View style={[styles.banner, message.isError ? styles.bannerError : styles.bannerSuccess]}>
            <Text style={[styles.bannerText, { color: message.isError ? colors.danger : colors.success }]}>
              {message.text}
            </Text>
            <Pressable
              onPress={() => setMessage(null)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Dismiss message"
            >
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Knowledge base</Text>
          {!loading && (
            <Text style={styles.sectionMeta}>
              {plural(documents.length, "file")} · {plural(totalParagraphs, "paragraph")}
            </Text>
          )}
        </View>

        {loading ? (
          <ActivityIndicator style={styles.loader} color={colors.muted} />
        ) : documents.length === 0 ? (
          <Text style={styles.empty}>No documents yet. Upload one to get started.</Text>
        ) : (
          <View style={styles.list}>
            {documents.map((item, index) => (
              <View key={item.name} style={[styles.row, index > 0 && styles.divider]}>
                <FileBadge name={item.name} />
                <View style={styles.flexRow}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {plural(item.paragraphs, "paragraph")} · {formatSize(item.sizeBytes)} ·{" "}
                    {new Date(item.uploadedAt).toLocaleDateString()}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleDelete(item.name)}
                  disabled={busy !== null}
                  hitSlop={4}
                  style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.5 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.name}`}
                >
                  <Ionicons name="trash-outline" size={19} color={colors.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flexRow: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  loader: { marginTop: 24 },

  upload: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 22,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  uploadTitle: { fontSize: 16, fontWeight: "600", color: colors.text, marginTop: 4, textAlign: "center" },
  uploadHint: { fontSize: 13, color: colors.muted, textAlign: "center" },

  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
  },
  bannerSuccess: { backgroundColor: colors.successSoft },
  bannerError: { backgroundColor: colors.dangerSoft },
  bannerText: { flex: 1, fontSize: 14, lineHeight: 20 },

  sectionRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 28,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  sectionMeta: { fontSize: 13, color: colors.muted },
  empty: { fontSize: 15, color: colors.muted, textAlign: "center", marginTop: 24 },

  list: { backgroundColor: colors.card, borderRadius: 18, ...shadow },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  fileName: { fontSize: 15, fontWeight: "600", color: colors.text },
  fileMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  deleteButton: { width: 48, height: 44, alignItems: "center", justifyContent: "center" },
});
