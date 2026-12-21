
import { Tabs, usePathname, useRouter } from "expo-router";
import {
  Coffee,
  Gift,
  House,
  MapPin,
  QrCode,
  User,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Snowfall from "../../src/components/common/Snowfall";

const ROUTES = [
  { name: "index", title: "Inicio", Icon: House },
  { name: "menu", title: "Menú", Icon: Coffee },
  { name: "cafeterias", title: "Cafeterías", Icon: MapPin },
  { name: "qr", title: "Mi QR", Icon: QrCode },
  { name: "premios", title: "Premios", Icon: Gift },
  { name: "perfil", title: "Perfil", Icon: User },
];

function getActiveIndex(pathname: string) {
  return Math.max(
    0,
    ROUTES.findIndex((route) =>
      route.name === "index"
        ? pathname === "/" || pathname.endsWith("/index")
        : pathname.endsWith(`/${route.name}`),
    ),
  );
}

function FloatingNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeIndex = getActiveIndex(pathname);
  const [barWidth, setBarWidth] = useState(0);

  const positionX = useRef(new Animated.Value(0)).current;
  const stretchX = useRef(new Animated.Value(1)).current;
  const compressY = useRef(new Animated.Value(1)).current;

  const currentIndex = useRef(activeIndex);
  const itemWidth = barWidth / ROUTES.length;

  useEffect(() => {
    if (barWidth <= 0) return;

    if (currentIndex.current !== activeIndex) {
      currentIndex.current = activeIndex;

      Animated.parallel([
        Animated.spring(positionX, {
          toValue: activeIndex * itemWidth,
          friction: 7,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.spring(stretchX, {
          toValue: 1,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.spring(compressY, {
          toValue: 1,
          friction: 5,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();

      Haptics.selectionAsync().catch(() => {});
    }
  }, [
    activeIndex,
    barWidth,
    itemWidth,
    positionX,
    stretchX,
    compressY,
  ]);

  const handleBarLayout = (width: number) => {
    if (width <= 0) return;

    setBarWidth(width);
    positionX.setValue(getActiveIndex(pathname) * (width / ROUTES.length));
  };

  const navigate = (routeName: string, index: number) => {
    if (index === currentIndex.current) return;

    currentIndex.current = index;

    Animated.parallel([
      Animated.spring(positionX, {
        toValue: index * itemWidth,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),

      Animated.sequence([
        Animated.timing(stretchX, {
          toValue: 1.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(stretchX, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),

      Animated.sequence([
        Animated.timing(compressY, {
          toValue: 0.88,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(compressY, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    Haptics.selectionAsync().catch(() => {});

    router.navigate(
      routeName === "index"
        ? "/(tabs)"
        : (`/(tabs)/${routeName}` as never),
    );
  };

  return (
    <View
      style={[
        styles.navigationPosition,
        {
          bottom: Math.max(insets.bottom, 10) + 8,
        },
      ]}
    >
      <View style={styles.glassContainer}>
        <BlurView
          intensity={Platform.OS === "ios" ? 95 : 75}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.glassOverlay} />

        <View
          style={styles.navigationContent}
          onLayout={(event) =>
            handleBarLayout(event.nativeEvent.layout.width)
          }
        >
          {barWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingBubble,
                {
                  width: Math.max(0, itemWidth - 8),
                  transform: [
                    {
                      translateX: Animated.add(
                        positionX,
                        new Animated.Value(4),
                      ),
                    },
                    { scaleX: stretchX },
                    { scaleY: compressY },
                  ],
                },
              ]}
            />
          )}

          {ROUTES.map((route, index) => {
            const focused = activeIndex === index;
            const Icon = route.Icon;

            return (
              <Pressable
                key={route.name}
                style={styles.tabButton}
                onPress={() => navigate(route.name, index)}
                accessibilityRole="button"
                accessibilityLabel={route.title}
                accessibilityState={{ selected: focused }}
              >
                <Animated.View
                  style={[
                    styles.iconWrapper,
                    {
                      transform: [
                        { scale: focused ? 1.12 : 0.92 },
                        { translateY: focused ? -2 : 0 },
                      ],
                    },
                  ]}
                >
                  <Icon
                    color={
                      focused
                        ? "#FFFFFF"
                        : "rgba(255,255,255,0.65)"
                    }
                    size={21}
                    strokeWidth={focused ? 2.5 : 2}
                  />
                </Animated.View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color: focused
                        ? "#FFFFFF"
                        : "rgba(255,255,255,0.65)",
                    },
                  ]}
                >
                  {route.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            display: "none",
          },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="menu" />
        <Tabs.Screen name="cafeterias" />
        <Tabs.Screen name="qr" />
        <Tabs.Screen name="premios" />
        <Tabs.Screen name="perfil" />
      </Tabs>

      <FloatingNavigation />

      <Snowfall />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  navigationPosition: {
    position: "absolute",
    left: 12,
    right: 12,
    height: 72,
    zIndex: 100,
  },

  glassContainer: {
    flex: 1,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(220,255,235,0.32)",
    backgroundColor: "rgba(0,63,38,0.18)",

    shadowColor: "#001D12",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.30,
    shadowRadius: 22,
    elevation: 10,
  },

  glassOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(30,120,75,0.16)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.16)",
  },

  navigationContent: {
    flex: 1,
    flexDirection: "row",
    position: "relative",
    alignItems: "center",
  },

  slidingBubble: {
    position: "absolute",
    left: 0,
    top: 5,
    bottom: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(225,255,240,0.38)",
    backgroundColor: "rgba(200,255,225,0.20)",
    overflow: "hidden",
  },

  tabButton: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    zIndex: 2,
  },

  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },

  tabLabel: {
    fontSize: 9,
    fontWeight: "600",
    textAlign: "center",
  },
});
