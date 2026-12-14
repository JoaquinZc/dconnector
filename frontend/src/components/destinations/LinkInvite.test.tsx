import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({
  takeLink: vi.fn(),
  svc: {
    AccountsService: { List: vi.fn() },
    InboxService: {},
    MessagingService: {},
    StatusesService: {},
    ContactsService: { Lists: vi.fn() },
    CampaignsService: {},
    ScheduledService: {},
    StatsService: {},
    DestinationsService: { List: vi.fn(), Save: vi.fn(), Delete: vi.fn(), States: vi.fn(), Test: vi.fn(), ProtocolDoc: vi.fn() },
    SettingsService: {},
    FilesService: {},
  },
}));
const { svc, takeLink } = hoisted;

vi.mock("@/api/transport", async () => (await import("@/test/svcTransport")).svcTransport(hoisted.svc));
vi.mock("@wailsio/runtime", () => ({ Events: { On: vi.fn(() => () => undefined) } }));
vi.mock("@/api/desktop", () => ({ desktop: { takeLink: hoisted.takeLink }, onDesktopEvent: () => () => undefined }));

import type { Destination } from "@/api/types";
import LinkInvite from "@/components/destinations/LinkInvite";
import { useUI } from "@/store/ui";

const LINK = "dconnector://conectar?url=wss%3A%2F%2Fbot.example.com%2Fws&token=secreto&nombre=Bot&comandos=si";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  takeLink.mockResolvedValueOnce(LINK).mockResolvedValue("");
  svc.AccountsService.List.mockResolvedValue([]);
  svc.ContactsService.Lists.mockResolvedValue([]);
  svc.DestinationsService.List.mockResolvedValue([]);
  svc.DestinationsService.Save.mockImplementation(async (d: Destination) => ({ ...d, id: "nuevo" }));
  useUI.setState({ toasts: [], page: "chats" });
});
afterEach(cleanup);

describe("conectar por enlace", () => {
  it("muestra el servidor y el resumen, y con un clic en «Aceptar» crea el destino", async () => {
    render(<LinkInvite />);
    expect((await screen.findByTestId("invite-host")).textContent).toBe("bot.example.com");
    expect(screen.getByText("Este servidor podrá enviar mensajes en tu nombre")).toBeTruthy();
    expect(screen.queryByText("secreto")).toBeNull();
    expect(svc.DestinationsService.Save).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await waitFor(() => expect(svc.DestinationsService.Save).toHaveBeenCalledTimes(1));
    expect(svc.DestinationsService.Save.mock.calls[0][0]).toMatchObject({
      name: "Bot",
      url: "wss://bot.example.com/ws",
      token: "secreto",
      enabled: true,
      allowCommands: true,
      filter: { accountIds: [], channels: [], events: [] },
    });
    await waitFor(() => expect(screen.queryByTestId("invite-summary")).toBeNull());
    expect(useUI.getState().page).toBe("destinations");
  });

  it("«Cambiar» abre el detalle y lo elegido es lo que se guarda", async () => {
    render(<LinkInvite />);
    await screen.findByTestId("invite-host");
    fireEvent.click(screen.getByRole("button", { name: "Cambiar" }));
    fireEvent.click(screen.getByRole("button", { name: /Telegram/ }));
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await waitFor(() => expect(svc.DestinationsService.Save).toHaveBeenCalledTimes(1));
    expect(svc.DestinationsService.Save.mock.calls[0][0].filter.channels).toEqual(["telegram"]);
  });

  it("«Cancelar» no crea nada", async () => {
    render(<LinkInvite />);
    await screen.findByTestId("invite-host");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByTestId("invite-summary")).toBeNull());
    expect(svc.DestinationsService.Save).not.toHaveBeenCalled();
  });

  it("un enlace malo se explica y no crea nada", async () => {
    takeLink.mockReset().mockResolvedValueOnce("dconnector://conectar?url=http%3A%2F%2Fx").mockResolvedValue("");
    render(<LinkInvite />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/wss/);
    expect(svc.DestinationsService.Save).not.toHaveBeenCalled();
  });
});
