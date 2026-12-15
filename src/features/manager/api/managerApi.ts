import { httpClient } from "../../../shared/api/httpClient";

import type {
  AbrirTurnoRequest,
  IManagerService,
} from "../services/IManagerService";

import type {
  CerrarTurnoResponse,
  EmpleadoSucursalResponse,
  SucursalGerenteResponse,
  TurnoActivoResponse,
} from "../types/manager.types";

import type { AbrirTurnoResponse } from "../../auth/types/auth.types";

export const managerApi: IManagerService = {
  // Consultar sucursales del gerente.
  async obtenerSucursales(
    accessToken: string,
  ): Promise<SucursalGerenteResponse[]> {
    return httpClient<SucursalGerenteResponse[]>("/gerentes/sucursales", {
      method: "GET",
      accessToken,
    });
  },

  // Consultar turnos activos.
  async obtenerTurnosActivos(
    accessToken: string,
  ): Promise<TurnoActivoResponse[]> {
    return httpClient<TurnoActivoResponse[]>("/gerentes/turnos/activos", {
      method: "GET",
      accessToken,
    });
  },

  // Consultar empleados por sucursal.
  async obtenerEmpleadosPorSucursal(
    accessToken: string,
    sucursalId: number,
  ): Promise<EmpleadoSucursalResponse[]> {
    return httpClient<EmpleadoSucursalResponse[]>(
      `/gerentes/sucursales/${sucursalId}/empleados`,
      {
        method: "GET",
        accessToken,
      },
    );
  },

  // Abrir un turno operativo.
  async abrirTurno(
    accessToken: string,
    payload: AbrirTurnoRequest,
  ): Promise<AbrirTurnoResponse> {
    // Validar los identificadores recibidos.
    if (!Number.isSafeInteger(payload.empleadoId) || payload.empleadoId <= 0) {
      throw new Error("El empleado seleccionado no es válido.");
    }

    if (!Number.isSafeInteger(payload.sucursalId) || payload.sucursalId <= 0) {
      throw new Error("La sucursal seleccionada no es válida.");
    }

    // Validar únicamente el formato del NIP.
    if (typeof payload.nip !== "string" || !/^[0-9]{4}$/.test(payload.nip)) {
      throw new Error("El NIP debe contener exactamente cuatro dígitos.");
    }

    return httpClient<AbrirTurnoResponse>("/gerentes/turnos/abrir", {
      method: "POST",
      accessToken,
      body: JSON.stringify({
        empleadoId: payload.empleadoId,
        sucursalId: payload.sucursalId,
        nip: payload.nip,
      }),
    });
  },

  // Cerrar un turno operativo.
  async cerrarTurno(
    accessToken: string,
    turnoId: number,
  ): Promise<CerrarTurnoResponse> {
    return httpClient<CerrarTurnoResponse>(
      `/gerentes/turnos/${turnoId}/cerrar`,
      {
        method: "POST",
        accessToken,
      },
    );
  },
};
