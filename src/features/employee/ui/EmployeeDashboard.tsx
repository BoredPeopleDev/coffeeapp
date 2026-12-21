import { useFocusEffect } from "expo-router";
import {
  CakeSlice,
  ChevronRight,
  Coffee,
  Gift,
  LogOut,
  Plus,
  Sandwich,
  ScanQrCode,
  ShoppingBag,
  UserRound,
} from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useAuth } from "../../auth/hooks/useAuth";

import { ApiError } from "../../../shared/api/httpClient";
import CloseShiftPinModal from "../components/CloseShiftPinModal";
import { useEmployee } from "../hooks/useEmployee";
import { useEmployeePurchase } from "../hooks/useEmployeePurchase";
import EmployeePurchaseFlow from "./EmployeePurchaseFlow";

const products = [
  {
    id: "1",
    name: "Cheesecake de zarzamora",
    description: "Recomienda este delicioso postre",
    icon: CakeSlice,
    color: "#F2DFD5",
  },
  {
    id: "2",
    name: "Baguette",
    description: "Producto recomendado de la semana",
    icon: Sandwich,
    color: "#EADFC8",
  },
  {
    id: "3",
    name: "Café del mes",
    description: "Impulsa su venta con los clientes",
    icon: ShoppingBag,
    color: "#DCC9B8",
  },
];

