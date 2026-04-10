import { Tabs } from "expo-router";

import { useAuth } from "../../lib/AuthContext";
import { canCreateEvents } from "../../../../supabase/roles";

export default function TabsLayout() {
  const { role } = useAuth();
  const showCreate = canCreateEvents(role);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#7c3aed",
        tabBarInactiveTintColor: "#71717a",
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Events",
          tabBarLabel: "Feed",
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Create",
          tabBarLabel: "Create",
          href: showCreate ? "/create" : null,
        }}
      />
    </Tabs>
  );
}
