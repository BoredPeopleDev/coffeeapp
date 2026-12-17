import { useRouter } from "expo-router";
import { Gift } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function GuestLoyaltyContent() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Gift color="#E8D5C4" size={32} />

      <Text style={styles.title}>¡Tu café tiene recompensa!</Text>

      <Text style={styles.description}>
        Acumula sellos y disfruta de los grandes beneficios que CofiLovers tiene
        para ti.
      </Text>

      <Pressable
        accessibilityRole="button"
        style={styles.registerButton}
        onPress={() => router.push("/(auth)/register")}
      >
        <Text style={styles.registerText}>Crear una cuenta</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        style={styles.loginButton}
        onPress={() => router.push("/(auth)/login")}
      >
        <Text style={styles.loginText}>
          ¿Ya tienes una cuenta? Inicia sesión
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  description: {
    color: "#E8D5C4",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  registerButton: {
    backgroundColor: "#E8D5C4",
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 20,
    width: "100%",
    alignItems: "center",
    marginTop: 4,
  },
  registerText: {
    color: "#075337",
    fontSize: 14,
    fontWeight: "bold",
  },
  loginButton: {
    paddingVertical: 5,
    alignItems: "center",
  },
  loginText: {
    color: "#E8D5C4",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
});
