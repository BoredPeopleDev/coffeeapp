// Respuesta de consulta de sucursales del gerente.
export interface SucursalGerenteResponse {
  sucursalId: number;
  nombre: string;
  ubicacion: string;
  esMatriz: boolean;
  zonaHoraria: string;
}

// Respuesta de consulta de turnos activos.
export interface TurnoActivoResponse {
  turnoId: number;
  empleadoId: number;
  nombreEmpleado: string;
  sucursalId: number;
  nombreSucursal: string;
  gerenteId: number | null;
  fechaInicio: string;
  estado: "ACTIVO";
}

// Respuesta de consulta de empleados por sucursal.
export interface EmpleadoSucursalResponse {
  empleadoId: number;
  nombre: string | null;
  sucursalId: number;
  nipConfigurado: boolean;
  turnoActivo: boolean;
}

// Respuesta de cierre de turno operativo.
export interface CerrarTurnoResponse {
  exito: boolean;
  codigo: string;
  mensaje: string;
  turnoId: number;
  empleadoId: number;
  sucursalId: number;
  fechaInicio: string;
  fechaFin: string;
  estado: "FINALIZADO";
}
