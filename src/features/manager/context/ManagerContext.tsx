import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "../../auth/hooks/useAuth";

import { managerApi } from "../api/managerApi";

import { ApiError } from "../../../shared/api/httpClient";
import type { AuthOperationalSession } from "../../auth/types/auth.types";
import type {
  AbrirTurnoRequest,
  IManagerService,
} from "../services/IManagerService";

import {
  CerrarTurnoResponse,
  EmpleadoSucursalResponse,
  SucursalGerenteResponse,
  TurnoActivoResponse,
} from "../types/manager.types";

import { Cafeteria, cafeteriasDemo } from "../data/cafeteriasDemo";

interface ManagerContextType {
  // Compatibilidad temporal con datos simulados.
  cafeterias: Cafeteria[];

  actualizarCafeteria: (id: number, cambios: Partial<Cafeteria>) => void;

  // Datos reales.
  sucursales: SucursalGerenteResponse[];

  turnosActivos: TurnoActivoResponse[];

  empleados: EmpleadoSucursalResponse[];

  sucursalSeleccionadaId: number | null;

  // Estados de carga.
  loadingSucursales: boolean;

  loadingTurnos: boolean;

  loadingEmpleados: boolean;

  cerrandoTurnoId: number | null;
  abriendoTurno: boolean;

  // Estados de error.
  errorSucursales: string | null;

  errorTurnos: string | null;

  errorEmpleados: string | null;

  errorCerrarTurno: string | null;
  errorAbrirTurno: string | null;

  // Operaciones.
  cargarSucursales: () => Promise<void>;

  cargarTurnosActivos: () => Promise<void>;

  cargarEmpleados: (sucursalId: number) => Promise<void>;

  cerrarTurno: (turnoId: number) => Promise<CerrarTurnoResponse>;

  abrirTurno: (payload: AbrirTurnoRequest) => Promise<AuthOperationalSession>;
  limpiarErrorAbrirTurno: () => void;

  actualizarDatos: () => Promise<void>;
}

const ManagerContext = createContext<ManagerContextType | undefined>(undefined);

interface ManagerProviderProps {
  children: ReactNode;
  service?: IManagerService;
}

