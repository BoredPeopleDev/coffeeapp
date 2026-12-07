import { Coffee, Gift, Lock, Star } from "lucide-react-native";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import SectionHeader from "../../../components/common/SectionHeader";
import { useAuth } from "../../auth/hooks/useAuth";
import GuestAccessView from "../../auth/ui/GuestAccessView";

// Catálogo provisional de demostración.
const premios = [
  {
    id: 1,
    nombre: "Bebida gratis",
    descripcion: "Disfruta una bebida de nuestra selección.",
    sellos: 8,
    Icon: Coffee,
  },
  {
    id: 2,
    nombre: "Recompensa especial",
    descripcion: "Una sorpresa especial para nuestros clientes.",
    sellos: 16,
    Icon: Gift,
  },
  {
    id: 3,
    nombre: "Cliente VIP",
    descripcion: "Un beneficio exclusivo para ti.",
    sellos: 24,
    Icon: Star,
  },
];

export default function RewardsScreen() {
  const { isClient, isInitializing } = useAuth();

  // Datos provisionales hasta conectar el backend.
  const sellosActuales = 3;
  const totalSellos = 8;

  const porcentaje = Math.min(
    100,
    Math.max(0, (sellosActuales / totalSellos) * 100),
  );

  const sellosRestantes = Math.max(0, totalSellos - sellosActuales);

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
        title="Mis premios"
        subtitle="Descubre las recompensas que tenemos para ti"
      />

      {isClient ? (
        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>Tu progreso actual</Text>

          <Text style={styles.progressNumber}>
            {sellosActuales} / {totalSellos} sellos
          </Text>

          <View style={styles.progressBackground}>
            <View style={[styles.progressFill, { width: `${porcentaje}%` }]} />
          </View>

          <Text style={styles.progressDescription}>
            {sellosRestantes > 0
              ? `Te faltan ${sellosRestantes} sellos para tu primera recompensa.`
              : "¡Has alcanzado la meta de sellos!"}
          </Text>

          <Text style={styles.demoText}>Progreso de demostración</Text>
        </View>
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

      <Text style={styles.catalogNote}>Recompensas de demostración</Text>

      {premios.map((premio) => {
        const desbloqueado = isClient && sellosActuales >= premio.sellos;

        const Icon = premio.Icon;

        return (
          <View key={premio.id} style={styles.rewardCard}>
            <View style={styles.rewardIcon}>
              <Icon color="#A77B59" size={30} />
            </View>

            <View style={styles.rewardInfo}>
              <Text style={styles.rewardTitle}>{premio.nombre}</Text>

              <Text style={styles.rewardDescription}>{premio.descripcion}</Text>

              <Text style={styles.rewardStamps}>{premio.sellos} sellos</Text>
            </View>

            {isClient &&
              (desbloqueado ? (
                <Gift color="#6D8B65" size={24} />
              ) : (
                <Lock color="#958A82" size={22} />
              ))}
          </View>
        );
      })}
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
  demoText: {
    color: "#E8D5C4",
    fontSize: 11,
    marginTop: 8,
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
