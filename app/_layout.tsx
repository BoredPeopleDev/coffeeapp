import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "../src/features/auth/context/AuthContext";
import { useAuth } from "../src/features/auth/hooks/useAuth";
import { ProfileProvider } from "../src/features/profile/context/ProfileContext";

function RootNavigator() {
  const {
    isInitializing,
    isGuest,
    isClient,
    isEmployee,
    isManager,
    isSupervisor,
  } = useAuth();

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#F8F4EE",
          },
        }}
      >
        {/* La ruta raíz siempre debe estar disponible */}
        <Stack.Screen name="index" />

        {/* Clientes e invitados */}
        <Stack.Protected guard={!isInitializing && (isGuest || isClient)}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>

        {/* Autenticación */}
        <Stack.Protected guard={!isInitializing && isGuest}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        {/* Empleados */}
        <Stack.Protected guard={!isInitializing && isEmployee}>
          <Stack.Screen name="(employee)" />
        </Stack.Protected>

        {/* Gerentes */}
        <Stack.Protected guard={!isInitializing && isManager}>
          <Stack.Screen name="(manager)" />
        </Stack.Protected>
        {/* Supervisores */}
        <Stack.Protected guard={!isInitializing && isSupervisor}>
          <Stack.Screen name="(supervisor)" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <RootNavigator />
      </ProfileProvider>
    </AuthProvider>
  );
}
