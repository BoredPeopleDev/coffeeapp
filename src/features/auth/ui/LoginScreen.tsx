import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useAuth } from "../hooks/useAuth";

export default function LoginScreen() {
  const router = useRouter();

  const { login, loading, error, getRouteByRole } = useAuth();

  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const iniciarSesion = async () => {
    const result = await login({ correo, password });

    if (result) {
      router.replace(getRouteByRole(result.rol));
    }
  };

  return (
    <LinearGradient
      colors={["#001C13", "#00452D", "#00251A"]}
      style={styles.container}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* LOGO */}
          <Image
            source={require("../../../../assets/logosinf.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          {/* ENCABEZADO */}
          <Text style={styles.title}>¡Qué gusto tenerte de vuelta!</Text>
          <Text style={styles.subtitle}>
            Inicia sesión y disfruta tus recompensas.
          </Text>

          {/* FORMULARIO */}
          <View style={styles.form}>
            {/* CORREO */}
            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="Ingresa tu correo"
              placeholderTextColor="#999999"
              value={correo}
              onChangeText={setCorreo}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />

            {/* CONTRASEÑA */}
            <Text style={styles.label}>Contraseña</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Ingresa tu contraseña"
                placeholderTextColor="#999999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!mostrarPassword}
                autoCapitalize="none"
                editable={!loading}
              />

              <TouchableOpacity
                onPress={() => setMostrarPassword(!mostrarPassword)}
              >
                <Text style={styles.showPassword}>
                  {mostrarPassword ? "Ocultar" : "Ver"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* MENSAJE DE ERROR CONTROLADO */}
            {error && <Text style={styles.errorText}>{error}</Text>}

            {/* RECUPERAR CONTRASEÑA */}
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() =>
                Alert.alert(
                  "Recuperar contraseña",
                  "Esta función estará disponible próximamente.",
                )
              }
            >
              <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            {/* INICIAR SESIÓN */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                loading && styles.loginButtonDisabled,
              ]}
              onPress={iniciarSesion}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>INICIAR SESIÓN</Text>
              )}
            </TouchableOpacity>

            {/* REGISTRO */}
            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>¿No tienes una cuenta?</Text>
              <TouchableOpacity onPress={() => router.push("/register")}>
                <Text style={styles.registerLink}>Regístrate aquí</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* VOLVER */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace("/welcome")}
          >
            <Text style={styles.backText}>← Volver al inicio</Text>
          </TouchableOpacity>

          {/* FOOTER */}
          <Text style={styles.footer}>CAFILOVERS · HECHO PARA DISFRUTAR</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 45,
    paddingBottom: 30,
  },
  logo: { width: 190, height: 170, marginBottom: 15 },
  title: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#D8E9DF",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 35,
  },
  form: { width: "100%" },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 9,
    marginTop: 15,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    height: 54,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#38251D",
  },
  passwordContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    height: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: { flex: 1, fontSize: 15, color: "#38251D" },
  showPassword: { color: "#B51F2B", fontWeight: "bold", padding: 8 },
  errorText: {
    color: "#FFB4B4",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12,
    textAlign: "center",
  },
  forgotButton: {
    alignSelf: "flex-end",
    marginTop: 15,
    marginBottom: 30,
  },
  forgotText: {
    color: "#FFFFFF",
    fontSize: 13,
    textDecorationLine: "underline",
  },
  loginButton: {
    backgroundColor: "#B51F2B",
    borderRadius: 30,
    paddingVertical: 17,
    alignItems: "center",
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: 28,
    gap: 5,
  },
  registerText: { color: "#FFFFFF", fontSize: 13 },
  registerLink: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
  backButton: { marginTop: 30, padding: 10 },
  backText: { color: "#D8E9DF", fontSize: 14 },
  footer: {
    color: "#B8D5C6",
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 30,
    textAlign: "center",
  },
});
