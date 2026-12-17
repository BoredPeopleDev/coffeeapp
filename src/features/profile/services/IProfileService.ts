import { ClienteMeResponse } from "../types/profile.types";

export interface IProfileService {
  obtenerMiPerfil(accessToken: string): Promise<ClienteMeResponse>;
}
