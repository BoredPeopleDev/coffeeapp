import { ApiError, httpClient } from "../../../shared/api/httpClient";
import type { IEmployeePurchaseService } from "../services/IEmployeePurchaseService";
import type { IdentificarClienteResponse, ProductoTicketResponse, ValidarTicketResponse, RegistrarCompraResponse } from "../types/employeePurchase.types";

const base = "/empleados/compras";
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const entero = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const positivo = (v: unknown): v is number => entero(v) && v > 0;
const importe = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

function validarEntrada(token: string, qr: string): void {
  if (!texto(token)) throw new ApiError(0, "No hay un token operativo disponible.", "MISSING_OPERATIONAL_TOKEN");
  if (!uuid(qr)) throw new ApiError(0, "El código QR no es válido.", "INVALID_CUSTOMER_QR");
}
function ticket(v: string): string {
  if (!texto(v) || v.trim().length > 100) throw new ApiError(0, "El número de ticket no es válido.", "INVALID_TICKET_NUMBER");
  return v.trim();
}
function tarjeta(v: Record<string, unknown>): boolean {
  return entero(v.sellosActuales) && positivo(v.sellosMeta) && v.sellosActuales <= v.sellosMeta &&
    entero(v.puntosAcumulados) && typeof v.tarjetaCompletada === "boolean" &&
    v.tarjetaCompletada === (v.sellosActuales === v.sellosMeta);
}
function cliente(v: unknown): v is IdentificarClienteResponse {
  return objeto(v) && uuid(v.clienteId) && texto(v.nombre) && tarjeta(v);
}
function producto(v: unknown): v is ProductoTicketResponse {
  return objeto(v) && positivo(v.productoId) && texto(v.nombre) && positivo(v.cantidad) && v.cantidad <= 100 &&
    importe(v.precioUnitario) && entero(v.puntosUnitarios) && importe(v.subtotal) && entero(v.puntos);
}
function detalle(v: unknown): v is ValidarTicketResponse {
  return objeto(v) && positivo(v.ticketId) && texto(v.numeroTicket) && uuid(v.clienteId) && positivo(v.sucursalId) &&
    Array.isArray(v.productos) && v.productos.length > 0 && v.productos.length <= 50 && v.productos.every(producto) &&
    positivo(v.cantidadProductos) && importe(v.totalCompra) && entero(v.puntosOtorgados);
}
function compra(v: unknown): v is RegistrarCompraResponse {
  return objeto(v) && positivo(v.compraId) && uuid(v.clienteId) && positivo(v.sucursalId) && texto(v.numeroOrden) &&
    importe(v.totalCompra) && entero(v.puntosOtorgados) && typeof v.selloOtorgado === "boolean" && tarjeta(v) && texto(v.motivoSello);
}

export const employeePurchaseApi: IEmployeePurchaseService = {
  async identificarCliente(accessToken, request, signal) {
    validarEntrada(accessToken, request.codigoQr);
    const data = await httpClient<unknown>(`${base}/identificar-cliente`, {
      method: "POST", accessToken, signal, body: JSON.stringify({ codigoQr: request.codigoQr }),
    });
    if (!cliente(data)) throw new ApiError(200, "La respuesta del cliente no es válida.", "INVALID_CUSTOMER_RESPONSE");
    return data;
  },
  async validarTicket(accessToken, request, signal) {
    validarEntrada(accessToken, request.codigoQr);
    const numeroTicket = ticket(request.numeroTicket);
    const data = await httpClient<unknown>(`${base}/validar-ticket`, {
      method: "POST", accessToken, signal, body: JSON.stringify({ codigoQr: request.codigoQr, numeroTicket }),
    });
    if (!detalle(data) || data.numeroTicket !== numeroTicket) throw new ApiError(200, "La respuesta del ticket no es válida.", "INVALID_TICKET_RESPONSE");
    return data;
  },
  async registrarCompra(accessToken, request) {
    validarEntrada(accessToken, request.codigoQr);
    const numeroOrden = ticket(request.numeroOrden);
    const data = await httpClient<unknown>(base, {
      method: "POST", accessToken, body: JSON.stringify({ codigoQr: request.codigoQr, numeroOrden }),
    });
    if (!compra(data) || data.numeroOrden !== numeroOrden) throw new ApiError(201, "No fue posible verificar el resultado de la compra. No repitas el registro.", "INVALID_PURCHASE_RESPONSE");
    return data;
  },
};
