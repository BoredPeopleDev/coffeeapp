export { default } from "../../src/features/supervisor/ui/SupervisorDashboard";
// import { Pressable, StyleSheet, Text, View } from "react-native";

// import { useAuth } from "../../src/features/auth/hooks/useAuth";

// export default function SupervisorIndex() {
//   const { user, logout } = useAuth();

//   return (
//     <View style={styles.container}>
//       <Text style={styles.title}>Hola, {user?.nombre ?? "Supervisor"}</Text>

//       <Text style={styles.subtitle}>Panel de supervisión</Text>

//       <Text style={styles.description}>
//         Aquí podrás consultar los empleados de tu sucursal y administrar la
//         apertura de sus turnos.
//       </Text>

//       <Pressable
//         style={styles.button}
//         onPress={() => {
//           void logout();
//         }}
//       >
//         <Text style={styles.buttonText}>Cerrar sesión</Text>
//       </Pressable>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#F8F4EE",
//     justifyContent: "center",
//     alignItems: "center",
//     padding: 24,
//   },

//   title: {
//     fontSize: 24,
//     fontWeight: "bold",
//     color: "#38251D",
//     textAlign: "center",
//   },

//   subtitle: {
//     fontSize: 18,
//     fontWeight: "600",
//     color: "#075337",
//     marginTop: 12,
//   },

//   description: {
//     fontSize: 15,
//     color: "#8C8178",
//     textAlign: "center",
//     lineHeight: 22,
//     marginVertical: 24,
//   },

//   button: {
//     backgroundColor: "#075337",
//     borderRadius: 12,
//     paddingVertical: 14,
//     paddingHorizontal: 30,
//   },

//   buttonText: {
//     color: "#FFFFFF",
//     fontSize: 15,
//     fontWeight: "bold",
//   },
// });
