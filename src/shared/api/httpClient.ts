import { ENV } from "../../config/env";

// =====================================================
// Error normalizado de la capa HTTP
// =====================================================

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// =====================================================
// Opciones de solicitud
// =====================================================

interface HttpRequestOptions extends RequestInit {
  accessToken?: string;
}

// =====================================================
// Utilidades para respuestas desconocidas
// =====================================================

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function obtenerTexto(data: unknown, ...keys: string[]): string | undefined {
  if (!esObjeto(data)) {
    return undefined;
  }

  for (const key of keys) {
    const value = data[key];

    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return undefined;
}

function obtenerMensajeHttp(status: number): string {
  return `Error del servidor (${status}).`;
}

// =====================================================
// Cliente HTTP compartido
// =====================================================

export async function httpClient<T>(
  endpoint: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const { accessToken, headers: customHeaders, ...requestOptions } = options;

  const headers = new Headers(customHeaders);

  headers.set("Accept", "application/json");

  if (requestOptions.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  // ===================================================
  // Ejecutar solicitud HTTP
  // ===================================================

  let response: Response;

  try {
    response = await fetch(`${ENV.API_URL}${endpoint}`, {
      ...requestOptions,
      headers,
    });
  } catch {
    throw new ApiError(0, "No fue posible conectar con el servidor.");
  }

  // ===================================================
  // Respuesta sin contenido
  // ===================================================

  if (response.status === 204) {
    return undefined as T;
  }

  // ===================================================
  // Leer cuerpo de la respuesta
  // ===================================================

  let responseText: string;

  try {
    responseText = await response.text();
  } catch {
    if (!response.ok) {
      throw new ApiError(response.status, obtenerMensajeHttp(response.status));
    }

    throw new ApiError(0, "No fue posible leer la respuesta del servidor.");
  }

  // ===================================================
  // Interpretar respuesta JSON
  // ===================================================

  let data: unknown = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = null;
    }
  }

  // ===================================================
  // Normalizar errores HTTP
  // ===================================================

  if (!response.ok) {
    const mensaje =
      obtenerTexto(data, "mensaje", "message", "error") ??
      obtenerMensajeHttp(response.status);

    const codigo = obtenerTexto(data, "code", "codigo");

    throw new ApiError(response.status, mensaje, codigo);
  }

  // ===================================================
  // Validar respuesta satisfactoria
  // ===================================================

  if (data === null) {
    throw new ApiError(
      response.status,
      "La respuesta del servidor no es válida.",
    );
  }

  return data as T;
}
