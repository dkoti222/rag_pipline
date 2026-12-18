import { Tabs } from "expo-router/js-tabs";
import { StatusBar } from "expo-status-bar";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "../../lib/auth";
import { colors } from "../../lib/theme";

export default function TabsLayout() {
  const { isAdmin } = useAuth();

  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Ask",
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? "chatbubbles" : "chatbubbles-outline"} size={size} color={color as string} />
            ),
          }}
        />
        {/* Only admins see the Documents tab. */}
        <Tabs.Protected guard={isAdmin}>
          <Tabs.Screen
            name="documents"
            options={{
              title: "Documents",
              tabBarIcon: ({ color, focused, size }) => (
                <Ionicons name={focused ? "folder-open" : "folder-open-outline"} size={size} color={color as string} />
              ),
            }}
          />
        </Tabs.Protected>
      </Tabs>
    </>
  );
}
