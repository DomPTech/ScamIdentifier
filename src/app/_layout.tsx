import { Stack } from "expo-router";
import { MirageHost } from "../models/mirage";

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}/>
      <MirageHost />
    </>
  );
}
