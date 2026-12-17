import { useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Bell,
  BellRing,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardList,
  Clock,
  Coffee,
  Gift,
  LogOut,
  Menu,
  QrCode,
  Store,
  TrendingUp,
  Users,
} from "lucide-react-native";

import { useRouter } from "expo-router";

import { useAuth } from "../../src/features/auth/hooks/useAuth";

import { useManager } from "../../src/features/manager/context/ManagerContext";

import { TurnoActivoResponse } from "../../src/features/manager/types/manager.types";

const demoIndicators = [
  {
    title: "Visitas totales",
    value: "1,283",
    detail: "Datos de demostración",
    icon: Coffee,
  },
  {
    title: "Usuarios",
    value: "856",
    detail: "Datos de demostración",
    icon: Users,
  },
  {
    title: "Recompensas",
    value: "320",
    detail: "Datos de demostración",
    icon: Gift,
  },
];

const modules = [
  {
    title: "Abrir turno",
    subtitle: "Seleccionar empleado e iniciar sesión operativa",
    icon: Clock,
    route: "/(manager)/seleccionar-empleado",
  },
  {
    title: "Notificaciones",
    subtitle: "Promociones y grupos de difusión",
    icon: BellRing,
    route: "/(manager)/notificaciones",
  },
  {
    title: "Usuarios",
    subtitle: "Gestionar clientes",
    icon: Users,
    route: "/(manager)/usuarios",
  },
  {
    title: "Empleados",
    subtitle: "Consultar personal por sucursal",
    icon: Users,
    route: "/(manager)/empleados",
  },
  {
    title: "Historial de usuarios",
    subtitle: "Consultar activaciones y desactivaciones",
    icon: ClipboardList,
    route: "/(manager)/historial-usuarios",
  },
  {
    title: "Historial de escaneos QR",
    subtitle: "Consultar sellos otorgados y rechazados",
    icon: QrCode,
    route: "/(manager)/historial-escaneos",
  },
  {
    title: "Cafeterías",
    subtitle: "Administrar sucursales",
    icon: Store,
    route: "/(manager)/cafeterias",
  },
  {
    title: "Productos",
    subtitle: "Gestionar el menú",
    icon: Coffee,
    route: "/(manager)/productos",
  },
  {
    title: "Promociones",
    subtitle: "Ofertas y campañas",
    icon: Gift,
    route: "/(manager)/promociones",
  },
  {
    title: "Recompensas",
    subtitle: "Premios y beneficios",
    icon: Gift,
    route: "/(manager)/recompensas",
  },
  {
    title: "Reportes",
    subtitle: "Estadísticas generales",
    icon: ChartNoAxesCombined,
    route: "/(manager)/reportes",
  },
];

