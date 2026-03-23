// app/(tabs)/_layout.tsx
import { Tabs } from "expo-router";
import { Platform } from "react-native";

const MONO = Platform.select({ ios: "Courier New", android: "monospace" });

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle:       { backgroundColor: "#111416" },
        headerTintColor:   "#E8EDF2",
        headerTitleStyle:  { fontFamily: MONO, letterSpacing: 3, fontSize: 13 },
        tabBarStyle: {
          backgroundColor: "#111416",
          borderTopColor:  "#1E2428",
          borderTopWidth:  1,
          height: Platform.OS === "ios" ? 80 : 58,
        },
        tabBarLabelStyle: {
          fontFamily:    MONO,
          fontSize:      9,
          letterSpacing: 2,
          marginBottom:  Platform.OS === "ios" ? 0 : 6,
        },
        tabBarActiveTintColor:   "#00E5B0",
        tabBarInactiveTintColor: "#5A6A78",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title:         "HIDRO",
          headerTitle:   "HIDROPONÍA",
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="◈" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title:         "PARKING",
          headerTitle:   "PARKING",
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="⊞" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

// Icono de texto monoespaciado en lugar de imagen
import { Text } from "react-native";
function TabIcon({ symbol, color }: { symbol: string; color: string }) {
  return (
    <Text style={{ fontFamily: MONO, fontSize: 18, color, marginBottom: -2 }}>
      {symbol}
    </Text>
  );
}