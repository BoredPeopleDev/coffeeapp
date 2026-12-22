import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "../../auth/hooks/useAuth";
import { supervisorApi } from "../api/supervisorApi";

import type { ISupervisorService } from "../services/ISupervisorService";
import type { EmpleadoSupervisorResponse } from "../types/supervisor.types";

export function useSupervisor(service: ISupervisorService = supervisorApi) {
  const { user, isSupervisor } = useAuth();

  const accessToken = isSupervisor ? (user?.accessToken ?? null) : null;

  const [empleados, setEmpleados] = useState<EmpleadoSupervisorResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const obtenerEmpleados = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!accessToken) {
      setEmpleados([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await service.obtenerEmpleados(accessToken);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setEmpleados(response);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setEmpleados([]);

      setError(
        err instanceof Error
          ? err.message
          : "No fue posible consultar los empleados.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [accessToken, service]);

  useEffect(() => {
    setEmpleados([]);

    void obtenerEmpleados();

    return () => {
      requestIdRef.current++;
    };
  }, [obtenerEmpleados]);

  const empleadosDisponibles = empleados.filter(
    (empleado) => empleado.nipConfigurado && !empleado.turnoActivo,
  );

  const empleadosConTurnoActivo = empleados.filter(
    (empleado) => empleado.turnoActivo,
  );

  return {
    empleados,
    loading,
    error,

    totalEmpleados: empleados.length,
    totalDisponibles: empleadosDisponibles.length,
    totalTurnosActivos: empleadosConTurnoActivo.length,

    obtenerEmpleados,
  };
}