export function ManagerProvider({
  children,
  service = managerApi,
}: ManagerProviderProps) {
  const { user, isManager, isInitializing, replaceWithOperationalSession } =
    useAuth();

  const accessToken =
    !isInitializing && isManager ? (user?.accessToken ?? null) : null;

  // ==========================================
  // DATOS SIMULADOS
  // ==========================================

  const [cafeterias, setCafeterias] = useState<Cafeteria[]>(cafeteriasDemo);

  const actualizarCafeteria = (id: number, cambios: Partial<Cafeteria>) => {
    setCafeterias((actuales) =>
      actuales.map((cafeteria) =>
        cafeteria.id === id ? { ...cafeteria, ...cambios } : cafeteria,
      ),
    );
  };

  // ==========================================
  // DATOS REALES
  // ==========================================

  const [sucursales, setSucursales] = useState<SucursalGerenteResponse[]>([]);

  const [turnosActivos, setTurnosActivos] = useState<TurnoActivoResponse[]>([]);

  const [empleados, setEmpleados] = useState<EmpleadoSucursalResponse[]>([]);

  const [sucursalSeleccionadaId, setSucursalSeleccionadaId] = useState<
    number | null
  >(null);

  // ==========================================
  // ESTADOS DE CARGA
  // ==========================================

  const [loadingSucursales, setLoadingSucursales] = useState(false);

  const [loadingTurnos, setLoadingTurnos] = useState(false);

  const [loadingEmpleados, setLoadingEmpleados] = useState(false);

  const [cerrandoTurnoId, setCerrandoTurnoId] = useState<number | null>(null);
  const [abriendoTurno, setAbriendoTurno] = useState(false);

  // ==========================================
  // ESTADOS DE ERROR
  // ==========================================

  const [errorSucursales, setErrorSucursales] = useState<string | null>(null);

  const [errorTurnos, setErrorTurnos] = useState<string | null>(null);

  const [errorEmpleados, setErrorEmpleados] = useState<string | null>(null);

  const [errorCerrarTurno, setErrorCerrarTurno] = useState<string | null>(null);
  const [errorAbrirTurno, setErrorAbrirTurno] = useState<string | null>(null);

  // ==========================================
  // CONTROL DE SOLICITUDES ASINCRONAS
  // ==========================================

  const solicitudSucursalesRef = useRef(0);

  const solicitudTurnosRef = useRef(0);

  const solicitudEmpleadosRef = useRef(0);

  const sesionVersionRef = useRef(0);

  const sucursalSeleccionadaRef = useRef<number | null>(null);

  const cierreEnProcesoRef = useRef<number | null>(null);
  const aperturaEnProcesoRef = useRef(false);

  // ==========================================
  // CONSULTAR SUCURSALES
  // ==========================================

  const cargarSucursales = useCallback(async (): Promise<void> => {
    if (!accessToken) return;

    const solicitudId = ++solicitudSucursalesRef.current;

    setLoadingSucursales(true);
    setErrorSucursales(null);

    try {
      const data = await service.obtenerSucursales(accessToken);

      if (solicitudId !== solicitudSucursalesRef.current) return;

      if (!Array.isArray(data)) {
        throw new Error("La respuesta de sucursales no es válida.");
      }

      setSucursales(data);
    } catch (err: unknown) {
      if (solicitudId !== solicitudSucursalesRef.current) return;

      setErrorSucursales(
        err instanceof Error
          ? err.message
          : "No fue posible consultar las sucursales.",
      );
    } finally {
      if (solicitudId === solicitudSucursalesRef.current) {
        setLoadingSucursales(false);
      }
    }
  }, [accessToken, service]);

  // ==========================================
  // CONSULTAR TURNOS ACTIVOS
  // ==========================================

  const cargarTurnosActivos = useCallback(async (): Promise<void> => {
    if (!accessToken) return;

    const solicitudId = ++solicitudTurnosRef.current;

    setLoadingTurnos(true);
    setErrorTurnos(null);

    try {
      const data = await service.obtenerTurnosActivos(accessToken);

      if (solicitudId !== solicitudTurnosRef.current) return;

      if (!Array.isArray(data)) {
        throw new Error("La respuesta de turnos activos no es válida.");
      }

      setTurnosActivos(data);
    } catch (err: unknown) {
      if (solicitudId !== solicitudTurnosRef.current) return;

      setErrorTurnos(
        err instanceof Error
          ? err.message
          : "No fue posible consultar los turnos activos.",
      );
    } finally {
      if (solicitudId === solicitudTurnosRef.current) {
        setLoadingTurnos(false);
      }
    }
  }, [accessToken, service]);

  // ==========================================
  // CONSULTAR EMPLEADOS POR SUCURSAL
  // ==========================================

  const cargarEmpleados = useCallback(
    async (sucursalId: number): Promise<void> => {
      if (!accessToken) return;

      if (!Number.isSafeInteger(sucursalId) || sucursalId <= 0) {
        solicitudEmpleadosRef.current++;

        sucursalSeleccionadaRef.current = null;

        setSucursalSeleccionadaId(null);
        setEmpleados([]);
        setLoadingEmpleados(false);

        setErrorEmpleados("El identificador de la sucursal no es válido.");

        return;
      }

      const solicitudId = ++solicitudEmpleadosRef.current;

      // Evitar mostrar empleados de otra sucursal.
      if (sucursalSeleccionadaRef.current !== sucursalId) {
        setEmpleados([]);
      }

      sucursalSeleccionadaRef.current = sucursalId;

      setSucursalSeleccionadaId(sucursalId);

      setLoadingEmpleados(true);
      setErrorEmpleados(null);

      try {
        const data = await service.obtenerEmpleadosPorSucursal(
          accessToken,
          sucursalId,
        );

        if (solicitudId !== solicitudEmpleadosRef.current) return;

        if (
          !Array.isArray(data) ||
          data.some((empleado) => empleado.sucursalId !== sucursalId)
        ) {
          throw new Error("La respuesta de empleados no es válida.");
        }

        setEmpleados(data);
      } catch (err: unknown) {
        if (solicitudId !== solicitudEmpleadosRef.current) return;

        setErrorEmpleados(
          err instanceof Error
            ? err.message
            : "No fue posible consultar los empleados.",
        );
      } finally {
        if (solicitudId === solicitudEmpleadosRef.current) {
          setLoadingEmpleados(false);
        }
      }
    },
    [accessToken, service],
  );

  // ==========================================
  // ABRIR TURNO OPERATIVO
  // ==========================================

  const limpiarErrorAbrirTurno = useCallback(() => {
    setErrorAbrirTurno(null);
  }, []);

  const abrirTurno = useCallback(
    async (payload: AbrirTurnoRequest): Promise<AuthOperationalSession> => {
      if (
        !accessToken ||
        !user ||
        user.rol !== "GERENTE" ||
        user.tipoSesion !== "NORMAL" ||
        user.expiresAt <= Date.now()
      ) {
        throw new Error("No existe una sesión válida de gerente.");
      }
      if (aperturaEnProcesoRef.current || cierreEnProcesoRef.current !== null) {
        throw new Error("Ya existe una operación de turno en proceso.");
      }
      if (
        !Number.isSafeInteger(payload.empleadoId) ||
        payload.empleadoId <= 0 ||
        !Number.isSafeInteger(payload.sucursalId) ||
        payload.sucursalId <= 0
      ) {
        throw new Error("Los datos del empleado o sucursal no son válidos.");
      }
      if (typeof payload.nip !== "string" || !/^[0-9]{4}$/.test(payload.nip)) {
        throw new Error("El NIP debe contener cuatro dígitos.");
      }
      const sucursal = sucursales.find(
        (item) => item.sucursalId === payload.sucursalId,
      );
      if (!sucursal || loadingSucursales || errorSucursales) {
        throw new Error("Consulta nuevamente las sucursales disponibles.");
      }
      if (
        sucursalSeleccionadaRef.current !== payload.sucursalId ||
        loadingEmpleados ||
        errorEmpleados
      ) {
        throw new Error("Consulta nuevamente los empleados de la sucursal.");
      }
      const empleado = empleados.find(
        (item) =>
          item.empleadoId === payload.empleadoId &&
          item.sucursalId === payload.sucursalId,
      );
      if (!empleado)
        throw new Error("El empleado seleccionado no está disponible.");
      if (!empleado.nipConfigurado)
        throw new Error("El empleado todavía no tiene un NIP configurado.");
      if (empleado.turnoActivo)
        throw new Error("El empleado ya tiene un turno activo.");

      const sesionVersion = sesionVersionRef.current;
      aperturaEnProcesoRef.current = true;
      setAbriendoTurno(true);
      setErrorAbrirTurno(null);
      let aperturaConfirmada = false;

      try {
        const response = await service.abrirTurno(accessToken, payload);
        aperturaConfirmada = true;
        if (
          !response ||
          response.rol !== "EMPLEADO" ||
          response.tipoSesion !== "OPERATIVA" ||
          response.empleadoId !== payload.empleadoId ||
          response.sucursalId !== payload.sucursalId ||
          !Number.isSafeInteger(response.turnoId) ||
          response.turnoId <= 0
        ) {
          throw new Error("No fue posible verificar la sesión operativa.");
        }
        if (sesionVersion !== sesionVersionRef.current) {
          throw new Error("La sesión del gerente cambió durante la apertura.");
        }
        return await replaceWithOperationalSession(response, accessToken);
      } catch (err: unknown) {
        let mensaje =
          "No fue posible confirmar el resultado de la apertura. Consulta los turnos activos antes de reintentar.";
        if (aperturaConfirmada) {
          mensaje =
            "El servidor respondió a la apertura, pero no fue posible establecer la sesión operativa. Consulta los turnos activos antes de intentar nuevamente.";
        } else if (err instanceof ApiError) {
          switch (err.code) {
            case "INVALID_PIN":
              mensaje = "El NIP ingresado es incorrecto.";
              break;
            case "PIN_BLOCKED":
              mensaje = "El NIP está bloqueado temporalmente.";
              break;
            case "PIN_NOT_CONFIGURED":
              mensaje = "El empleado no tiene un NIP configurado.";
              break;
            case "ACTIVE_SHIFT_EXISTS":
              mensaje = "El empleado ya tiene un turno activo.";
              break;
            case "EMPLOYEE_NOT_AVAILABLE":
              mensaje = "El empleado ya no está disponible.";
              break;
            case "MANAGER_ACCESS_DENIED":
            case "BRANCH_ACCESS_DENIED":
              mensaje = "No tienes autorización para abrir este turno.";
              break;
            case "INVALID_PARAMETERS":
              mensaje = "Los datos de apertura no son válidos.";
              break;
            default:
              if (err.status === 401)
                mensaje = "Tu sesión expiró o ya no es válida.";
              else if (err.status === 429)
                mensaje = "El NIP está bloqueado temporalmente.";
          }
        }
        if (sesionVersion === sesionVersionRef.current) {
          setErrorAbrirTurno(mensaje);
          const consultas: Promise<void>[] = [cargarTurnosActivos()];
          const sucursalActual = sucursalSeleccionadaRef.current;
          if (sucursalActual !== null)
            consultas.push(cargarEmpleados(sucursalActual));
          await Promise.all(consultas);
        }
        throw new Error(mensaje);
      } finally {
        if (sesionVersion === sesionVersionRef.current) {
          aperturaEnProcesoRef.current = false;
          setAbriendoTurno(false);
        }
      }
    },
    [
      accessToken,
      user,
      service,
      sucursales,
      empleados,
      loadingSucursales,
      errorSucursales,
      loadingEmpleados,
      errorEmpleados,
      replaceWithOperationalSession,
      cargarTurnosActivos,
      cargarEmpleados,
    ],
  );

  // ==========================================
  // CERRAR TURNO REMOTAMENTE
  // ==========================================

  const cerrarTurno = useCallback(
    async (turnoId: number): Promise<CerrarTurnoResponse> => {
      if (!accessToken) {
        throw new Error("No existe una sesión válida de gerente.");
      }

      if (!Number.isSafeInteger(turnoId) || turnoId <= 0) {
        throw new Error("El identificador del turno no es válido.");
      }

      // Evitar solicitudes de cierre simultáneas.
      if (cierreEnProcesoRef.current !== null || aperturaEnProcesoRef.current) {
        throw new Error("Ya existe una operación de turno en proceso.");
      }

      const sesionVersion = sesionVersionRef.current;

      cierreEnProcesoRef.current = turnoId;

      setCerrandoTurnoId(turnoId);
      setErrorCerrarTurno(null);

      try {
        const response = await service.cerrarTurno(accessToken, turnoId);

        if (
          !response ||
          response.exito !== true ||
          response.turnoId !== turnoId ||
          response.estado !== "FINALIZADO"
        ) {
          throw new Error("No fue posible verificar la respuesta del cierre.");
        }

        if (sesionVersion !== sesionVersionRef.current) {
          return response;
        }

        // El backend confirmó el cierre.
        // Invalidar consultas anteriores de turnos.
        solicitudTurnosRef.current++;

        setTurnosActivos((actuales) =>
          actuales.filter((turno) => turno.turnoId !== turnoId),
        );

        // Consultar nuevamente el estado real.
        const consultas: Promise<void>[] = [cargarTurnosActivos()];

        const sucursalActual = sucursalSeleccionadaRef.current;

        if (sucursalActual === response.sucursalId) {
          consultas.push(cargarEmpleados(sucursalActual));
        }

        await Promise.all(consultas);

        return response;
      } catch (err: unknown) {
        if (sesionVersion === sesionVersionRef.current) {
          setErrorCerrarTurno(
            err instanceof Error
              ? err.message
              : "No fue posible finalizar el turno.",
          );

          // Consultar el estado real incluso si
          // se perdió la respuesta del servidor.
          const consultas: Promise<void>[] = [cargarTurnosActivos()];

          const sucursalActual = sucursalSeleccionadaRef.current;

          if (sucursalActual !== null) {
            consultas.push(cargarEmpleados(sucursalActual));
          }

          await Promise.all(consultas);
        }

        // Permitir que la pantalla gestione el error.
        throw err;
      } finally {
        if (sesionVersion === sesionVersionRef.current) {
          cierreEnProcesoRef.current = null;
          setCerrandoTurnoId(null);
        }
      }
    },
    [accessToken, service, cargarTurnosActivos, cargarEmpleados],
  );

  // ==========================================
  // ACTUALIZAR INFORMACION
  // ==========================================

  const actualizarDatos = useCallback(async (): Promise<void> => {
    const consultas: Promise<void>[] = [
      cargarSucursales(),
      cargarTurnosActivos(),
    ];

    const sucursalActual = sucursalSeleccionadaRef.current;

    if (sucursalActual !== null) {
      consultas.push(cargarEmpleados(sucursalActual));
    }

    await Promise.all(consultas);
  }, [cargarSucursales, cargarTurnosActivos, cargarEmpleados]);

  // ==========================================
  // CARGA AUTOMATICA SEGUN LA SESION
  // ==========================================

  useEffect(() => {
    sesionVersionRef.current++;

    solicitudSucursalesRef.current++;
    solicitudTurnosRef.current++;
    solicitudEmpleadosRef.current++;

    sucursalSeleccionadaRef.current = null;
    cierreEnProcesoRef.current = null;
    aperturaEnProcesoRef.current = false;

    setSucursales([]);
    setTurnosActivos([]);
    setEmpleados([]);

    setSucursalSeleccionadaId(null);
    setCerrandoTurnoId(null);
    setAbriendoTurno(false);

    setErrorSucursales(null);
    setErrorTurnos(null);
    setErrorEmpleados(null);
    setErrorCerrarTurno(null);
    setErrorAbrirTurno(null);

    setLoadingSucursales(false);
    setLoadingTurnos(false);
    setLoadingEmpleados(false);

    if (accessToken) {
      void actualizarDatos();
    }

    return () => {
      sesionVersionRef.current++;

      solicitudSucursalesRef.current++;
      solicitudTurnosRef.current++;
      solicitudEmpleadosRef.current++;
    };
  }, [accessToken, actualizarDatos]);

  // ==========================================
  // PROVEEDOR DEL CONTEXTO
  // ==========================================

  return (
    <ManagerContext.Provider
      value={{
        cafeterias,
        actualizarCafeteria,

        sucursales,
        turnosActivos,
        empleados,
        sucursalSeleccionadaId,

        loadingSucursales,
        loadingTurnos,
        loadingEmpleados,
        cerrandoTurnoId,
        abriendoTurno,

        errorSucursales,
        errorTurnos,
        errorEmpleados,
        errorCerrarTurno,
        errorAbrirTurno,

        cargarSucursales,
        cargarTurnosActivos,
        cargarEmpleados,
        cerrarTurno,
        abrirTurno,
        limpiarErrorAbrirTurno,
        actualizarDatos,
      }}
    >
      {children}
    </ManagerContext.Provider>
  );
}

// ==========================================
// HOOK DEL MODULO DE GERENTE
// ==========================================

export function useManager() {
  const context = useContext(ManagerContext);

  if (!context) {
    throw new Error("useManager debe utilizarse dentro de ManagerProvider");
  }

  return context;
}
