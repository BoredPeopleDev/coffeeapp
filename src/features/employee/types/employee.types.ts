/**
 * Estado de un turno operativo válido.
 */
export type EstadoTurnoOperativo = "ACTIVO";

/**
 * Respuesta del endpoint:
 * GET /empleados/turnos/actual
 *
 * Equivalente al DTO TurnoActivoResponse del backend.
 */
export interface TurnoActualResponse {
  turnoId: number;
  empleadoId: number;
  nombreEmpleado: string;
  sucursalId: number;
  nombreSucursal: string;
  gerenteId: number;
  fechaInicio: string;
  estado: EstadoTurnoOperativo;
}
