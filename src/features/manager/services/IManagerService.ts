import type {
  CerrarTurnoResponse,
  EmpleadoSucursalResponse,
  SucursalGerenteResponse,
  TurnoActivoResponse,
} from "../types/manager.types";

import type { AbrirTurnoResponse } from "../../auth/types/auth.types";

// Solicitud de apertura de turno.
export interface AbrirTurnoRequest {
  empleadoId: number;
  sucursalId: number;
  nip: string;
}

export interface IManagerService {
  // Consultar sucursales del gerente.
  obtenerSucursales(accessToken: string): Promise<SucursalGerenteResponse[]>;

  // Consultar turnos activos.
  obtenerTurnosActivos(accessToken: string): Promise<TurnoActivoResponse[]>;

  // Consultar empleados por sucursal.
  obtenerEmpleadosPorSucursal(
    accessToken: string,
    sucursalId: number,
  ): Promise<EmpleadoSucursalResponse[]>;

  // Abrir un turno operativo.
  abrirTurno(
    accessToken: string,
    payload: AbrirTurnoRequest,
  ): Promise<AbrirTurnoResponse>;

  // Cerrar un turno operativo.
  cerrarTurno(
    accessToken: string,
    turnoId: number,
  ): Promise<CerrarTurnoResponse>;
}
