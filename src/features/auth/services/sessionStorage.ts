import * as SecureStore from "expo-secure-store";

import type {
  AuthNormalSession,
  AuthOperationalSession,
  AuthSession,
  AuthSessionResponse,
} from "../types/auth.types";

const SESSION_KEY = "cofilovers_auth_session";

const VALID_ROLES = ["ADMIN", "GERENTE", "SUPERVISOR", "EMPLEADO", "CLIENTE"];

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
  const aperturaGerente =
    isPositiveId(data.gerenteId) &&
    (data.supervisorId === undefined || data.supervisorId === null);

  const aperturaSupervisor =
    isPositiveId(data.supervisorId) &&
    (data.gerenteId === undefined || data.gerenteId === null);

  return (
    data.tipoSesion === "OPERATIVA" &&
    data.rol === "EMPLEADO" &&
    isPositiveId(data.turnoId) &&
    isPositiveId(data.empleadoId) &&
    isPositiveId(data.sucursalId) &&
    (aperturaGerente || aperturaSupervisor) &&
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
    "supervisorId",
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
      gerenteId: isPositiveId(data.gerenteId) ? data.gerenteId : null,

      supervisorId: isPositiveId(data.supervisorId) ? data.supervisorId : null,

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

function buildReservedSupervisor(data: unknown): AuthNormalSession | null {
  if (!isRecord(data) || typeof data.expiresAt !== "number") {
    return null;
  }

  try {
    const session = buildSession(data, data.expiresAt);

    if (session.tipoSesion === "NORMAL" && session.rol === "SUPERVISOR") {
      return session;
    }
  } catch {
    return null;
  }

  return null;
}

export const sessionStorage = {
  // Guardar una sesión tradicional u operativa.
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

  // Guardar el empleado y conservar al supervisor.
  async saveSupervisorOperationalSession(
    data: AuthSessionResponse,
    supervisor: AuthNormalSession,
  ): Promise<AuthOperationalSession> {
    const reservedSupervisor = buildReservedSupervisor(supervisor);

    if (!reservedSupervisor) {
      throw new Error("La sesión del supervisor ya no es válida.");
    }

    const session = buildSession(data, Date.now() + data.expiresIn * 1000);

    if (
      session.tipoSesion !== "OPERATIVA" ||
      !isPositiveId(session.supervisorId) ||
      session.gerenteId !== null ||
      session.accessToken === reservedSupervisor.accessToken
    ) {
      throw new Error("La sesión operativa del supervisor no es válida.");
    }

    await SecureStore.setItemAsync(
      SESSION_KEY,
      JSON.stringify({
        activeSession: session,
        reservedSupervisorSession: reservedSupervisor,
      }),
    );

    return session;
  },

  // Recuperar la sesión activa.
  async get(): Promise<AuthSession | null> {
    const storedSession = await SecureStore.getItemAsync(SESSION_KEY);

    if (!storedSession) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(storedSession);

      if (!isRecord(parsed)) {
        throw new Error("La sesión almacenada no es válida.");
      }

      // Compatibilidad con el almacenamiento anterior.
      const activeSession =
        "activeSession" in parsed ? parsed.activeSession : parsed;

      if (
        !isRecord(activeSession) ||
        typeof activeSession.expiresAt !== "number"
      ) {
        throw new Error("La sesión almacenada no es válida.");
      }

      return buildSession(activeSession, activeSession.expiresAt);
    } catch {
      await SecureStore.deleteItemAsync(SESSION_KEY);

      return null;
    }
  },

  // Recuperar al supervisor después del cierre confirmado.
  async restoreSupervisorSession(
    expectedSession: AuthOperationalSession,
  ): Promise<AuthNormalSession | null> {
    const storedSession = await SecureStore.getItemAsync(SESSION_KEY);

    if (!storedSession) {
      return null;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(storedSession);
    } catch {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }

    if (!isRecord(parsed) || !isRecord(parsed.activeSession)) {
      return null;
    }

    if (
      parsed.activeSession.accessToken !== expectedSession.accessToken ||
      parsed.activeSession.turnoId !== expectedSession.turnoId
    ) {
      throw new Error("La sesión operativa cambió.");
    }

    const supervisor = buildReservedSupervisor(
      parsed.reservedSupervisorSession,
    );

    if (!supervisor) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }

    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(supervisor));

    return supervisor;
  },

  // Eliminar todas las sesiones almacenadas.
  async clear(): Promise<void> {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};
