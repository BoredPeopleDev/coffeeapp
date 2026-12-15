import { createContext, useCallback, useEffect, useRef, useState } from "react";

import type { ReactNode } from "react";

import { AppState } from "react-native";

import { useAuth } from "../../auth/hooks/useAuth";

import type { AuthOperationalSession } from "../../auth/types/auth.types";

import { ApiError } from "../../../shared/api/httpClient";

import { employeeApi } from "../api/employeeApi";

import type { IEmployeeService } from "../services/IEmployeeService";

import type { TurnoActualResponse } from "../types/employee.types";

// =====================================================
// Configuración de validación operativa
// =====================================================

const INTERVALO_VALIDACION_MS = 15_000;

const TIMEOUT_VALIDACION_MS = 10_000;

// =====================================================
// Estados de validación operativa
// =====================================================

export type EstadoValidacionOperativa =
  | "SIN_SESION"
  | "SIN_TURNO"
  | "VALIDANDO"
  | "VALIDADO"
  | "INVALIDADO"
  | "ERROR";

// =====================================================
// Contrato del contexto
// =====================================================

interface EmployeeContextValue {
  turnoActual: TurnoActualResponse | null;

  // Datos exclusivamente visuales; no autorizan operaciones.
  turnoVisible: TurnoActualResponse | null;

  revalidandoTurno: boolean;

  estadoValidacion: EstadoValidacionOperativa;

  loadingTurno: boolean;

  errorTurno: string | null;

  turnoValidado: boolean;

  puedeOperar: boolean;

  ultimaValidacion: number | null;

  cargarTurnoActual: () => Promise<void>;
}

export const EmployeeContext = createContext<EmployeeContextValue | null>(null);

// =====================================================
// Propiedades del proveedor
// =====================================================

interface EmployeeProviderProps {
  children: ReactNode;
  service?: IEmployeeService;
}

// =====================================================
// Estado interno asociado a una sesión específica
// =====================================================

interface ValidacionTurno {
  session: AuthOperationalSession;

  turno: TurnoActualResponse | null;

  estado: EstadoValidacionOperativa;

  error: string | null;

  ultimaValidacion: number | null;
}

// =====================================================
// Control de solicitudes
// =====================================================

interface SolicitudTurno {
  session: AuthOperationalSession;

  requestId: number;

  controller: AbortController;

  timeout: ReturnType<typeof setTimeout>;

  cancelar: () => void;
}

// =====================================================
// Comparar respuesta con sesión operativa
// =====================================================

function coincideConSesion(
  turno: TurnoActualResponse,
  session: AuthOperationalSession,
): boolean {
  return (
    turno.turnoId === session.turnoId &&
    turno.empleadoId === session.empleadoId &&
    turno.sucursalId === session.sucursalId &&
    turno.gerenteId === session.gerenteId &&
    turno.estado === "ACTIVO"
  );
}

// =====================================================
// Identificar errores que invalidan la sesión
// =====================================================

function debeInvalidarSesion(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }

  if (error.status === 401) {
    return true;
  }

  return (
    error.status === 403 &&
    (error.code === "INVALID_OPERATIONAL_SHIFT" ||
      error.code === "OPERATIONAL_SESSION_REQUIRED")
  );
}

// =====================================================
// Obtener mensaje de error
// =====================================================

function obtenerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_SHIFT_RESPONSE") {
      return "La información del turno recibida no es válida.";
    }

    if (error.code === "SHIFT_VALIDATION_TIMEOUT") {
      return "La consulta del turno excedió el tiempo de espera. Intenta nuevamente.";
    }

    if (error.status === 0) {
      return "No fue posible conectar con el servidor. Intenta nuevamente.";
    }

    if (error.status === 403) {
      return "No fue posible verificar la autorización del turno.";
    }

    if (error.status >= 500) {
      return "El servidor no está disponible temporalmente.";
    }
  }

  return "No fue posible validar el turno actual.";
}

// =====================================================
// Proveedor del módulo empleado
// =====================================================

