import { useState, useRef } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { useEmployeePurchase } from "../hooks/useEmployeePurchase";
import EmployeeQrScanner from "./EmployeeQrScanner";

import EmployeeRedemptionFlow from "./EmployeeRedemptionFlow";
import type { AuthOperationalSession } from "../../auth/types/auth.types";

type Props = { session?: AuthOperationalSession; onRedemptionLock?: (locked: boolean) => void; purchase: ReturnType<typeof useEmployeePurchase>; onClose: () => void };
const money = (value: number) => `$${value.toFixed(2)} MXN`;
function Action({ label, disabled = false, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}
export default function EmployeePurchaseFlow({ purchase: p, onClose, session, onRedemptionLock }: Props) {
  const [scanning, setScanning] = useState(true);
  const [numero, setNumero] = useState("");
  const [skipped, setSkipped] = useState<string | null>(null);
  const redemptionLock = useRef(false);
  const redemptionKey = p.codigoQr ? `${p.codigoQr}:${p.resultado?.compraId ?? "scan"}` : null;
  const showRedemption = !!session && !!p.codigoQr && !!p.cliente && redemptionKey !== skipped && (p.estado === "REGISTRADA" ? p.resultado?.tarjetaCompletada === true : p.estado === "CLIENTE_IDENTIFICADO" && p.cliente.tarjetaCompletada);
  const busy = ["IDENTIFICANDO", "VALIDANDO_TICKET", "REGISTRANDO"].includes(p.estado);
  const locked = p.estado === "REGISTRANDO" || p.estado === "RESULTADO_INCIERTO";
  const close = () => { if (!locked && !redemptionLock.current) onClose(); };
  const restart = () => { if (!locked && !busy) { p.reiniciarCompra(); setSkipped(null); setNumero(""); setScanning(true); } };
  if (scanning && p.estado === "ESPERANDO_QR") return <EmployeeQrScanner puedeOperar={p.puedeOperar} onClose={close} onDetected={qr => { setScanning(false); void p.identificarCliente(qr); }} />;
  if (showRedemption && session && p.codigoQr && p.cliente) return <Modal visible animationType="slide" onRequestClose={() => {if (!redemptionLock.current) setSkipped(redemptionKey);}}><ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><Text style={styles.title}>{p.cliente.nombre}</Text><EmployeeRedemptionFlow key={redemptionKey} session={session} codigoQr={p.codigoQr} clienteId={p.cliente.clienteId} puedeOperar={p.puedeOperar} onLock={value => {redemptionLock.current=value; onRedemptionLock?.(value);}} onFinish={close} onSkip={()=>setSkipped(redemptionKey)}/></ScrollView></Modal>;
  return <Modal visible animationType="slide" onRequestClose={close}>
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Registrar visita</Text>
      {!p.puedeOperar && !locked && <Text style={styles.note}>Operaciones bloqueadas. Verifica el turno antes de continuar.</Text>}
      {busy && <View style={styles.card}><ActivityIndicator color="#174B32"/><Text style={styles.text}>{p.estado === "IDENTIFICANDO" ? "Identificando cliente…" : p.estado === "VALIDANDO_TICKET" ? "Validando ticket…" : "Registrando compra…"}</Text></View>}
      {p.error && <Text accessibilityRole="alert" style={styles.error}>{p.error}</Text>}
      {p.cliente && <View style={styles.card}><Text style={styles.heading}>{p.cliente.nombre}</Text><Text style={styles.text}>Sellos anteriores: {p.cliente.sellosActuales}/{p.cliente.sellosMeta}</Text><Text style={styles.text}>Puntos anteriores: {p.cliente.puntosAcumulados}</Text></View>}
      {p.cliente && !["REGISTRADA", "REGISTRANDO", "RESULTADO_INCIERTO"].includes(p.estado) && <View style={styles.card}>
        <Text style={styles.heading}>Número de ticket</Text>
        <TextInput accessibilityLabel="Número de ticket" style={styles.input} value={numero} maxLength={100} autoCorrect={false} autoCapitalize="characters" editable={p.puedeOperar && !busy} placeholder="DEMO-001" onChangeText={value => { p.invalidarTicket(); setNumero(value); }} />
        <Action label="Validar ticket" disabled={!p.puedeOperar || busy || !numero.trim()} onPress={() => void p.validarTicket(numero)} />
      </View>}
      {p.ticket && <View style={styles.card}><Text style={styles.heading}>Ticket {p.ticket.numeroTicket}</Text>{p.ticket.productos.map(producto => <View key={producto.productoId} style={styles.line}><Text style={styles.text}>{producto.nombre} × {producto.cantidad}</Text><Text style={styles.text}>{money(producto.subtotal)} · {producto.puntos} puntos</Text></View>)}<Text style={styles.heading}>Total: {money(p.ticket.totalCompra)}</Text><Text style={styles.text}>Puntos previstos: {p.ticket.puntosOtorgados}</Text>{p.estado === "TICKET_VALIDADO" && <Action label="Confirmar compra" disabled={!p.puedeOperar || numero.trim() !== p.ticket.numeroTicket} onPress={() => void p.registrarCompra()} />}</View>}
      {p.resultado && <View style={styles.card}><Text style={styles.heading}>Compra registrada correctamente</Text><Text style={styles.text}>Compra #{p.resultado.compraId}</Text><Text style={styles.text}>Total: {money(p.resultado.totalCompra)}</Text><Text style={styles.text}>Puntos otorgados: {p.resultado.puntosOtorgados}</Text><Text style={styles.heading}>Puntos acumulados: {p.resultado.puntosAcumulados}</Text><Text style={styles.heading}>Sellos: {p.resultado.sellosActuales}/{p.resultado.sellosMeta}</Text><Text style={styles.text}>{p.resultado.selloOtorgado ? "Sello otorgado" : "Sin sello adicional"}</Text>{p.resultado.tarjetaCompletada && <Text style={styles.heading}>Tarjeta completada</Text>}</View>}
      {p.estado === "RESULTADO_INCIERTO" && <Text style={styles.note}>No repitas la compra. Solicita al gerente verificar el ticket y la compra en el servidor. Este flujo permanece bloqueado.</Text>}
      {!locked && <><Action label={p.estado === "REGISTRADA" ? "Atender otro cliente" : "Escanear otro cliente"} disabled={busy || !p.puedeOperar} onPress={restart}/><Action label="Volver al panel" onPress={close}/></>}
    </ScrollView>
  </Modal>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F1E9" }, content: { padding: 24, paddingTop: 56, paddingBottom: 40, gap: 16 },
  title: { fontSize: 25, fontWeight: "700", color: "#174B32" }, heading: { fontSize: 18, fontWeight: "700", color: "#174B32" }, text: { fontSize: 15, color: "#38251D" },
  card: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 16, gap: 12 }, line: { borderBottomWidth: 1, borderBottomColor: "#EADFC8", paddingBottom: 10, gap: 4 },
  input: { borderWidth: 1, borderColor: "#806B5D", borderRadius: 10, padding: 12, color: "#38251D", fontSize: 16 },
  button: { backgroundColor: "#174B32", padding: 15, borderRadius: 12, alignItems: "center" }, disabled: { opacity: 0.45 }, buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  note: { color: "#69452F", fontSize: 15 }, error: { color: "#B51F2B", fontSize: 15 },
});
