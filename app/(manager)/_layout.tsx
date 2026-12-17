import { Stack } from "expo-router";

import { ManagerProvider } from "../../src/features/manager/context/ManagerContext";
import { GruposProvider } from "../../src/features/manager/context/GruposContext";
import { UsuariosProvider } from "../../src/features/manager/context/UsuariosContext";

export default function ManagerLayout() {
  return (
    <ManagerProvider>
      <UsuariosProvider>
        <GruposProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "fade",
              contentStyle: {
                backgroundColor: "#F8F4EE",
              },
              gestureEnabled: true,
            }}
          />
        </GruposProvider>
      </UsuariosProvider>
    </ManagerProvider>
  );
}
