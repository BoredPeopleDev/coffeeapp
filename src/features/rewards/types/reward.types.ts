export interface RecompensaResponse {
  recompensaId: number;
  cafeteriaId: number;
  cafeteriaNombre: string;
  nombre: string;
  descripcion: string | null;
  costoPuntos: number;
  puntosDisponibles: number;
  sellosActuales: number;
  sellosMeta: number;
  disponibleParaCanje: boolean;
  motivo: string | null;
}
