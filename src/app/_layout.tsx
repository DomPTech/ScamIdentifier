import { Stack } from "expo-router";
import { MirageHost } from "../models/mirage";

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <MirageHost />
    </>
  );
}
