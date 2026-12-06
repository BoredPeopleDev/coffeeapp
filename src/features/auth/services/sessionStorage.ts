import * as SecureStore from "expo-secure-store";
import { AuthResponse, AuthSession } from "../types/auth.types";

const SESSION_KEY = "cofilovers_auth_session";

export const sessionStorage = {
  async save(data: AuthResponse): Promise<AuthSession> {
    if (
      typeof data.accessToken !== "string" ||
      !data.accessToken.trim() ||
      data.tokenType !== "Bearer" ||
      !Number.isFinite(data.expiresIn) ||
      data.expiresIn <= 0
    ) {
      throw new Error("La respuesta de autenticación no es válida.");
    }

    const session: AuthSession = {
      ...data,
      expiresAt: Date.now() + data.expiresIn * 1000,
    };

    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));

    return session;
  },

  async get(): Promise<AuthSession | null> {
    const storedSession = await SecureStore.getItemAsync(SESSION_KEY);

    if (!storedSession) {
      return null;
    }

    let session: AuthSession;

    try {
      session = JSON.parse(storedSession) as AuthSession;
    } catch {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }

    if (
      !session ||
      typeof session.accessToken !== "string" ||
      !session.accessToken.trim() ||
      session.tokenType !== "Bearer" ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now() ||
      !["ADMIN", "GERENTE", "EMPLEADO", "CLIENTE"].includes(session.rol)
    ) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }

    return session;
  },

  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};
