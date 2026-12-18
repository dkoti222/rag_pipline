import { useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { Avatar, Button, RolePill, type IconName } from "../components/ui";
import { useAuth } from "../lib/auth";
import { TEST_USERS } from "../lib/testUsers";
import { colors, shadow } from "../lib/theme";

function Field({ icon, focused, children }: { icon: IconName; focused: boolean; children: ReactNode }) {
  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <Ionicons name={icon} size={18} color={colors.faint} />
      {children}
    </View>
  );
}

export default function LoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<"email" | "password" | null>(null);
  const [error, setError] = useState("");

  function handleLogin(emailValue = email, passwordValue = password) {
    if (!emailValue.trim() || !passwordValue) {
      setError("Please enter your email or username and password.");
      return;
    }
    if (login(emailValue, passwordValue)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setError("Wrong email/username or password.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logo}>
          <Ionicons name="sparkles" size={24} color="#fff" />
        </View>
        <Text style={styles.title}>Sign in to RAG Chat</Text>
        <Text style={styles.subtitle}>Ask questions about your documents.</Text>

        <View style={styles.formCard}>
        <Text style={styles.label}>Email or username</Text>
        <Field icon="person-outline" focused={focused === "email"}>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setError("");
            }}
            onFocus={() => setFocused("email")}
            onBlur={() => setFocused(null)}
            placeholder="admin@test.com or dkoti"
            placeholderTextColor={colors.faint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
            accessibilityLabel="Email or username"
          />
        </Field>

        <Text style={styles.label}>Password</Text>
        <Field icon="lock-closed-outline" focused={focused === "password"}>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError("");
            }}
            onFocus={() => setFocused("password")}
            onBlur={() => setFocused(null)}
            placeholder="Password"
            placeholderTextColor={colors.faint}
            secureTextEntry={!showPassword}
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => handleLogin()}
            accessibilityLabel="Password"
          />
          <Pressable
            onPress={() => setShowPassword((s) => !s)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={colors.muted}
            />
          </Pressable>
        </Field>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button label="Sign in" onPress={() => handleLogin()} style={{ marginTop: 8 }} />
        </View>

        <Text style={styles.sectionTitle}>Test accounts</Text>
        <View style={styles.accounts}>
          {TEST_USERS.map((user, index) => (
            <Pressable
              key={user.email}
              style={({ pressed }) => [
                styles.account,
                index > 0 && styles.accountDivider,
                pressed && { backgroundColor: colors.background },
              ]}
              onPress={() => {
                setEmail(user.email);
                setPassword(user.password);
                handleLogin(user.email, user.password);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Log in as ${user.name}, ${user.role}`}
            >
              <Avatar name={user.name} />
              <View style={styles.accountText}>
                <View style={styles.accountNameRow}>
                  <Text style={styles.accountName}>{user.name}</Text>
                  <RolePill role={user.role} />
                </View>
                <Text style={styles.accountCreds}>
                  {user.email} · {user.password}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.faint} />
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>Tap an account to sign in.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: 24, flexGrow: 1 },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
  },
  formCard: { backgroundColor: colors.card, borderRadius: 20, padding: 18, ...shadow },
  title: { fontSize: 26, fontWeight: "700", color: colors.text, marginTop: 20, letterSpacing: -0.3 },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6, marginBottom: 28 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  fieldFocused: { borderColor: colors.accent, backgroundColor: colors.card },
  input: { flex: 1, height: "100%", fontSize: 16, color: colors.text },
  error: { color: colors.danger, fontSize: 14, marginBottom: 8 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 36,
    marginBottom: 10,
  },
  accounts: { backgroundColor: colors.card, borderRadius: 20, ...shadow },
  account: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  accountDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  accountText: { flex: 1 },
  accountNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  accountName: { fontSize: 15, fontWeight: "600", color: colors.text },
  accountCreds: { fontSize: 13, color: colors.muted, marginTop: 2 },
  hint: { fontSize: 13, color: colors.muted, marginTop: 8 },
});
