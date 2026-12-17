import type { TurnoActualResponse } from "../types/employee.types";

/**
 * Contrato de servicios del módulo operativo del empleado.
 */
export interface IEmployeeService {
  /**
   * Consulta el turno operativo asociado al JWT del empleado.
   *
   * Permite cancelar la solicitud mediante AbortSignal.
   */
  obtenerTurnoActual(
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<TurnoActualResponse>;
}
