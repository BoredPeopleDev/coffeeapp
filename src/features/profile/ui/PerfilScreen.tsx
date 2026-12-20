
import { useRouter } from "expo-router";
import {
  ChevronRight,
  HelpCircle,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Settings,
  User,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import SectionHeader from "../../../components/common/SectionHeader";
import { useAuth } from "../../auth/hooks/useAuth";
import GuestAccessView from "../../auth/ui/GuestAccessView";

const opciones = [
  { id: 1, titulo: "Mis datos personales", Icon: User },
  { id: 2, titulo: "Mis sucursales favoritas", Icon: MapPin },
  { id: 3, titulo: "Configuración", Icon: Settings },
  { id: 4, titulo: "Ayuda y soporte", Icon: HelpCircle },
];

export default function PerfilScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { user, isClient, isInitializing, logout } = useAuth();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const cerrarSesion = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/(tabs)");
    } catch {
      Alert.alert("Error", "No se pudo completar el cierre de sesión.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const confirmarCerrarSesion = () => {
    Alert.alert("Cerrar sesión", "¿Seguro que deseas salir de tu cuenta?", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Salir",
        style: "destructive",
        onPress: () => {
          void cerrarSesion();
        },
      },
    ]);
  };

  if (isInitializing || isLoggingOut) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#075337" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 20,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <SectionHeader
        title="Mi perfil"
        subtitle={
          isClient
            ? "Administra tu cuenta CofiLovers"
            : "Forma parte de nuestra comunidad"
        }
      />

      {!isClient ? (
        <GuestAccessView
          icon={User}
          title="¡Forma parte de CofiLovers!"
          description="Inicia sesión o crea una cuenta para disfrutar de una experiencia personalizada y administrar tus beneficios."
        />
      ) : (
        <>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <User color="#FFFFFF" size={38} />
            </View>

            <Text style={styles.name}>
              {user?.nombre || "Usuario CofiLovers"}
            </Text>

            <Text style={styles.member}>Miembro CofiLovers</Text>

            <View style={styles.divider} />

            <View style={styles.contactRow}>
              <Mail color="#E8D5C4" size={19} />
              <Text style={styles.contactText}>
                {user?.correo || "Correo no disponible"}
              </Text>
            </View>

            <View style={styles.contactRow}>
              <Phone color="#E8D5C4" size={19} />
              <Text style={styles.contactText}>Teléfono no disponible</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Mi cuenta</Text>

          {opciones.map((opcion) => {
            const Icon = opcion.Icon;

            return (
              <Pressable
                key={opcion.id}
                style={styles.option}
                accessibilityRole="button"
                onPress={() => {
                  Alert.alert(
                    opcion.titulo,
                    "Esta sección estará disponible próximamente.",
                  );
                }}
              >
                <View style={styles.optionIcon}>
                  <Icon color="#A77B59" size={22} />
                </View>

                <Text style={styles.optionText}>{opcion.titulo}</Text>

                <ChevronRight color="#958A82" size={21} />
              </Pressable>
            );
          })}

          <Pressable
            style={styles.logout}
            accessibilityRole="button"
            disabled={isLoggingOut}
            onPress={confirmarCerrarSesion}
          >
            <LogOut color="#B45B50" size={21} />
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </Pressable>
        </>
      )}

      <Text style={styles.version}>CofiLovers · Versión 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
  },
  loading: {
    flex: 1,
    backgroundColor: "#F8F4EE",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: "#38251D",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    marginBottom: 30,
  },
  avatar: {
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: "#A77B59",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  name: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  member: {
    color: "#E8D5C4",
    marginTop: 6,
    fontSize: 13,
  },
  divider: {
    height: 1,
    backgroundColor: "#70594D",
    width: "100%",
    marginVertical: 20,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 13,
  },
  contactText: {
    color: "#FFFFFF",
    fontSize: 13,
    marginLeft: 12,
    flex: 1,
  },
  sectionTitle: {
    color: "#38251D",
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 15,
  },
  option: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#F4EBE1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  optionText: {
    color: "#38251D",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    marginTop: 12,
  },
  logoutText: {
    color: "#B45B50",
    fontWeight: "bold",
    marginLeft: 10,
  },
  version: {
    textAlign: "center",
    color: "#958A82",
    fontSize: 11,
    marginTop: 12,
  },
});
