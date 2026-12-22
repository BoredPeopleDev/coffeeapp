import { useState } from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import { useAbrirTurnoSupervisor } from "../hooks/useAbrirTurnoSupervisor";

import { SafeAreaView } from "react-native-safe-area-context";

import { LogOut, RefreshCw, ShieldCheck, Users } from "lucide-react-native";

import { useAuth } from "../../auth/hooks/useAuth";

import EmployeeCard from "../components/EmployeeCard";
import { useSupervisor } from "../hooks/useSupervisor";

import EmployeePinModal from "../components/EmployeePinModal";
import type { EmpleadoSupervisorResponse } from "../types/supervisor.types";

export default function SupervisorDashboard() {
  const { user, logout } = useAuth();

  const { width } = useWindowDimensions();

  const columnas = width >= 1000 ? 4 : width >= 650 ? 3 : width >= 340 ? 2 : 1;

  const {
    empleados,
    loading,
    error,
    totalEmpleados,
    totalDisponibles,
    totalTurnosActivos,
    obtenerEmpleados,
  } = useSupervisor();
  const [empleadoSeleccionado, setEmpleadoSeleccionado] =
    useState<EmpleadoSupervisorResponse | null>(null);

  const {
    abrirTurno,
    loading: abriendoTurno,
    error: errorApertura,
    limpiarError,
  } = useAbrirTurnoSupervisor();

  const primerNombre = user?.nombre?.trim().split(/\s+/)[0] ?? "Supervisor";

  const handleLogout = () => {
    Alert.alert("Cerrar sesión", "¿Deseas cerrar tu sesión de supervisión?", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  const handleSeleccionarEmpleado = (empleado: EmpleadoSupervisorResponse) => {
    if (
      loading ||
      abriendoTurno ||
      empleado.turnoActivo ||
      !empleado.nipConfigurado
    ) {
      return;
    }

    limpiarError();

    setEmpleadoSeleccionado(empleado);
  };

  const handleCerrarModal = () => {
    if (abriendoTurno) {
      return;
    }

    setEmpleadoSeleccionado(null);

    limpiarError();

    void obtenerEmpleados();
  };

  const handleConfirmarTurno = async (nip: string) => {
    if (!empleadoSeleccionado || abriendoTurno) {
      return;
    }

    const exito = await abrirTurno(empleadoSeleccionado, nip);

    if (exito) {
      setEmpleadoSeleccionado(null);
    } else {
      void obtenerEmpleados();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Encabezado */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.headerLabel}>PANEL DE SUPERVISIÓN</Text>

            <Text style={styles.greeting}>Hola, {primerNombre}</Text>

            <Text style={styles.headerSubtitle}>Administración de turnos</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
            onPress={handleLogout}
            style={styles.logoutButton}
            disabled={abriendoTurno}
          >
            <LogOut size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Cuadrícula */}
      <FlatList
        key={`columnas-${columnas}`}
        data={empleados}
        numColumns={columnas}
        keyExtractor={(item) => String(item.empleadoId)}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={columnas > 1 ? styles.columnWrapper : undefined}
        refreshing={loading}
        onRefresh={() => {
          void obtenerEmpleados();
        }}
        renderItem={({ item }) => (
          <View
            style={[
              styles.cardWrapper,
              {
                width: (width - 32 - (columnas - 1) * 12) / columnas,
              },
            ]}
          >
            <EmployeeCard
              empleado={item}
              disabled={loading || abriendoTurno}
              onPress={handleSeleccionarEmpleado}
            />
          </View>
        )}
        ListHeaderComponent={
          <View>
            {/* Estadísticas */}
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{totalEmpleados}</Text>
                <Text style={styles.statLabel}>Empleados</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={[styles.statNumber, styles.availableNumber]}>
                  {totalDisponibles}
                </Text>
                <Text style={styles.statLabel}>Disponibles</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={[styles.statNumber, styles.activeNumber]}>
                  {totalTurnosActivos}
                </Text>
                <Text style={styles.statLabel}>En turno</Text>
              </View>
            </View>

            {/* Título */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Empleados de tu sucursal</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Actualizar empleados"
                disabled={loading}
                onPress={() => {
                  void obtenerEmpleados();
                }}
                style={styles.refreshButton}
              >
                <RefreshCw size={20} color="#80583D" />
              </Pressable>
            </View>

            <Text style={styles.description}>
              Selecciona un empleado disponible para iniciar su turno.
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color="#075337" />

              <Text style={styles.emptyText}>Consultando empleados...</Text>
            </View>
          ) : error ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.errorText}>{error}</Text>

              <Pressable
                style={styles.retryButton}
                onPress={() => {
                  void obtenerEmpleados();
                }}
              >
                <Text style={styles.retryText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Users size={42} color="#80583D" />

              <Text style={styles.emptyText}>
                No hay empleados disponibles para mostrar en tu sucursal.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.infoCard}>
            <ShieldCheck size={24} color="#80583D" />

            <Text style={styles.infoText}>
              Cada empleado deberá ingresar su NIP personal para iniciar su
              turno.
            </Text>
          </View>
        }
      />
      <EmployeePinModal
        empleado={empleadoSeleccionado}
        loading={abriendoTurno}
        error={errorApertura}
        onClose={handleCerrarModal}
        onConfirm={handleConfirmarTurno}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
  },

  header: {
    backgroundColor: "#38251D",
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  headerText: {
    flex: 1,
  },

  headerLabel: {
    color: "#D9C5B6",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.2,
  },

  greeting: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 8,
  },

  headerSubtitle: {
    color: "#D9C5B6",
    fontSize: 13,
    marginTop: 5,
  },

  logoutButton: {
    padding: 12,
    backgroundColor: "#594034",
    borderRadius: 14,
  },

  listContent: {
    padding: 16,
    paddingBottom: 28,
  },

  statsContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 4,
    alignItems: "center",
  },

  statNumber: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#38251D",
  },

  availableNumber: {
    color: "#26854B",
  },

  activeNumber: {
    color: "#B7791F",
  },

  statLabel: {
    color: "#8C8178",
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: "bold",
    color: "#38251D",
  },

  refreshButton: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#EDE3D7",
  },

  description: {
    fontSize: 13,
    lineHeight: 20,
    color: "#8C8178",
    marginTop: 8,
    marginBottom: 18,
  },

  columnWrapper: {
    gap: 12,
  },

  cardWrapper: {
    marginBottom: 12,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 16,
    gap: 14,
  },

  emptyText: {
    color: "#8C8178",
    fontSize: 14,
    textAlign: "center",
  },

  errorText: {
    color: "#B54747",
    fontSize: 14,
    textAlign: "center",
  },

  retryButton: {
    backgroundColor: "#075337",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EDE3D7",
    borderRadius: 14,
    padding: 14,
    gap: 12,
    marginTop: 8,
  },

  infoText: {
    flex: 1,
    color: "#80583D",
    fontSize: 12,
    lineHeight: 18,
  },
});
