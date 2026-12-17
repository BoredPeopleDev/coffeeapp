import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  LockKeyhole,
  RefreshCw,
  Search,
  Store,
  UserRound,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useManager } from "../../src/features/manager/context/ManagerContext";
import type { EmpleadoSucursalResponse } from "../../src/features/manager/types/manager.types";

export default function SeleccionarEmpleadoScreen() {
  const router = useRouter();
  const {
    sucursales,
    empleados,
    sucursalSeleccionadaId,
    loadingSucursales,
    loadingEmpleados,
    loadingTurnos,
    abriendoTurno,
    cerrandoTurnoId,
    errorSucursales,
    errorEmpleados,
    errorTurnos,
    cargarEmpleados,
    actualizarDatos,
    abrirTurno,
    limpiarErrorAbrirTurno,
  } = useManager();
  const [busqueda, setBusqueda] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [seleccion, setSeleccion] = useState<EmpleadoSucursalResponse | null>(
    null,
  );
  const [nip, setNip] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [requiereRevision, setRequiereRevision] = useState(false);
  const envioRef = useRef(false);
  const activoRef = useRef(false);
  const ocupado = enviando || abriendoTurno || cerrandoTurnoId !== null;
  useFocusEffect(
    useCallback(() => {
      activoRef.current = true;
      void actualizarDatos();
      return () => {
        activoRef.current = false;
      };
    }, [actualizarDatos]),
  );
  useEffect(() => {
    if (
      !loadingSucursales &&
      !errorSucursales &&
      sucursales.length &&
      !sucursales.some((s) => s.sucursalId === sucursalSeleccionadaId)
    ) {
      void cargarEmpleados(sucursales[0].sucursalId);
    }
  }, [
    sucursales,
    sucursalSeleccionadaId,
    loadingSucursales,
    errorSucursales,
    cargarEmpleados,
  ]);
  const sucursalActual = sucursales.find(
    (s) => s.sucursalId === sucursalSeleccionadaId,
  );
  const filtrados = useMemo(
    () =>
      empleados.filter(
        (e) =>
          e.sucursalId === sucursalSeleccionadaId &&
          (e.nombre?.trim() || "Empleado sin nombre")
            .toLowerCase()
            .includes(busqueda.trim().toLowerCase()),
      ),
    [empleados, sucursalSeleccionadaId, busqueda],
  );
  const empleadoActual = empleados.find(
    (e) =>
      e.empleadoId === seleccion?.empleadoId &&
      e.sucursalId === seleccion?.sucursalId,
  );
  const disponible =
    !!empleadoActual &&
    empleadoActual.nipConfigurado &&
    !empleadoActual.turnoActivo &&
    seleccion?.sucursalId === sucursalSeleccionadaId &&
    !!sucursalActual;
  const consultasOk =
    !loadingSucursales &&
    !loadingEmpleados &&
    !loadingTurnos &&
    !errorSucursales &&
    !errorEmpleados &&
    !errorTurnos &&
    !refreshing;
  const refrescar = async () => {
    if (ocupado || refreshing) return;
    setRefreshing(true);
    try {
      await actualizarDatos();
    } finally {
      if (activoRef.current) setRefreshing(false);
    }
  };
  const cerrarModal = () => {
    if (envioRef.current || ocupado) return;
    setNip("");
    setSeleccion(null);
    setMensaje(null);
    limpiarErrorAbrirTurno();
  };
  const seleccionar = (e: EmpleadoSucursalResponse) => {
    if (
      ocupado ||
      !consultasOk ||
      requiereRevision ||
      !e.nipConfigurado ||
      e.turnoActivo ||
      e.sucursalId !== sucursalSeleccionadaId
    )
      return;
    setNip("");
    setMensaje(null);
    limpiarErrorAbrirTurno();
    setSeleccion(e);
  };
  const confirmar = async () => {
    if (
      envioRef.current ||
      ocupado ||
      !consultasOk ||
      !disponible ||
      !seleccion ||
      requiereRevision ||
      !/^[0-9]{4}$/.test(nip)
    )
      return;
    envioRef.current = true;
    setEnviando(true);
    setMensaje(null);
    const payload = {
      empleadoId: seleccion.empleadoId,
      sucursalId: seleccion.sucursalId,
      nip,
    };
    setNip("");
    try {
      await abrirTurno(payload);
      // Stack.Protected retira el grupo gerente al cambiar el rol.
      // La ruta raíz dirige al panel del empleado; no restaurar el JWT anterior.
    } catch (err: unknown) {
      if (!activoRef.current) return;
      const texto =
        err instanceof Error
          ? err.message
          : "No fue posible confirmar la apertura.";
      setMensaje(texto);
      // Solo el rechazo explícito del NIP permite otro intento directo.
      if (texto !== "El NIP ingresado es incorrecto.")
        setRequiereRevision(true);
    } finally {
      envioRef.current = false;
      if (activoRef.current) setEnviando(false);
    }
  };
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.top}>
          <Pressable
            disabled={ocupado}
            onPress={() => router.back()}
            accessibilityLabel="Regresar"
          >
            <ArrowLeft color="#FFFFFF" size={24} />
          </Pressable>
          <Text style={styles.brand}>CAFILOVERS</Text>
          <Pressable
            disabled={ocupado || refreshing}
            onPress={() => void refrescar()}
            accessibilityLabel="Actualizar"
          >
            <RefreshCw color="#FFFFFF" size={22} />
          </Pressable>
        </View>
        <Text style={styles.title}>Selecciona al empleado</Text>
        <Text style={styles.subtitle}>
          Selecciona quién estará a cargo del turno.
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refrescar}
            colors={["#073D2A"]}
          />
        }
      >
        {requiereRevision && (
          <View style={styles.messageCard}>
            <Text style={styles.error}>
              Revisa los turnos activos desde el panel del gerente antes de
              intentar otra apertura. Si existe un turno sin sesión operativa,
              solicita su cierre remoto.
            </Text>
            <Pressable disabled={ocupado} onPress={() => router.back()}>
              <Text style={styles.link}>Volver al panel del gerente</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.section}>Selecciona una sucursal</Text>
        {loadingSucursales ? (
          <ActivityIndicator color="#073D2A" />
        ) : errorSucursales ? (
          <Text style={styles.error}>{errorSucursales}</Text>
        ) : !sucursales.length ? (
          <Text style={styles.muted}>No tienes sucursales disponibles.</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.branches}
          >
            {sucursales.map((s) => {
              const actual = s.sucursalId === sucursalSeleccionadaId;
              return (
                <Pressable
                  key={s.sucursalId}
                  disabled={ocupado}
                  style={[styles.branch, actual && styles.branchSelected]}
                  onPress={() => {
                    setBusqueda("");
                    void cargarEmpleados(s.sucursalId);
                  }}
                >
                  <Store size={19} color={actual ? "#FFFFFF" : "#073D2A"} />
                  <Text style={[styles.branchText, actual && styles.white]}>
                    {s.nombre}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <View style={styles.search}>
          <Search size={21} color="#8B7768" />
          <TextInput
            style={styles.input}
            value={busqueda}
            onChangeText={setBusqueda}
            editable={!ocupado}
            placeholder="Buscar empleado..."
            placeholderTextColor="#A99B90"
          />
        </View>
        <View style={styles.top}>
          <Text style={styles.section}>Empleados</Text>
          <Text style={styles.muted}>
            {consultasOk && sucursalActual
              ? `${filtrados.length} encontrados`
              : ""}
          </Text>
        </View>
        {errorTurnos && <Text style={styles.error}>{errorTurnos}</Text>}
        {loadingSucursales || loadingEmpleados || loadingTurnos ? (
          <ActivityIndicator style={styles.loader} color="#073D2A" />
        ) : errorSucursales || errorEmpleados || errorTurnos ? (
          <View style={styles.messageCard}>
            <Text style={styles.error}>
              {errorEmpleados || errorSucursales || errorTurnos}
            </Text>
            <Pressable disabled={ocupado} onPress={() => void refrescar()}>
              <Text style={styles.link}>Reintentar consulta</Text>
            </Pressable>
          </View>
        ) : !sucursalActual ? (
          <Text style={styles.muted}>
            Selecciona una sucursal para continuar.
          </Text>
        ) : !filtrados.length ? (
          <Text style={styles.muted}>
            {busqueda.trim()
              ? "No encontramos empleados con ese nombre."
              : "No hay empleados registrados en esta sucursal."}
          </Text>
        ) : (
          <View style={styles.grid}>
            {filtrados.map((e) => {
              const habilitado =
                e.nipConfigurado &&
                !e.turnoActivo &&
                !ocupado &&
                consultasOk &&
                !requiereRevision;
              return (
                <Pressable
                  key={e.empleadoId}
                  disabled={!habilitado}
                  style={[styles.card, !habilitado && styles.disabled]}
                  onPress={() => seleccionar(e)}
                >
                  <View style={styles.top}>
                    <View style={styles.avatar}>
                      <UserRound size={28} color="#073D2A" />
                    </View>
                    {habilitado && <ChevronRight size={20} color="#8B6A4D" />}
                  </View>
                  <Text style={styles.name} numberOfLines={2}>
                    {e.nombre?.trim() || "Empleado sin nombre"}
                  </Text>
                  <Text style={styles.muted}>Empleado #{e.empleadoId}</Text>
                  <View style={styles.status}>
                    {e.turnoActivo ? (
                      <Clock size={13} color="#A66A26" />
                    ) : !e.nipConfigurado ? (
                      <LockKeyhole size={13} color="#A66A26" />
                    ) : (
                      <View style={styles.dot} />
                    )}
                    <Text
                      style={[
                        styles.statusText,
                        (e.turnoActivo || !e.nipConfigurado) && styles.warning,
                      ]}
                    >
                      {e.turnoActivo
                        ? "Turno activo"
                        : !e.nipConfigurado
                          ? "NIP no configurado"
                          : "Disponible"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
        <Text style={styles.footer}>CAFILOVERS · CAFIVER</Text>
      </ScrollView>
      <Modal
        visible={seleccion !== null}
        transparent
        animationType="fade"
        onRequestClose={cerrarModal}
      >
        <View style={styles.overlay}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modal}>
              <Pressable
                style={styles.close}
                disabled={ocupado}
                onPress={cerrarModal}
                accessibilityLabel="Cancelar"
              >
                <X size={24} color="#8B7768" />
              </Pressable>
              <View style={styles.modalIcon}>
                <LockKeyhole size={30} color="#073D2A" />
              </View>
              <Text style={styles.modalTitle}>Ingresa tu NIP</Text>
              <Text style={styles.modalName}>
                {seleccion?.nombre?.trim() || "Empleado sin nombre"}
              </Text>
              <Text style={styles.centerMuted}>
                Ingresa tus cuatro dígitos para iniciar el turno.
              </Text>
              <View style={styles.dots}>
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={[styles.pinDot, i < nip.length && styles.pinFilled]}
                  />
                ))}
              </View>
              {mensaje && (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                  {mensaje}
                </Text>
              )}
              {!disponible && !ocupado && (
                <Text style={styles.error}>
                  El empleado ya no está disponible para abrir un turno.
                </Text>
              )}
              {ocupado ? (
                <View style={styles.loader}>
                  <ActivityIndicator color="#073D2A" />
                  <Text style={styles.centerMuted}>Abriendo turno...</Text>
                </View>
              ) : (
                <View style={styles.keypad}>
                  {[
                    "1",
                    "2",
                    "3",
                    "4",
                    "5",
                    "6",
                    "7",
                    "8",
                    "9",
                    "Borrar",
                    "0",
                    "✓",
                  ].map((k) => {
                    const confirmarKey = k === "✓";
                    const bloqueado =
                      ocupado ||
                      requiereRevision ||
                      !consultasOk ||
                      !disponible ||
                      (confirmarKey
                        ? nip.length !== 4
                        : k !== "Borrar" && nip.length >= 4);
                    return (
                      <Pressable
                        key={k}
                        disabled={bloqueado}
                        accessibilityRole="button"
                        accessibilityLabel={confirmarKey ? "Confirmar NIP" : k}
                        style={[
                          styles.key,
                          confirmarKey && styles.confirmKey,
                          bloqueado && styles.disabled,
                        ]}
                        onPress={() => {
                          if (confirmarKey) void confirmar();
                          else if (k === "Borrar")
                            setNip((v) => v.slice(0, -1));
                          else setNip((v) => (v.length < 4 ? v + k : v));
                        }}
                      >
                        <Text
                          style={[
                            styles.keyText,
                            confirmarKey && styles.white,
                            k === "Borrar" && styles.smallKey,
                          ]}
                        >
                          {k}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <Pressable disabled={ocupado} onPress={cerrarModal}>
                <Text style={styles.cancel}>Cancelar</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F4EE" },
  header: {
    backgroundColor: "#073D2A",
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 30,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 3,
  },
  title: { color: "#FFFFFF", fontSize: 27, fontWeight: "800", marginTop: 28 },
  subtitle: { color: "#D6E4DA", fontSize: 14, marginTop: 8 },
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  section: { fontSize: 17, fontWeight: "700", color: "#392A21" },
  branches: { gap: 10, paddingVertical: 4 },
  branch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2D8CB",
    backgroundColor: "#FFFFFF",
  },
  branchSelected: { backgroundColor: "#073D2A", borderColor: "#073D2A" },
  branchText: { color: "#392A21", fontSize: 13, fontWeight: "600" },
  white: { color: "#FFFFFF" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E9DFD3",
    paddingHorizontal: 15,
    gap: 10,
    minHeight: 53,
  },
  input: { flex: 1, color: "#392A21", fontSize: 15, paddingVertical: 12 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 13,
  },
  card: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E9DFD3",
    minHeight: 166,
  },
  disabled: { opacity: 0.55 },
  avatar: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: "#E4EFE6",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 15, fontWeight: "700", color: "#392A21", marginTop: 13 },
  muted: { fontSize: 12, color: "#8B7768", marginTop: 5 },
  status: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 13 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#23834B" },
  statusText: {
    color: "#23834B",
    fontSize: 11,
    fontWeight: "600",
    flexShrink: 1,
  },
  warning: { color: "#A66A26" },
  loader: { marginVertical: 24, gap: 10 },
  messageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  error: {
    color: "#A23B32",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
  link: { color: "#073D2A", fontWeight: "700", textAlign: "center" },
  footer: {
    textAlign: "center",
    fontSize: 11,
    letterSpacing: 2,
    color: "#A99B90",
    marginTop: 40,
  },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  modalScroll: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modal: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  close: { alignSelf: "flex-end", padding: 5 },
  modalIcon: {
    alignSelf: "center",
    backgroundColor: "#E4EFE6",
    borderRadius: 40,
    padding: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#073D2A",
    textAlign: "center",
  },
  modalName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#392A21",
    textAlign: "center",
  },
  centerMuted: { color: "#8B7768", fontSize: 14, textAlign: "center" },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    paddingVertical: 12,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#073D2A",
  },
  pinFilled: { backgroundColor: "#073D2A" },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  key: {
    width: "31%",
    height: 54,
    borderRadius: 13,
    backgroundColor: "#F8F4EE",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmKey: { backgroundColor: "#073D2A" },
  keyText: { fontSize: 23, fontWeight: "700", color: "#392A21" },
  smallKey: { fontSize: 14 },
  cancel: {
    textAlign: "center",
    color: "#8B7768",
    fontWeight: "600",
    padding: 10,
  },
});
