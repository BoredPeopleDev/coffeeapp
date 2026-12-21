export interface EmpleadoSupervisorResponse {
  empleadoId: number;
  nombre: string;
  sucursalId: number;
  nipConfigurado: boolean;
  turnoActivo: boolean;
}

export interface AbrirTurnoSupervisorRequest {
  empleadoId: number;
  nip: string;
}
