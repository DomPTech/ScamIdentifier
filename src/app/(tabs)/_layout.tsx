import { Tabs } from "expo-router";
import { Platform } from "react-native";

export default function RootLayout() {
  const isWeb = Platform.OS === 'web';

  return (
    <>
      <Tabs screenOptions={{ tabBarActiveTintColor: 'blue', headerShown: false, tabBarPosition: isWeb ? 'top' : 'bottom' }}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Home"
          }}
        />

        <Tabs.Screen
          name="resources"
          options={{
            title: "Resources"
          }}
        />
      </Tabs>
    </>
  );
}
