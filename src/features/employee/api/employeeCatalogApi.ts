import { ApiError, httpClient } from "../../../shared/api/httpClient";

export interface ProductoMenu {
  productoId: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  puntosOtorgados: number;
}

function esProducto(value: unknown): value is ProductoMenu {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.productoId === "number" &&
    Number.isSafeInteger(p.productoId) &&
    p.productoId > 0 &&
    typeof p.nombre === "string" &&
    p.nombre.trim().length > 0 &&
    (p.descripcion === null || typeof p.descripcion === "string") &&
    typeof p.precio === "number" &&
    Number.isFinite(p.precio) &&
    p.precio >= 0 &&
    typeof p.puntosOtorgados === "number" &&
    Number.isSafeInteger(p.puntosOtorgados) &&
    p.puntosOtorgados >= 0
  );
}

export async function obtenerCatalogo(
  accessToken: string,
  signal: AbortSignal,
): Promise<ProductoMenu[]> {
  const data = await httpClient<unknown>("/empleados/productos", {
    method: "GET",
    accessToken,
    signal,
  });
  if (
    !Array.isArray(data) ||
    !data.every(esProducto) ||
    new Set(data.map((p) => p.productoId)).size !== data.length
  ) {
    throw new ApiError(
      200,
      "El catálogo recibido no es válido.",
      "INVALID_CATALOG_RESPONSE",
    );
  }
  return data;
}
