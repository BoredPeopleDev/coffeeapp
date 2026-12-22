export type EstadoTurnoOperativo = "ACTIVO";

// GET /empleados/turnos/actual
export interface TurnoActualResponse {
  turnoId: number;
  empleadoId: number;
  nombreEmpleado: string;
  sucursalId: number;
  nombreSucursal: string;
  gerenteId: number | null;
  fechaInicio: string;
  estado: EstadoTurnoOperativo;
}

// POST /empleados/turnos/cerrar-nip
export interface CerrarTurnoNipRequest {
  nip: string;
}

// Respuesta del cierre mediante NIP.
export interface CerrarTurnoNipResponse {
  exito: boolean;
  codigo: string;
  mensaje: string;
  turnoId: number;
  empleadoId: number;
  sucursalId: number;
  fechaInicio: string;
  fechaFin: string;
  estado: "FINALIZADO";
  intentosRestantes: number | null;
  bloqueadoHasta: string | null;
}
