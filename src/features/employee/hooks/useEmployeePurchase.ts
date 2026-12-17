import { useLayoutEffect, useRef, useState } from "react";
import { ApiError } from "../../../shared/api/httpClient";
import { employeePurchaseApi } from "../api/employeePurchaseApi";
import type { IEmployeePurchaseService } from "../services/IEmployeePurchaseService";
import type { IdentificarClienteResponse, ValidarTicketResponse, RegistrarCompraResponse } from "../types/employeePurchase.types";
import type { AuthOperationalSession } from "../../auth/types/auth.types";

export interface PurchaseOptions {
  session: AuthOperationalSession | null;
  puedeOperar: boolean;
  revalidandoTurno: boolean;
  service?: IEmployeePurchaseService;
}
export type PurchaseState = {
  estado: "ESPERANDO_QR" | "IDENTIFICANDO" | "CLIENTE_IDENTIFICADO" | "VALIDANDO_TICKET" | "TICKET_VALIDADO" | "REGISTRANDO" | "REGISTRADA" | "RESULTADO_INCIERTO";
  cliente: IdentificarClienteResponse | null;
  ticket: ValidarTicketResponse | null;
  resultado: RegistrarCompraResponse | null;
  error: string | null;
};
const inicial = (): PurchaseState => ({ estado: "ESPERANDO_QR", cliente: null, ticket: null, resultado: null, error: null });
const mensaje = (e: unknown) => e instanceof ApiError ? e.message : "No fue posible completar la consulta.";
const incierto = "No fue posible confirmar el resultado. Verifica la compra en el servidor antes de intentar otro registro.";

