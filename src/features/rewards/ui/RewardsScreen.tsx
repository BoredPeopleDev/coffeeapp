import { Coffee, Gift, Lock, RefreshCw, Star } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import SectionHeader from "../../../components/common/SectionHeader";
import { useAuth } from "../../auth/hooks/useAuth";
import GuestAccessView from "../../auth/ui/GuestAccessView";
import { useProfile } from "../../profile/hooks/useProfile";
import { useRewards } from "../hooks/useRewards";

// Catálogo provisional de demostración.
// const premios = [
//   {
//     id: 1,
//     nombre: "Bebida gratis",
//     descripcion: "Disfruta una bebida de nuestra selección.",
//     sellos: 8,
//     Icon: Coffee,
//   },
//   {
//     id: 2,
//     nombre: "Recompensa especial",
//     descripcion: "Una sorpresa especial para nuestros clientes.",
//     sellos: 16,
//     Icon: Gift,
//   },
//   {
//     id: 3,
//     nombre: "Cliente VIP",
//     descripcion: "Un beneficio exclusivo para ti.",
//     sellos: 24,
//     Icon: Star,
//   },
// ];

export default function RewardsScreen() {
  const { user, isClient, isInitializing } = useAuth();

  const { profile, loading, error, refreshProfile } = useProfile();

  const token =
    isClient && !isInitializing ? (user?.accessToken ?? null) : null;

  const {
    rows: premios,
    loading: loadingRewards,
    error: errorRewards,
    refresh: refreshRewards,
    cancel: cancelRewards,
  } = useRewards(token);

  const profileRefresh = useRef(refreshProfile);

  profileRefresh.current = refreshProfile;

  const actualizar = useCallback(() => {
    void profileRefresh.current();
    void refreshRewards();
  }, [refreshRewards]);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        actualizar();
      }

      return cancelRewards;
    }, [token, actualizar, cancelRewards]),
  );

  const datosValidos =
    profile !== null &&
    Number.isSafeInteger(profile.sellosActuales) &&
    profile.sellosActuales >= 0 &&
    Number.isSafeInteger(profile.sellosMeta) &&
    profile.sellosMeta > 0 &&
    Number.isSafeInteger(profile.puntosAcumulados) &&
    profile.puntosAcumulados >= 0;

  const sellosActuales = profile?.sellosActuales ?? 0;
  const totalSellos = profile?.sellosMeta ?? 0;
  const puntosAcumulados = profile?.puntosAcumulados ?? 0;

  const porcentaje =
    datosValidos && totalSellos > 0
      ? Math.min(100, Math.max(0, (sellosActuales / totalSellos) * 100))
      : 0;

  const sellosRestantes = Math.max(0, totalSellos - sellosActuales);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        isClient ? (
          <RefreshControl
            refreshing={loading || loadingRewards}
            onRefresh={actualizar}
            colors={["#075337"]}
            tintColor="#075337"
          />
        ) : undefined
      }
    >
      <SectionHeader
        title="Mis premios"
        subtitle="Descubre las recompensas que tenemos para ti"
      />

      {isClient ? (
        loading && !profile ? (
          <View style={styles.statusCard}>
            <ActivityIndicator size="large" color="#075337" />

            <Text style={styles.statusTitle}>Consultando tus beneficios</Text>
          </View>
        ) : error || !profile || !datosValidos ? (
          <View style={styles.statusCard}>
            <Text style={styles.statusTitle}>Progreso no disponible</Text>

            <Text style={styles.statusDescription}>
              {error || "No fue posible consultar tus beneficios."}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => {
                void refreshProfile();
              }}
            >
              <RefreshCw color="#FFFFFF" size={18} />

              <Text style={styles.retryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>Tu progreso actual</Text>

            <Text style={styles.progressNumber}>
              {sellosActuales} / {totalSellos} sellos
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[styles.progressFill, { width: `${porcentaje}%` }]}
              />
            </View>

            <Text style={styles.progressDescription}>
              {sellosRestantes > 0
                ? `Te faltan ${sellosRestantes} sellos para alcanzar tu meta.`
                : "¡Has alcanzado la meta de sellos!"}
            </Text>

            <View style={styles.pointsContainer}>
              <Star color="#D7AD87" size={22} />

              <View>
                <Text style={styles.pointsLabel}>Puntos acumulados</Text>

                <Text style={styles.pointsValue}>{puntosAcumulados} pts</Text>
              </View>
            </View>
          </View>
        )
      ) : (
        <View style={styles.guestContainer}>
          <GuestAccessView
            icon={Gift}
            title="¡Tu café tiene recompensa!"
            description="Inicia sesión o regístrate para acumular sellos y disfrutar de los grandes beneficios que CofiLovers tiene para ti."
          />
        </View>
      )}

      <Text style={styles.sectionTitle}>Catálogo de premios</Text>

      {!isClient || isInitializing ? (
        <Text style={styles.catalogNote}>
          Inicia sesión para consultar tus recompensas.
        </Text>
      ) : loadingRewards ? (
        <View style={styles.statusCard}>
          <ActivityIndicator size="large" color="#075337" />

          <Text style={styles.statusTitle}>Consultando recompensas</Text>
        </View>
      ) : errorRewards ? (
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Catálogo no disponible</Text>

          <Text style={styles.statusDescription}>{errorRewards}</Text>

          <Pressable style={styles.retryButton} onPress={actualizar}>
            <RefreshCw color="#FFFFFF" size={18} />

            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : premios.length === 0 ? (
        <Text style={styles.catalogNote}>No hay recompensas disponibles.</Text>
      ) : (
        <>
          <Text style={styles.catalogNote}>
            Presenta tu código QR al empleado para realizar tu canje en
            sucursal.
          </Text>

          {premios.map((premio) => {
            const sellosFaltantes = Math.max(
              0,
              premio.sellosMeta - premio.sellosActuales,
            );

            const puntosFaltantes = Math.max(
              0,
              premio.costoPuntos - premio.puntosDisponibles,
            );

            return (
              <View key={premio.recompensaId} style={styles.rewardCard}>
                <View style={styles.rewardIcon}>
                  <Coffee color="#A77B59" size={30} />
                </View>

                <View style={styles.rewardInfo}>
                  <Text style={styles.rewardTitle}>{premio.nombre}</Text>

                  <Text style={styles.rewardDescription}>
                    {premio.cafeteriaNombre}
                  </Text>

                  {!!premio.descripcion && (
                    <Text style={styles.rewardDescription}>
                      {premio.descripcion}
                    </Text>
                  )}

                  <Text style={styles.rewardStamps}>
                    {premio.costoPuntos} puntos
                  </Text>

                  {premio.disponibleParaCanje ? (
                    <Text
                      style={[styles.rewardDescription, { color: "#075337" }]}
                    >
                      Disponible para canje en sucursal
                    </Text>
                  ) : (
                    <>
                      <Text style={styles.rewardDescription}>
                        No disponible para canje
                      </Text>

                      {sellosFaltantes > 0 && (
                        <Text style={styles.rewardDescription}>
                          Te faltan {sellosFaltantes} sellos.
                        </Text>
                      )}

                      {puntosFaltantes > 0 && (
                        <Text style={styles.rewardDescription}>
                          Te faltan {puntosFaltantes} puntos.
                        </Text>
                      )}
                    </>
                  )}
                </View>

                {premio.disponibleParaCanje ? (
                  <Gift color="#075337" size={22} />
                ) : (
                  <Lock color="#958A82" size={22} />
                )}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
  },
  loading: {
    flex: 1,
    backgroundColor: "#F8F4EE",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    padding: 22,
    paddingTop: 35,
    paddingBottom: 40,
  },
  guestContainer: {
    marginBottom: 30,
  },
  progressCard: {
    backgroundColor: "#38251D",
    borderRadius: 22,
    padding: 22,
    marginBottom: 30,
  },
  progressTitle: {
    color: "#E8D5C4",
    fontSize: 14,
  },
  progressNumber: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 17,
  },
  progressBackground: {
    height: 9,
    backgroundColor: "#70594D",
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: 9,
    backgroundColor: "#D7AD87",
    borderRadius: 10,
  },
  progressDescription: {
    color: "#E8D5C4",
    fontSize: 12,
    marginTop: 14,
  },
  pointsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#70594D",
    marginTop: 20,
    paddingTop: 16,
  },
  pointsLabel: {
    color: "#E8D5C4",
    fontSize: 12,
  },
  pointsValue: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 4,
  },
  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 25,
    marginBottom: 30,
    alignItems: "center",
    gap: 12,
  },
  statusTitle: {
    color: "#38251D",
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
  },
  statusDescription: {
    color: "#8C8178",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#075337",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  sectionTitle: {
    color: "#38251D",
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 16,
  },
  catalogNote: {
    color: "#8C8178",
    fontSize: 12,
    marginBottom: 14,
  },
  rewardCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  rewardIcon: {
    width: 55,
    height: 55,
    borderRadius: 16,
    backgroundColor: "#F4EBE1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardTitle: {
    color: "#38251D",
    fontSize: 16,
    fontWeight: "bold",
  },
  rewardDescription: {
    color: "#8C8178",
    fontSize: 12,
    marginTop: 5,
  },
  rewardStamps: {
    color: "#A77B59",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 7,
  },
});
