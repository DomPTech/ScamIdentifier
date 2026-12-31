import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { FontAwesome5 } from '@react-native-vector-icons/fontawesome5';

export default function RootLayout() {
  const isWeb = Platform.OS === 'web';

  return (
    <>
      <Tabs screenOptions={{ tabBarActiveTintColor: 'blue', headerShown: false, tabBarPosition: isWeb ? 'top' : 'bottom' }}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => (
              <FontAwesome5 name="home" iconStyle="solid" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="resources"
          options={{
            title: "Resources",
            tabBarIcon: ({ color }) => (
              <FontAwesome5 name="book" iconStyle="solid" color={color} />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