export function useEmployeePurchase(options: PurchaseOptions) {
  const [state, setState] = useState<PurchaseState>(inicial);
  const current = useRef(state);
  const config = useRef(options);
  const qr = useRef<string | null>(null);
  const generation = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const writing = useRef(false);
  const blockedSession = useRef<AuthOperationalSession | null>(null);
  const mounted = useRef(false);
  const publish = (next: PurchaseState) => { current.current = next; if (mounted.current) setState(next); };
  const clear = () => { generation.current++; pending.current?.abort(); pending.current = null; qr.current = null; publish(inicial()); };
  useLayoutEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; pending.current?.abort(); }; }, []);
  useLayoutEffect(() => {
    const previous = config.current;
    config.current = options;
    if (previous.session !== options.session) { blockedSession.current = null; clear(); }
    else if (!options.session || options.session.expiresAt <= Date.now() || (!options.puedeOperar && !options.revalidandoTurno)) {
      if (current.current.estado !== "REGISTRANDO" && current.current.estado !== "RESULTADO_INCIERTO") clear();
    }
  }, [options.session, options.puedeOperar, options.revalidandoTurno, options.service]);
  const allowed = () => mounted.current && !!config.current.session && config.current.session.expiresAt > Date.now() && config.current.puedeOperar && blockedSession.current !== config.current.session && !writing.current;
  const same = (id: number, session: AuthOperationalSession) => mounted.current && generation.current === id && config.current.session === session && session.expiresAt > Date.now();
  const readable = (id: number, session: AuthOperationalSession) => same(id, session) && (config.current.puedeOperar || config.current.revalidandoTurno);
  const service = () => config.current.service ?? employeePurchaseApi;
  const lockOnAuth = (e: unknown, session: AuthOperationalSession) => { if (e instanceof ApiError && [401,403].includes(e.status)) blockedSession.current = session; };
  async function identificarCliente(codigoQr: string) {
    if (!allowed() || pending.current || current.current.estado === "RESULTADO_INCIERTO") return;
    const session = config.current.session!;
    clear();
    const id = generation.current;
    const controller = new AbortController(); pending.current = controller;
    publish({ ...inicial(), estado: "IDENTIFICANDO" });
    try {
      const cliente = await service().identificarCliente(session.accessToken, { codigoQr }, controller.signal);
      if (readable(id, session)) { qr.current = codigoQr; publish({ ...inicial(), estado: "CLIENTE_IDENTIFICADO", cliente }); }
    } catch (e) { if (readable(id, session)) { lockOnAuth(e, session); publish({ ...inicial(), error: mensaje(e) }); } }
    finally { if (pending.current === controller) pending.current = null; }
  }
  async function validarTicket(numeroTicket: string) {
    const { cliente, estado } = current.current;
    if (!allowed() || pending.current || !cliente || !qr.current || !["CLIENTE_IDENTIFICADO", "TICKET_VALIDADO"].includes(estado)) return;
    const session = config.current.session!;
    const id = ++generation.current;
    const controller = new AbortController(); pending.current = controller;
    publish({ ...inicial(), cliente, estado: "VALIDANDO_TICKET" });
    try {
      const ticket = await service().validarTicket(session.accessToken, { codigoQr: qr.current, numeroTicket }, controller.signal);
      if (readable(id, session)) {
        if (ticket.clienteId !== cliente.clienteId || ticket.sucursalId !== session.sucursalId || ticket.numeroTicket !== numeroTicket.trim()) throw new Error("Ticket inconsistente");
        publish({ ...inicial(), cliente, ticket, estado: "TICKET_VALIDADO" });
      }
    } catch (e) { if (readable(id, session)) { lockOnAuth(e, session); publish({ ...inicial(), cliente, estado: "CLIENTE_IDENTIFICADO", error: mensaje(e) }); } }
    finally { if (pending.current === controller) pending.current = null; }
  }
  function invalidarTicket() {
    if (writing.current || current.current.estado === "RESULTADO_INCIERTO") return;
    const { cliente, estado } = current.current;
    if (!cliente || !["CLIENTE_IDENTIFICADO", "VALIDANDO_TICKET", "TICKET_VALIDADO"].includes(estado)) return;
    generation.current++; pending.current?.abort(); pending.current = null;
    publish({ ...inicial(), cliente, estado: "CLIENTE_IDENTIFICADO" });
  }
  async function registrarCompra() {
    const { cliente, ticket, estado } = current.current;
    if (!allowed() || pending.current || estado !== "TICKET_VALIDADO" || !cliente || !ticket || !qr.current) return;
    const session = config.current.session!;
    const id = ++generation.current;
    writing.current = true;
    publish({ ...current.current, estado: "REGISTRANDO", error: null });
    try {
      const resultado = await service().registrarCompra(session.accessToken, { codigoQr: qr.current, numeroOrden: ticket.numeroTicket });
      if (same(id, session)) {
        if (resultado.clienteId !== cliente.clienteId || resultado.sucursalId !== session.sucursalId || resultado.numeroOrden !== ticket.numeroTicket) throw new Error("Compra inconsistente");
        publish({ ...current.current, estado: "REGISTRADA", resultado });
      }
    } catch (e) {
      if (same(id, session)) {
        lockOnAuth(e, session);
        const rechazo = e instanceof ApiError && [400,401,403,404,409,422].includes(e.status);
        publish(rechazo ? { ...inicial(), cliente, estado: "CLIENTE_IDENTIFICADO", error: mensaje(e) } : { ...current.current, estado: "RESULTADO_INCIERTO", error: incierto });
      }
    } finally { writing.current = false; if (mounted.current) { if (config.current.session === session && current.current.estado === "REGISTRANDO") publish({ ...current.current, estado: "RESULTADO_INCIERTO", error: incierto }); else publish({ ...current.current }); } }
  }
  function reiniciarCompra() { if (!writing.current && current.current.estado !== "RESULTADO_INCIERTO") clear(); }
  return { ...state, codigoQr: qr.current, identificarCliente, validarTicket, invalidarTicket, registrarCompra, reiniciarCompra, puedeOperar: !!options.session && options.session.expiresAt > Date.now() && options.puedeOperar && blockedSession.current !== options.session && !writing.current };
}
