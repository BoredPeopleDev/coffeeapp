
import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
} from "react";

export type Grupo = {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: string;
  cantidad: number;
  habilitado: boolean;
};

const gruposIniciales: Grupo[] = [
  {
    id: "1",
    nombre: "Todos los clientes",
    descripcion: "Clientes activos de CAFILOVERS",
    tipo: "General",
    cantidad: 856,
    habilitado: true,
  },
  {
    id: "2",
    nombre: "Clientes frecuentes",
    descripcion: "Clientes con visitas recurrentes",
    tipo: "Frecuencia",
    cantidad: 320,
    habilitado: true,
  },
  {
    id: "3",
    nombre: "Clientes inactivos",
    descripcion: "Clientes sin visitas recientes",
    tipo: "Inactividad",
    cantidad: 125,
    habilitado: true,
  },
  {
    id: "4",
    nombre: "Sucursal principal",
    descripcion: "Clientes de la sucursal principal",
    tipo: "Sucursal",
    cantidad: 480,
    habilitado: true,
  },
  {
    id: "5",
    nombre: "Segunda sucursal",
    descripcion: "Clientes de la segunda sucursal",
    tipo: "Sucursal",
    cantidad: 376,
    habilitado: true,
  },
];

type GruposContextType = {
  grupos: Grupo[];
  agregarGrupo: (grupo: Grupo) => void;
  cambiarEstadoGrupo: (id: string) => void;
  quitarGrupo: (id: string) => void;
};

const GruposContext = createContext<GruposContextType | undefined>(
  undefined
);

export function GruposProvider({ children }: { children: ReactNode }) {
  const [grupos, setGrupos] = useState<Grupo[]>(gruposIniciales);

  const agregarGrupo = (nuevoGrupo: Grupo) => {
    setGrupos((actuales) => [...actuales, nuevoGrupo]);
  };

  const cambiarEstadoGrupo = (id: string) => {
    setGrupos((actuales) =>
      actuales.map((grupo) =>
        grupo.id === id
          ? { ...grupo, habilitado: !grupo.habilitado }
          : grupo
      )
    );
  };

  const quitarGrupo = (id: string) => {
    setGrupos((actuales) =>
      actuales.filter((grupo) => grupo.id !== id)
    );
  };

  return (
    <GruposContext.Provider
      value={{
        grupos,
        agregarGrupo,
        cambiarEstadoGrupo,
        quitarGrupo,
      }}
    >
      {children}
    </GruposContext.Provider>
  );
}

export function useGrupos() {
  const context = useContext(GruposContext);

  if (!context) {
    throw new Error(
      "useGrupos debe utilizarse dentro de GruposProvider"
    );
  }

  return context;
}
