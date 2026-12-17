import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../auth/hooks/useAuth";
import LoyaltyCard from "../../loyalty/ui/LoyaltyCard";
import { useProfile } from "../../profile/hooks/useProfile";
import PromotionCard from "../../promotions/ui/PromotionCard";
import SeasonalPromotions from "../../promotions/ui/SeasonalPromotions";
import ClientsOfMonth from "./ClientesOfMonth";
import HomeHeader from "./HomeHeader";
import LocationCard from "./LocationCard";

export default function HomeScreen() {
  const { user, isGuest, isClient } = useAuth();

  const { profile, loading, refreshProfile } = useProfile();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          isClient ? (
            <RefreshControl
              refreshing={loading}
              onRefresh={() => {
                void refreshProfile();
              }}
              colors={["#075337"]}
              tintColor="#075337"
            />
          ) : undefined
        }
      >
        <View style={styles.container}>
          {/* Encabezado */}
          <HomeHeader
            nombre={profile?.nombre ?? user?.nombre}
            isGuest={isGuest}
          />

          {/* Tarjeta de fidelización */}
          <LoyaltyCard isClient={isClient} />

          {/* Promociones de temporada */}
          <SeasonalPromotions />

          {/* Clientes del mes */}
          <ClientsOfMonth />

          {/* Promociones */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Promociones para ti</Text>
            <Text style={styles.seeMore}>Ver todas</Text>
          </View>

          <PromotionCard
            titulo="Miércoles de frappes"
            descripcion="Disfruta tu frappe por solo $50"
            tipo="gift"
          />

          <PromotionCard
            titulo="Cada visita cuenta"
            descripcion="Acumula 8 sellos y descubre tu recompensa."
            tipo="coffee"
          />

          {/* Sucursales */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Encuéntranos</Text>
          </View>

          <LocationCard
            nombre="Nuestras cafeterías"
            descripcion="Consulta nuestras sucursales"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F8F4EE",
  },
  scroll: {
    flex: 1,
  },
  container: {
    position: "relative",
    padding: 22,
    paddingTop: 18,
    paddingBottom: 30,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#38251D",
  },
  seeMore: {
    color: "#A8754F",
    fontSize: 13,
    fontWeight: "600",
  },
});
