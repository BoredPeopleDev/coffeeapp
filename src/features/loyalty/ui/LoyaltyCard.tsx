import { RefreshCw, RotateCcw } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useProfile } from "../../profile/hooks/useProfile";
import ClientLoyaltyContent from "./ClientLoyaltyContent";
import GuestLoyaltyContent from "./GuestLoyaltyContent";

interface LoyaltyCardProps {
  isClient: boolean;
}

export default function LoyaltyCard({ isClient }: LoyaltyCardProps) {
  const { profile, loading, error, refreshProfile } = useProfile();

  const datosValidos =
    profile !== null &&
    Number.isSafeInteger(profile.sellosActuales) &&
    profile.sellosActuales >= 0 &&
    Number.isSafeInteger(profile.sellosMeta) &&
    profile.sellosMeta > 0 &&
    Number.isSafeInteger(profile.puntosAcumulados) &&
    profile.puntosAcumulados >= 0;

  const [volteada, setVolteada] = useState(false);
  const [animando, setAnimando] = useState(false);

  const giro = useRef(new Animated.Value(0)).current;

  const voltearTarjeta = () => {
    if (animando) return;

    const destino = volteada ? 0 : 180;

    setAnimando(true);

    Animated.timing(giro, {
      toValue: destino,
      duration: 650,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setVolteada(!volteada);
      }

      setAnimando(false);
    });
  };

  const giroImagen = giro.interpolate({
    inputRange: [0, 180],
    outputRange: ["0deg", "180deg"],
  });

  const giroContenido = giro.interpolate({
    inputRange: [0, 180],
    outputRange: ["180deg", "360deg"],
  });

  return (
    <View>
      <View style={styles.cardContainer}>
        {/* CARA FRONTAL: IMAGEN NAVIDEÑA */}
        <Animated.View
          pointerEvents={!volteada && !animando ? "auto" : "none"}
          accessibilityElementsHidden={volteada || animando}
          importantForAccessibility={
            volteada || animando ? "no-hide-descendants" : "auto"
          }
          style={[
            styles.card,
            styles.front,
            {
              transform: [{ perspective: 1000 }, { rotateY: giroImagen }],
            },
          ]}
        >
          <Pressable
            style={styles.frontPressable}
            onPress={voltearTarjeta}
            accessibilityRole="button"
            accessibilityLabel="Voltear tarjeta de fidelización"
          >
            <Image
              source={require("../../../../assets/card-navidad.png")}
              style={styles.backImage}
              resizeMode="cover"
            />
          </Pressable>
        </Animated.View>

        {/* CARA POSTERIOR: CONTENIDO DINÁMICO */}
        <Animated.View
          pointerEvents={volteada && !animando ? "auto" : "none"}
          accessibilityElementsHidden={!volteada || animando}
          importantForAccessibility={
            !volteada || animando ? "no-hide-descendants" : "auto"
          }
          style={[
            styles.card,
            styles.contentCard,
            {
              transform: [{ perspective: 1000 }, { rotateY: giroContenido }],
            },
          ]}
        >
          {isClient ? (
            loading && !profile ? (
              <View style={styles.statusContent}>
                <ActivityIndicator size="large" color="#E8D5C4" />

                <Text style={styles.statusTitle}>Consultando tus sellos</Text>

                <Text style={styles.statusDescription}>
                  Estamos recuperando tu información.
                </Text>
              </View>
            ) : error || !profile || !datosValidos ? (
              <View style={styles.statusContent}>
                <Text style={styles.statusTitle}>
                  Información no disponible
                </Text>

                <Text style={styles.statusDescription} numberOfLines={3}>
                  {error || "No fue posible consultar tus beneficios."}
                </Text>

                <Pressable
                  style={styles.retryButton}
                  onPress={() => {
                    void refreshProfile();
                  }}
                >
                  <RefreshCw color="#075337" size={17} />

                  <Text style={styles.retryButtonText}>Reintentar</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.clientContent}
                onPress={voltearTarjeta}
                accessibilityRole="button"
                accessibilityLabel="Volver a la tarjeta navideña"
              >
                <ClientLoyaltyContent
                  totalSellos={profile.sellosMeta}
                  sellosActuales={profile.sellosActuales}
                  puntosAcumulados={profile.puntosAcumulados}
                />
              </Pressable>
            )
          ) : (
            <GuestLoyaltyContent />
          )}
        </Animated.View>
      </View>

      {/* CONTROL PARA VOLTEAR LA TARJETA */}
      <Pressable
        style={styles.flipHint}
        onPress={voltearTarjeta}
        disabled={animando}
        accessibilityRole="button"
      >
        <RotateCcw color="#A77B59" size={15} />

        <Text style={styles.hintText}>
          {volteada
            ? "Toca para ver tu tarjeta navideña"
            : isClient
              ? "Toca para descubrir tus sellos"
              : "Toca para descubrir tus beneficios"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  statusContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  statusTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  statusDescription: {
    color: "#E8D5C4",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  retryButton: {
    backgroundColor: "#E8D5C4",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 5,
  },
  retryButtonText: {
    color: "#075337",
    fontWeight: "bold",
    fontSize: 13,
  },
  cardContainer: {
    height: 245,
    marginBottom: 5,
  },
  card: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 25,
    overflow: "hidden",
    backfaceVisibility: "hidden",
  },
  front: {
    backgroundColor: "#075337",
  },
  frontPressable: {
    flex: 1,
  },
  backImage: {
    width: "100%",
    height: "100%",
  },
  contentCard: {
    backgroundColor: "#075337",
    padding: 24,
  },
  clientContent: {
    flex: 1,
  },
  flipHint: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
    marginTop: 10,
    marginBottom: 20,
  },
  hintText: {
    color: "#8C8178",
    fontSize: 12,
  },
});
