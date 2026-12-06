import { Coffee, Snowflake } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

interface ClientLoyaltyContentProps {
  totalSellos: number;
  sellosActuales: number;
}

export default function ClientLoyaltyContent({
  totalSellos,
  sellosActuales,
}: ClientLoyaltyContentProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.brand}>COFILOVERS</Text>
          <Text style={styles.title}>Tu próxima recompensa</Text>
        </View>

        <Coffee color="#E8D5C4" size={38} />
      </View>

      <Text style={styles.progress}>
        {sellosActuales} de {totalSellos} sellos
      </Text>

      <View style={styles.stampsContainer}>
        {Array.from({ length: totalSellos }).map((_, index) => {
          const completado = index < sellosActuales;

          return (
            <View
              key={index}
              style={[styles.stamp, completado && styles.stampCompleted]}
            >
              {completado ? (
                <Snowflake color="#FFFFFF" size={20} />
              ) : (
                <Text style={styles.stampNumber}>{index + 1}</Text>
              )}
            </View>
          );
        })}
      </View>

      <Text style={styles.message}>
        {sellosActuales >= totalSellos
          ? "¡Tu recompensa te espera!"
          : "¡Sigue acumulando visitas!"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  brand: {
    color: "#E8D5C4",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 3,
    marginBottom: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
  },
  progress: {
    color: "#E8D5C4",
    fontSize: 16,
    marginTop: 12,
    marginBottom: 12,
  },
  stampsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },
  stamp: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 39,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: "#E8D5C4",
    alignItems: "center",
    justifyContent: "center",
  },
  stampCompleted: {
    backgroundColor: "#FF0000",
    borderColor: "#FF6F00",
  },
  stampNumber: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  message: {
    color: "#E8D5C4",
    fontSize: 14,
    marginTop: 12,
  },
});
