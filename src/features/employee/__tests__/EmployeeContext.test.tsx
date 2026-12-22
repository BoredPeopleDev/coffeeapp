import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

import { act, cleanup, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { useAuth } from "../../auth/hooks/useAuth";
import { EmployeeProvider } from "../context/EmployeeContext";
import { useEmployee } from "../hooks/useEmployee";

import { ApiError } from "../../../shared/api/httpClient";

import type {
  AuthNormalSession,
  AuthOperationalSession,
  UserRole,
} from "../../auth/types/auth.types";
import type { IEmployeeService } from "../services/IEmployeeService";
import type { TurnoActualResponse } from "../types/employee.types";

// =====================================================
// Simular autenticación
// =====================================================

jest.mock("../../auth/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

// =====================================================
// Simular el estado de la aplicación
// =====================================================

jest.mock("react-native/Libraries/AppState/AppState", () => {
  const listeners = new Set<(mockState: string) => void>();
  const appState = {
    currentState: "active",
    addEventListener: (
      _event: string,
      listener: (mockState: string) => void,
    ) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
    emitir: (mockState: string) => {
      appState.currentState = mockState;
      for (const listener of [...listeners]) listener(mockState);
    },
    cantidadListeners: () => listeners.size,
  };
  return { __esModule: true, default: appState };
});

const appStateMock = AppState as typeof AppState & {
  emitir: (state: AppStateStatus) => void;
  cantidadListeners: () => number;
};

async function cambiarEstadoApp(state: AppStateStatus) {
  await act(async () => {
    appStateMock.emitir(state);
  });
}

const mockUseAuth = jest.mocked(useAuth);

const invalidateOperationalSession =
  jest.fn<(session: AuthOperationalSession) => Promise<boolean>>();

const obtenerTurnoActual = jest.fn<IEmployeeService["obtenerTurnoActual"]>();

const service: IEmployeeService = {
  obtenerTurnoActual,
};

// =====================================================
// Datos ficticios
// =====================================================

const session: AuthOperationalSession = {
  id: "00000000-0000-4000-8000-000000000001",
  mensaje: "Sesión de prueba",
  nombre: "Empleado de prueba",
  correo: "empleado@example.com",
  rol: "EMPLEADO",
  tipoSesion: "OPERATIVA",
  accessToken: "token-ficticio-testing",
  tokenType: "Bearer",
  expiresIn: 3600,
  expiresAt: 0,
  turnoId: 9001,
  empleadoId: 9002,
  sucursalId: 9003,
  gerenteId: 9004,
  fechaInicio: "2026-12-11T12:00:00Z",
};

const turno: TurnoActualResponse = {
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
// Utilidades
// =====================================================

function configurarAuth(
  operationalSession: AuthOperationalSession | null = session,
) {
  const normalSession: AuthNormalSession = {
    id: session.id,
    mensaje: "Sesión normal de prueba",
    nombre: session.nombre,
    correo: session.correo,
    rol: "EMPLEADO",
    tipoSesion: "NORMAL",
    accessToken: "token-normal-ficticio",
    tokenType: "Bearer",
    expiresIn: 3600,
    expiresAt: Date.now() + 3_600_000,
  };

  const authMock: ReturnType<typeof useAuth> = {
    // =========================================
    // Estado de autenticación
    // =========================================

    user: operationalSession ?? normalSession,
    loading: false,
    error: null,
    isInitializing: false,
    isAuthenticated: true,
    isSupervisor: false,
    isSupervisorOperationalSession: false,
    supervisorId: null,

    // =========================================
    // Rol y tipo de sesión
    // =========================================

    role: "EMPLEADO",
    tipoSesion: operationalSession ? "OPERATIVA" : "NORMAL",

    isGuest: false,
    isClient: false,
    isEmployee: true,
    isManager: false,
    isAdmin: false,

    isNormalEmployee: operationalSession === null,
    isOperationalEmployee: operationalSession !== null,

    // =========================================
    // Información operativa
    // =========================================

    operationalSession,

    turnoId: operationalSession?.turnoId ?? null,
    empleadoId: operationalSession?.empleadoId ?? null,
    sucursalId: operationalSession?.sucursalId ?? null,
    gerenteId: operationalSession?.gerenteId ?? null,

    // =========================================
    // Funciones de autenticación simuladas
    // =========================================

    login: jest.fn<ReturnType<typeof useAuth>["login"]>(),

    register: jest.fn<ReturnType<typeof useAuth>["register"]>(),

    logout: jest
      .fn<ReturnType<typeof useAuth>["logout"]>()
      .mockResolvedValue(undefined),

    replaceWithOperationalSession:
      jest.fn<ReturnType<typeof useAuth>["replaceWithOperationalSession"]>(),

    replaceWithSupervisorOperationalSession:
      jest.fn<
        ReturnType<typeof useAuth>["replaceWithSupervisorOperationalSession"]
      >(),

    finalizeSupervisorShift: jest
      .fn<ReturnType<typeof useAuth>["finalizeSupervisorShift"]>()
      .mockResolvedValue(false),

    invalidateOperationalSession,

    // =========================================
    // Funciones auxiliares
    // =========================================

    hasRole: (...roles: UserRole[]) => {
      return roles.includes("EMPLEADO");
    },

    getRouteByRole: (rol?: UserRole | null) => {
      switch (rol) {
        case "EMPLEADO":
          return "/(employee)";

        case "GERENTE":
          return "/(manager)";

        case "ADMIN":
          return "/";

        case "CLIENTE":
        default:
          return "/(tabs)";
      }
    },
  };

  mockUseAuth.mockReturnValue(authMock);
}

function Wrapper({ children }: { children: ReactNode }) {
  return <EmployeeProvider service={service}>{children}</EmployeeProvider>;
}

function promesaControlada<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function montarContexto() {
  return await renderHook(() => useEmployee(), {
    wrapper: Wrapper,
  });
}

async function avanzarTiempo(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

// =====================================================
// Pruebas
// =====================================================

describe("EmployeeContext - Validación operativa", () => {
  beforeEach(() => {
    jest.useFakeTimers();

    jest.setSystemTime(new Date("2026-12-11T12:00:00Z"));

    jest.resetAllMocks();
    appStateMock.emitir("active");

    session.expiresAt = Date.now() + 3_600_000;

    configurarAuth();

    invalidateOperationalSession.mockResolvedValue(true);

    obtenerTurnoActual.mockResolvedValue(turno);
  });

  afterEach(async () => {
    await cleanup();

    jest.clearAllTimers();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  // P11
  it("habilita operaciones cuando el turno es válido", async () => {
    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("VALIDADO");
    expect(result.current.puedeOperar).toBe(true);
    expect(result.current.turnoActual).toEqual(turno);

    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);

    expect(obtenerTurnoActual).toHaveBeenCalledWith(
      session.accessToken,
      expect.anything(),
    );
  });

  // P12
  it("bloquea operaciones al alcanzar el timeout de 10 segundos", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();

    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("VALIDANDO");

    await avanzarTiempo(9_999);

    expect(result.current.estadoValidacion).toBe("VALIDANDO");

    await avanzarTiempo(1);

    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.turnoActual).toBeNull();

    expect(result.current.errorTurno).toContain("excedió el tiempo de espera");

    const signal = obtenerTurnoActual.mock.calls[0][1];

    expect(signal?.aborted).toBe(true);

    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P13
  it("descarta una respuesta tardía después del timeout", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();

    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);

    const { result } = await montarContexto();

    await avanzarTiempo(10_000);

    await act(async () => {
      pendiente.resolve(turno);
      await pendiente.promise;
    });

    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.turnoActual).toBeNull();
  });

  // P14
  it("bloquea operaciones si recibe un turno diferente", async () => {
    obtenerTurnoActual.mockResolvedValueOnce({
      ...turno,
      turnoId: 9999,
    });

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.puedeOperar).toBe(false);

    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P15
  it("solicita invalidar la sesión ante HTTP 401", async () => {
    obtenerTurnoActual.mockRejectedValueOnce(
      new ApiError(401, "Sesión inválida"),
    );

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("INVALIDADO");
    expect(result.current.puedeOperar).toBe(false);

    expect(invalidateOperationalSession).toHaveBeenCalledTimes(1);

    expect(invalidateOperationalSession).toHaveBeenCalledWith(session);
  });

  // P16
  it("solicita invalidar la sesión cuando el turno finaliza", async () => {
    obtenerTurnoActual.mockRejectedValueOnce(
      new ApiError(403, "Turno finalizado", "INVALID_OPERATIONAL_SHIFT"),
    );

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("INVALIDADO");
    expect(result.current.puedeOperar).toBe(false);

    expect(invalidateOperationalSession).toHaveBeenCalledWith(session);
  });

  // P17
  it("conserva la sesión ante un error HTTP 500", async () => {
    obtenerTurnoActual.mockRejectedValueOnce(
      new ApiError(500, "Error temporal"),
    );

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.puedeOperar).toBe(false);

    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P18
  it("recupera automáticamente la validación después de un error", async () => {
    obtenerTurnoActual.mockRejectedValueOnce(new ApiError(0, "Sin conexión"));

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("ERROR");

    await avanzarTiempo(15_000);

    expect(result.current.estadoValidacion).toBe("VALIDADO");
    expect(result.current.puedeOperar).toBe(true);
    expect(result.current.turnoActual).toEqual(turno);

    expect(obtenerTurnoActual).toHaveBeenCalledTimes(2);
  });

  // P19
  it("descarta solicitudes pertenecientes a una sesión anterior", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();

    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);

    const { result, rerender } = await montarContexto();

    const signal = obtenerTurnoActual.mock.calls[0][1];

    const nuevaSesion: AuthOperationalSession = {
      ...session,
      turnoId: 9005,
      accessToken: "nuevo-token-ficticio",
    };

    obtenerTurnoActual.mockResolvedValue({
      ...turno,
      turnoId: 9005,
    });

    configurarAuth(nuevaSesion);

    await rerender(undefined);

    expect(signal?.aborted).toBe(true);

    await act(async () => {
      pendiente.resolve(turno);
      await pendiente.promise;
    });

    expect(result.current.puedeOperar).toBe(true);
    expect(result.current.turnoActual?.turnoId).toBe(9005);
  });

  // P20
  it("evita duplicar consultas mientras existe una solicitud pendiente", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();

    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);

    const { result } = await montarContexto();

    await act(async () => {
      await result.current.cargarTurnoActual();
      await result.current.cargarTurnoActual();
    });

    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);

    await act(async () => {
      pendiente.resolve(turno);
      await pendiente.promise;
    });

    expect(result.current.puedeOperar).toBe(true);
  });

  // P21
  it("bloquea operaciones para un empleado sin sesión operativa", async () => {
    configurarAuth(null);

    const { result } = await montarContexto();

    expect(result.current.estadoValidacion).toBe("SIN_TURNO");
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.turnoActual).toBeNull();

    expect(obtenerTurnoActual).not.toHaveBeenCalled();
  });

  // P22
  it("solicita invalidar una sesión expirada sin consultar el servidor", async () => {
    configurarAuth({
      ...session,
      expiresAt: Date.now() - 1,
    });

    const { result } = await montarContexto();

    expect(result.current.puedeOperar).toBe(false);

    expect(invalidateOperationalSession).toHaveBeenCalledTimes(1);

    expect(obtenerTurnoActual).not.toHaveBeenCalled();
  });

  // P49
  it("finaliza la espera manual al vencer el timeout aunque el servicio siga pendiente", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    const finalizada = jest.fn();

    await act(async () => {
      void result.current.cargarTurnoActual().then(finalizada);
    });

    await avanzarTiempo(9_999);
    expect(finalizada).not.toHaveBeenCalled();
    await avanzarTiempo(1);
    expect(finalizada).toHaveBeenCalledTimes(1);
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.puedeOperar).toBe(false);
    expect(obtenerTurnoActual.mock.calls[1][1]?.aborted).toBe(true);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P50
  it("finaliza la espera anterior al cambiar de sesión sin esperar al servicio", async () => {
    const { result, rerender } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    const finalizada = jest.fn();
    await act(async () => {
      void result.current.cargarTurnoActual().then(finalizada);
    });
    expect(finalizada).not.toHaveBeenCalled();
    const signal = obtenerTurnoActual.mock.calls[1][1];
    configurarAuth(null);
    await rerender(undefined);
    expect(finalizada).toHaveBeenCalledTimes(1);
    expect(signal?.aborted).toBe(true);
    expect(result.current.estadoValidacion).toBe("SIN_TURNO");
    expect(result.current.puedeOperar).toBe(false);
  });

  // P51
  it("ignora un rechazo HTTP 401 tardío después del timeout", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    const { result } = await montarContexto();
    await avanzarTiempo(10_000);
    await act(async () => {
      pendiente.reject(new ApiError(401, "Respuesta tardía"));
    });
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
    await avanzarTiempo(5_000);
    expect(result.current.puedeOperar).toBe(true);
  });

  // P52
  it("no muestra datos durante la primera validación", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    const { result } = await montarContexto();
    expect(result.current.loadingTurno).toBe(true);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
  });

  // P53
  it("expone los datos visuales después de validar", async () => {
    const { result } = await montarContexto();
    expect(result.current.turnoVisible).toEqual(turno);
    expect(result.current.turnoActual).toEqual(turno);
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(true);
  });

  // P54
  it("conserva los datos visuales durante la revalidación periódica", async () => {
    const { result } = await montarContexto();
    const ultima = result.current.ultimaValidacion;
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    expect(result.current.revalidandoTurno).toBe(true);
    expect(result.current.ultimaValidacion).toBe(ultima);
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(2);
  });

  // P55
  it("bloquea operaciones aunque conserve información visual", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await act(async () => {
      void result.current.cargarTurnoActual();
    });
    expect(result.current.turnoVisible).toEqual(turno);
    expect(result.current.estadoValidacion).toBe("VALIDANDO");
    expect(result.current.loadingTurno).toBe(true);
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.turnoValidado).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
  });

  // P56
  it("actualiza los datos visuales al terminar la revalidación", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    const actualizado = { ...turno, nombreSucursal: "Sucursal actualizada" };
    await act(async () => {
      pendiente.resolve(actualizado);
    });
    expect(result.current.turnoVisible).toEqual(actualizado);
    expect(result.current.turnoActual).toEqual(actualizado);
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(true);
    expect(result.current.ultimaValidacion).toBe(Date.now());
  });

  // P57
  it("elimina los datos visuales al vencer el timeout", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await avanzarTiempo(10_000);
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P58
  it("elimina los datos visuales ante error de conexión", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await act(async () => {
      pendiente.reject(new ApiError(0, "Sin conexión"));
    });
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P59
  it("elimina los datos visuales ante HTTP 500", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await act(async () => {
      pendiente.reject(new ApiError(500, "Error temporal"));
    });
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P60
  it("elimina los datos visuales ante turno diferente", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await act(async () => {
      pendiente.resolve({ ...turno, turnoId: 9999 });
    });
    expect(result.current.estadoValidacion).toBe("ERROR");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P61
  it("elimina los datos visuales ante HTTP 401", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await act(async () => {
      pendiente.reject(new ApiError(401, "Sesión inválida"));
    });
    expect(result.current.estadoValidacion).toBe("INVALIDADO");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).toHaveBeenCalledWith(session);
  });

  // P62
  it("elimina los datos visuales ante HTTP 403 definitivo", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    await act(async () => {
      pendiente.reject(
        new ApiError(403, "Turno finalizado", "INVALID_OPERATIONAL_SHIFT"),
      );
    });
    expect(result.current.estadoValidacion).toBe("INVALIDADO");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    expect(invalidateOperationalSession).toHaveBeenCalledWith(session);
  });

  // P63
  it("aísla los datos visuales entre sesiones", async () => {
    const { result, rerender } = await montarContexto();
    const anterior = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(anterior.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toEqual(turno);
    const nueva = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(nueva.promise);
    configurarAuth({
      ...session,
      turnoId: 9005,
      accessToken: "nuevo-token-ficticio",
    });
    await rerender(undefined);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    await act(async () => {
      anterior.resolve(turno);
    });
    expect(result.current.turnoVisible).toBeNull();
    await act(async () => {
      nueva.resolve({ ...turno, turnoId: 9005 });
    });
    expect(result.current.turnoVisible?.turnoId).toBe(9005);
    expect(result.current.puedeOperar).toBe(true);
  });

  // P64
  it("elimina información visual al pasar a una sesión normal", async () => {
    const { result, rerender } = await montarContexto();
    expect(result.current.turnoVisible).toEqual(turno);
    configurarAuth(null);
    await rerender(undefined);
    expect(result.current.estadoValidacion).toBe("SIN_TURNO");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
  });

  // P65
  it("no muestra información visual de una sesión expirada", async () => {
    const { result, rerender } = await montarContexto();
    expect(result.current.turnoVisible).toEqual(turno);
    jest.setSystemTime(session.expiresAt + 1);
    await rerender(undefined);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.revalidandoTurno).toBe(false);
  });

  // P66
  it("recupera los datos visuales después de un error temporal", async () => {
    const { result } = await montarContexto();
    obtenerTurnoActual.mockRejectedValueOnce(new ApiError(0, "Sin conexión"));
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.puedeOperar).toBe(false);
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    await act(async () => {
      pendiente.resolve(turno);
    });
    expect(result.current.turnoVisible).toEqual(turno);
    expect(result.current.turnoActual).toEqual(turno);
    expect(result.current.puedeOperar).toBe(true);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P67
  it("oculta el turno y bloquea operaciones al pasar a segundo plano", async () => {
    const { result } = await montarContexto();
    expect(result.current.puedeOperar).toBe(true);
    await cambiarEstadoApp("background");
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.turnoActual).toBeNull();
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.loadingTurno).toBe(false);
    await avanzarTiempo(45_000);
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P68
  it("exige una validación nueva al regresar a primer plano", async () => {
    const { result } = await montarContexto();
    await cambiarEstadoApp("background");
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await cambiarEstadoApp("active");
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(2);
    expect(result.current.turnoVisible).toBeNull();
    expect(result.current.revalidandoTurno).toBe(false);
    expect(result.current.puedeOperar).toBe(false);
    await act(async () => {
      pendiente.resolve(turno);
    });
    expect(result.current.puedeOperar).toBe(true);
    expect(result.current.turnoVisible).toEqual(turno);
    await avanzarTiempo(15_000);
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(3);
  });

  // P69
  it("cancela una revalidación al quedar inactiva e ignora su rechazo tardío", async () => {
    const { result } = await montarContexto();
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    await avanzarTiempo(15_000);
    expect(result.current.revalidandoTurno).toBe(true);
    const signal = obtenerTurnoActual.mock.calls[1][1];
    await cambiarEstadoApp("inactive");
    expect(signal?.aborted).toBe(true);
    expect(result.current.turnoVisible).toBeNull();
    await cambiarEstadoApp("active");
    expect(result.current.puedeOperar).toBe(true);
    await act(async () => {
      pendiente.reject(new ApiError(401, "Respuesta tardía"));
    });
    expect(result.current.puedeOperar).toBe(true);
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });

  // P70
  it("no consulta el servidor si monta en segundo plano", async () => {
    await cambiarEstadoApp("background");
    const { result } = await montarContexto();
    expect(result.current.puedeOperar).toBe(false);
    expect(result.current.turnoVisible).toBeNull();
    await avanzarTiempo(30_000);
    expect(obtenerTurnoActual).not.toHaveBeenCalled();
    await cambiarEstadoApp("active");
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);
    expect(result.current.puedeOperar).toBe(true);
  });

  // P71
  it("no duplica consultas ni intervalos ante eventos active repetidos", async () => {
    await montarContexto();
    await cambiarEstadoApp("active");
    await cambiarEstadoApp("active");
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);
    await avanzarTiempo(15_000);
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(2);
  });

  // P72
  it("cancela solicitudes y elimina el listener al desmontar", async () => {
    const pendiente = promesaControlada<TurnoActualResponse>();
    obtenerTurnoActual.mockReturnValueOnce(pendiente.promise);
    const { unmount } = await montarContexto();
    const signal = obtenerTurnoActual.mock.calls[0][1];
    expect(appStateMock.cantidadListeners()).toBe(1);
    await unmount();
    expect(signal?.aborted).toBe(true);
    expect(appStateMock.cantidadListeners()).toBe(0);
    await cambiarEstadoApp("background");
    await cambiarEstadoApp("active");
    await avanzarTiempo(45_000);
    expect(obtenerTurnoActual).toHaveBeenCalledTimes(1);
    await act(async () => {
      pendiente.reject(new ApiError(401, "Respuesta tardía"));
    });
    expect(invalidateOperationalSession).not.toHaveBeenCalled();
  });
});
