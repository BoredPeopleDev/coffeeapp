import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { LockKeyhole, X } from "lucide-react-native";

import type { EmpleadoSupervisorResponse } from "../types/supervisor.types";

interface EmployeePinModalProps {
  empleado: EmpleadoSupervisorResponse | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (nip: string) => Promise<void>;
}

export default function EmployeePinModal({
  empleado,
  loading,
  error,
  onClose,
  onConfirm,
}: EmployeePinModalProps) {
  const [nip, setNip] = useState("");

  useEffect(() => {
    setNip("");
  }, [empleado]);

  const nipValido = /^[0-9]{4}$/.test(nip);

  const handleConfirm = async () => {
    if (!nipValido || loading) {
      return;
    }

    const nipIngresado = nip;

    setNip("");

    await onConfirm(nipIngresado);
  };

  return (
    <Modal
      visible={empleado !== null}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!loading) {
          onClose();
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.modal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            disabled={loading}
            onPress={onClose}
            style={styles.closeButton}
          >
            <X size={23} color="#80583D" />
          </Pressable>

          <View style={styles.iconContainer}>
            <LockKeyhole size={30} color="#80583D" />
          </View>

          <Text style={styles.title}>Iniciar turno</Text>

          <Text style={styles.employeeName}>{empleado?.nombre}</Text>

          <Text style={styles.description}>
            Ingresa tu NIP personal de cuatro dígitos para comenzar tu turno.
          </Text>

          <TextInput
            accessibilityLabel="NIP del empleado"
            value={nip}
            onChangeText={(value) => {
              setNip(value.replace(/[^0-9]/g, "").slice(0, 4));
            }}
            placeholder="••••"
            placeholderTextColor="#B9ACA1"
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            editable={!loading}
            autoCorrect={false}
            autoCapitalize="none"
            style={styles.input}
          />

          {error !== null && (
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {error}
            </Text>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={!nipValido || loading}
            onPress={() => {
              void handleConfirm();
            }}
            style={[
              styles.confirmButton,
              (!nipValido || loading) && styles.disabledButton,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.confirmText}>Iniciar turno</Text>
            )}
          </Pressable>

          <Pressable
            disabled={loading}
            onPress={onClose}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  modal: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    padding: 24,
    alignItems: "center",
  },

  closeButton: {
    alignSelf: "flex-end",
    padding: 4,
  },

  iconContainer: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: "#EDE3D7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  title: {
    color: "#38251D",
    fontSize: 23,
    fontWeight: "bold",
  },

  employeeName: {
    color: "#80583D",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 8,
  },

  description: {
    color: "#8C8178",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginVertical: 16,
  },

  input: {
    width: "100%",
    backgroundColor: "#F8F4EE",
    borderWidth: 1,
    borderColor: "#EDE3D7",
    borderRadius: 14,
    padding: 14,
    fontSize: 28,
    letterSpacing: 14,
    textAlign: "center",
    color: "#38251D",
  },

  errorText: {
    color: "#B54747",
    fontSize: 13,
    textAlign: "center",
    marginTop: 12,
  },

  confirmButton: {
    width: "100%",
    backgroundColor: "#075337",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 20,
  },

  disabledButton: {
    backgroundColor: "#B6BFB8",
  },

  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  cancelButton: {
    padding: 14,
    marginTop: 4,
  },

  cancelText: {
    color: "#80583D",
    fontSize: 14,
    fontWeight: "600",
  },
});
