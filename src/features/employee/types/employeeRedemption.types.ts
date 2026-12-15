export interface RecompensaEmpleado {
  clienteId: string; tarjetaId: number | null; recompensaId: number; productoId: number;
  nombre: string; costoPuntos: number; puntosDisponibles: number; sellosActuales: number;
  sellosMeta: number; disponibleParaCanje: boolean; motivo: string;
}
export interface CanjeConfirmado {
  exito: true; codigo: "OK"; canjeId: number; clienteId: string; recompensaId: number;
  nombreRecompensa: string; sucursalId: number; puntosDescontados: number;
  puntosAcumulados: number; sellosActuales: number; sellosMeta: number; estado: "CONFIRMADO";
}
