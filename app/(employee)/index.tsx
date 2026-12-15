import EmployeeDashboard from "../../src/features/employee/ui/EmployeeDashboard";

export default function EmployeeScreen() {
  return <EmployeeDashboard />;
}

// import {
//   CakeSlice,
//   ChevronRight,
//   Coffee,
//   Gift,
//   LogOut,
//   Plus,
//   Sandwich,
//   ScanQrCode,
//   ShoppingBag,
//   UserRound,
// } from "lucide-react-native";
// import { useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   useWindowDimensions,
//   View,
// } from "react-native";
// import { useAuth } from "../../src/features/auth/hooks/useAuth";

// const products = [
//   {
//     id: "1",
//     name: "Cheesecake de zarzamora",
//     description: "Recomienda este delicioso postre",
//     icon: CakeSlice,
//     color: "#F2DFD5",
//   },
//   {
//     id: "2",
//     name: "Baguette",
//     description: "Producto recomendado de la semana",
//     icon: Sandwich,
//     color: "#EADFC8",
//   },
//   {
//     id: "3",
//     name: "Café del mes",
//     description: "Impulsa su venta con los clientes",
//     icon: ShoppingBag,
//     color: "#DCC9B8",
//   },
// ];

// export default function EmployeeScreen() {
//   const { user, logout } = useAuth();

//   const [isLoggingOut, setIsLoggingOut] = useState(false);

//   const { width } = useWindowDimensions();
//   const isTablet = width >= 700;

//   const nombreEmpleado = user?.nombre ?? "Empleado";

//   const handleScan = () => {
//     Alert.alert(
//       "Escáner QR",
//       "Aquí conectaremos la cámara para escanear el código del cliente.",
//     );
//   };

//   const handleLogout = () => {
//     if (isLoggingOut) return;

//     Alert.alert("Cerrar sesión", "¿Deseas salir de tu sesión de empleado?", [
//       {
//         text: "Cancelar",
//         style: "cancel",
//       },
//       {
//         text: "Cerrar sesión",
//         style: "destructive",
//         onPress: async () => {
//           setIsLoggingOut(true);

//           try {
//             await logout();
//           } catch {
//             Alert.alert(
//               "Error",
//               "No fue posible cerrar la sesión correctamente.",
//             );
//           } finally {
//             setIsLoggingOut(false);
//           }
//         },
//       },
//     ]);
//   };

//   return (
//     <ScrollView
//       style={styles.safe}
//       contentContainerStyle={styles.container}
//       showsVerticalScrollIndicator={false}
//     >
//       {/* ENCABEZADO */}
//       <View style={styles.header}>
//         <View style={styles.headerTop}>
//           <View>
//             <Text style={styles.logo}>CAFILOVERS</Text>
//             <Text style={styles.headerLabel}>PANEL DE EMPLEADO</Text>
//           </View>

//           <Pressable
//             style={[styles.logoutButton, isLoggingOut && { opacity: 0.6 }]}
//             onPress={handleLogout}
//             disabled={isLoggingOut}
//             accessibilityRole="button"
//             accessibilityLabel="Cerrar sesión"
//           >
//             {isLoggingOut ? (
//               <ActivityIndicator size="small" color="#FFFFFF" />
//             ) : (
//               <LogOut color="#FFFFFF" size={21} />
//             )}
//           </Pressable>
//         </View>

//         <View style={styles.headerContent}>
//           <View style={styles.avatar}>
//             <UserRound color="#174B32" size={25} />
//           </View>

//           <View style={styles.employeeInfo}>
//             <Text style={styles.greeting}>¡Hola, {nombreEmpleado}! 👋</Text>
//             <Text style={styles.subtitle}>
//               ¡Vamos a vender! Estas son las prioridades de la semana.
//             </Text>
//           </View>
//         </View>
//       </View>

//       <View style={styles.mainContent}>
//         {/* ESCÁNER QR */}
//         <View style={styles.scannerCard}>
//           <View style={styles.scannerHeading}>
//             <ScanQrCode color="#FFFFFF" size={28} />
//             <Text style={styles.scannerHeadingText}>REGISTRAR VISITA</Text>
//           </View>

//           <Text style={styles.scannerDescription}>
//             Escanea el código QR del cliente para registrar sus sellos de
//             fidelización.
//           </Text>

