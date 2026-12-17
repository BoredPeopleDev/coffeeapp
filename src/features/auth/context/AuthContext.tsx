import { createContext, useCallback, useEffect, useRef, useState } from "react";

import type { ReactNode } from "react";

import { AppState } from "react-native";

import { authApi } from "../api/authApi";
import type { IAuthService } from "../services/IAuthService";
import { sessionStorage } from "../services/sessionStorage";

import type {
  AbrirTurnoResponse,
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

  replaceWithOperationalSession: (
    data: AbrirTurnoResponse,
    expectedManagerToken: string,
  ) => Promise<AuthOperationalSession>;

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
  const invalidateOperationalSession = useCallback(
    async (expectedSession: AuthOperationalSession): Promise<boolean> => {
      const current = userRef.current;

      if (current !== expectedSession || current.tipoSesion !== "OPERATIVA") {
        return false;
      }

      // logout actualiza userRef sincrónicamente antes del primer await.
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
        logout,
        invalidateOperationalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
