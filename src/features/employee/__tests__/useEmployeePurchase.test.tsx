import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { act, cleanup, renderHook } from "@testing-library/react-native";
import { ApiError } from "../../../shared/api/httpClient";
import type { AuthOperationalSession } from "../../auth/types/auth.types";
import {
    useEmployeePurchase,
    type PurchaseOptions,
} from "../hooks/useEmployeePurchase";
import type { IEmployeePurchaseService } from "../services/IEmployeePurchaseService";

const session: AuthOperationalSession = {
  id: "employee",
  mensaje: "",
  nombre: "Empleado",
  correo: "test@example.com",
  rol: "EMPLEADO",
  tipoSesion: "OPERATIVA",
  accessToken: "token-test",
  tokenType: "Bearer",
  expiresIn: 3600,
  expiresAt: 0,
  turnoId: 1,
  empleadoId: 3,
  sucursalId: 6,
  gerenteId: 1,
  fechaInicio: "2026-12-13T12:00:00Z",
};
const codigoQr = "65c0a925-0ae8-4de7-8ebc-54e15a5df1d4";
const cliente = {
  clienteId: "43c4c4b1-a06d-42bb-bef3-094217dd926c",
  nombre: "Cliente",
  sellosActuales: 1,
  sellosMeta: 8,
  puntosAcumulados: 36,
  tarjetaCompletada: false,
};
const ticket = {
  ticketId: 10,
  numeroTicket: "DEMO-010",
  clienteId: cliente.clienteId,
  sucursalId: 6,
  productos: [
    {
      productoId: 1,
      nombre: "Cafe",
      cantidad: 1,
      precioUnitario: 40,
      puntosUnitarios: 8,
      subtotal: 40,
      puntos: 8,
    },
  ],
  cantidadProductos: 1,
  totalCompra: 40,
  puntosOtorgados: 8,
};
const compra = {
  compraId: 1,
  clienteId: cliente.clienteId,
  sucursalId: 6,
  numeroOrden: ticket.numeroTicket,
  totalCompra: 40,
  puntosOtorgados: 8,
  puntosAcumulados: 44,
  selloOtorgado: true,
  sellosActuales: 2,
  sellosMeta: 8,
  tarjetaCompletada: false,
  motivoSello: "OTORGADO",
};
const service = {
  identificarCliente: jest.fn<IEmployeePurchaseService["identificarCliente"]>(),
  validarTicket: jest.fn<IEmployeePurchaseService["validarTicket"]>(),
  registrarCompra: jest.fn<IEmployeePurchaseService["registrarCompra"]>(),
};
let options: PurchaseOptions;
beforeEach(() => {
  jest.resetAllMocks();
  options = {
    session: { ...session, expiresAt: Date.now() + 3600000 },
    puedeOperar: true,
    revalidandoTurno: false,
    service,
  };
  service.identificarCliente.mockResolvedValue(cliente);
  service.validarTicket.mockResolvedValue(ticket);
  service.registrarCompra.mockResolvedValue(compra);
});
afterEach(async () => {
  await cleanup();
});
async function montar() {
  return await renderHook(
    (props: PurchaseOptions) => useEmployeePurchase(props),
    { initialProps: options },
  );
}
async function preparado() {
  const h = await montar();
  await act(async () => {
    await h.result.current.identificarCliente(codigoQr);
  });
  await act(async () => {
    await h.result.current.validarTicket(ticket.numeroTicket);
  });
  return h;
}
test("flujo exitoso", async () => {
  const h = await preparado();
  expect(h.result.current.estado).toBe("TICKET_VALIDADO");
  await act(async () => {
    await h.result.current.registrarCompra();
  });
  expect(h.result.current.resultado).toEqual(compra);
  expect(service.registrarCompra).toHaveBeenCalledWith("token-test", {
    codigoQr,
    numeroOrden: ticket.numeroTicket,
  });
});
test("no registra sin ticket", async () => {
  const h = await montar();
  await act(async () => {
    await h.result.current.registrarCompra();
  });
  expect(service.registrarCompra).not.toHaveBeenCalled();
});
test("doble confirmacion", async () => {
  const h = await preparado();
  await act(async () => {
    await Promise.all([
      h.result.current.registrarCompra(),
      h.result.current.registrarCompra(),
    ]);
  });
  expect(service.registrarCompra).toHaveBeenCalledTimes(1);
});
test("revalidacion conserva ticket y bloquea registro", async () => {
  const h = await preparado();
  await h.rerender({ ...options, puedeOperar: false, revalidandoTurno: true });
  expect(h.result.current.ticket).toEqual(ticket);
  await act(async () => {
    await h.result.current.registrarCompra();
  });
  expect(service.registrarCompra).not.toHaveBeenCalled();
  await h.rerender(options);
  await act(async () => {
    await h.result.current.registrarCompra();
  });
  expect(h.result.current.estado).toBe("REGISTRADA");
});
test("cambio de sesion limpia datos", async () => {
  const h = await preparado();
  await h.rerender({ ...options, session: null, puedeOperar: false });
  expect(h.result.current.estado).toBe("ESPERANDO_QR");
  expect(h.result.current.ticket).toBeNull();
});
test("editar ticket invalida confirmacion", async () => {
  const h = await preparado();
  await act(async () => {
    h.result.current.invalidarTicket();
    await h.result.current.registrarCompra();
  });
  expect(h.result.current.ticket).toBeNull();
  expect(service.registrarCompra).not.toHaveBeenCalled();
});
test("ticket de otra sucursal rechazado", async () => {
  service.validarTicket.mockResolvedValue({ ...ticket, sucursalId: 99 });
  const h = await preparado();
  expect(h.result.current.estado).toBe("CLIENTE_IDENTIFICADO");
  expect(h.result.current.ticket).toBeNull();
});
test.each([0, 500, 201])(
  "resultado incierto %i bloquea reintento",
  async (status) => {
    service.registrarCompra.mockRejectedValue(new ApiError(status, "Error"));
    const h = await preparado();
    await act(async () => {
      await h.result.current.registrarCompra();
      h.result.current.reiniciarCompra();
      await h.result.current.registrarCompra();
    });
    expect(h.result.current.estado).toBe("RESULTADO_INCIERTO");
    expect(service.registrarCompra).toHaveBeenCalledTimes(1);
  },
);
test("rechazo 409 exige validar de nuevo", async () => {
  service.registrarCompra.mockRejectedValue(new ApiError(409, "Utilizado"));
  const h = await preparado();
  await act(async () => {
    await h.result.current.registrarCompra();
  });
  expect(h.result.current.estado).toBe("CLIENTE_IDENTIFICADO");
  expect(h.result.current.ticket).toBeNull();
});
test("401 bloquea operaciones de la sesion", async () => {
  service.registrarCompra.mockRejectedValue(new ApiError(401, "Expirado"));
  const h = await preparado();
  await act(async () => {
    await h.result.current.registrarCompra();
    await h.result.current.validarTicket(ticket.numeroTicket);
  });
  expect(service.validarTicket).toHaveBeenCalledTimes(1);
});
test("sesion vencida no identifica", async () => {
  options = { ...options, session: { ...session, expiresAt: Date.now() - 1 } };
  const h = await montar();
  await act(async () => {
    await h.result.current.identificarCliente(codigoQr);
  });
  expect(service.identificarCliente).not.toHaveBeenCalled();
});
