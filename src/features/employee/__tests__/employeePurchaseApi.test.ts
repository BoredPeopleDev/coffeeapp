import { beforeEach, expect, jest, test } from "@jest/globals";
import { ApiError, httpClient } from "../../../shared/api/httpClient";
import { employeePurchaseApi as api } from "../api/employeePurchaseApi";

jest.mock("../../../shared/api/httpClient", () => ({
  ...jest.requireActual<typeof import("../../../shared/api/httpClient")>(
    "../../../shared/api/httpClient",
  ),
  httpClient: jest.fn(),
}));
const mockHttp = jest.mocked(httpClient);
const token = "token-operativo";
const codigoQr = "5ab607f5-bebd-41fe-b5b1-cba4861eaf25";
const clienteId = "43c4c4b1-a06d-42bb-bef3-094217dd926c";
const cliente = {
  clienteId,
  nombre: "Jimmy Harper",
  sellosActuales: 1,
  sellosMeta: 8,
  puntosAcumulados: 36,
  tarjetaCompletada: false,
};
const detalle = {
  ticketId: 10,
  numeroTicket: "DEMO-010",
  clienteId,
  sucursalId: 6,
  productos: [
    {
      productoId: 1,
      nombre: "Cafe americano",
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
  compraId: 100,
  clienteId,
  sucursalId: 6,
  numeroOrden: "DEMO-010",
  totalCompra: 40,
  puntosOtorgados: 8,
  puntosAcumulados: 44,
  selloOtorgado: true,
  sellosActuales: 2,
  sellosMeta: 8,
  tarjetaCompletada: false,
  motivoSello: "SELLO_OTORGADO",
};

beforeEach(() => {
  mockHttp.mockReset();
});

test("identifica cliente y transmite signal", async () => {
  const signal = new AbortController().signal;
  mockHttp.mockResolvedValue(cliente);
  await expect(
    api.identificarCliente(token, { codigoQr }, signal),
  ).resolves.toEqual(cliente);
  expect(mockHttp).toHaveBeenCalledWith(
    "/empleados/compras/identificar-cliente",
    {
      method: "POST",
      accessToken: token,
      signal,
      body: JSON.stringify({ codigoQr }),
    },
  );
});
test("valida ticket y elimina espacios exteriores", async () => {
  const signal = new AbortController().signal;
  mockHttp.mockResolvedValue(detalle);
  await expect(
    api.validarTicket(token, { codigoQr, numeroTicket: " DEMO-010 " }, signal),
  ).resolves.toEqual(detalle);
  expect(mockHttp).toHaveBeenCalledWith("/empleados/compras/validar-ticket", {
    method: "POST",
    accessToken: token,
    signal,
    body: JSON.stringify({ codigoQr, numeroTicket: "DEMO-010" }),
  });
});
test("registra compra con numeroOrden y sin productos", async () => {
  mockHttp.mockResolvedValue(compra);
  await expect(
    api.registrarCompra(token, { codigoQr, numeroOrden: "DEMO-010" }),
  ).resolves.toEqual(compra);
  expect(mockHttp).toHaveBeenCalledWith("/empleados/compras", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify({ codigoQr, numeroOrden: "DEMO-010" }),
  });
});
test("rechaza token vacio", async () => {
  await expect(api.identificarCliente(" ", { codigoQr })).rejects.toMatchObject(
    { code: "MISSING_OPERATIONAL_TOKEN" },
  );
  expect(mockHttp).not.toHaveBeenCalled();
});
test("rechaza QR invalido", async () => {
  await expect(
    api.identificarCliente(token, { codigoQr: "incorrecto" }),
  ).rejects.toMatchObject({ code: "INVALID_CUSTOMER_QR" });
  expect(mockHttp).not.toHaveBeenCalled();
});
test.each(["", " ", "x".repeat(101)])(
  "rechaza ticket invalido: %s",
  async (numeroTicket) => {
    await expect(
      api.validarTicket(token, { codigoQr, numeroTicket }),
    ).rejects.toMatchObject({ code: "INVALID_TICKET_NUMBER" });
    expect(mockHttp).not.toHaveBeenCalled();
  },
);
test.each([
  null,
  {},
  { ...cliente, puntosAcumulados: -1 },
  { ...cliente, tarjetaCompletada: true },
])("rechaza cliente malformado %#", async (value) => {
  mockHttp.mockResolvedValue(value);
  await expect(
    api.identificarCliente(token, { codigoQr }),
  ).rejects.toMatchObject({ code: "INVALID_CUSTOMER_RESPONSE" });
});
test.each([
  null,
  { ...detalle, productos: [] },
  { ...detalle, numeroTicket: "OTRO" },
  { ...detalle, productos: [{ ...detalle.productos[0], cantidad: 0 }] },
])("rechaza detalle malformado %#", async (value) => {
  mockHttp.mockResolvedValue(value);
  await expect(
    api.validarTicket(token, { codigoQr, numeroTicket: "DEMO-010" }),
  ).rejects.toMatchObject({ code: "INVALID_TICKET_RESPONSE" });
});
test.each([
  null,
  { ...compra, compraId: 0 },
  { ...compra, numeroOrden: "OTRO" },
])(
  "rechaza resultado de compra malformado sin reintentar %#",
  async (value) => {
    mockHttp.mockResolvedValue(value);
    await expect(
      api.registrarCompra(token, { codigoQr, numeroOrden: "DEMO-010" }),
    ).rejects.toMatchObject({ code: "INVALID_PURCHASE_RESPONSE" });
    expect(mockHttp).toHaveBeenCalledTimes(1);
  },
);
test.each([401, 403, 404, 409, 422, 500, 0])(
  "propaga error HTTP %i sin reintentar",
  async (status) => {
    const error = new ApiError(status, "Error de prueba", "TEST_ERROR");
    mockHttp.mockRejectedValue(error);
    await expect(
      api.registrarCompra(token, { codigoQr, numeroOrden: "DEMO-010" }),
    ).rejects.toBe(error);
    expect(mockHttp).toHaveBeenCalledTimes(1);
  },
);
