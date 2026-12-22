import { createContext, useCallback, useEffect, useRef, useState } from "react";

import type { ReactNode } from "react";

import { AppState } from "react-native";

import { authApi } from "../api/authApi";
import type { IAuthService } from "../services/IAuthService";
import { sessionStorage } from "../services/sessionStorage";

import { cerrarTurnoNip } from "@/features/employee/api/employeeApi";
import type {
  AbrirTurnoResponse,
  AbrirTurnoSupervisorResponse,
  AuthOperationalSession,
  AuthSession,
  AuthSessionResponse,
  LoginRequest,
  RegisterRequest,
} from "../types/auth.types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthContextValue {
  user: AuthSession | null;
  loading: boolean;
  error: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;

  login: (credentials: LoginRequest) => Promise<AuthSession | null>;

  register: (
    payload: RegisterRequest,
    confirmPassword: string,
  ) => Promise<AuthSession | null>;

  // Apertura mediante gerente.
  replaceWithOperationalSession: (
    data: AbrirTurnoResponse,
    expectedManagerToken: string,
  ) => Promise<AuthOperationalSession>;

  // Apertura mediante supervisor.
  replaceWithSupervisorOperationalSession: (
    data: AbrirTurnoSupervisorResponse,
    expectedSupervisorToken: string,
  ) => Promise<AuthOperationalSession>;

  // Recuperación de la sesión supervisora.
  // Finalizar el turno y recuperar la sesión supervisora.
  finalizeSupervisorShift: (
    expectedSession: AuthOperationalSession,
    nip: string,
  ) => Promise<boolean>;

  logout: () => Promise<void>;

  invalidateOperationalSession: (
    expectedSession: AuthOperationalSession,
  ) => Promise<boolean>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  service?: IAuthService;
}

