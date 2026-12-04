
import { Stack } from "expo-router";

import { AdminProvider } from "../../src/features/admin/context/AdminContext";
import { UsuariosProvider } from "../../src/features/admin/context/UsuariosContext";
import { GruposProvider } from "../../src/features/admin/context/GruposContext";

export default function AdminLayout() {
  return (
    <AdminProvider>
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
    </AdminProvider>
  );
}