export function EmployeeProvider({
  children,
  service = employeeApi,
}: EmployeeProviderProps) {
  const {
    isInitializing,
    isEmployee,
    isOperationalEmployee,
    operationalSession,
    invalidateOperationalSession,
  } = useAuth();

  const session =
    isOperationalEmployee && !isInitializing ? operationalSession : null;

  const [validacion, setValidacion] = useState<ValidacionTurno | null>(null);

  const [appActiva, setAppActiva] = useState(
    AppState.currentState === "active",
  );

  const appActivaRef = useRef(AppState.currentState === "active");

  const requestIdRef = useRef(0);

  const solicitudRef = useRef<SolicitudTurno | null>(null);

  // ===================================================
  // Cancelar solicitud pendiente
  // ===================================================

  const cancelarSolicitud = useCallback(() => {
    requestIdRef.current += 1;

    const solicitud = solicitudRef.current;

    solicitudRef.current = null;

    if (solicitud) {
      clearTimeout(solicitud.timeout);

      solicitud.cancelar();
      solicitud.controller.abort();
    }
  }, []);

  // ===================================================
  // Consultar turno actual
  // ===================================================

  const cargarTurnoActual = useCallback(async (): Promise<void> => {
    if (!session || !appActivaRef.current) {
      return;
    }

    if (session.expiresAt <= Date.now()) {
      await invalidateOperationalSession(session);
      return;
    }

    // Evitar solicitudes simultáneas.
    if (solicitudRef.current?.session === session) {
      return;
    }

    // Cancelar cualquier solicitud anterior.
    cancelarSolicitud();

    const requestId = ++requestIdRef.current;

    const controller = new AbortController();

    let cancelar!: () => void;

    const cancelacion = new Promise<never>((_, reject) => {
      cancelar = () => reject(new Error("Solicitud cancelada."));
    });

    const solicitudVigente = () =>
      requestIdRef.current === requestId && appActivaRef.current;

    setValidacion((anterior) => {
      const conservar =
        anterior?.session === session && anterior.estado === "VALIDADO";

      return {
        session,
        turno: conservar ? anterior.turno : null,
        estado: "VALIDANDO",
        error: null,
        ultimaValidacion: conservar ? anterior.ultimaValidacion : null,
      };
    });

    // La espera termina incluso si el servicio ignora AbortSignal.
    let vencer!: (error: ApiError) => void;
    const limite = new Promise<never>((_, reject) => {
      vencer = reject;
    });

    const timeout = setTimeout(() => {
      if (!solicitudVigente()) {
        return;
      }

      vencer(
        new ApiError(
          0,
          "Tiempo de espera agotado.",
          "SHIFT_VALIDATION_TIMEOUT",
        ),
      );
    }, TIMEOUT_VALIDACION_MS);

    solicitudRef.current = {
      session,
      requestId,
      controller,
      timeout,
      cancelar,
    };

    try {
      const turno = await Promise.race([
        cancelacion,
        limite,
        Promise.resolve().then(() =>
          service.obtenerTurnoActual(session.accessToken, controller.signal),
        ),
      ]);

      clearTimeout(timeout);

      // Ignorar respuestas canceladas o anteriores.
      if (!solicitudVigente() || controller.signal.aborted) {
        return;
      }

      // Comprobar expiración durante la consulta.
      if (session.expiresAt <= Date.now()) {
        setValidacion({
          session,
          turno: null,
          estado: "INVALIDADO",
          error: "La sesión operativa ha expirado.",
          ultimaValidacion: null,
        });

        await invalidateOperationalSession(session);

        return;
      }

      // Verificar correspondencia con la sesión local.
      if (!coincideConSesion(turno, session)) {
        setValidacion({
          session,
          turno: null,
          estado: "ERROR",
          error: "El turno recibido no coincide con la sesión operativa.",
          ultimaValidacion: null,
        });

        return;
      }

      setValidacion({
        session,
        turno,
        estado: "VALIDADO",
        error: null,
        ultimaValidacion: Date.now(),
      });
    } catch (error: unknown) {
      clearTimeout(timeout);
      // Una cancelación no representa un error
      // de autenticación ni un cierre de turno.
      if (!solicitudVigente() || controller.signal.aborted) {
        return;
      }

      if (debeInvalidarSesion(error)) {
        setValidacion({
          session,
          turno: null,
          estado: "INVALIDADO",
          error: "La sesión operativa ya no es válida.",
          ultimaValidacion: null,
        });

        await invalidateOperationalSession(session);

        return;
      }

      if (
        error instanceof ApiError &&
        error.code === "SHIFT_VALIDATION_TIMEOUT"
      ) {
        controller.abort();
      }

      // Conservar sesión ante errores temporales.
      setValidacion({
        session,
        turno: null,
        estado: "ERROR",
        error: obtenerMensajeError(error),
        ultimaValidacion: null,
      });
    } finally {
      clearTimeout(timeout);

      if (solicitudRef.current?.requestId === requestId) {
        solicitudRef.current = null;
      }
    }
  }, [session, service, cancelarSolicitud, invalidateOperationalSession]);

  // ===================================================
  // Validación inicial, periódica y AppState
  // ===================================================

  useEffect(() => {
    setValidacion(null);

    let intervalo: ReturnType<typeof setInterval> | null = null;

    const detenerIntervalo = () => {
      if (intervalo !== null) {
        clearInterval(intervalo);

        intervalo = null;
      }
    };

    const iniciarIntervalo = () => {
      detenerIntervalo();

      if (!session || !appActivaRef.current) {
        return;
      }

      intervalo = setInterval(() => {
        void cargarTurnoActual();
      }, INTERVALO_VALIDACION_MS);
    };

    const actualizarEstadoApp = (activa: boolean) => {
      appActivaRef.current = activa;

      setAppActiva(activa);
    };

    // Sincronizar el estado inicial de la aplicación.
    actualizarEstadoApp(AppState.currentState === "active");

    if (session && appActivaRef.current) {
      void cargarTurnoActual();

      iniciarIntervalo();
    }

    const subscription = AppState.addEventListener("change", (nextState) => {
      const estabaActiva = appActivaRef.current;

      const estaActiva = nextState === "active";

      actualizarEstadoApp(estaActiva);

      if (!estaActiva) {
        detenerIntervalo();

        cancelarSolicitud();

        // Exigir una nueva validación al regresar.
        setValidacion(null);

        return;
      }

      if (!estabaActiva && session) {
        void cargarTurnoActual();

        iniciarIntervalo();
      }
    });

    return () => {
      detenerIntervalo();

      subscription.remove();

      cancelarSolicitud();
    };
  }, [session, cargarTurnoActual, cancelarSolicitud]);

  // ===================================================
  // Obtener datos de la sesión vigente
  // ===================================================

  const validacionActual =
    session && validacion?.session === session ? validacion : null;

  const estadoValidacion: EstadoValidacionOperativa = !isEmployee
    ? "SIN_SESION"
    : !session
      ? "SIN_TURNO"
      : (validacionActual?.estado ?? "VALIDANDO");

  const turnoValidado =
    appActiva &&
    session !== null &&
    session.expiresAt > Date.now() &&
    estadoValidacion === "VALIDADO" &&
    validacionActual?.turno != null;

  const puedeOperar = isOperationalEmployee && turnoValidado;

  const turnoActual = turnoValidado ? (validacionActual?.turno ?? null) : null;

  const loadingTurno = appActiva && estadoValidacion === "VALIDANDO";

  const turnoVisible =
    appActiva &&
    session !== null &&
    session.expiresAt > Date.now() &&
    (estadoValidacion === "VALIDADO" || estadoValidacion === "VALIDANDO")
      ? (validacionActual?.turno ?? null)
      : null;

  const revalidandoTurno = loadingTurno && turnoVisible !== null;

  const errorTurno = validacionActual?.error ?? null;

  const ultimaValidacion = validacionActual?.ultimaValidacion ?? null;

  // ===================================================
  // Exponer contexto
  // ===================================================

  return (
    <EmployeeContext.Provider
      value={{
        turnoActual,
        turnoVisible,
        revalidandoTurno,
        estadoValidacion,
        loadingTurno,
        errorTurno,
        turnoValidado,
        puedeOperar,
        ultimaValidacion,
        cargarTurnoActual,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  );
}