export default function ManagerDashboard() {
  const router = useRouter();

  const { user, logout } = useAuth();

  const {
    sucursales,
    turnosActivos,

    loadingSucursales,
    loadingTurnos,
    cerrandoTurnoId,
    abriendoTurno,

    errorSucursales,
    errorTurnos,

    cargarSucursales,
    cargarTurnosActivos,
    actualizarDatos,
    cerrarTurno,
  } = useManager();

  const indicators = [
    ...demoIndicators,
    {
      title: "Sucursales",
      value:
        errorSucursales || loadingSucursales ? "—" : String(sucursales.length),
      detail: errorSucursales
        ? "Consulta no disponible"
        : loadingSucursales
          ? "Consultando..."
          : "Sucursales activas",
      icon: Store,
    },
  ];

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const handleCerrarTurno = (turno: TurnoActivoResponse) => {
    if (cerrandoTurnoId !== null || isLoggingOut || abriendoTurno) {
      return;
    }

    Alert.alert(
      "Finalizar turno",
      `¿Deseas finalizar el turno de este empleado?\n\n` +
        `Empleado: ${turno.nombreEmpleado}\n` +
        `Sucursal: ${turno.nombreSucursal}\n` +
        `Turno: #${turno.turnoId}\n\n` +
        `El empleado ya no podrá registrar compras ` +
        `ni confirmar canjes utilizando este turno.`,
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Finalizar turno",
          style: "destructive",

          onPress: async () => {
            try {
              const response = await cerrarTurno(turno.turnoId);

              Alert.alert(
                "Turno finalizado",
                response.mensaje || "El turno fue finalizado correctamente.",
              );
            } catch (err: unknown) {
              const mensaje =
                err instanceof Error
                  ? err.message
                  : "No fue posible verificar el cierre.";

              Alert.alert(
                "No se pudo confirmar el cierre",
                `${mensaje}\n\n` +
                  `Consulta los turnos activos antes ` +
                  `de intentar nuevamente.`,
              );
            }
          },
        },
      ],
      {
        cancelable: true,
      },
    );
  };

  const handleLogout = () => {
    if (isLoggingOut || abriendoTurno) return;

    Alert.alert("Cerrar sesión", "¿Deseas salir de tu sesión de gerente?", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: async () => {
          setIsLoggingOut(true);

          try {
            await logout();
          } catch {
            Alert.alert(
              "Error",
              "No fue posible cerrar la sesión correctamente.",
            );
          } finally {
            setIsLoggingOut(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loadingSucursales || loadingTurnos}
            onRefresh={() => void actualizarDatos()}
          />
        }
      >
        {/* ENCABEZADO */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.brand}>
              <View style={styles.logoIcon}>
                <Coffee color="#E8D2B5" size={23} />
              </View>

              <View>
                <Text style={styles.logo}>Cafilovers</Text>
                <Text style={styles.brandSubtitle}>ADMINISTRACIÓN</Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                style={styles.headerButton}
                accessibilityRole="button"
                accessibilityLabel="Notificaciones"
              >
                <Bell color="#FFFFFF" size={21} />
              </Pressable>

              <Pressable
                style={[styles.headerButton, isLoggingOut && { opacity: 0.6 }]}
                onPress={handleLogout}
                disabled={isLoggingOut || abriendoTurno}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
              >
                {isLoggingOut ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <LogOut color="#FFFFFF" size={21} />
                )}
              </Pressable>
            </View>
          </View>

          <View style={styles.welcome}>
            <View>
              <Text style={styles.welcomeSmall}>PANEL DE GERENTE</Text>

              <Text style={styles.welcomeTitle}>
                ¡Hola, {user?.nombre ?? "Gerente"}!
              </Text>

              <Text style={styles.welcomeDescription}>
                Este es el resumen de tus sucursales.
              </Text>
            </View>

            <View style={styles.managerAvatar}>
              <Users color="#FFFFFF" size={23} />
            </View>
          </View>
        </View>

        {/* FECHA */}
        <View style={styles.dateContainer}>
          <CalendarDays color="#8B6A50" size={17} />

          <Text style={styles.dateText}>Resumen general</Text>
        </View>

        {/* INDICADORES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Resumen general</Text>

          <Text style={styles.sectionLink}>Datos mixtos</Text>
        </View>

        <View style={styles.indicatorsGrid}>
          {indicators.map((item) => {
            const Icon = item.icon;

            return (
              <View key={item.title} style={styles.indicatorCard}>
                <View style={styles.indicatorTop}>
                  <View style={styles.indicatorIcon}>
                    <Icon color="#80583D" size={21} />
                  </View>

                  {item.title !== "Sucursales" && (
                    <TrendingUp color="#43845D" size={16} />
                  )}
                </View>

                <Text style={styles.indicatorValue}>{item.value}</Text>

                <Text style={styles.indicatorTitle}>{item.title}</Text>

                <Text style={styles.indicatorDetail}>{item.detail}</Text>
              </View>
            );
          })}
        </View>

        {/* VISITAS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Actividad de visitas</Text>
          <Text style={styles.sectionLink}>Ver reportes</Text>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartValue}>1,283</Text>
              <Text style={styles.chartDescription}>Visitas registradas</Text>
            </View>

            <View style={styles.growthBadge}>
              <TrendingUp color="#43845D" size={14} />
              <Text style={styles.growthText}>12%</Text>
            </View>
          </View>

          <View style={styles.chart}>
            {[35, 55, 42, 70, 52, 83, 65, 92, 72, 100, 78, 88].map(
              (height, index) => (
                <View key={index} style={styles.barContainer}>
                  <View style={[styles.bar, { height: `${height}%` }]} />
                </View>
              ),
            )}
          </View>

          <View style={styles.chartLabels}>
            <Text style={styles.chartLabel}>01 Oct</Text>
            <Text style={styles.chartLabel}>15 Oct</Text>
            <Text style={styles.chartLabel}>31 Oct</Text>
          </View>

          <Text style={styles.demoNote}>Datos de demostración</Text>
        </View>

        {/* SUCURSALES REALES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mis sucursales</Text>
          <Pressable
            onPress={() => void cargarSucursales()}
            disabled={loadingSucursales}
          >
            <Text style={styles.sectionLink}>Actualizar</Text>
          </Pressable>
        </View>
        <View style={styles.branchCard}>
          {loadingSucursales ? (
            <ActivityIndicator style={{ padding: 16 }} color="#80583D" />
          ) : errorSucursales ? (
            <Text style={styles.queryMessage}>{errorSucursales}</Text>
          ) : sucursales.length === 0 ? (
            <Text style={styles.queryMessage}>
              No hay sucursales disponibles.
            </Text>
          ) : (
            sucursales.map((branch) => (
              <View key={branch.sucursalId} style={styles.branchRow}>
                <View style={styles.branchIcon}>
                  <Coffee color="#80583D" size={20} />
                </View>
                <View style={styles.branchInfo}>
                  <Text style={styles.branchName}>{branch.nombre}</Text>
                  <Text style={styles.branchLocation}>{branch.ubicacion}</Text>
                </View>
                <Text style={styles.branchPercentage}>
                  {branch.esMatriz ? "Matriz" : "Sucursal"}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* TURNOS REALES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Turnos activos</Text>

          <Pressable
            onPress={() => void cargarTurnosActivos()}
            disabled={loadingTurnos || cerrandoTurnoId !== null}
          >
            <Text style={styles.sectionLink}>Actualizar</Text>
          </Pressable>
        </View>

        <View style={styles.branchCard}>
          {loadingTurnos ? (
            <ActivityIndicator style={{ padding: 16 }} color="#80583D" />
          ) : errorTurnos ? (
            <Text style={styles.queryMessage}>{errorTurnos}</Text>
          ) : turnosActivos.length === 0 ? (
            <Text style={styles.queryMessage}>No hay turnos activos.</Text>
          ) : (
            turnosActivos.map((turno) => {
              const cerrando = cerrandoTurnoId === turno.turnoId;

              const cierreBloqueado =
                cerrandoTurnoId !== null || isLoggingOut || abriendoTurno;

              return (
                <View key={turno.turnoId} style={styles.shiftContainer}>
                  <View style={styles.shiftInfoRow}>
                    <View style={styles.branchIcon}>
                      <Clock color="#80583D" size={20} />
                    </View>

                    <View style={styles.branchInfo}>
                      <Text style={styles.branchName}>
                        {turno.nombreEmpleado}
                      </Text>

                      <Text style={styles.branchLocation}>
                        {turno.nombreSucursal}
                        {" · "}
                        Turno #{turno.turnoId}
                      </Text>
                    </View>

                    <Text style={styles.activeStatus}>{turno.estado}</Text>
                  </View>

                  <Pressable
                    style={[
                      styles.closeShiftButton,
                      cierreBloqueado && styles.closeShiftButtonDisabled,
                    ]}
                    disabled={cierreBloqueado}
                    onPress={() => handleCerrarTurno(turno)}
                    accessibilityRole="button"
                    accessibilityLabel={`Finalizar turno de ${turno.nombreEmpleado}`}
                    accessibilityState={{
                      disabled: cierreBloqueado,
                      busy: cerrando,
                    }}
                  >
                    {cerrando ? (
                      <ActivityIndicator size="small" color="#A53D3D" />
                    ) : (
                      <LogOut size={16} color="#A53D3D" />
                    )}

                    <Text style={styles.closeShiftButtonText}>
                      {cerrando ? "Finalizando..." : "Finalizar turno"}
                    </Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        {/* MÓDULOS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Administración</Text>
          <Menu color="#8B6A50" size={21} />
        </View>

        <View style={styles.modulesContainer}>
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <Pressable
                key={module.title}
                style={styles.moduleCard}
                disabled={
                  abriendoTurno || cerrandoTurnoId !== null || isLoggingOut
                }
                onPress={() => router.push(module.route as never)}
              >
                <View style={styles.moduleIcon}>
                  <Icon color="#80583D" size={23} />
                </View>

                <View style={styles.moduleInfo}>
                  <Text style={styles.moduleTitle}>{module.title}</Text>

                  <Text style={styles.moduleSubtitle}>{module.subtitle}</Text>
                </View>

                <ChevronRight color="#A89588" size={20} />
              </Pressable>
            );
          })}
        </View>

        {/* ACTIVIDAD RECIENTE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Actividad reciente</Text>
        </View>

        <View style={styles.activityCard}>
          <ClipboardList color="#80583D" size={24} />

          <View style={styles.activityInfo}>
            <Text style={styles.activityTitle}>Panel de gerente</Text>
            <Text style={styles.activityDescription}>
              Aquí mostraremos los últimos movimientos del sistema.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>CAFILOVERS · ADMINISTRACIÓN</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  shiftContainer: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F1EAE2",
    gap: 12,
  },

  shiftInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  closeShiftButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF2F2",
    borderWidth: 1,
    borderColor: "#EBCACA",
    borderRadius: 10,
    paddingVertical: 11,
    gap: 8,
  },

  closeShiftButtonDisabled: {
    opacity: 0.5,
  },

  closeShiftButtonText: {
    color: "#A53D3D",
    fontSize: 12,
    fontWeight: "600",
  },
  queryMessage: { paddingVertical: 16, color: "#675346", fontSize: 13 },
  activeStatus: { color: "#43845D", fontSize: 11, fontWeight: "bold" },
  container: {
    flex: 1,
    backgroundColor: "#F3EDE4",
  },

  scrollContent: {
    paddingBottom: 35,
  },

  header: {
    backgroundColor: "#38251D",
    paddingTop: 55,
    paddingHorizontal: 22,
    paddingBottom: 27,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  logoIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#5A3C2A",
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    color: "#F5EBDD",
    fontSize: 21,
    fontWeight: "bold",
  },

  brandSubtitle: {
    color: "#C7A987",
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 3,
  },

  headerButton: {
    backgroundColor: "#50372A",
    padding: 11,
    borderRadius: 13,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  welcome: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  welcomeSmall: {
    color: "#C7A987",
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  welcomeTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  welcomeDescription: {
    color: "#DDCFC1",
    fontSize: 12,
    marginTop: 6,
  },

  managerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#765239",
    alignItems: "center",
    justifyContent: "center",
  },

  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 8,
  },

  dateText: {
    color: "#806B5B",
    fontSize: 12,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 13,
  },

  sectionTitle: {
    color: "#38251D",
    fontSize: 17,
    fontWeight: "bold",
  },

  sectionLink: {
    color: "#9A7251",
    fontSize: 12,
    fontWeight: "600",
  },

  indicatorsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 14,
    gap: 10,
  },
  indicatorCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  indicatorTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  indicatorIcon: {
    backgroundColor: "#F2E9DF",
    padding: 9,
    borderRadius: 11,
  },

  indicatorValue: {
    color: "#38251D",
    fontSize: 25,
    fontWeight: "bold",
  },

  indicatorTitle: {
    color: "#675346",
    fontSize: 12,
    marginTop: 3,
  },

  indicatorDetail: {
    color: "#43845D",
    fontSize: 10,
    marginTop: 8,
  },

  chartCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  chartValue: {
    color: "#38251D",
    fontSize: 27,
    fontWeight: "bold",
  },

  chartDescription: {
    color: "#8B7869",
    fontSize: 12,
    marginTop: 3,
  },

  growthBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E7F2E9",
    padding: 8,
    borderRadius: 10,
    gap: 4,
  },

  growthText: {
    color: "#43845D",
    fontSize: 12,
    fontWeight: "bold",
  },

  chart: {
    height: 115,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E9DED1",
  },

  barContainer: {
    width: "6%",
    height: "100%",
    justifyContent: "flex-end",
  },

  bar: {
    width: "100%",
    backgroundColor: "#966D4E",
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  chartLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },

  chartLabel: {
    color: "#9A897D",
    fontSize: 10,
  },

  demoNote: {
    color: "#B0A195",
    fontSize: 9,
    textAlign: "right",
    marginTop: 10,
  },

  branchCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  branchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F1EAE2",
  },

  branchIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F2E9DF",
    justifyContent: "center",
    alignItems: "center",
  },

  branchInfo: {
    flex: 1,
    marginLeft: 11,
  },

  branchName: {
    color: "#38251D",
    fontWeight: "bold",
    fontSize: 13,
  },

  branchLocation: {
    color: "#9A897D",
    fontSize: 10,
    marginTop: 4,
  },

  branchNumbers: {
    alignItems: "flex-end",
  },

  branchVisits: {
    color: "#38251D",
    fontSize: 15,
    fontWeight: "bold",
  },

  branchPercentage: {
    color: "#9A7251",
    fontSize: 11,
    marginTop: 3,
  },

  modulesContainer: {
    paddingHorizontal: 18,
    gap: 10,
  },

  moduleCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  moduleIcon: {
    width: 43,
    height: 43,
    backgroundColor: "#F2E9DF",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  moduleInfo: {
    flex: 1,
    marginLeft: 13,
  },

  moduleTitle: {
    color: "#38251D",
    fontSize: 14,
    fontWeight: "bold",
  },

  moduleSubtitle: {
    color: "#948174",
    fontSize: 11,
    marginTop: 4,
  },

  activityCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    borderRadius: 15,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  activityInfo: {
    flex: 1,
  },

  activityTitle: {
    color: "#38251D",
    fontWeight: "bold",
    fontSize: 13,
  },

  activityDescription: {
    color: "#948174",
    fontSize: 11,
    marginTop: 5,
  },

  footer: {
    color: "#A89588",
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 30,
  },
});
