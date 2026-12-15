import { QrCode, RefreshCw, ShieldCheck } from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

import SectionHeader from "../../../components/common/SectionHeader";
import { useAuth } from "../../auth/hooks/useAuth";
import GuestAccessView from "../../auth/ui/GuestAccessView";
import { useProfile } from "../../profile/hooks/useProfile";

export default function QRScreen() {
  const { isClient, isInitializing } = useAuth();

  const { profile, loading, error, refreshProfile } = useProfile();

  const codigoCliente = profile?.codigoQr;

  const codigoQrValido =
    typeof codigoCliente === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      codigoCliente,
    );

  if (isInitializing) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#075337" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <SectionHeader
        title="Mi código QR"
        subtitle="Identifícate y acumula tus sellos"
      />

      {!isClient ? (
        <GuestAccessView
          icon={QrCode}
          title="¡Cada visita cuenta!"
          description="Inicia sesión o crea una cuenta para obtener tu código QR personal, acumular sellos y disfrutar de grandes recompensas."
        />
      ) : loading ? (
        <View style={styles.statusCard}>
          <ActivityIndicator size="large" color="#075337" />

          <Text style={styles.statusTitle}>Obteniendo tu código QR</Text>

          <Text style={styles.statusDescription}>
            Estamos consultando tu información.
          </Text>
        </View>
      ) : error || !profile || !codigoQrValido || !codigoCliente ? (
        <View style={styles.statusCard}>
          <QrCode color="#A77B59" size={40} />

          <Text style={styles.statusTitle}>Código QR no disponible</Text>

          <Text style={styles.statusDescription}>
            {error || "No fue posible obtener tu código QR personal."}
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
        <>
          <View style={styles.qrCard}>
            <View style={styles.iconContainer}>
              <QrCode color="#A77B59" size={28} />
            </View>

            <Text style={styles.cardTitle}>Tu identificación CofiLovers</Text>

            <Text style={styles.cardSubtitle}>{profile.nombre}</Text>

            <View style={styles.qrContainer}>
              <QRCode
                value={codigoCliente}
                size={210}
                color="#38251D"
                backgroundColor="#FFFFFF"
              />
            </View>

            <Text style={styles.instruction}>
              Presenta este código al realizar tu compra para acumular sellos y
              disfrutar de tus beneficios.
            </Text>
          </View>

          <View style={styles.security}>
            <ShieldCheck color="#6D8B65" size={25} />

            <View style={styles.securityText}>
              <Text style={styles.securityTitle}>Identificación personal</Text>

              <Text style={styles.securityDescription}>
                Este código está asociado a tu cuenta de CofiLovers. Preséntalo
                al personal de la cafetería y evita compartirlo con otras
                personas.
              </Text>
            </View>
          </View>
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
  qrCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    padding: 24,
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "#F4EBE1",
    padding: 13,
    borderRadius: 15,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#38251D",
    textAlign: "center",
  },
  cardSubtitle: {
    color: "#8C8178",
    marginTop: 7,
    marginBottom: 25,
    textAlign: "center",
  },
  qrContainer: {
    padding: 15,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EFEAE5",
    borderRadius: 15,
  },
  instruction: {
    color: "#8C8178",
    fontSize: 13,
    textAlign: "center",
    marginTop: 20,
    lineHeight: 20,
  },
  security: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 18,
    marginTop: 20,
    alignItems: "center",
  },
  securityText: {
    flex: 1,
    marginLeft: 12,
  },
  securityTitle: {
    color: "#38251D",
    fontWeight: "bold",
    marginBottom: 5,
  },
  securityDescription: {
    color: "#8C8178",
    fontSize: 12,
    lineHeight: 18,
  },
  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    padding: 30,
    alignItems: "center",
    gap: 15,
  },
  statusTitle: {
    color: "#38251D",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  statusDescription: {
    color: "#8C8178",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#075337",
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
});