//           <Pressable style={styles.scanButton} onPress={handleScan}>
//             <ScanQrCode color="#174B32" size={21} />
//             <Text style={styles.scanButtonText}>ESCANEAR CÓDIGO QR</Text>
//             <ChevronRight color="#174B32" size={20} />
//           </Pressable>
//         </View>

//         {/* PRODUCTOS DE LA SEMANA */}
//         <View style={styles.section}>
//           <View style={styles.sectionHeader}>
//             <View>
//               <Text style={styles.sectionTitle}>Productos de la semana</Text>
//               <Text style={styles.sectionDescription}>
//                 ¡Recomiéndalos a nuestros clientes!
//               </Text>
//             </View>

//             <Coffee color="#A8754F" size={25} />
//           </View>

//           <View style={isTablet && styles.productGrid}>
//             {products.map((product) => {
//               const ProductIcon = product.icon;

//               return (
//                 <View
//                   key={product.id}
//                   style={[
//                     styles.productCard,
//                     isTablet && styles.productCardTablet,
//                   ]}
//                 >
//                   <View
//                     style={[
//                       styles.productImage,
//                       { backgroundColor: product.color },
//                     ]}
//                   >
//                     <ProductIcon color="#69452F" size={38} />
//                   </View>

//                   <View style={styles.productInfo}>
//                     <Text style={styles.productName}>{product.name}</Text>

//                     <Text style={styles.productDescription}>
//                       {product.description}
//                     </Text>

//                     <Text style={styles.productLabel}>PRODUCTO DESTACADO</Text>
//                   </View>
//                 </View>
//               );
//             })}
//           </View>
//         </View>

//         {/* PROMOCIONES */}
//         <View style={styles.section}>
//           <View style={styles.sectionHeader}>
//             <View>
//               <Text style={styles.sectionTitle}>Promociones vigentes</Text>
//               <Text style={styles.sectionDescription}>
//                 Ofertas que puedes ofrecer a los clientes.
//               </Text>
//             </View>

//             <Gift color="#A8754F" size={25} />
//           </View>

//           <View style={styles.promotionCard}>
//             <View style={styles.promotionBadge}>
//               <Gift color="#FFFFFF" size={14} />
//               <Text style={styles.promotionBadgeText}>PROMOCIÓN DESTACADA</Text>
//             </View>

//             <Text style={styles.promotionTitle}>¡Combo por $100!</Text>

//             <View style={styles.promotionItems}>
//               <View style={styles.promotionProduct}>
//                 <View style={styles.promotionIcon}>
//                   <Coffee color="#69452F" size={34} />
//                 </View>
//                 <Text style={styles.promotionItemText}>2 cafés</Text>
//               </View>

//               <Plus color="#FFFFFF" size={25} />

//               <View style={styles.promotionProduct}>
//                 <View style={styles.promotionIcon}>
//                   <CakeSlice color="#69452F" size={34} />
//                 </View>
//                 <Text style={styles.promotionItemText}>1 postre</Text>
//               </View>
//             </View>

//             <View style={styles.promotionDivider} />

//             <Text style={styles.promotionPrice}>2 cafés + 1 postre</Text>

//             <Text style={styles.promotionMessage}>
//               Invita al cliente a aprovechar esta promoción.
//             </Text>
//           </View>
//         </View>
//       </View>

//       <Text style={styles.footer}>CAFILOVERS · Cada visita cuenta</Text>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: {
//     flex: 1,
//     backgroundColor: "#F5F1E9",
//   },

//   container: {
//     paddingBottom: 30,
//   },

//   header: {
//     backgroundColor: "#174B32",
//     paddingHorizontal: 22,
//     paddingTop: 45,
//     paddingBottom: 28,
//     borderBottomLeftRadius: 25,
//     borderBottomRightRadius: 25,
//   },

//   headerTop: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 25,
//   },

//   logo: {
//     color: "#FFFFFF",
//     fontSize: 22,
//     fontWeight: "bold",
//     letterSpacing: 2,
//   },

//   headerLabel: {
//     color: "#D5E8DB",
//     fontSize: 10,
//     letterSpacing: 1.5,
//     marginTop: 4,
//   },

//   logoutButton: {
//     backgroundColor: "#286443",
//     padding: 11,
//     borderRadius: 12,
//   },

//   headerContent: {
//     flexDirection: "row",
//     alignItems: "center",
//   },

//   avatar: {
//     backgroundColor: "#E3EDE5",
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     justifyContent: "center",
//     alignItems: "center",
//   },

