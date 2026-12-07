import { QrCode, ShieldCheck } from "lucide-react-native";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

import SectionHeader from "../../../components/common/SectionHeader";
import { useAuth } from "../../auth/hooks/useAuth";
import GuestAccessView from "../../auth/ui/GuestAccessView";

export default function QRScreen() {
  const { user, isClient, isInitializing } = useAuth();

  // Código provisional, únicamente para demostración.
  const codigoCliente = "CAFILOVERS-CLIENTE-001";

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
      ) : (
        <>
          <View style={styles.qrCard}>
            <View style={styles.iconContainer}>
              <QrCode color="#A77B59" size={28} />
            </View>

            <Text style={styles.cardTitle}>Tu identificación CofiLovers</Text>

            <Text style={styles.cardSubtitle}>{user?.nombre}</Text>

            <View style={styles.qrContainer}>
              <QRCode
                value={codigoCliente}
                size={210}
                color="#38251D"
                backgroundColor="#FFFFFF"
              />
            </View>

            <Text style={styles.code}>{codigoCliente}</Text>

            <Text style={styles.instruction}>
              Código de demostración. Todavía no es válido para acumular sellos.
            </Text>
          </View>

          <View style={styles.security}>
            <ShieldCheck color="#6D8B65" size={25} />

            <View style={styles.securityText}>
              <Text style={styles.securityTitle}>Identificación personal</Text>

              <Text style={styles.securityDescription}>
                Este es un QR de demostración. La validación real se realizará
                desde nuestro servidor.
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
  code: {
    color: "#A77B59",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 18,
    letterSpacing: 1,
    textAlign: "center",
  },
  instruction: {
    color: "#8C8178",
    fontSize: 13,
    textAlign: "center",
    marginTop: 15,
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
});
