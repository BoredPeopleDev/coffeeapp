import { httpClient, ApiError } from "../../../shared/api/httpClient";
import type { RecompensaEmpleado, CanjeConfirmado } from "../types/employeeRedemption.types";
const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const positive = (v: unknown): v is number => integer(v) && v > 0;
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const reward = (v: unknown): v is RecompensaEmpleado => object(v) && typeof v.clienteId === "string" && (v.tarjetaId === null || positive(v.tarjetaId)) && positive(v.recompensaId) && positive(v.productoId) && typeof v.nombre === "string" && positive(v.costoPuntos) && integer(v.puntosDisponibles) && integer(v.sellosActuales) && v.sellosMeta === 8 && typeof v.disponibleParaCanje === "boolean" && typeof v.motivo === "string";
const confirmed = (v: unknown): v is CanjeConfirmado => object(v) && v.exito === true && v.codigo === "OK" && positive(v.canjeId) && typeof v.clienteId === "string" && positive(v.recompensaId) && typeof v.nombreRecompensa === "string" && positive(v.sucursalId) && positive(v.puntosDescontados) && integer(v.puntosAcumulados) && v.sellosActuales === 0 && v.sellosMeta === 8 && v.estado === "CONFIRMADO";
export const employeeRedemptionApi = {
  async recompensas(accessToken: string, codigoQr: string, signal?: AbortSignal) {
    const data = await httpClient<unknown>("/empleados/canjes/recompensas", { method: "POST", accessToken, body: JSON.stringify({codigoQr}), signal });
    if (!Array.isArray(data) || !data.every(reward)) throw new ApiError(200, "Catálogo inválido.");
    return data as RecompensaEmpleado[];
  },
  async confirmar(accessToken: string, body: {codigoQr: string; tarjetaId: number; recompensaId: number; nip: string}) {
    const data = await httpClient<unknown>("/empleados/canjes/confirmar-nip", {method: "POST", accessToken, body: JSON.stringify(body)});
    if (!confirmed(data)) throw new ApiError(200, "Respuesta de canje inválida.");
    return data;
  }
};
