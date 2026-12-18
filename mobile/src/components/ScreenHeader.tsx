import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "../lib/auth";
import { colors } from "../lib/theme";
import { Avatar, RolePill } from "./ui";

// Our own header (the tab header is hidden) so screens can sit edge-to-edge
// and the keyboard handling stays simple.
export function ScreenHeader({ title }: { title: string }) {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  if (!user) return null;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.left}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.userRow}>
          <Text style={styles.userName} numberOfLines={1}>
            {user.name}
          </Text>
          <RolePill role={user.role} />
        </View>
      </View>
      <Pressable
        onPress={logout}
        hitSlop={6}
        style={({ pressed }) => [styles.account, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel="Log out"
      >
        <Avatar name={user.name} size={32} />
        <Ionicons name="log-out-outline" size={18} color={colors.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  left: { flex: 1 },
  title: { fontSize: 24, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  userName: { fontSize: 14, color: colors.muted, flexShrink: 1 },
  account: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 44,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
});
