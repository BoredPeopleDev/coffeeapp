import type {
  IdentificarClienteRequest, IdentificarClienteResponse,
  ValidarTicketRequest, ValidarTicketResponse,
  RegistrarCompraRequest, RegistrarCompraResponse,
} from "../types/employeePurchase.types";

export interface IEmployeePurchaseService {
  identificarCliente(accessToken: string, request: IdentificarClienteRequest, signal?: AbortSignal): Promise<IdentificarClienteResponse>;
  validarTicket(accessToken: string, request: ValidarTicketRequest, signal?: AbortSignal): Promise<ValidarTicketResponse>;
  registrarCompra(accessToken: string, request: RegistrarCompraRequest): Promise<RegistrarCompraResponse>;
}
