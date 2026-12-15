import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from "react-native";

import {
    ArrowLeft,
    CheckCircle,
    Circle,
    Clock,
    ShieldCheck,
    Store,
    UserRound,
    Users,
} from "lucide-react-native";

import { useRouter } from "expo-router";

import { useManager } from "../../src/features/manager/context/ManagerContext";

export default function EmpleadosScreen() {
  const router = useRouter();

  const {
    sucursales,
    empleados,
    sucursalSeleccionadaId,

    loadingSucursales,
    loadingEmpleados,

    errorSucursales,
    errorEmpleados,

    cargarSucursales,
    cargarEmpleados,
    actualizarDatos,
  } = useManager();

  const sucursalSeleccionada = sucursales.find(
    (sucursal) => sucursal.sucursalId === sucursalSeleccionadaId,
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ENCABEZADO */}
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
        >
          <ArrowLeft color="#FFFFFF" size={23} />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Empleados</Text>

          <Text style={styles.headerSubtitle}>Personal por sucursal</Text>
        </View>

        <Users color="#E8D2B5" size={27} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loadingSucursales || loadingEmpleados}
            onRefresh={() => void actualizarDatos()}
            colors={["#80583D"]}
            tintColor="#80583D"
          />
        }
      >
        {/* SELECCION DE SUCURSAL */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Seleccionar sucursal</Text>

          <Pressable
            onPress={() => void cargarSucursales()}
            disabled={loadingSucursales}
          >
            <Text style={styles.sectionLink}>Actualizar</Text>
          </Pressable>
        </View>

        {loadingSucursales ? (
          <ActivityIndicator style={styles.loader} color="#80583D" />
        ) : errorSucursales ? (
          <Text style={styles.errorText}>{errorSucursales}</Text>
        ) : sucursales.length === 0 ? (
          <Text style={styles.message}>No hay sucursales disponibles.</Text>
        ) : (
          <View style={styles.cardsContainer}>
            {sucursales.map((sucursal) => {
              const seleccionada =
                sucursal.sucursalId === sucursalSeleccionadaId;

              return (
                <Pressable
                  key={sucursal.sucursalId}
                  style={[
                    styles.branchCard,
                    seleccionada && styles.selectedBranchCard,
                  ]}
                  onPress={() => void cargarEmpleados(sucursal.sucursalId)}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: seleccionada,
                  }}
                >
                  <View style={styles.branchIcon}>
                    <Store color="#80583D" size={23} />
                  </View>

                  <View style={styles.branchInfo}>
                    <Text style={styles.branchName}>{sucursal.nombre}</Text>

                    <Text style={styles.branchDescription}>
                      {sucursal.esMatriz ? "Sucursal matriz" : "Sucursal"}
                    </Text>
                  </View>

                  {seleccionada ? (
                    <CheckCircle color="#43845D" size={22} />
                  ) : (
                    <Circle color="#A89588" size={22} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* LISTADO DE EMPLEADOS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Personal de la sucursal</Text>

          {sucursalSeleccionada && !errorSucursales && (
            <Pressable
              disabled={loadingEmpleados}
              onPress={() =>
                void cargarEmpleados(sucursalSeleccionada.sucursalId)
              }
            >
              <Text style={styles.sectionLink}>Actualizar</Text>
            </Pressable>
          )}
        </View>

        {loadingSucursales ? (
          <Text style={styles.message}>Consultando sucursales...</Text>
        ) : errorSucursales ? (
          <Text style={styles.message}>
            Actualiza las sucursales para consultar el personal.
          </Text>
        ) : !sucursalSeleccionada ? (
          <Text style={styles.message}>
            Selecciona una sucursal para consultar sus empleados.
          </Text>
        ) : loadingEmpleados ? (
          <ActivityIndicator style={styles.loader} color="#80583D" />
        ) : errorEmpleados ? (
          <Text style={styles.errorText}>{errorEmpleados}</Text>
        ) : empleados.length === 0 ? (
          <Text style={styles.message}>
            No hay empleados disponibles en esta sucursal.
          </Text>
        ) : (
          <View style={styles.cardsContainer}>
            <Text style={styles.resultCount}>
              {empleados.length} empleado(s) · {sucursalSeleccionada.nombre}
            </Text>

            {empleados.map((empleado) => (
              <View key={empleado.empleadoId} style={styles.employeeCard}>
                <View style={styles.employeeHeader}>
                  <View style={styles.employeeAvatar}>
                    <UserRound color="#80583D" size={27} />
                  </View>

                  <View style={styles.employeeInfo}>
                    <Text style={styles.employeeName}>
                      {empleado.nombre?.trim() || "Empleado sin nombre"}
                    </Text>

                    <Text style={styles.employeeId}>
                      Empleado #{empleado.empleadoId}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.statusRow}>
                  <ShieldCheck
                    size={18}
                    color={empleado.nipConfigurado ? "#43845D" : "#A46B35"}
                  />

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: empleado.nipConfigurado ? "#43845D" : "#A46B35",
                      },
                    ]}
                  >
                    {empleado.nipConfigurado
                      ? "NIP configurado"
                      : "NIP no configurado"}
                  </Text>
                </View>

                <View style={styles.statusRow}>
                  <Clock
                    size={18}
                    color={empleado.turnoActivo ? "#43845D" : "#948174"}
                  />

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: empleado.turnoActivo ? "#43845D" : "#948174",
                      },
                    ]}
                  >
                    {empleado.turnoActivo ? "Turno activo" : "Sin turno activo"}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.footer}>CAFILOVERS · ADMINISTRACIÓN</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3EDE4",
  },

  header: {
    backgroundColor: "#38251D",
    paddingTop: 55,
    paddingHorizontal: 22,
    paddingBottom: 27,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },

  backButton: {
    backgroundColor: "#50372A",
    padding: 11,
    borderRadius: 13,
  },

  headerInfo: {
    flex: 1,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },

  headerSubtitle: {
    color: "#DDCFC1",
    fontSize: 12,
    marginTop: 5,
  },

  scrollContent: {
    paddingBottom: 35,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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

  cardsContainer: {
    paddingHorizontal: 18,
    gap: 10,
  },

  branchCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  selectedBranchCard: {
    borderColor: "#966D4E",
    backgroundColor: "#FFFCF8",
  },

  branchIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F2E9DF",
    alignItems: "center",
    justifyContent: "center",
  },

  branchInfo: {
    flex: 1,
    marginLeft: 12,
  },

  branchName: {
    color: "#38251D",
    fontSize: 14,
    fontWeight: "bold",
  },

  branchDescription: {
    color: "#948174",
    fontSize: 11,
    marginTop: 4,
  },

  employeeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E9DED1",
  },

  employeeHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  employeeAvatar: {
    width: 53,
    height: 53,
    borderRadius: 27,
    backgroundColor: "#F2E9DF",
    alignItems: "center",
    justifyContent: "center",
  },

  employeeInfo: {
    flex: 1,
    marginLeft: 13,
  },

  employeeName: {
    color: "#38251D",
    fontSize: 15,
    fontWeight: "bold",
  },

  employeeId: {
    color: "#948174",
    fontSize: 11,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: "#F1EAE2",
    marginVertical: 14,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 5,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "500",
  },

  resultCount: {
    color: "#806B5B",
    fontSize: 12,
    marginBottom: 3,
  },

  loader: {
    padding: 24,
  },

  message: {
    color: "#806B5B",
    fontSize: 13,
    textAlign: "center",
    padding: 20,
  },

  errorText: {
    color: "#A53D3D",
    fontSize: 13,
    textAlign: "center",
    padding: 20,
  },

  footer: {
    color: "#A89588",
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 30,
  },
});
