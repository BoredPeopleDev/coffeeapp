import * as SecureStore from "expo-secure-store";

import type {
  AuthNormalSession,
  AuthOperationalSession,
  AuthSession,
  AuthSessionResponse,
} from "../types/auth.types";

const SESSION_KEY = "cofilovers_auth_session";

const VALID_ROLES = ["ADMIN", "GERENTE", "EMPLEADO", "CLIENTE"];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Verificar que el valor sea un objeto.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Verificar identificadores numéricos.
function isPositiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

// Verificar cadenas no vacías.
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Validar los campos comunes de autenticación.
function hasValidAuthData(data: Record<string, unknown>): boolean {
  return (
    typeof data.id === "string" &&
    UUID_REGEX.test(data.id) &&
    typeof data.mensaje === "string" &&
    typeof data.nombre === "string" &&
    typeof data.correo === "string" &&
    typeof data.rol === "string" &&
    VALID_ROLES.includes(data.rol) &&
    isNonEmptyString(data.accessToken) &&
    data.tokenType === "Bearer" &&
    typeof data.expiresIn === "number" &&
    Number.isFinite(data.expiresIn) &&
    data.expiresIn > 0
  );
}

// Validar los campos exclusivos de una sesión operativa.
function hasValidOperationalData(data: Record<string, unknown>): boolean {
  return (
    data.tipoSesion === "OPERATIVA" &&
    data.rol === "EMPLEADO" &&
    isPositiveId(data.turnoId) &&
    isPositiveId(data.empleadoId) &&
    isPositiveId(data.sucursalId) &&
    isPositiveId(data.gerenteId) &&
    typeof data.fechaInicio === "string" &&
    Number.isFinite(Date.parse(data.fechaInicio))
  );
}

// Detectar campos operativos en una sesión tradicional.
function hasOperationalFields(data: Record<string, unknown>): boolean {
  return [
    "turnoId",
    "empleadoId",
    "sucursalId",
    "gerenteId",
    "fechaInicio",
  ].some((field) => field in data);
}

// Construir una sesión con campos explícitamente permitidos.
function buildSession(data: unknown, expiresAt: number): AuthSession {
  if (
    !isRecord(data) ||
    !hasValidAuthData(data) ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now()
  ) {
    throw new Error("La respuesta de autenticación no es válida.");
  }

  const commonData = {
    id: data.id as string,
    mensaje: data.mensaje as string,
    nombre: data.nombre as string,
    correo: data.correo as string,
    accessToken: data.accessToken as string,
    tokenType: "Bearer",
    expiresIn: data.expiresIn as number,
    expiresAt,
  };

  // Construir sesión operativa.
  if (data.tipoSesion === "OPERATIVA") {
    if (!hasValidOperationalData(data)) {
      throw new Error("La sesión operativa no contiene datos válidos.");
    }

    const session: AuthOperationalSession = {
      ...commonData,

      rol: "EMPLEADO",
      tipoSesion: "OPERATIVA",

      turnoId: data.turnoId as number,
      empleadoId: data.empleadoId as number,
      sucursalId: data.sucursalId as number,
      gerenteId: data.gerenteId as number,

      fechaInicio: data.fechaInicio as string,
    };

    return session;
  }

  // Admitir sesiones tradicionales y sesiones antiguas
  // que todavía no contienen tipoSesion.
  if (
    (data.tipoSesion === undefined || data.tipoSesion === "NORMAL") &&
    !hasOperationalFields(data)
  ) {
    const session: AuthNormalSession = {
      ...commonData,

      rol: data.rol as AuthNormalSession["rol"],
      tipoSesion: "NORMAL",
    };

    return session;
  }

  throw new Error("El tipo de sesión no es válido.");
}

export const sessionStorage = {
  // Guardar una nueva sesión.
  async save(data: AuthSessionResponse): Promise<AuthSession> {
    if (
      !isRecord(data) ||
      typeof data.expiresIn !== "number" ||
      !Number.isFinite(data.expiresIn) ||
      data.expiresIn <= 0
    ) {
      throw new Error("La duración de la sesión no es válida.");
    }

    const expiresAt = Date.now() + data.expiresIn * 1000;

    const session = buildSession(data, expiresAt);

    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));

    return session;
  },

  // Recuperar la sesión almacenada.
  async get(): Promise<AuthSession | null> {
    const storedSession = await SecureStore.getItemAsync(SESSION_KEY);

    if (!storedSession) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(storedSession);

      if (!isRecord(parsed) || typeof parsed.expiresAt !== "number") {
        throw new Error("La sesión almacenada no es válida.");
      }

      return buildSession(parsed, parsed.expiresAt);
    } catch {
      await SecureStore.deleteItemAsync(SESSION_KEY);

      return null;
    }
  },

  // Eliminar la sesión almacenada.
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};
