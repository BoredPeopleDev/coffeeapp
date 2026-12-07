import { useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface GuestAccessViewProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export default function GuestAccessView({
  icon: Icon,
  title,
  description,
}: GuestAccessViewProps) {
  const router = useRouter();

  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Icon color="#A77B59" size={38} />
      </View>

      <Text style={styles.title}>{title}</Text>

      <Text style={styles.description}>{description}</Text>

      <Pressable
        style={styles.loginButton}
        accessibilityRole="button"
        onPress={() => router.push("/(auth)/login")}
      >
        <Text style={styles.loginText}>Iniciar sesión</Text>
      </Pressable>

      <Pressable
        style={styles.registerButton}
        accessibilityRole="button"
        onPress={() => router.push("/(auth)/register")}
      >
        <Text style={styles.registerText}>Crear una cuenta</Text>
      </Pressable>

      <Text style={styles.footer}>
        Puedes seguir explorando sin registrarte.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    padding: 24,
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "#F4EBE1",
    width: 80,
    height: 80,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  title: {
    color: "#38251D",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
  },
  description: {
    color: "#8C8178",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 28,
  },
  loginButton: {
    backgroundColor: "#075337",
    width: "100%",
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  loginText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  registerButton: {
    borderWidth: 1.5,
    borderColor: "#075337",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 12,
  },
  registerText: {
    color: "#075337",
    fontSize: 15,
    fontWeight: "bold",
  },
  footer: {
    color: "#8C8178",
    fontSize: 12,
    textAlign: "center",
    marginTop: 22,
  },
});
