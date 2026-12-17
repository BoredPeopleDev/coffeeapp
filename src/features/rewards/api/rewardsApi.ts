import { ApiError, httpClient } from "../../../shared/api/httpClient";

import type { RecompensaResponse } from "../types/reward.types";

function esRecompensaValida(value: unknown): value is RecompensaResponse {
  if (!value || typeof value !== "object") {
    return false;
  }

  const r = value as Record<string, unknown>;

  const entero = (v: unknown, min: number) =>
    typeof v === "number" && Number.isSafeInteger(v) && v >= min;

  const texto = (v: unknown) => typeof v === "string" && v.trim().length > 0;

  const textoNullable = (v: unknown) => v === null || typeof v === "string";

  return (
    entero(r.recompensaId, 1) &&
    entero(r.cafeteriaId, 1) &&
    texto(r.cafeteriaNombre) &&
    texto(r.nombre) &&
    textoNullable(r.descripcion) &&
    entero(r.costoPuntos, 0) &&
    entero(r.puntosDisponibles, 0) &&
    entero(r.sellosActuales, 0) &&
    entero(r.sellosMeta, 1) &&
    typeof r.disponibleParaCanje === "boolean" &&
    textoNullable(r.motivo)
  );
}

export async function obtenerRecompensas(
  accessToken: string,
  signal?: AbortSignal,
): Promise<RecompensaResponse[]> {
  if (!accessToken.trim()) {
    throw new ApiError(401, "Sesión no disponible.");
  }

  const data = await httpClient<unknown>("/clientes/me/recompensas", {
    method: "GET",
    accessToken,
    signal,
  });

  if (!Array.isArray(data) || !data.every(esRecompensaValida)) {
    throw new ApiError(200, "El catálogo recibido no es válido.");
  }

  return data;
}
