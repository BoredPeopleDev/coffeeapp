import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { ApiError, httpClient } from "../httpClient";

// =====================================================
// Configuración ficticia del entorno
// =====================================================

jest.mock("../../../config/env", () => ({
  ENV: {
    API_URL: "https://api.example.test",
  },
}));

const BASE_URL = "https://api.example.test";

const ENDPOINT = "/prueba";

const TOKEN = "token-ficticio-testing";

// =====================================================
// Utilidades de respuesta
// =====================================================

function crearRespuesta(status: number, body: string): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function crearRespuestaJson(status: number, data: unknown): Response {
  return crearRespuesta(status, JSON.stringify(data));
}

// =====================================================
// Pruebas del cliente HTTP
// =====================================================

describe("httpClient - Comunicación HTTP segura", () => {
  const mockFetch = jest.fn<typeof fetch>();

  beforeEach(() => {
    mockFetch.mockReset();

    jest.spyOn(globalThis, "fetch").mockImplementation(mockFetch);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ===================================================
  // P29 - Solicitud satisfactoria
  // ===================================================

  it("retorna una respuesta JSON válida", async () => {
    const datos = {
      id: 9001,
      nombre: "Prueba HTTP",
    };

    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, datos));

    const resultado = await httpClient<typeof datos>(ENDPOINT);

    expect(resultado).toEqual(datos);

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}${ENDPOINT}`,
      expect.objectContaining({
        headers: expect.anything(),
      }),
    );
  });

  // ===================================================
  // P30 - Encabezado Accept
  // ===================================================

  it("envía Accept application/json", async () => {
    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, {}));

    await httpClient(ENDPOINT);

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.get("Accept")).toBe("application/json");
  });

  // ===================================================
  // P31 - Autorización Bearer
  // ===================================================

  it("envía correctamente el token Bearer", async () => {
    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, {}));

    await httpClient(ENDPOINT, {
      accessToken: TOKEN,
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.get("Authorization")).toBe(`Bearer ${TOKEN}`);

    expect(options).not.toHaveProperty("accessToken");
  });

  // ===================================================
  // P32 - Solicitud sin token
  // ===================================================

  it("no agrega Authorization si no recibe token", async () => {
    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, {}));

    await httpClient(ENDPOINT);

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.has("Authorization")).toBe(false);
  });

  // ===================================================
  // P33 - Solicitud con cuerpo JSON
  // ===================================================

  it("agrega Content-Type al enviar un cuerpo", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(201, {
        exito: true,
      }),
    );

    const body = JSON.stringify({
      nombre: "Producto ficticio",
    });

    await httpClient(ENDPOINT, {
      method: "POST",
      body,
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.get("Content-Type")).toBe("application/json");

    expect(options?.method).toBe("POST");

    expect(options?.body).toBe(body);
  });

  // ===================================================
  // P34 - Encabezados personalizados
  // ===================================================

  it("conserva los encabezados personalizados", async () => {
    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, {}));

    await httpClient(ENDPOINT, {
      method: "POST",
      body: "contenido de prueba",
      headers: {
        "Content-Type": "text/plain",
        "X-Test-Header": "cofilovers",
      },
    });

    const options = mockFetch.mock.calls[0][1];

    const headers = new Headers(options?.headers);

    expect(headers.get("Content-Type")).toBe("text/plain");

    expect(headers.get("X-Test-Header")).toBe("cofilovers");
  });

  // ===================================================
  // P35 - Propagación de AbortSignal
  // ===================================================

  it("propaga AbortSignal a fetch", async () => {
    const controller = new AbortController();

    mockFetch.mockResolvedValueOnce(crearRespuestaJson(200, {}));

    await httpClient(ENDPOINT, {
      signal: controller.signal,
    });

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}${ENDPOINT}`,
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  // ===================================================
  // P36 - Error de conexión
  // ===================================================

  it("normaliza un error de conexión como ApiError", async () => {
    mockFetch.mockRejectedValueOnce(new TypeError("Network request failed"));

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "No fue posible conectar con el servidor.",
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  // ===================================================
  // P37 - Error al leer respuesta satisfactoria
  // ===================================================

  it("normaliza un error durante la lectura del cuerpo", async () => {
    const response = crearRespuestaJson(200, {});

    jest
      .spyOn(response, "text")
      .mockRejectedValueOnce(new Error("Error leyendo el cuerpo"));

    mockFetch.mockResolvedValueOnce(response);

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "No fue posible leer la respuesta del servidor.",
    });
  });

  // ===================================================
  // P38 - Conservar estado HTTP si falla la lectura
  // ===================================================

  it.each([401, 403, 500])(
    "conserva HTTP %i si falla la lectura del cuerpo",
    async (status) => {
      const response = crearRespuestaJson(status, {});

      jest
        .spyOn(response, "text")
        .mockRejectedValueOnce(new Error("Cuerpo no disponible"));

      mockFetch.mockResolvedValueOnce(response);

      await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
        name: "ApiError",
        status,
        message: `Error del servidor (${status}).`,
      });
    },
  );

  // ===================================================
  // P39 - HTTP 204
  // ===================================================

  it("retorna undefined para HTTP 204 sin leer el cuerpo", async () => {
    const response = new Response(null, {
      status: 204,
    });

    const textSpy = jest.spyOn(response, "text");

    mockFetch.mockResolvedValueOnce(response);

    const resultado = await httpClient<void>(ENDPOINT);

    expect(resultado).toBeUndefined();

    expect(textSpy).not.toHaveBeenCalled();
  });

  // ===================================================
  // P40 - Respuestas satisfactorias inválidas
  // ===================================================

  it.each([
    ["cuerpo vacío", ""],
    ["JSON inválido", "{invalid-json"],
    ["valor nulo", "null"],
  ])("rechaza una respuesta satisfactoria inválida: %s", async (_, body) => {
    mockFetch.mockResolvedValueOnce(crearRespuesta(200, body));

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      message: "La respuesta del servidor no es válida.",
    });
  });

  // ===================================================
  // P41 - Contratos de error compatibles
  // ===================================================

  it.each([
    [
      "mensaje y codigo",
      {
        mensaje: "Error de prueba",
        codigo: "TEST_ERROR",
      },
    ],
    [
      "message y code",
      {
        message: "Error de prueba",
        code: "TEST_ERROR",
      },
    ],
    [
      "error y code",
      {
        error: "Error de prueba",
        code: "TEST_ERROR",
      },
    ],
  ])("interpreta correctamente %s", async (_, body) => {
    mockFetch.mockResolvedValueOnce(crearRespuestaJson(403, body));

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      message: "Error de prueba",
      code: "TEST_ERROR",
    });
  });

  // ===================================================
  // P42 - Prioridad de propiedades
  // ===================================================

  it("conserva la prioridad de mensajes y códigos", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(403, {
        mensaje: "Mensaje prioritario",
        message: "Mensaje secundario",
        error: "Mensaje alternativo",
        code: "PRIMARY_CODE",
        codigo: "SECONDARY_CODE",
      }),
    );

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      status: 403,
      message: "Mensaje prioritario",
      code: "PRIMARY_CODE",
    });
  });

  // ===================================================
  // P43 - Ignorar propiedades inválidas
  // ===================================================

  it("ignora mensajes y códigos con tipos incorrectos", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(500, {
        mensaje: {
          inesperado: true,
        },
        message: 123,
        error: false,
        code: 456,
        codigo: [],
      }),
    );

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "Error del servidor (500).",
      code: undefined,
    });
  });

  // ===================================================
  // P44 - Alternativas válidas
  // ===================================================

  it("utiliza una propiedad alternativa cuando la primera es inválida", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(403, {
        mensaje: "   ",
        message: "Mensaje válido",
        code: 123,
        codigo: "VALID_CODE",
      }),
    );

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      status: 403,
      message: "Mensaje válido",
      code: "VALID_CODE",
    });
  });

  // ===================================================
  // P45 - Error HTTP sin JSON
  // ===================================================

  it("normaliza un error HTTP con respuesta HTML", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuesta(502, "<html>Bad Gateway</html>"),
    );

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      message: "Error del servidor (502).",
    });
  });

  // ===================================================
  // P46 - Error operativo del backend
  // ===================================================

  it("conserva el código de turno operativo invalidado", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(403, {
        message: "Turno operativo inválido",
        code: "INVALID_OPERATIONAL_SHIFT",
      }),
    );

    await expect(httpClient(ENDPOINT)).rejects.toMatchObject({
      status: 403,
      message: "Turno operativo inválido",
      code: "INVALID_OPERATIONAL_SHIFT",
    });
  });

  // ===================================================
  // P47 - Instancia de ApiError
  // ===================================================

  it("mantiene la compatibilidad con instanceof ApiError", async () => {
    mockFetch.mockResolvedValueOnce(
      crearRespuestaJson(401, {
        message: "Sesión inválida",
      }),
    );

    await expect(httpClient(ENDPOINT)).rejects.toBeInstanceOf(ApiError);
  });

  // ===================================================
  // P48 - No reintentar operaciones automáticamente
  // ===================================================

  it("no reintenta automáticamente una solicitud POST fallida", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Conexión interrumpida"));

    await expect(
      httpClient(ENDPOINT, {
        method: "POST",
        body: JSON.stringify({
          productoId: 9001,
        }),
      }),
    ).rejects.toBeInstanceOf(ApiError);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
