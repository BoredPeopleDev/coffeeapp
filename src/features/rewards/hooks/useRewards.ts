import { useCallback, useRef, useState } from "react";

import { obtenerRecompensas } from "../api/rewardsApi";

import type { RecompensaResponse } from "../types/reward.types";

interface RewardsState {
  token: string;
  rows: RecompensaResponse[];
  loading: boolean;
  error: string | null;
}

export function useRewards(token: string | null) {
  const [state, setState] = useState<RewardsState | null>(null);

  const active = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    active.current?.abort();
    active.current = null;
  }, []);

  const refresh = useCallback(async () => {
    cancel();

    if (!token) return;

    const controller = new AbortController();

    active.current = controller;

    setState({
      token,
      rows: [],
      loading: true,
      error: null,
    });

    try {
      const rows = await obtenerRecompensas(token, controller.signal);

      if (active.current === controller) {
        setState({
          token,
          rows,
          loading: false,
          error: null,
        });
      }
    } catch (error) {
      if (active.current === controller) {
        setState({
          token,
          rows: [],
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : "No fue posible consultar el catálogo.",
        });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
      }
    }
  }, [token, cancel]);

  const current = token && state?.token === token ? state : null;

  return {
    rows: current?.rows ?? [],
    loading: !!token && (current?.loading ?? true),
    error: current?.error ?? null,
    refresh,
    cancel,
  };
}
