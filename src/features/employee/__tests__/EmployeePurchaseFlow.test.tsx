import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react-native";

import type { useEmployeePurchase } from "../hooks/useEmployeePurchase";
import EmployeePurchaseFlow from "../ui/EmployeePurchaseFlow";

jest.mock("../ui/EmployeeQrScanner", () => {
  const { Pressable, Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    __esModule: true,
    default: ({ onDetected }: { onDetected: (qr: string) => void }) => (
      <Pressable
        accessibilityRole="button"
        onPress={() => onDetected("65c0a925-0ae8-4de7-8ebc-54e15a5df1d4")}
      >
        <Text>Simular QR</Text>
      </Pressable>
    ),
  };
});
type Purchase = ReturnType<typeof useEmployeePurchase>;
const cliente = {
  clienteId: "e61658b1-fed6-4e7c-841f-bcf539a15eec",
  nombre: "Cliente QA",
  sellosActuales: 7,
  sellosMeta: 8,
  puntosAcumulados: 100,
  tarjetaCompletada: false,
};
const ticket = {
  ticketId: 2,
  numeroTicket: "DEMO-002",
  clienteId: cliente.clienteId,
  sucursalId: 6,
  productos: [
    {
      productoId: 2,
      nombre: "Capuchino",
      cantidad: 2,
      precioUnitario: 50,
      puntosUnitarios: 10,
      subtotal: 100,
      puntos: 20,
    },
  ],
  cantidadProductos: 2,
  totalCompra: 100,
  puntosOtorgados: 20,
};
const resultado = {
  compraId: 70,
  clienteId: cliente.clienteId,
  sucursalId: 6,
  numeroOrden: ticket.numeroTicket,
  totalCompra: 100,
  puntosOtorgados: 20,
  puntosAcumulados: 120,
  selloOtorgado: true,
  sellosActuales: 8,
  sellosMeta: 8,
  tarjetaCompletada: true,
  motivoSello: "OTORGADO",
};
let p: Purchase;
const close = jest.fn<() => void>();
beforeEach(() => {
  jest.clearAllMocks();
  p = {
    estado: "ESPERANDO_QR",
    cliente: null,
    ticket: null,
    resultado: null,
    error: null,
    puedeOperar: true,
    codigoQr: null,
    identificarCliente: jest
      .fn<Purchase["identificarCliente"]>()
      .mockResolvedValue(undefined),
    validarTicket: jest
      .fn<Purchase["validarTicket"]>()
      .mockResolvedValue(undefined),
    registrarCompra: jest
      .fn<Purchase["registrarCompra"]>()
      .mockResolvedValue(undefined),
    invalidarTicket: jest.fn<Purchase["invalidarTicket"]>(),
    reiniciarCompra: jest.fn<Purchase["reiniciarCompra"]>(),
  };
});
afterEach(async () => {
  await cleanup();
});
const view = (overrides: Partial<Purchase> = {}) => (
  <EmployeePurchaseFlow purchase={{ ...p, ...overrides }} onClose={close} />
);
const identified: Partial<Purchase> = {
  estado: "CLIENTE_IDENTIFICADO",
  cliente,
};
const validated: Partial<Purchase> = {
  estado: "TICKET_VALIDADO",
  cliente,
  ticket,
};
const registered: Partial<Purchase> = {
  estado: "REGISTRADA",
  cliente,
  ticket,
  resultado,
};
const button = (name: string) => screen.getByRole("button", { name });
async function enterTicket() {
  await fireEvent.changeText(
    screen.getByLabelText("Número de ticket"),
    ticket.numeroTicket,
  );
}
test("P118 muestra escaner inicial", async () => {
  await render(view());
  expect(button("Simular QR")).toBeTruthy();
});
test("P119 identifica QR escaneado", async () => {
  await render(view());
  await fireEvent.press(button("Simular QR"));
  expect(p.identificarCliente).toHaveBeenCalledWith(
    "65c0a925-0ae8-4de7-8ebc-54e15a5df1d4",
  );
});
test("P120 muestra cliente, sellos y puntos", async () => {
  await render(view(identified));
  expect(screen.getByText("Cliente QA")).toBeTruthy();
  expect(screen.getByText("Sellos anteriores: 7/8")).toBeTruthy();
  expect(screen.getByText("Puntos anteriores: 100")).toBeTruthy();
});
test("P121 bloquea ticket vacio", async () => {
  await render(view(identified));
  expect(button("Validar ticket")).toBeDisabled();
  await fireEvent.press(button("Validar ticket"));
  expect(p.validarTicket).not.toHaveBeenCalled();
});
test("P122 envia ticket capturado", async () => {
  await render(view(identified));
  await enterTicket();
  await fireEvent.press(button("Validar ticket"));
  expect(p.validarTicket).toHaveBeenCalledWith(ticket.numeroTicket);
});
test("P123 muestra detalle validado", async () => {
  await render(view(validated));
  expect(screen.getByText("Capuchino × 2")).toBeTruthy();
  expect(screen.getByText("Total: $100.00 MXN")).toBeTruthy();
  expect(screen.getByText("Puntos previstos: 20")).toBeTruthy();
});
test("P124 editar invalida ticket y bloquea confirmacion", async () => {
  await render(view(validated));
  await enterTicket();
  expect(button("Confirmar compra")).toBeEnabled();
  await fireEvent.changeText(
    screen.getByLabelText("Número de ticket"),
    "DEMO-003",
  );
  expect(p.invalidarTicket).toHaveBeenCalledTimes(2);
  expect(button("Confirmar compra")).toBeDisabled();
});
test("P125 revalidacion bloquea confirmacion", async () => {
  const h = await render(view(validated));
  await enterTicket();
  await h.rerender(view({ ...validated, puedeOperar: false }));
  expect(button("Confirmar compra")).toBeDisabled();
  await fireEvent.press(button("Confirmar compra"));
  expect(p.registrarCompra).not.toHaveBeenCalled();
});
test("P126 confirma compra validada", async () => {
  await render(view(validated));
  await enterTicket();
  await fireEvent.press(button("Confirmar compra"));
  expect(p.registrarCompra).toHaveBeenCalledTimes(1);
});
test("P127 oculta opciones de cierre durante registro", async () => {
  await render(view({ ...validated, estado: "REGISTRANDO" }));

  expect(screen.queryByText("Volver al panel")).toBeNull();
  expect(screen.queryByText("Escanear otro cliente")).toBeNull();
  expect(close).not.toHaveBeenCalled();
});
test("P128 muestra compra exitosa y tarjeta completa", async () => {
  await render(view(registered));
  expect(screen.getByText("Compra registrada correctamente")).toBeTruthy();
  expect(screen.getByText("Puntos acumulados: 120")).toBeTruthy();
  expect(screen.getByText("Sellos: 8/8")).toBeTruthy();
  expect(screen.getByText("Tarjeta completada")).toBeTruthy();
});
test("P129 resultado incierto bloquea opciones de cierre y reintento", async () => {
  await render(view({ ...validated, estado: "RESULTADO_INCIERTO" }));

  expect(screen.getByText(/No repitas la compra/)).toBeTruthy();
  expect(screen.queryByText("Confirmar compra")).toBeNull();
  expect(screen.queryByText("Volver al panel")).toBeNull();
  expect(screen.queryByText("Escanear otro cliente")).toBeNull();
  expect(close).not.toHaveBeenCalled();
});
test("P130 reinicia para atender otro cliente", async () => {
  const h = await render(view(registered));
  await fireEvent.press(button("Atender otro cliente"));
  expect(p.reiniciarCompra).toHaveBeenCalledTimes(1);
  await h.rerender(view());
  expect(button("Simular QR")).toBeTruthy();
});
test("P131 muestra error de ticket", async () => {
  await render(view({ ...identified, error: "Ticket ya utilizado" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Ticket ya utilizado");
});
