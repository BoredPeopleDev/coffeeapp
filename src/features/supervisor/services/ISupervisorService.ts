import type { AbrirTurnoSupervisorResponse } from "../../auth/types/auth.types";

import type {
    AbrirTurnoSupervisorRequest,
    EmpleadoSupervisorResponse,
} from "../types/supervisor.types";

export interface ISupervisorService {
  obtenerEmpleados(accessToken: string): Promise<EmpleadoSupervisorResponse[]>;

  abrirTurno(
    accessToken: string,
    payload: AbrirTurnoSupervisorRequest,
  ): Promise<AbrirTurnoSupervisorResponse>;
}
