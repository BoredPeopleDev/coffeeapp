import { ApiError, httpClient } from "../../../shared/api/httpClient";

import type { IEmployeeService } from "../services/IEmployeeService";
import type {
  CerrarTurnoNipRequest,
  CerrarTurnoNipResponse, TurnoActualResponse
} from "../types/employee.types";

function esIdValido(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function esTextoValido(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function esTurnoActual(value: unknown): value is TurnoActualResponse {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const turno = value as Record<string, unknown>;

  return (
    esIdValido(turno.turnoId) &&
    esIdValido(turno.empleadoId) &&
    esTextoValido(turno.nombreEmpleado) &&
    esIdValido(turno.sucursalId) &&
    esTextoValido(turno.nombreSucursal) &&
    (turno.gerenteId === null || esIdValido(turno.gerenteId)) &&
    esTextoValido(turno.fechaInicio) &&
    Number.isFinite(Date.parse(turno.fechaInicio)) &&
    turno.estado === "ACTIVO"
  );
}

export const employeeApi: IEmployeeService = {
  async obtenerTurnoActual(accessToken, signal): Promise<TurnoActualResponse> {
    if (!esTextoValido(accessToken)) {
      throw new ApiError(
        0,
        "No hay un token operativo disponible.",
        "MISSING_OPERATIONAL_TOKEN",
      );
    }

    const data = await httpClient<unknown>("/empleados/turnos/actual", {
      method: "GET",
      accessToken,
      signal,
    });

    if (!esTurnoActual(data)) {
      throw new ApiError(
        200,
        "La respuesta del turno actual no es válida.",
        "INVALID_SHIFT_RESPONSE",
      );
    }

    return data;
  },
};
// =====================================================
// Cerrar turno abierto por un supervisor
// =====================================================

export async function cerrarTurnoNip(
  accessToken: string,
  payload: CerrarTurnoNipRequest,
): Promise<CerrarTurnoNipResponse> {
  if (!esTextoValido(accessToken)) {
    throw new ApiError(
      0,
      "No hay un token operativo disponible.",
      "MISSING_OPERATIONAL_TOKEN",
    );
  }

  if (typeof payload.nip !== "string" || !/^[0-9]{4}$/.test(payload.nip)) {
    throw new Error("El NIP debe contener exactamente cuatro dígitos.");
  }

  return httpClient<CerrarTurnoNipResponse>("/empleados/turnos/cerrar-nip", {
    method: "POST",
    accessToken,
    body: JSON.stringify({
      nip: payload.nip,
    }),
  });
}
