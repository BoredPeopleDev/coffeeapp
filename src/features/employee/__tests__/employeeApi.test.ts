import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { employeeApi } from "../api/employeeApi";

import { ApiError, httpClient } from "../../../shared/api/httpClient";

import type { TurnoActualResponse } from "../types/employee.types";

// =====================================================
// Simular únicamente la comunicación HTTP
// =====================================================

jest.mock("../../../shared/api/httpClient", () => {
  const actual = jest.requireActual<
    typeof import("../../../shared/api/httpClient")
  >("../../../shared/api/httpClient");

  return {
    ...actual,
    httpClient: jest.fn(),
  };
});

const mockHttpClient = jest.mocked(httpClient);

// =====================================================
// Datos ficticios
// =====================================================

const TOKEN = "token-ficticio-testing";

const turnoValido: TurnoActualResponse = {
  turnoId: 9001,
  empleadoId: 9002,
  nombreEmpleado: "Empleado de prueba",
  sucursalId: 9003,
  nombreSucursal: "Sucursal de prueba",
  gerenteId: 9004,
  fechaInicio: "2026-12-11T12:00:00Z",
  estado: "ACTIVO",
};

// =====================================================
// Pruebas
// =====================================================

describe("employeeApi - Contrato del turno operativo", () => {
  beforeEach(() => {
    mockHttpClient.mockReset();
  });

  // P23
  it("consulta el endpoint correcto con el token operativo", async () => {
    mockHttpClient.mockResolvedValueOnce(turnoValido);

    const resultado = await employeeApi.obtenerTurnoActual(TOKEN);

    expect(resultado).toEqual(turnoValido);

    expect(mockHttpClient).toHaveBeenCalledTimes(1);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/empleados/turnos/actual",
      expect.objectContaining({
        method: "GET",
        accessToken: TOKEN,
      }),
    );
  });

  // P24
  it("propaga AbortSignal a la capa HTTP", async () => {
    const controller = new AbortController();

    mockHttpClient.mockResolvedValueOnce(turnoValido);

    await employeeApi.obtenerTurnoActual(TOKEN, controller.signal);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/empleados/turnos/actual",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );
  });

  // P25
  it("rechaza un token vacío sin consultar el servidor", async () => {
    await expect(employeeApi.obtenerTurnoActual("   ")).rejects.toMatchObject({
      code: "MISSING_OPERATIONAL_TOKEN",
    });

    expect(mockHttpClient).not.toHaveBeenCalled();
  });

  // P26
  it.each([
    ["respuesta nula", null],
    ["arreglo vacío", []],
    ["objeto vacío", {}],
    [
      "identificador inválido",
      {
        ...turnoValido,
        turnoId: -1,
      },
    ],
    [
      "empleado inválido",
      {
        ...turnoValido,
        empleadoId: 0,
      },
    ],
    [
      "sucursal inválida",
      {
        ...turnoValido,
        sucursalId: "9003",
      },
    ],
    [
      "gerente inválido",
      {
        ...turnoValido,
        gerenteId: 1.5,
      },
    ],
    [
      "nombre de empleado vacío",
      {
        ...turnoValido,
        nombreEmpleado: "",
      },
    ],
    [
      "nombre de sucursal vacío",
      {
        ...turnoValido,
        nombreSucursal: " ",
      },
    ],
    [
      "fecha inválida",
      {
        ...turnoValido,
        fechaInicio: "fecha-incorrecta",
      },
    ],
    [
      "turno finalizado",
      {
        ...turnoValido,
        estado: "FINALIZADO",
      },
    ],
  ])("rechaza una respuesta inválida: %s", async (_, respuesta) => {
    mockHttpClient.mockResolvedValueOnce(respuesta);

    await expect(employeeApi.obtenerTurnoActual(TOKEN)).rejects.toMatchObject({
      code: "INVALID_SHIFT_RESPONSE",
    });
  });

  // P27
  it("conserva el error de turno invalidado enviado por el backend", async () => {
    const error = new ApiError(
      403,
      "Turno inválido",
      "INVALID_OPERATIONAL_SHIFT",
    );

    mockHttpClient.mockRejectedValueOnce(error);

    await expect(employeeApi.obtenerTurnoActual(TOKEN)).rejects.toBe(error);
  });

  // P28
  it("conserva los errores temporales de conexión", async () => {
    const error = new ApiError(0, "No fue posible conectar con el servidor.");

    mockHttpClient.mockRejectedValueOnce(error);

    await expect(employeeApi.obtenerTurnoActual(TOKEN)).rejects.toBe(error);
  });
});
