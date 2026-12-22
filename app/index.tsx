import { useRootNavigationState, useRouter } from "expo-router";
import { ShieldCheck } from "lucide-react-native";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../src/features/auth/hooks/useAuth";

export default function Index() {
  const { user, role, isInitializing, isAdmin, logout } = useAuth();

  const router = useRouter();
  const navigationState = useRootNavigationState();
  const navigationKey = navigationState?.key;

  useEffect(() => {
    if (isInitializing || !navigationKey || isAdmin) {
      return;
    }

    switch (role) {
      case "EMPLEADO":
        router.replace("/(employee)");
        break;

      case "GERENTE":
        router.replace("/(manager)");
        break;

      case "CLIENTE":
      case null:
        router.replace("/(tabs)");
        break;
      case "SUPERVISOR":
        router.replace("/(supervisor)");
        break;
    }
  }, [isInitializing, navigationKey, isAdmin, role, router]);

  // Mostrar la carga mientras se restaura la sesión
  // o se realiza la navegación correspondiente.
  if (isInitializing || !isAdmin) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#075337" />
      </View>
    );
  }

  // Pantalla provisional exclusiva para el administrador.
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <ShieldCheck color="#075337" size={38} />
        </View>

        <Text style={styles.title}>
          Hola, {user?.nombre ?? "Administrador"}
        </Text>

        <Text style={styles.subtitle}>Módulo de administración</Text>

        <Text style={styles.description}>
          Este módulo todavía se encuentra en desarrollo. Próximamente podrás
          acceder a sus funcionalidades.
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => {
            void logout();
          }}
        >
          <Text style={styles.buttonText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#F8F4EE",
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    padding: 30,
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "#E5EFE8",
    padding: 20,
    borderRadius: 25,
    marginBottom: 20,
  },
  title: {
    color: "#38251D",
    fontSize: 23,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#075337",
    fontSize: 17,
    fontWeight: "600",
    marginTop: 10,
  },
  description: {
    color: "#8C8178",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginVertical: 20,
  },
  button: {
    backgroundColor: "#075337",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 30,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
});