export default function EmployeeDashboard() {
  const {
    user,
    logout,
    operationalSession,
    invalidateOperationalSession,
    isSupervisorOperationalSession,
    finalizeSupervisorShift,
  } = useAuth();
  const {
    turnoVisible,
    revalidandoTurno,
    estadoValidacion,
    loadingTurno,
    errorTurno,
    puedeOperar,
    cargarTurnoActual,
  } = useEmployee();
  const logoutRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      void cargarTurnoActual();
    }, [cargarTurnoActual]),
  );

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showCloseShiftModal, setShowCloseShiftModal] = useState(false);
  const [closeShiftError, setCloseShiftError] = useState<string | null>(null);
  const [scannerSession, setScannerSession] =
    useState<typeof operationalSession>(null);

  const purchase = useEmployeePurchase({
    session: operationalSession,
    puedeOperar: puedeOperar && !isLoggingOut,
    revalidandoTurno,
  });
  const [redemptionLocked, setRedemptionLocked] = useState(false);
  const purchaseLocked =
    redemptionLocked ||
    purchase.estado === "REGISTRANDO" ||
    purchase.estado === "RESULTADO_INCIERTO";
  const { width } = useWindowDimensions();
  const isTablet = width >= 700;

  const nombreEmpleado =
    turnoVisible?.nombreEmpleado ?? user?.nombre ?? "Empleado";

  const handleScan = () => {
    if (!purchase.puedeOperar || logoutRef.current || purchaseLocked) return;
    if (operationalSession) setScannerSession(operationalSession);
  };

  const handleConfirmCloseShift = async (nip: string): Promise<void> => {
    if (
      logoutRef.current ||
      isLoggingOut ||
      purchaseLocked ||
      scannerSession !== null ||
      !operationalSession ||
      !isSupervisorOperationalSession
    )
      return;

    if (!/^[0-9]{4}$/.test(nip)) {
      setCloseShiftError("El NIP debe contener cuatro dígitos.");
      return;
    }

    logoutRef.current = true;
    setIsLoggingOut(true);
    setCloseShiftError(null);

    try {
      await finalizeSupervisorShift(operationalSession, nip);
      setShowCloseShiftModal(false);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case "INVALID_PIN":
            setCloseShiftError("El NIP ingresado es incorrecto.");
            break;
          case "PIN_BLOCKED":
            setCloseShiftError("El NIP está bloqueado temporalmente.");
            break;
          case "PIN_NOT_CONFIGURED":
            setCloseShiftError("No tienes un NIP configurado.");
            break;
          case "SHIFT_ALREADY_CLOSED":
            setCloseShiftError("El turno ya fue finalizado.");
            break;
          default:
            setCloseShiftError(
              err.status === 0 || err.status >= 500
                ? "No fue posible confirmar el cierre. Se verificará el estado del turno."
                : err.status === 401
                  ? "Tu sesión ha expirado."
                  : err.message,
            );
        }
      } else {
        setCloseShiftError(
          err instanceof Error
            ? err.message
            : "No fue posible finalizar el turno.",
        );
      }
      await cargarTurnoActual();
    } finally {
      logoutRef.current = false;
      setIsLoggingOut(false);
    }
  };

  const handleLogout = () => {
    if (
      logoutRef.current ||
      isLoggingOut ||
      purchaseLocked ||
      scannerSession !== null
    )
      return;

    if (isSupervisorOperationalSession) {
      setCloseShiftError(null);
      setShowCloseShiftModal(true);
      return;
    }

    Alert.alert(
      "Cerrar sesión",
      "¿Deseas salir de la aplicación? Esto no finaliza el turno en el servidor.",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Cerrar sesión",
          style: "destructive",
          onPress: async () => {
            if (logoutRef.current) return;
            logoutRef.current = true;
            setIsLoggingOut(true);

            try {
              if (operationalSession) {
                await invalidateOperationalSession(operationalSession);
              } else {
                await logout();
              }
            } catch {
              Alert.alert(
                "Error",
                "No fue posible cerrar la sesión correctamente.",
              );
            } finally {
              logoutRef.current = false;
              setIsLoggingOut(false);
            }
          },
        },
      ],
    );
  };

  return (
    <>
      <ScrollView
        style={styles.safe}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* ENCABEZADO */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.logo}>CAFILOVERS</Text>
              <Text style={styles.headerLabel}>PANEL DE EMPLEADO</Text>
            </View>

            <Pressable
              style={[styles.logoutButton, isLoggingOut && { opacity: 0.6 }]}
              onPress={handleLogout}
              disabled={
                isLoggingOut || purchaseLocked || scannerSession !== null
              }
              accessibilityRole="button"
              accessibilityLabel={
                isSupervisorOperationalSession
                  ? "Finalizar turno"
                  : "Cerrar sesión"
              }
            >
              {isLoggingOut ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <LogOut color="#FFFFFF" size={21} />
              )}
            </Pressable>
          </View>

          <View style={styles.headerContent}>
            <View style={styles.avatar}>
              <UserRound color="#174B32" size={25} />
            </View>

            <View style={styles.employeeInfo}>
              <Text style={styles.greeting}>¡Hola, {nombreEmpleado}! 👋</Text>
              <Text style={styles.subtitle}>
                ¡Vamos a vender! Estas son las prioridades de la semana.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.mainContent}>
          <View style={styles.shiftCard}>
            <Text style={styles.sectionTitle}>Turno operativo</Text>
            <Text style={styles.shiftStatus}>
              {puedeOperar
                ? "Turno activo y validado"
                : estadoValidacion === "SIN_TURNO"
                  ? "Sesión normal · Sin turno operativo"
                  : estadoValidacion === "INVALIDADO"
                    ? "Sesión no válida"
                    : loadingTurno
                      ? revalidandoTurno
                        ? "Verificando turno…"
                        : "Validando turno…"
                      : "Operaciones bloqueadas"}
            </Text>
            {turnoVisible && (
              <View>
                <Text style={styles.shiftDetail}>
                  Sucursal: {turnoVisible.nombreSucursal}
                </Text>
                <Text style={styles.shiftDetail}>
                  Turno: #{turnoVisible.turnoId}
                </Text>
                <Text style={styles.shiftDetail}>
                  Inicio:{" "}
                  {new Date(turnoVisible.fechaInicio).toLocaleString("es-MX")}
                </Text>
              </View>
            )}
            <View style={styles.shiftValidationIndicator}>
              {loadingTurno && (
                <ActivityIndicator color="#174B32" size="small" />
              )}
            </View>
            {errorTurno && <Text style={styles.shiftError}>{errorTurno}</Text>}
            {estadoValidacion === "SIN_TURNO" && (
              <Text style={styles.shiftDetail}>
                Solicita a un gerente que abra tu turno.
              </Text>
            )}
            {estadoValidacion === "ERROR" && (
              <Pressable
                style={styles.retryButton}
                disabled={isLoggingOut}
                onPress={() => {
                  void cargarTurnoActual();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Reintentar validación</Text>
              </Pressable>
            )}
          </View>
          {/* ESCÁNER QR */}
          <View style={styles.scannerCard}>
            <View style={styles.scannerHeading}>
              <ScanQrCode color="#FFFFFF" size={28} />
              <Text style={styles.scannerHeadingText}>REGISTRAR VISITA</Text>
            </View>

            <Text style={styles.scannerDescription}>
              Escanea el código QR del cliente para registrar sus sellos de
              fidelización.
            </Text>

            <Pressable
              style={[
                styles.scanButton,
                (!purchase.puedeOperar || purchaseLocked) && { opacity: 0.45 },
              ]}
              onPress={handleScan}
              disabled={!purchase.puedeOperar || purchaseLocked}
              accessibilityRole="button"
              accessibilityState={{
                disabled: !purchase.puedeOperar || purchaseLocked,
              }}
            >
              <ScanQrCode color="#174B32" size={21} />
              <Text style={styles.scanButtonText}>ESCANEAR CÓDIGO QR</Text>
              <ChevronRight color="#174B32" size={20} />
            </Pressable>
          </View>

          {/* PRODUCTOS DE LA SEMANA */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Productos de la semana</Text>
                <Text style={styles.sectionDescription}>
                  Datos demostrativos · No es el catálogo real.
                </Text>
              </View>

              <Coffee color="#A8754F" size={25} />
            </View>

            <View style={isTablet && styles.productGrid}>
              {products.map((product) => {
                const ProductIcon = product.icon;

                return (
                  <View
                    key={product.id}
                    style={[
                      styles.productCard,
                      isTablet && styles.productCardTablet,
                    ]}
                  >
                    <View
                      style={[
                        styles.productImage,
                        { backgroundColor: product.color },
                      ]}
                    >
                      <ProductIcon color="#69452F" size={38} />
                    </View>

                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>{product.name}</Text>

                      <Text style={styles.productDescription}>
                        {product.description}
                      </Text>

                      <Text style={styles.productLabel}>PRODUCTO DEMO</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* PROMOCIONES */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Promociones de ejemplo</Text>
                <Text style={styles.sectionDescription}>
                  Datos demostrativos · No son ofertas vigentes.
                </Text>
              </View>

              <Gift color="#A8754F" size={25} />
            </View>

            <View style={styles.promotionCard}>
              <View style={styles.promotionBadge}>
                <Gift color="#FFFFFF" size={14} />
                <Text style={styles.promotionBadgeText}>PROMOCIÓN DEMO</Text>
              </View>

              <Text style={styles.promotionTitle}>¡Combo por $100!</Text>

              <View style={styles.promotionItems}>
                <View style={styles.promotionProduct}>
                  <View style={styles.promotionIcon}>
                    <Coffee color="#69452F" size={34} />
                  </View>
                  <Text style={styles.promotionItemText}>2 cafés</Text>
                </View>

                <Plus color="#FFFFFF" size={25} />

                <View style={styles.promotionProduct}>
                  <View style={styles.promotionIcon}>
                    <CakeSlice color="#69452F" size={34} />
                  </View>
                  <Text style={styles.promotionItemText}>1 postre</Text>
                </View>
              </View>

              <View style={styles.promotionDivider} />

              <Text style={styles.promotionPrice}>2 cafés + 1 postre</Text>

              <Text style={styles.promotionMessage}>
                Ejemplo visual. No ofrecer como promoción vigente.
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>CAFILOVERS · Cada visita cuenta</Text>
      </ScrollView>
      {scannerSession !== null && scannerSession === operationalSession && (
        <EmployeePurchaseFlow
          session={scannerSession}
          onRedemptionLock={setRedemptionLocked}
          purchase={purchase}
          onClose={() => {
            purchase.reiniciarCompra();
            setScannerSession(null);
          }}
        />
      )}
      <CloseShiftPinModal
        visible={showCloseShiftModal && isSupervisorOperationalSession}
        nombreEmpleado={nombreEmpleado}
        loading={isLoggingOut}
        error={closeShiftError}
        onClose={() => {
          if (!logoutRef.current && !isLoggingOut) {
            setShowCloseShiftModal(false);
            setCloseShiftError(null);
          }
        }}
        onConfirm={handleConfirmCloseShift}
      />
    </>
  );
}

const styles = StyleSheet.create({
  shiftCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 18,
    marginBottom: 20,
    gap: 8,
  },
  shiftValidationIndicator: { minHeight: 20, alignItems: "center" },
  shiftStatus: { color: "#174B32", fontWeight: "bold", fontSize: 14 },
  shiftDetail: { color: "#806B5D", fontSize: 13, marginTop: 4 },
  shiftError: { color: "#B51F2B", fontSize: 13 },
  retryButton: {
    backgroundColor: "#174B32",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  retryText: { color: "#FFFFFF", fontWeight: "bold" },
  safe: {
    flex: 1,
    backgroundColor: "#F5F1E9",
  },

  container: {
    paddingBottom: 30,
  },

  header: {
    backgroundColor: "#174B32",
    paddingHorizontal: 22,
    paddingTop: 45,
    paddingBottom: 28,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },

  logo: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    letterSpacing: 2,
  },

  headerLabel: {
    color: "#D5E8DB",
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 4,
  },

  logoutButton: {
    backgroundColor: "#286443",
    padding: 11,
    borderRadius: 12,
  },

  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    backgroundColor: "#E3EDE5",
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },

  employeeInfo: {
    flex: 1,
    marginLeft: 13,
  },

  greeting: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#D5E8DB",
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  mainContent: {
    paddingHorizontal: 20,
    paddingTop: 25,
  },

  scannerCard: {
    backgroundColor: "#174B32",
    borderRadius: 22,
    padding: 21,
    marginBottom: 28,
  },

  scannerHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  scannerHeadingText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },

  scannerDescription: {
    color: "#E1EEE4",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
    marginBottom: 20,
  },

  scanButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    paddingVertical: 15,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  scanButtonText: {
    color: "#174B32",
    fontWeight: "bold",
    fontSize: 13,
    flex: 1,
    textAlign: "center",
  },

  section: {
    marginBottom: 28,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  sectionTitle: {
    color: "#30271F",
    fontSize: 19,
    fontWeight: "bold",
  },

  sectionDescription: {
    color: "#806B5D",
    fontSize: 12,
    marginTop: 5,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 11,
    borderRadius: 17,
    marginBottom: 12,
    elevation: 2,
  },

  productCardTablet: {
    width: "48.5%",
  },

  productImage: {
    width: 76,
    height: 76,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },

  productInfo: {
    flex: 1,
    marginLeft: 13,
  },

  productName: {
    color: "#38251D",
    fontSize: 14,
    fontWeight: "bold",
  },

  productDescription: {
    color: "#8A7669",
    fontSize: 11,
    marginTop: 5,
  },

  productLabel: {
    color: "#A8754F",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 8,
    letterSpacing: 0.5,
  },

  promotionCard: {
    backgroundColor: "#B51F2B",
    borderRadius: 22,
    padding: 20,
  },

  promotionBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
    gap: 6,
  },

  promotionBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },

  promotionTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 17,
  },

  promotionItems: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 17,
    marginTop: 20,
  },

  promotionProduct: {
    alignItems: "center",
    gap: 8,
  },

  promotionIcon: {
    width: 70,
    height: 70,
    backgroundColor: "#F5F1E9",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  promotionItemText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  promotionDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.35)",
    marginVertical: 18,
  },

  promotionPrice: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    textAlign: "center",
  },

  promotionMessage: {
    color: "#FBE7E7",
    fontSize: 12,
    textAlign: "center",
    marginTop: 7,
  },

  footer: {
    textAlign: "center",
    color: "#A89588",
    fontSize: 11,
    marginTop: 5,
  },
});
