import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

interface Props {
  puedeOperar: boolean;
  onClose: () => void;
  onDetected: (codigoQr: string) => void;
}

export default function EmployeeQrScanner({
  puedeOperar,
  onClose,
  onDetected,
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState(false);
  const locked = useRef(false);
  const requestLock = useRef(false);

  const request = async () => {
    if (requestLock.current) return;
    requestLock.current = true;
    setRequesting(true);
    setError(null);
    try {
      await requestPermission();
    } catch {
      setError("No fue posible solicitar el permiso de cámara.");
    } finally {
      requestLock.current = false;
      setRequesting(false);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.title}>Escanear código QR</Text>
        {!puedeOperar ? (
          <Text style={styles.text}>Verificando turno. Escaneo bloqueado.</Text>
        ) : !permission ? (
          <Text style={styles.text}>Consultando permisos…</Text>
        ) : !permission.granted ? (
          <>
            <Text style={styles.text}>
              {permission.canAskAgain
                ? "Autoriza la cámara para escanear códigos QR."
                : "Habilita el permiso de cámara desde los ajustes del dispositivo y vuelve a abrir el escáner."}
            </Text>
            {permission.canAskAgain && (
              <Pressable
                style={styles.button}
                onPress={() => void request()}
                disabled={requesting}
              >
                <Text style={styles.buttonText}>
                  {requesting ? "Solicitando…" : "Permitir cámara"}
                </Text>
              </Pressable>
            )}
          </>
        ) : detected ? (
          <>
            <Text style={styles.text}>
              Código QR detectado correctamente. Todavía no se registra ninguna
              operación.
            </Text>
            <Pressable
              style={styles.button}
              onPress={() => {
                locked.current = false;
                setDetected(false);
              }}
            >
              <Text style={styles.buttonText}>Escanear otro código</Text>
            </Pressable>
          </>
        ) : (
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onMountError={() => setError("No fue posible iniciar la cámara.")}
            onBarcodeScanned={({ data }) => {
              if (!puedeOperar || locked.current || !data.trim()) return;
              locked.current = true;
              setDetected(true);
              onDetected(data.trim());
            }}
          />
        )}
        {error && <Text style={styles.text}>{error}</Text>}
        <Pressable style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>Cerrar escáner</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F4EE",
    padding: 24,
    paddingTop: 56,
    gap: 18,
  },
  title: { fontSize: 24, fontWeight: "700", color: "#174B32" },
  text: { fontSize: 16, color: "#174B32" },
  camera: { flex: 1, overflow: "hidden", borderRadius: 16 },
  button: {
    backgroundColor: "#174B32",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
});
