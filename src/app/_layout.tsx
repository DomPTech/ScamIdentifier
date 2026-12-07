import { Stack } from "expo-router";
import { CactusHost } from "../models/cactus/index";

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}/>
      <CactusHost />
    </>
  );
}
