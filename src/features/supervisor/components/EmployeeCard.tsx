import { Pressable, StyleSheet, Text, View } from "react-native";

import type { EmpleadoSupervisorResponse } from "../types/supervisor.types";

interface EmployeeCardProps {
  empleado: EmpleadoSupervisorResponse;
  onPress: (empleado: EmpleadoSupervisorResponse) => void;
  disabled?: boolean;
}

function obtenerIniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join("");
}

export default function EmployeeCard({
  empleado,
  onPress,
  disabled = false,
}: EmployeeCardProps) {
  const disponible = empleado.nipConfigurado && !empleado.turnoActivo;

  const estado = empleado.turnoActivo
    ? "Turno activo"
    : !empleado.nipConfigurado
      ? "Sin NIP"
      : "Disponible";

  const colorEstado = empleado.turnoActivo
    ? "#B7791F"
    : !empleado.nipConfigurado
      ? "#B54747"
      : "#26854B";

  const bloqueado = disabled || !disponible;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${empleado.nombre}, ${estado}`}
      accessibilityState={{ disabled: bloqueado }}
      disabled={bloqueado}
      onPress={() => onPress(empleado)}
      style={({ pressed }) => [
        styles.card,
        pressed && !bloqueado && styles.pressed,
      ]}
    >
      <View style={styles.avatar}>
        <Text style={styles.initials}>{obtenerIniciales(empleado.nombre)}</Text>
      </View>

      <Text style={styles.name} numberOfLines={3}>
        {empleado.nombre}
      </Text>

      <View style={styles.statusContainer}>
        <View style={[styles.statusDot, { backgroundColor: colorEstado }]} />

        <Text style={[styles.statusText, { color: colorEstado }]}>
          {estado}
        </Text>
      </View>

      <View style={[styles.button, bloqueado && styles.buttonDisabled]}>
        <Text
          style={[styles.buttonText, bloqueado && styles.buttonTextDisabled]}
        >
          {disponible ? "Abrir turno" : "No disponible"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EDE3D7",
    padding: 14,
    alignItems: "center",
    minHeight: 210,
  },

  pressed: {
    opacity: 0.8,
  },

  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#EDE3D7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  initials: {
    color: "#80583D",
    fontSize: 22,
    fontWeight: "bold",
  },

  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#38251D",
    textAlign: "center",
    minHeight: 54,
  },

  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 14,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },

  button: {
    backgroundColor: "#075337",
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 8,
    width: "100%",
    alignItems: "center",
    marginTop: "auto",
  },

  buttonDisabled: {
    backgroundColor: "#E9E4DF",
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
  },

  buttonTextDisabled: {
    color: "#8C8178",
  },
});
