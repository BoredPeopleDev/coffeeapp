import { httpClient } from "../../../shared/api/httpClient";
import { IProfileService } from "../services/IProfileService";
import { ClienteMeResponse } from "../types/profile.types";

export const profileApi: IProfileService = {
  async obtenerMiPerfil(accessToken: string): Promise<ClienteMeResponse> {
    return httpClient<ClienteMeResponse>("/clientes/me", {
      method: "GET",
      accessToken,
    });
  },
};
