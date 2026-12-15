import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { ApiError } from "../../../shared/api/httpClient";
import { employeeRedemptionApi } from "../api/employeeRedemptionApi";
import type { RecompensaEmpleado, CanjeConfirmado } from "../types/employeeRedemption.types";
import type { AuthOperationalSession } from "../../auth/types/auth.types";
type Props = {session: AuthOperationalSession; codigoQr: string; clienteId: string; puedeOperar: boolean; onLock: (locked: boolean) => void; onFinish: () => void; onSkip: () => void};
export default function EmployeeRedemptionFlow({session, codigoQr, clienteId, puedeOperar, onLock, onFinish, onSkip}: Props) {
  const [rows,setRows] = useState<RecompensaEmpleado[]>([]);
  const [selected,setSelected] = useState<RecompensaEmpleado | null>(null);
  const [nip,setNip] = useState("");
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [uncertain,setUncertain] = useState(false);
  const [blocked,setBlocked] = useState(false);
  const [error,setError] = useState("");
  const [result,setResult] = useState<CanjeConfirmado | null>(null);
  const [revision,setRevision] = useState(0);
  const writing = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => {mounted.current = false;}; }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setRows([]); setSelected(null); setNip(""); setError("");
    void employeeRedemptionApi.recompensas(session.accessToken,codigoQr,controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.some(r => r.clienteId !== clienteId)) throw new Error("Cliente inconsistente.");
      setRows(data);
    }).catch(e => {if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "No se pudieron consultar las recompensas.");}).finally(() => {if (!controller.signal.aborted) setLoading(false);});
    return () => controller.abort();
  }, [session,codigoQr,clienteId,revision]);
  async function confirm() {
    if (writing.current || !puedeOperar || session.expiresAt <= Date.now() || blocked || uncertain || !selected?.disponibleParaCanje || selected.tarjetaId === null || !/^\d{4}$/.test(nip)) return;
    writing.current = true; onLock(true); setBusy(true); setError("");
    const r = selected; const pin = nip; setNip("");
    try {
      const data = await employeeRedemptionApi.confirmar(session.accessToken,{codigoQr,tarjetaId:r.tarjetaId!,recompensaId:r.recompensaId,nip:pin});
      if (data.clienteId !== clienteId || data.recompensaId !== r.recompensaId || data.sucursalId !== session.sucursalId || data.puntosDescontados !== r.costoPuntos) throw new Error("Canje inconsistente.");
      if (mounted.current) {setResult(data); onLock(false);}
    } catch(e) {
      if (!mounted.current) return;
      if (e instanceof ApiError && [400,401,403,404,409,422,423].includes(e.status)) {
        setError(e.message); onLock(false);
        if (e.code !== "INVALID_PIN") {setSelected(null); setBlocked(true);}
      } else {setUncertain(true); setError("Resultado incierto. No entregues ni repitas la recompensa hasta verificar el canje con el gerente.");}
    } finally {writing.current = false; if (mounted.current) setBusy(false);}
  }
  const action = (label: string, fn: () => void, disabled = false) => <Pressable accessibilityRole="button" disabled={disabled} onPress={fn} style={[s.button,disabled && {opacity:.45}]}><Text style={s.white}>{label}</Text></Pressable>;
  return <View style={s.card}>
    <Text style={s.heading}>{result ? "¡Canje exitoso!" : "¡Tarjeta completada!"}</Text>
    {error !== "" && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {result ? <><Text style={s.heading}>{result.nombreRecompensa}</Text><Text style={s.text}>Canje #{result.canjeId} · Entrega confirmada</Text><Text style={s.heading}>Puntos restantes: {result.puntosAcumulados}</Text><Text style={s.heading}>Sellos: 0/8</Text>{action("Finalizar atención",onFinish)}</> : <>
      {loading && <ActivityIndicator color="#174B32"/>}
      {!loading && !selected && rows.map(r => <Pressable key={r.recompensaId} disabled={!puedeOperar || !r.disponibleParaCanje || blocked || busy || uncertain} onPress={() => {setSelected(r);setError("");}} style={[s.reward,(!r.disponibleParaCanje || blocked) && {opacity:.55}]}><Text style={s.heading}>{r.nombre}</Text><Text style={s.text}>{r.costoPuntos} puntos · Saldo: {r.puntosDisponibles}</Text>{!r.disponibleParaCanje && <Text style={s.text}>{r.motivo}</Text>}</Pressable>)}
      {selected && <><Text style={s.heading}>Autorizar: {selected.nombre}</Text><Text style={s.text}>Introduce el NIP personal del empleado.</Text><TextInput accessibilityLabel="NIP del empleado" secureTextEntry keyboardType="number-pad" maxLength={4} value={nip} editable={!busy && !uncertain && puedeOperar} onChangeText={v=>setNip(v.replace(/[^0-9]/g,""))} style={s.input}/>{action(busy?"Confirmando…":"Confirmar canje",()=>void confirm(),busy || uncertain || !puedeOperar || nip.length!==4)}{!busy && !uncertain && action("Volver a recompensas",()=>{setSelected(null);setNip("");})}</>}
      {!busy && !uncertain && <>{!loading && action("Actualizar recompensas",()=>{setBlocked(false);setRevision(v=>v+1);},!puedeOperar)}{action("Continuar sin canjear",onSkip)}</>}
    </>}
  </View>;
}
const s=StyleSheet.create({card:{backgroundColor:"#FFFFFF",padding:16,borderRadius:16,gap:12},heading:{fontSize:18,fontWeight:"700",color:"#174B32"},text:{color:"#38251D",fontSize:15},error:{color:"#B51F2B"},reward:{borderWidth:1,borderColor:"#DCC9B8",padding:12,borderRadius:10,gap:4},button:{backgroundColor:"#174B32",padding:14,borderRadius:10,alignItems:"center"},white:{color:"#FFFFFF",fontWeight:"600"},input:{borderWidth:1,borderColor:"#806B5D",padding:12,borderRadius:10,color:"#38251D",fontSize:20}});
