export interface IdentificarClienteRequest { codigoQr: string; }
export interface IdentificarClienteResponse {
  clienteId: string;
  nombre: string;
  sellosActuales: number;
  sellosMeta: number;
  puntosAcumulados: number;
  tarjetaCompletada: boolean;
}
export interface ValidarTicketRequest extends IdentificarClienteRequest { numeroTicket: string; }
export interface ProductoTicketResponse {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  puntosUnitarios: number;
  subtotal: number;
  puntos: number;
}
export interface ValidarTicketResponse {
  ticketId: number;
  numeroTicket: string;
  clienteId: string;
  sucursalId: number;
  productos: ProductoTicketResponse[];
  cantidadProductos: number;
  totalCompra: number;
  puntosOtorgados: number;
}
export interface RegistrarCompraRequest extends IdentificarClienteRequest { numeroOrden: string; }
export interface RegistrarCompraResponse {
  compraId: number;
  clienteId: string;
  sucursalId: number;
  numeroOrden: string;
  totalCompra: number;
  puntosOtorgados: number;
  puntosAcumulados: number;
  selloOtorgado: boolean;
  sellosActuales: number;
  sellosMeta: number;
  tarjetaCompletada: boolean;
  motivoSello: string;
}
