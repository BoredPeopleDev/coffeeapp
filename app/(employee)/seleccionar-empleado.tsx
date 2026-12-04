
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  UserRound,
  ChevronRight,
  Search,
  X,
} from "lucide-react-native";

const empleados = [
  { id: "1", nombre: "Eduardo García", pin: "1234" },
  { id: "2", nombre: "Fabián Estrada", pin: "2345" },
  { id: "3", nombre: "Ana López", pin: "3456" },
  { id: "4", nombre: "Carlos Ramos", pin: "4567" },
  { id: "5", nombre: "Mariana Cruz", pin: "5678" },
  { id: "6", nombre: "Luis Hernández", pin: "6789" },
];

export default function SeleccionarEmpleadoScreen() {
  const router = useRouter();

  const [busqueda, setBusqueda] = useState("");
  const [empleadoSeleccionado, setEmpleadoSeleccionado] =
    useState<(typeof empleados)[number] | null>(null);
  const [pin, setPin] = useState("");

  const listaFiltrada = empleados.filter((empleado) =>
    empleado.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  const seleccionarEmpleado = (empleado: (typeof empleados)[number]) => {
    setEmpleadoSeleccionado(empleado);
    setPin("");
  };

  const ingresarNumero = (numero: string) => {
    if (pin.length < 4) {
      setPin((actual) => actual + numero);
    }
  };

  const validarPin = () => {
    if (!empleadoSeleccionado) return;

    if (pin.length !== 4) {
      Alert.alert("NIP incompleto", "Ingresa los cuatro dígitos de tu NIP.");
      return;
    }

    if (pin === empleadoSeleccionado.pin) {
      const empleado = empleadoSeleccionado;

      setEmpleadoSeleccionado(null);
      setPin("");

      router.replace({
        pathname: "/(employee)",
        params: {
          empleadoId: empleado.id,
          empleado: empleado.nombre,
        },
      });
    } else {
      Alert.alert(
        "NIP incorrecto",
        "Verifica tu NIP e inténtalo nuevamente."
      );
      setPin("");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>CAFILOVERS</Text>
        <Text style={styles.title}>Selecciona al empleado</Text>
        <Text style={styles.subtitle}>
          Elige tu nombre para continuar
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <Search color="#806B5D" size={20} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar empleado..."
          placeholderTextColor="#9A8B80"
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>

      <ScrollView contentContainerStyle={styles.employeeGrid}>
        {listaFiltrada.length > 0 ? (
          listaFiltrada.map((empleado) => (
            <Pressable
              key={empleado.id}
              style={styles.employeeCard}
              onPress={() => seleccionarEmpleado(empleado)}
            >
              <View style={styles.userIcon}>
                <UserRound color="#174B32" size={23} />
              </View>

              <Text style={styles.employeeName}>
                {empleado.nombre}
              </Text>

              <ChevronRight color="#69452F" size={19} />
            </Pressable>
          ))
        ) : (
          <Text style={styles.emptyText}>
            No se encontraron empleados.
          </Text>
        )}
      </ScrollView>

      <Text style={styles.footer}>CAFILOVERS · CAFIVER</Text>

      <Modal
        visible={!!empleadoSeleccionado}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setEmpleadoSeleccionado(null);
          setPin("");
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Pressable
              style={styles.closeButton}
              onPress={() => {
                setEmpleadoSeleccionado(null);
                setPin("");
              }}
            >
              <X color="#69452F" size={23} />
            </Pressable>

            <View style={styles.modalIcon}>
              <UserRound color="#FFFFFF" size={30} />
            </View>

            <Text style={styles.modalTitle}>
              {empleadoSeleccionado?.nombre}
            </Text>

            <Text style={styles.modalSubtitle}>
              Ingresa tu NIP de acceso
            </Text>

            <View style={styles.pinContainer}>
              {[0, 1, 2, 3].map((index) => (
                <View key={index} style={styles.pinDot}>
                  <Text style={styles.pinDotText}>
                    {pin.length > index ? "●" : ""}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.keypad}>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                (numero) => (
                  <Pressable
                    key={numero}
                    style={styles.key}
                    onPress={() => ingresarNumero(numero)}
                  >
                    <Text style={styles.keyText}>{numero}</Text>
                  </Pressable>
                )
              )}

              <Pressable
                style={styles.key}
                onPress={() => setPin("")}
              >
                <Text style={styles.keyAction}>Borrar</Text>
              </Pressable>

              <Pressable
                style={styles.key}
                onPress={() => ingresarNumero("0")}
              >
                <Text style={styles.keyText}>0</Text>
              </Pressable>

              <Pressable
                style={[styles.key, styles.confirmKey]}
                onPress={validarPin}
              >
                <Text style={styles.confirmText}>✓</Text>
              </Pressable>
            </View>

            <Text style={styles.pinHint}>
              Ingresa los cuatro dígitos de tu NIP
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
  },
  header: {
    backgroundColor: "#073D2A",
    paddingTop: 55,
    paddingBottom: 30,
    paddingHorizontal: 22,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 30,
  },
  subtitle: {
    color: "#D5E8DB",
    fontSize: 14,
    marginTop: 7,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    margin: 20,
    paddingHorizontal: 15,
    borderRadius: 13,
    height: 50,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: "#38251D",
  },
  employeeGrid: {
    paddingHorizontal: 15,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  employeeCard: {
    width: "48.5%",
    minHeight: 76,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    marginBottom: 12,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },
  userIcon: {
    backgroundColor: "#E4EFE6",
    width: 37,
    height: 37,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
  },
  employeeName: {
    flex: 1,
    color: "#38251D",
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyText: {
    width: "100%",
    textAlign: "center",
    color: "#8A7669",
    marginTop: 25,
  },
  footer: {
    textAlign: "center",
    color: "#A89588",
    padding: 15,
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#F8F4EE",
    width: "100%",
    maxWidth: 380,
    borderRadius: 25,
    padding: 24,
    alignItems: "center",
  },
  closeButton: {
    alignSelf: "flex-end",
  },
  modalIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#073D2A",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
  },
  modalTitle: {
    color: "#38251D",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 14,
  },
  modalSubtitle: {
    color: "#8A7669",
    marginTop: 5,
  },
  pinContainer: {
    flexDirection: "row",
    gap: 15,
    marginVertical: 22,
  },
  pinDot: {
    width: 43,
    height: 43,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#B9A89B",
    alignItems: "center",
    justifyContent: "center",
  },
  pinDotText: {
    fontSize: 17,
    color: "#073D2A",
  },
  keypad: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 9,
  },
  key: {
    width: "29%",
    height: 49,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: {
    color: "#38251D",
    fontSize: 20,
    fontWeight: "bold",
  },
  keyAction: {
    color: "#B51F2B",
    fontWeight: "bold",
    fontSize: 12,
  },
  confirmKey: {
    backgroundColor: "#073D2A",
  },
  confirmText: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
  },
  pinHint: {
    color: "#8A7669",
    fontSize: 11,
    marginTop: 17,
  },
});
