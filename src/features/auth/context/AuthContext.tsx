import {
  createContext,
  ReactNode,
  useCallback,
  useEffect,
  useState,
} from "react";
import { AppState } from "react-native";

import { authApi } from "../api/authApi";
import { IAuthService } from "../services/IAuthService";
import { sessionStorage } from "../services/sessionStorage";

import {
  AuthSession,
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

  logout: () => Promise<void>;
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

  const isAuthenticated = user !== null && user.expiresAt > Date.now();

  // Restaurar la sesión al iniciar la aplicación.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const session = await sessionStorage.get();

        if (active) {
          setUser(session);
        }
      } catch {
        if (active) {
          setUser(null);
          setError("No se pudo recuperar la sesión.");
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Cerrar sesión y eliminar el almacenamiento local.
  const logout = useCallback(async (): Promise<void> => {
    setUser(null);
    setError(null);

    try {
      await sessionStorage.clear();
    } catch {
      setError("No se pudo eliminar la sesión almacenada.");
    }
  }, []);

  // Controlar la expiración de la sesión.
  useEffect(() => {
    if (!user) {
      return;
    }

    const checkExpiration = () => {
      if (user.expiresAt <= Date.now()) {
        void logout();
      }
    };

    const remainingTime = user.expiresAt - Date.now();

    if (remainingTime <= 0) {
      void logout();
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

  // Inicio de sesión.
  const login = async (
    credentials: LoginRequest,
  ): Promise<AuthSession | null> => {
    const correoLimpio = credentials.correo.trim().toLowerCase();

    if (!correoLimpio || !credentials.password.trim()) {
      setError("Por favor ingresa tu correo y contraseña.");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await service.login({
        correo: correoLimpio,
        password: credentials.password,
      });

      const session = await sessionStorage.save(data);

      setUser(session);

      return session;
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "No se pudo iniciar sesión.",
      );

      return null;
    } finally {
      setLoading(false);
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

    setLoading(true);
    setError(null);

    try {
      const data = await service.register({
        nombre: nombreLimpio,
        correo: correoLimpio,
        password: payload.password,
      });

      const session = await sessionStorage.save(data);

      setUser(session);

      return session;
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo completar el registro.",
      );

      return null;
    } finally {
      setLoading(false);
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
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
