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

export default function RegisterScreen() {
  const router = useRouter();
  const { register, loading, error, getRouteByRole } = useAuth();

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const registrarUsuario = async () => {
    const result = await register(
      { nombre, correo, password },
      confirmPassword,
    );

    if (result) {
      Alert.alert(
        "¡Cuenta creada!",
        result.mensaje || `Bienvenido, ${result.nombre}`,
        [
          {
            text: "Continuar",
            onPress: () => router.replace(getRouteByRole(result.rol)),
          },
        ],
        { cancelable: false },
      );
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
          <Text style={styles.title}>¡Únete a Cafilovers!</Text>
          <Text style={styles.subtitle}>
            Crea tu cuenta y comienza a disfrutar tus recompensas.
          </Text>

          <View style={styles.form}>
            {/* NOMBRE */}
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              style={styles.input}
              placeholder="Ingresa tu nombre"
              placeholderTextColor="#999999"
              value={nombre}
              onChangeText={setNombre}
              autoCapitalize="words"
              editable={!loading}
            />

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
                placeholder="Mínimo 8 caracteres"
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

            {/* CONFIRMAR CONTRASEÑA */}
            <Text style={styles.label}>Confirmar contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Repite tu contraseña"
              placeholderTextColor="#999999"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!mostrarPassword}
              autoCapitalize="none"
              editable={!loading}
            />

            {/* MENSAJE DE ERROR CONTROLADO */}
            {error && <Text style={styles.errorText}>{error}</Text>}

            {/* BOTÓN REGISTRO */}
            <TouchableOpacity
              style={[
                styles.registerButton,
                loading && styles.registerButtonDisabled,
              ]}
              onPress={registrarUsuario}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.registerButtonText}>CREAR MI CUENTA</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* IR A LOGIN */}
          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>¿Ya tienes una cuenta?</Text>
            <TouchableOpacity onPress={() => router.replace("/login")}>
              <Text style={styles.loginLink}>Inicia sesión</Text>
            </TouchableOpacity>
          </View>

          {/* VOLVER */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.backText}>← Volver al inicio</Text>
          </TouchableOpacity>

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
    paddingTop: 35,
    paddingBottom: 30,
  },
  logo: { width: 150, height: 130, marginBottom: 10 },
  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#D8E9DF",
    fontSize: 13,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  form: { width: "100%" },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 13,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#38251D",
  },
  passwordContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    height: 52,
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
    marginTop: 14,
    textAlign: "center",
  },
  registerButton: {
    backgroundColor: "#B51F2B",
    borderRadius: 30,
    paddingVertical: 17,
    alignItems: "center",
    marginTop: 26,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 25,
  },
  loginText: { color: "#FFFFFF", fontSize: 13 },
  loginLink: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
  backButton: { marginTop: 20, padding: 10 },
  backText: { color: "#D8E9DF", fontSize: 14 },
  footer: {
    color: "#B8D5C6",
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 25,
    textAlign: "center",
  },
});
