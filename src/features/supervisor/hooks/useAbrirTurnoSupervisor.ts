import { useRef, useState } from "react";

import { useAuth } from "../../auth/hooks/useAuth";

import { ApiError } from "../../../shared/api/httpClient";

import { supervisorApi } from "../api/supervisorApi";

import type { ISupervisorService } from "../services/ISupervisorService";

import type { EmpleadoSupervisorResponse } from "../types/supervisor.types";

function esIdValido(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function obtenerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "INVALID_PIN":
        return "El NIP ingresado es incorrecto.";

      case "PIN_BLOCKED":
        return "El NIP está bloqueado temporalmente.";

      case "PIN_NOT_CONFIGURED":
        return "El empleado no tiene un NIP configurado.";

      case "ACTIVE_SHIFT_EXISTS":
        return "El empleado ya tiene un turno activo.";

      case "EMPLOYEE_NOT_AVAILABLE":
        return "El empleado no está disponible.";

      case "SUPERVISOR_ACCESS_DENIED":
        return "No tienes acceso a esta sucursal.";
    }

    if (error.status === 401) {
      return "Tu sesión ha expirado.";
    }

    return error.message;
  }

  return error instanceof Error
    ? error.message
    : "No fue posible iniciar el turno.";
}

export function useAbrirTurnoSupervisor(
  service: ISupervisorService = supervisorApi,
) {
  const { user, isSupervisor, replaceWithSupervisorOperationalSession } =
    useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operationRef = useRef(false);

  const limpiarError = () => {
    setError(null);
  };

  const abrirTurno = async (
    empleado: EmpleadoSupervisorResponse,
    nip: string,
  ): Promise<boolean> => {
    if (operationRef.current) {
      return false;
    }

    if (
      !isSupervisor ||
      !user ||
      user.tipoSesion !== "NORMAL" ||
      user.expiresAt <= Date.now()
    ) {
      setError("No existe una sesión de supervisor válida.");
      return false;
    }

    if (!empleado.nipConfigurado || empleado.turnoActivo) {
      setError("El empleado no está disponible.");
      return false;
    }

    if (!/^[0-9]{4}$/.test(nip)) {
      setError("El NIP debe contener cuatro dígitos.");
      return false;
    }

    const accessToken = user.accessToken;

    operationRef.current = true;

    setLoading(true);
    setError(null);

    let turnoAbierto = false;

    try {
      const response = await service.abrirTurno(accessToken, {
        empleadoId: empleado.empleadoId,
        nip,
      });

      turnoAbierto = true;

      if (
        !response ||
        response.rol !== "EMPLEADO" ||
        response.tipoSesion !== "OPERATIVA" ||
        response.empleadoId !== empleado.empleadoId ||
        response.sucursalId !== empleado.sucursalId ||
        !esIdValido(response.turnoId) ||
        !esIdValido(response.supervisorId) ||
        typeof response.accessToken !== "string" ||
        !response.accessToken.trim() ||
        response.accessToken === accessToken
      ) {
        throw new Error("La sesión operativa recibida no es válida.");
      }

      await replaceWithSupervisorOperationalSession(response, accessToken);

      return true;
    } catch (err) {
      if (turnoAbierto) {
        setError(
          "El servidor abrió el turno, pero no fue posible " +
            "activar la sesión operativa. Actualiza la lista " +
            "y solicita apoyo al gerente.",
        );
      } else if (
        err instanceof ApiError &&
        (err.status === 0 || err.status >= 500)
      ) {
        setError(
          "No fue posible confirmar la apertura del turno. " +
            "Actualiza la lista antes de intentarlo nuevamente.",
        );
      } else {
        setError(obtenerMensajeError(err));
      }

      return false;
    } finally {
      operationRef.current = false;
      setLoading(false);
    }
  };

  return {
    abrirTurno,
    loading,
    error,
    limpiarError,
  };
}
