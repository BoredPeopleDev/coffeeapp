import {
    createContext,
    ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { AppState } from "react-native";

import { ApiError } from "../../../shared/api/httpClient";
import { useAuth } from "../../auth/hooks/useAuth";
import { profileApi } from "../api/profileApi";
import { IProfileService } from "../services/IProfileService";
import { ClienteMeResponse } from "../types/profile.types";

interface ProfileContextValue {
  profile: ClienteMeResponse | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
}

interface ProfileProviderProps {
  children: ReactNode;
  service?: IProfileService;
}

interface ProfileState {
  token: string | null;
  profile: ClienteMeResponse | null;
  loading: boolean;
  error: string | null;
}

const INITIAL_STATE: ProfileState = {
  token: null,
  profile: null,
  loading: false,
  error: null,
};

export const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({
  children,
  service = profileApi,
}: ProfileProviderProps) {
  const { user, isClient, isInitializing, logout } = useAuth();

  const [state, setState] = useState<ProfileState>(INITIAL_STATE);

  const requestId = useRef(0);

  const accessToken =
    !isInitializing && isClient ? (user?.accessToken ?? null) : null;

  const refreshProfile = useCallback(async (): Promise<void> => {
    const currentRequest = ++requestId.current;

    if (!accessToken) {
      setState(INITIAL_STATE);
      return;
    }

    setState((previous) => ({
      token: accessToken,
      profile: previous.token === accessToken ? previous.profile : null,
      loading: true,
      error: null,
    }));

    try {
      const data = await service.obtenerMiPerfil(accessToken);

      if (currentRequest !== requestId.current) {
        return;
      }

      setState({
        token: accessToken,
        profile: data,
        loading: false,
        error: null,
      });
    } catch (err: unknown) {
      if (currentRequest !== requestId.current) {
        return;
      }

      if (err instanceof ApiError && err.status === 401) {
        setState(INITIAL_STATE);
        await logout();
        return;
      }

      setState({
        token: accessToken,
        profile: null,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : "No fue posible consultar el perfil.",
      });
    }
  }, [accessToken, service, logout]);

  useEffect(() => {
    void refreshProfile();

    return () => {
      requestId.current++;
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void refreshProfile();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [accessToken, refreshProfile]);

  const belongsToSession = accessToken !== null && state.token === accessToken;

  const profile = belongsToSession ? state.profile : null;

  const loading = accessToken !== null && (!belongsToSession || state.loading);

  const error = belongsToSession ? state.error : null;

  return (
    <ProfileContext.Provider
      value={{
        profile,
        loading,
        error,
        refreshProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}
