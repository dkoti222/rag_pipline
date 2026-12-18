import { useEffect, useState, type ComponentProps } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors, fileTypes, shadow } from "../lib/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

// Round avatar with the user's initials.
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.accentSoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: colors.accent, fontWeight: "700", fontSize: size * 0.38 }}>
        {initials}
      </Text>
    </View>
  );
}

// The assistant's avatar: a small sparkle in a bordered circle.
export function BotAvatar({ size = 30 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name="sparkles" size={size * 0.48} color="#fff" />
    </View>
  );
}

export function RolePill({ role }: { role: "admin" | "user" }) {
  return (
    <View style={[styles.pill, role === "admin" && styles.pillAdmin]}>
      <Text style={[styles.pillText, role === "admin" && styles.pillAdminText]}>
        {role === "admin" ? "Admin" : "User"}
      </Text>
    </View>
  );
}

// Full-width primary button.
export function Button({
  label,
  onPress,
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.button,
        (disabled || loading) && { backgroundColor: colors.disabled },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>{label}</Text>
      )}
    </Pressable>
  );
}

// Small square showing a file's type (PDF, DOC, MD, TXT).
export function FileBadge({ name, size = 40 }: { name: string; size?: number }) {
  const extension = name.split(".").pop()?.toLowerCase() ?? "txt";
  const type = fileTypes[extension] ?? fileTypes.txt;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        backgroundColor: type.background,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.26, fontWeight: "700", color: type.color }}>
        {type.label}
      </Text>
    </View>
  );
}

// Three softly pulsing dots while the assistant is thinking.
export function TypingDots() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return;
      animation = Animated.loop(
        Animated.stagger(
          180,
          dots.map((dot) =>
            Animated.sequence([
              Animated.timing(dot, { toValue: 1, duration: 350, useNativeDriver: true }),
              Animated.timing(dot, { toValue: 0, duration: 350, useNativeDriver: true }),
            ]),
          ),
        ),
      );
      animation.start();
    });
    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [dots]);

  return (
    <View style={styles.dots} accessibilityLabel="Thinking">
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            { opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: "#EFEFEC",
  },
  pillText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  pillAdmin: { backgroundColor: colors.accentSoft },
  pillAdminText: { color: colors.accent },
  button: {
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadow,
  },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: "600" },
  dots: { flexDirection: "row", gap: 5, paddingVertical: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.muted },
});