export function AuthProvider({
  children,
  service = authApi,
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthSession | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [isInitializing, setIsInitializing] = useState(true);

  // Referencias para controlar operaciones simultáneas.
  const userRef = useRef<AuthSession | null>(null);

  const initializingRef = useRef(true);

  const operationRef = useRef(false);
  // Control del cierre de un turno iniciado por supervisor.
  const closingShiftRef = useRef<AuthOperationalSession | null>(null);

  // Registrar invalidaciones recibidas durante el cierre.
  const pendingInvalidationRef = useRef(false);

  const sessionVersionRef = useRef(0);

  // Cola para serializar las operaciones de SecureStore.
  const storageQueueRef = useRef<Promise<void>>(Promise.resolve());

  const isAuthenticated = user !== null && user.expiresAt > Date.now();

  // Actualizar el usuario de manera consistente.
  const updateUser = useCallback((session: AuthSession | null) => {
    userRef.current = session;
    setUser(session);
  }, []);

  // Ejecutar operaciones de almacenamiento en orden.
  const enqueueStorage = useCallback(
    <T,>(operation: () => Promise<T>): Promise<T> => {
      const result = storageQueueRef.current.then(operation);

      storageQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );

      return result;
    },
    [],
  );

  // Comenzar una operación de autenticación.
  const beginOperation = (): number => {
    if (initializingRef.current || operationRef.current) {
      throw new Error("Hay una operación de autenticación en proceso.");
    }

    operationRef.current = true;

    const version = ++sessionVersionRef.current;

    setLoading(true);
    setError(null);

    return version;
  };

  // Finalizar únicamente la operación correspondiente.
  const finishOperation = (version: number) => {
    if (sessionVersionRef.current === version) {
      operationRef.current = false;
      setLoading(false);
    }
  };

  // Guardar una sesión y actualizar el contexto.
  const persistSession = async (
    data: AuthSessionResponse,
    version: number,
  ): Promise<AuthSession> => {
    return enqueueStorage(async () => {
      if (sessionVersionRef.current !== version) {
        throw new Error("La operación de autenticación fue cancelada.");
      }

      const session = await sessionStorage.save(data);

      if (sessionVersionRef.current !== version) {
        throw new Error("La sesión cambió durante la autenticación.");
      }

      updateUser(session);

      return session;
    });
  };

  // Restaurar la sesión al iniciar la aplicación.
  useEffect(() => {
    let active = true;

    const version = sessionVersionRef.current;

    const restoreSession = async () => {
      try {
        const session = await enqueueStorage(() => sessionStorage.get());

        if (active && sessionVersionRef.current === version) {
          updateUser(session);
        }
      } catch {
        if (active && sessionVersionRef.current === version) {
          updateUser(null);

          setError("No se pudo recuperar la sesión.");
        }
      } finally {
        if (active) {
          initializingRef.current = false;
          setIsInitializing(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, [enqueueStorage, updateUser]);

  // Cerrar sesión y eliminar el almacenamiento local.
  const logout = useCallback(async (): Promise<void> => {
    const version = ++sessionVersionRef.current;

    operationRef.current = true;

    setLoading(true);
    setError(null);

    updateUser(null);

    try {
      await enqueueStorage(() => sessionStorage.clear());
    } catch {
      if (sessionVersionRef.current === version) {
        setError("No se pudo eliminar la sesión almacenada.");
      }
    } finally {
      if (sessionVersionRef.current === version) {
        operationRef.current = false;
        setLoading(false);
      }
    }
  }, [enqueueStorage, updateUser]);

  // Invalidar únicamente la instancia operativa que originó la consulta.
  // Invalidar únicamente la instancia operativa
  // que originó la consulta.
  const invalidateOperationalSession = useCallback(
    async (expectedSession: AuthOperationalSession): Promise<boolean> => {
      const current = userRef.current;

      if (current !== expectedSession || current.tipoSesion !== "OPERATIVA") {
        return false;
      }

      // Si estamos finalizando este mismo turno,
      // diferir la invalidación hasta conocer el resultado.
      if (closingShiftRef.current === expectedSession) {
        pendingInvalidationRef.current = true;

        return false;
      }

      await logout();

      return true;
    },
    [logout],
  );

  // Controlar la expiración de la sesión.
  useEffect(() => {
    if (!user) {
      return;
    }

    const checkExpiration = () => {
      // Evitar que un temporizador anterior
      // cierre una sesión recién sustituida.
      if (userRef.current === user && user.expiresAt <= Date.now()) {
        void logout();
      }
    };

    const remainingTime = user.expiresAt - Date.now();

    if (remainingTime <= 0) {
      checkExpiration();
      return;
    }

    const timeout = setTimeout(checkExpiration, remainingTime);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        checkExpiration();
      }
    });

    return () => {
      clearTimeout(timeout);
      subscription.remove();
    };
  }, [user, logout]);

  // Inicio de sesión tradicional.
  const login = async (
    credentials: LoginRequest,
  ): Promise<AuthSession | null> => {
    const correoLimpio = credentials.correo.trim().toLowerCase();

    if (!correoLimpio || !credentials.password.trim()) {
      setError("Por favor ingresa tu correo y contraseña.");

      return null;
    }

    let version: number;

    try {
      version = beginOperation();
    } catch {
      return null;
    }

    try {
      const data = await service.login({
        correo: correoLimpio,
        password: credentials.password,
      });

      return await persistSession(data, version);
    } catch (err: unknown) {
      if (sessionVersionRef.current === version) {
        setError(
          err instanceof Error ? err.message : "No se pudo iniciar sesión.",
        );
      }

      return null;
    } finally {
      finishOperation(version);
    }
  };

  // Registro de clientes.
  const register = async (
    payload: RegisterRequest,
    confirmPassword: string,
  ): Promise<AuthSession | null> => {
    const nombreLimpio = payload.nombre.trim();

    const correoLimpio = payload.correo.trim().toLowerCase();

    const passwordLimpio = payload.password.trim();

    if (!nombreLimpio || !correoLimpio || !passwordLimpio || !confirmPassword) {
      setError("Por favor, completa todos los campos.");

      return null;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setError("Ingresa un correo electrónico válido.");

      return null;
    }

    if (passwordLimpio.length < 8) {
      setError("Tu contraseña debe tener al menos 8 caracteres.");

      return null;
    }

    if (payload.password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");

      return null;
    }

    let version: number;

    try {
      version = beginOperation();
    } catch {
      return null;
    }

    try {
      const data = await service.register({
        nombre: nombreLimpio,
        correo: correoLimpio,
        password: payload.password,
      });

      return await persistSession(data, version);
    } catch (err: unknown) {
      if (sessionVersionRef.current === version) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo completar el registro.",
        );
      }

      return null;
    } finally {
      finishOperation(version);
    }
  };

  // Sustituir la sesión del gerente
  // por la sesión operativa del empleado.
  const replaceWithOperationalSession = async (
    data: AbrirTurnoResponse,
    expectedManagerToken: string,
  ): Promise<AuthOperationalSession> => {
    const currentSession = userRef.current;

    if (
      !currentSession ||
      currentSession.rol !== "GERENTE" ||
      currentSession.tipoSesion !== "NORMAL" ||
      currentSession.expiresAt <= Date.now() ||
      currentSession.accessToken !== expectedManagerToken
    ) {
      throw new Error("La sesión original del gerente ya no está disponible.");
    }

    if (
      !data ||
      data.rol !== "EMPLEADO" ||
      data.tipoSesion !== "OPERATIVA" ||
      data.accessToken === currentSession.accessToken
    ) {
      throw new Error(
        "La respuesta no corresponde a una sesión operativa válida.",
      );
    }

    const version = beginOperation();

    try {
      const session = await persistSession(data, version);

      if (session.tipoSesion !== "OPERATIVA") {
        throw new Error("No se pudo establecer la sesión operativa.");
      }

      return session;
    } catch (err: unknown) {
      if (sessionVersionRef.current === version) {
        setError("No se pudo establecer la sesión operativa.");
      }

      // Propagar el error para que la pantalla
      // de apertura pueda gestionar la recuperación.
      throw err;
    } finally {
      finishOperation(version);
    }
  };

  // Sustituir la sesión del supervisor por la sesión
  // operativa del empleado, conservando al supervisor.
  const replaceWithSupervisorOperationalSession = async (
    data: AbrirTurnoSupervisorResponse,
    expectedSupervisorToken: string,
  ): Promise<AuthOperationalSession> => {
    const currentSession = userRef.current;

    if (
      !currentSession ||
      currentSession.rol !== "SUPERVISOR" ||
      currentSession.tipoSesion !== "NORMAL" ||
      currentSession.expiresAt <= Date.now() ||
      currentSession.accessToken !== expectedSupervisorToken
    ) {
      throw new Error(
        "La sesión original del supervisor ya no está disponible.",
      );
    }

    if (
      !data ||
      data.rol !== "EMPLEADO" ||
      data.tipoSesion !== "OPERATIVA" ||
      data.accessToken === currentSession.accessToken ||
      !Number.isSafeInteger(data.supervisorId) ||
      data.supervisorId <= 0
    ) {
      throw new Error(
        "La respuesta no corresponde a una sesión operativa válida.",
      );
    }

    const version = beginOperation();

    try {
      return await enqueueStorage(async () => {
        if (sessionVersionRef.current !== version) {
          throw new Error("La operación de autenticación fue cancelada.");
        }

        const session = await sessionStorage.saveSupervisorOperationalSession(
          data,
          currentSession,
        );

        if (sessionVersionRef.current !== version) {
          throw new Error("La sesión cambió durante la autenticación.");
        }

        updateUser(session);

        return session;
      });
    } catch (err: unknown) {
      if (sessionVersionRef.current === version) {
        setError("No se pudo establecer la sesión operativa.");
      }

      throw err;
    } finally {
      finishOperation(version);
    }
  };

  // Recuperar al supervisor después de confirmar
  // el cierre del turno operativo en el backend.
  // =====================================================
  // Finalizar turno iniciado por supervisor y recuperar
  // la sesión supervisora únicamente tras el cierre.
  // =====================================================

  const finalizeSupervisorShift = async (
    expectedSession: AuthOperationalSession,
    nip: string,
  ): Promise<boolean> => {
    const currentSession = userRef.current;

    // Validar que seguimos trabajando con la misma sesión.
    if (
      !currentSession ||
      currentSession !== expectedSession ||
      currentSession.tipoSesion !== "OPERATIVA" ||
      currentSession.rol !== "EMPLEADO" ||
      currentSession.gerenteId !== null ||
      typeof currentSession.supervisorId !== "number" ||
      !Number.isSafeInteger(currentSession.supervisorId) ||
      currentSession.supervisorId <= 0 ||
      currentSession.expiresAt <= Date.now()
    ) {
      throw new Error("No existe una sesión operativa de supervisor válida.");
    }

    // Validar exclusivamente el formato del NIP.
    if (!/^[0-9]{4}$/.test(nip)) {
      throw new Error("El NIP debe contener exactamente cuatro dígitos.");
    }

    const version = beginOperation();

    closingShiftRef.current = expectedSession;
    pendingInvalidationRef.current = false;

    let cierreConfirmado = false;

    try {
      // =================================================
      // 1. Solicitar el cierre al backend.
      // =================================================

      const response = await cerrarTurnoNip(expectedSession.accessToken, {
        nip,
      });

      // =================================================
      // 2. Validar la respuesta del servidor.
      // =================================================

      if (
        !response ||
        response.exito !== true ||
        response.codigo !== "SHIFT_CLOSED" ||
        response.estado !== "FINALIZADO" ||
        response.turnoId !== expectedSession.turnoId ||
        response.empleadoId !== expectedSession.empleadoId ||
        response.sucursalId !== expectedSession.sucursalId ||
        typeof response.fechaFin !== "string" ||
        !Number.isFinite(Date.parse(response.fechaFin))
      ) {
        throw new Error("No fue posible confirmar el cierre del turno.");
      }

      cierreConfirmado = true;

      // Verificar que la sesión no haya cambiado
      // mientras esperábamos la respuesta.
      if (
        sessionVersionRef.current !== version ||
        userRef.current !== expectedSession
      ) {
        return false;
      }

      // =================================================
      // 3. Recuperar la sesión supervisora almacenada.
      // =================================================

      return await enqueueStorage(async () => {
        if (
          sessionVersionRef.current !== version ||
          userRef.current !== expectedSession
        ) {
          return false;
        }

        const supervisor =
          await sessionStorage.restoreSupervisorSession(expectedSession);

        if (sessionVersionRef.current !== version) {
          return false;
        }

        // Si la sesión supervisora expiró o no existe,
        // regresar al modo invitado.
        if (!supervisor || supervisor.expiresAt <= Date.now()) {
          await sessionStorage.clear();

          if (sessionVersionRef.current === version) {
            updateUser(null);
          }

          return false;
        }

        // =================================================
        // 4. Activar nuevamente al supervisor.
        // =================================================

        updateUser(supervisor);

        return true;
      });
    } catch (err: unknown) {
      // Si el turno ya terminó, no debemos conservar
      // una sesión operativa que dejó de ser válida.
      if (
        sessionVersionRef.current === version &&
        userRef.current === expectedSession &&
        (cierreConfirmado || pendingInvalidationRef.current)
      ) {
        await logout();
      }

      if (sessionVersionRef.current === version) {
        setError(
          err instanceof Error
            ? err.message
            : "No fue posible finalizar el turno.",
        );
      }

      throw err;
    } finally {
      if (closingShiftRef.current === expectedSession) {
        closingShiftRef.current = null;
        pendingInvalidationRef.current = false;
      }

      finishOperation(version);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isInitializing,
        isAuthenticated,
        login,
        register,
        replaceWithOperationalSession,
        replaceWithSupervisorOperationalSession,
        finalizeSupervisorShift,
        logout,
        invalidateOperationalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
