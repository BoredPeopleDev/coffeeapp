import { Stack } from "expo-router";

export default function SupervisorLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: "#F8F4EE",
        },
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
