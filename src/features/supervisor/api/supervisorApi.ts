import { httpClient } from "../../../shared/api/httpClient";

import type { AbrirTurnoSupervisorResponse } from "../../auth/types/auth.types";

import type { ISupervisorService } from "../services/ISupervisorService";

import type {
    AbrirTurnoSupervisorRequest,
    EmpleadoSupervisorResponse,
} from "../types/supervisor.types";

// =====================================================
// Validaciones de la capa API
// =====================================================

function esIdValido(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function esEmpleadoValido(value: unknown): value is EmpleadoSupervisorResponse {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const empleado = value as Record<string, unknown>;

  return (
    esIdValido(empleado.empleadoId) &&
    esIdValido(empleado.sucursalId) &&
    typeof empleado.nombre === "string" &&
    empleado.nombre.trim().length > 0 &&
    typeof empleado.nipConfigurado === "boolean" &&
    typeof empleado.turnoActivo === "boolean"
  );
}

// =====================================================
// Servicio del supervisor
// =====================================================

export const supervisorApi: ISupervisorService = {
  // Consultar empleados de la sucursal asignada.
  async obtenerEmpleados(
    accessToken: string,
  ): Promise<EmpleadoSupervisorResponse[]> {
    if (!accessToken.trim()) {
      throw new Error("No existe una sesión válida.");
    }

    const response = await httpClient<unknown>("/supervisores/empleados", {
      method: "GET",
      accessToken,
    });

    if (!Array.isArray(response) || !response.every(esEmpleadoValido)) {
      throw new Error("La respuesta de empleados del servidor no es válida.");
    }

    return response;
  },

  // Abrir un turno mediante el NIP del empleado.
  async abrirTurno(
    accessToken: string,
    payload: AbrirTurnoSupervisorRequest,
  ): Promise<AbrirTurnoSupervisorResponse> {
    if (!accessToken.trim()) {
      throw new Error("No existe una sesión válida.");
    }

    if (!esIdValido(payload.empleadoId)) {
      throw new Error("El empleado seleccionado no es válido.");
    }

    if (typeof payload.nip !== "string" || !/^[0-9]{4}$/.test(payload.nip)) {
      throw new Error("El NIP debe contener exactamente cuatro dígitos.");
    }

    return httpClient<AbrirTurnoSupervisorResponse>(
      "/supervisores/turnos/abrir",
      {
        method: "POST",
        accessToken,
        body: JSON.stringify({
          empleadoId: payload.empleadoId,
          nip: payload.nip,
        }),
      },
    );
  },
};