//   employeeInfo: {
//     flex: 1,
//     marginLeft: 13,
//   },

//   greeting: {
//     color: "#FFFFFF",
//     fontSize: 20,
//     fontWeight: "bold",
//   },

//   subtitle: {
//     color: "#D5E8DB",
//     fontSize: 12,
//     marginTop: 5,
//     lineHeight: 18,
//   },

//   mainContent: {
//     paddingHorizontal: 20,
//     paddingTop: 25,
//   },

//   scannerCard: {
//     backgroundColor: "#174B32",
//     borderRadius: 22,
//     padding: 21,
//     marginBottom: 28,
//   },

//   scannerHeading: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 10,
//   },

//   scannerHeadingText: {
//     color: "#FFFFFF",
//     fontSize: 16,
//     fontWeight: "bold",
//     letterSpacing: 0.5,
//   },

//   scannerDescription: {
//     color: "#E1EEE4",
//     fontSize: 13,
//     lineHeight: 19,
//     marginTop: 12,
//     marginBottom: 20,
//   },

//   scanButton: {
//     backgroundColor: "#FFFFFF",
//     borderRadius: 13,
//     paddingVertical: 15,
//     paddingHorizontal: 13,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 9,
//   },

//   scanButtonText: {
//     color: "#174B32",
//     fontWeight: "bold",
//     fontSize: 13,
//     flex: 1,
//     textAlign: "center",
//   },

//   section: {
//     marginBottom: 28,
//   },

//   sectionHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 15,
//   },

//   sectionTitle: {
//     color: "#30271F",
//     fontSize: 19,
//     fontWeight: "bold",
//   },

//   sectionDescription: {
//     color: "#806B5D",
//     fontSize: 12,
//     marginTop: 5,
//   },

//   productGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     justifyContent: "space-between",
//   },

//   productCard: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//     padding: 11,
//     borderRadius: 17,
//     marginBottom: 12,
//     elevation: 2,
//   },

//   productCardTablet: {
//     width: "48.5%",
//   },

//   productImage: {
//     width: 76,
//     height: 76,
//     borderRadius: 13,
//     justifyContent: "center",
//     alignItems: "center",
//   },

//   productInfo: {
//     flex: 1,
//     marginLeft: 13,
//   },

//   productName: {
//     color: "#38251D",
//     fontSize: 14,
//     fontWeight: "bold",
//   },

//   productDescription: {
//     color: "#8A7669",
//     fontSize: 11,
//     marginTop: 5,
//   },

//   productLabel: {
//     color: "#A8754F",
//     fontSize: 9,
//     fontWeight: "bold",
//     marginTop: 8,
//     letterSpacing: 0.5,
//   },

//   promotionCard: {
//     backgroundColor: "#B51F2B",
//     borderRadius: 22,
//     padding: 20,
//   },

//   promotionBadge: {
//     flexDirection: "row",
//     alignItems: "center",
//     alignSelf: "flex-start",
//     backgroundColor: "rgba(255,255,255,0.18)",
//     paddingVertical: 7,
//     paddingHorizontal: 10,
//     borderRadius: 20,
//     gap: 6,
//   },

//   promotionBadgeText: {
//     color: "#FFFFFF",
//     fontSize: 10,
//     fontWeight: "bold",
//   },

//   promotionTitle: {
//     color: "#FFFFFF",
//     fontSize: 27,
//     fontWeight: "bold",
//     marginTop: 17,
//   },

//   promotionItems: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 17,
//     marginTop: 20,
//   },

//   promotionProduct: {
//     alignItems: "center",
//     gap: 8,
//   },

//   promotionIcon: {
//     width: 70,
//     height: 70,
//     backgroundColor: "#F5F1E9",
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//   },

//   promotionItemText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "bold",
//   },

//   promotionDivider: {
//     height: 1,
//     backgroundColor: "rgba(255,255,255,0.35)",
//     marginVertical: 18,
//   },

//   promotionPrice: {
//     color: "#FFFFFF",
//     fontSize: 19,
//     fontWeight: "bold",
//     textAlign: "center",
//   },

//   promotionMessage: {
//     color: "#FBE7E7",
//     fontSize: 12,
//     textAlign: "center",
//     marginTop: 7,
//   },

//   footer: {
//     textAlign: "center",
//     color: "#A89588",
//     fontSize: 11,
//     marginTop: 5,
//   },
// });
