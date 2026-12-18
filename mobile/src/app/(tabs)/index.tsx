import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { ScreenHeader } from "../../components/ScreenHeader";
import { BotAvatar, FileBadge, TypingDots } from "../../components/ui";
import { askQuestion, getSuggestions, type Source } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { colors, shadow } from "../../lib/theme";

type Message = {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  sources?: Source[];
  question?: string; // for errors: the question to retry
};

let nextId = 0;
const newId = () => String(nextId++);

export default function ChatScreen() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  // Example questions written from the uploaded documents (null = loading).
  const [suggestions, setSuggestions] = useState<string[] | null>(null);

  const loadSuggestions = useCallback(() => {
    getSuggestions()
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
  }, []);
  // Load once on mount (focus events don't always fire on web), and
  // refresh whenever this tab is opened again, e.g. after an upload.
  useEffect(loadSuggestions, [loadSuggestions]);
  useFocusEffect(loadSuggestions);

  async function send(text = input) {
    const question = text.trim();
    if (!question || loading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput("");
    setMessages((m) => [
      ...m.filter((msg) => msg.role !== "error"),
      { id: newId(), role: "user", text: question },
    ]);
    setLoading(true);
    try {
      const { answer, sources } = await askQuestion(question);
      setMessages((m) => [...m, { id: newId(), role: "assistant", text: answer, sources }]);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Something went wrong.";
      setMessages((m) => [...m, { id: newId(), role: "error", text, question }]);
    } finally {
      setLoading(false);
    }
  }

  function retry(question: string) {
    // Drop the failed question too; send() adds it again.
    setMessages((m) => m.slice(0, -2));
    send(question);
  }

  const canSend = input.trim().length > 0 && !loading;

  return (
    <View style={styles.flex}>
      <ScreenHeader title="Ask" />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MessageRow message={item} onRetry={retry} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <EmptyState name={user?.name ?? ""} suggestions={suggestions} onPick={(q) => send(q)} />
          }
          ListFooterComponent={
            loading ? (
              <View style={styles.botRow}>
                <BotAvatar />
                <View style={styles.thinking}>
                  <TypingDots />
                  <Text style={styles.thinkingText}>Searching your documents…</Text>
                </View>
              </View>
            ) : undefined
          }
        />

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Ask a question…"
              placeholderTextColor={colors.faint}
              multiline
              maxLength={500}
              editable={!loading}
              accessibilityLabel="Question"
            />
            <Pressable
              onPress={() => send()}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Send question"
              style={({ pressed }) => [
                styles.sendButton,
                !canSend && { backgroundColor: colors.disabled },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons name="arrow-up" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function EmptyState({
  name,
  suggestions,
  onPick,
}: {
  name: string;
  suggestions: string[] | null;
  onPick: (question: string) => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.welcome}>
        <View style={styles.welcomeIcon}>
          <Ionicons name="sparkles" size={22} color="#fff" />
        </View>
        <Text style={styles.emptyTitle}>Hi {name.split(" ")[0]}, what would you like to know?</Text>
        <Text style={styles.emptyText}>
          I answer from your uploaded documents and show the sources I used.
        </Text>
      </View>

      {suggestions === null ? (
        [0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)
      ) : suggestions.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Suggested</Text>
          <View style={styles.suggestions}>
            {suggestions.map((q) => (
              <Pressable
                key={q}
                style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.7 }]}
                onPress={() => onPick(q)}
                accessibilityRole="button"
              >
                <View style={styles.suggestionIcon}>
                  <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.accent} />
                </View>
                <Text style={styles.suggestionText}>{q}</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.faint} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function MessageRow({
  message,
  onRetry,
}: {
  message: Message;
  onRetry: (question: string) => void;
}) {
  const [showSources, setShowSources] = useState(false);
  const sources = message.sources ?? [];

  if (message.role === "user") {
    return (
      <View style={styles.userBubble}>
        <Text style={styles.userText}>{message.text}</Text>
      </View>
    );
  }

  if (message.role === "error") {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorText}>{message.text}</Text>
        {message.question ? (
          <Pressable
            onPress={() => onRetry(message.question!)}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.retry}
          >
            <Ionicons name="refresh" size={15} color={colors.danger} />
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.botRow}>
      <BotAvatar />
      <View style={styles.botBubble}>
        <Text style={styles.botText}>{message.text}</Text>

        {sources.length > 0 && (
          <>
            <Pressable
              onPress={() => setShowSources((s) => !s)}
              hitSlop={8}
              style={styles.sourcesToggle}
              accessibilityRole="button"
              accessibilityState={{ expanded: showSources }}
            >
              <Text style={styles.sourcesToggleText}>
                {showSources ? "Hide" : "Show"} {sources.length} source
                {sources.length === 1 ? "" : "s"}
              </Text>
              <Ionicons
                name={showSources ? "chevron-up" : "chevron-down"}
                size={14}
                color={colors.accent}
              />
            </Pressable>
            {showSources &&
              sources.map((s) => (
                <View key={`${s.file}#${s.paragraph}`} style={styles.source}>
                  <FileBadge name={s.file} size={30} />
                  <View style={styles.flexShrink}>
                    <Text style={styles.sourceTitle} numberOfLines={1}>
                      {s.file} · paragraph {s.paragraph}
                    </Text>
                    <Text style={styles.sourceText} numberOfLines={3}>
                      {s.text}
                    </Text>
                  </View>
                </View>
              ))}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flexShrink: { flex: 1 },
  list: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, flexGrow: 1 },

  empty: { flex: 1, justifyContent: "center", paddingVertical: 16 },
  welcome: {
    backgroundColor: colors.accentSoft,
    borderRadius: 22,
    padding: 20,
  },
  welcomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 21, lineHeight: 27, fontWeight: "700", color: colors.text },
  emptyText: { fontSize: 15, lineHeight: 21, color: colors.muted, marginTop: 6 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 28,
    marginBottom: 10,
  },
  skeleton: { height: 52, borderRadius: 12, backgroundColor: "#EDEDEA", marginTop: 10 },
  suggestions: { gap: 10 },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    ...shadow,
  },
  suggestionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionText: { flex: 1, fontSize: 15, lineHeight: 20, color: colors.text },

  userBubble: {
    alignSelf: "flex-end",
    maxWidth: "85%",
    backgroundColor: colors.primary,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  userText: { color: colors.primaryText, fontSize: 15, lineHeight: 21 },

  botRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 16 },
  botBubble: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    padding: 14,
    ...shadow,
  },
  botText: { fontSize: 15, lineHeight: 22, color: colors.text },
  thinking: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  thinkingText: { color: colors.muted, fontSize: 14 },

  sourcesToggle: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginTop: 12,
    minHeight: 28,
  },
  sourcesToggleText: { color: colors.accent, fontWeight: "600", fontSize: 14 },
  source: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sourceTitle: { fontSize: 13, fontWeight: "600", color: colors.text },
  sourceText: { fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 18 },

  errorCard: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  errorText: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  retry: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, alignSelf: "flex-start" },
  retryText: { color: colors.danger, fontWeight: "600", fontSize: 14 },

  composerWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: colors.background,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 24,
    paddingLeft: 16,
    ...shadow,
    paddingRight: 5,
    paddingVertical: 5,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 40,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    color: colors.text,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 1,
  },
});
