import { ENV } from "../../../config/env";
import { IAuthService } from "../services/IAuthService";
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from "../types/auth.types";

const parseErrorMessage = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  try {
    const data = await response.json();
    return data?.error || data?.mensaje || fallback;
  } catch {
    return fallback;
  }
};

export const authApi: IAuthService = {
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await fetch(`${ENV.API_URL}/clientes/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const message = await parseErrorMessage(
        response,
        "Correo o contraseña incorrectos",
      );
      throw new Error(message);
    }

    return response.json();
  },

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await fetch(`${ENV.API_URL}/clientes/registro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const message = await parseErrorMessage(
        response,
        "No se pudo completar el registro",
      );
      throw new Error(message);
    }

    return response.json();
  },
};
