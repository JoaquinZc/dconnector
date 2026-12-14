import { describe, expect, it } from "vitest";
import type { AccountView, ContactList, Destination } from "@/api/types";
import { ALL_EVENT_NAMES } from "./destinationModel";
import { inviteFromLink, parseLink, type LinkRequest } from "./linkModel";

const URL_OK = "wss://bot.example.com/ws";
const link = (query: string) => `dconnector://conectar?url=${encodeURIComponent(URL_OK)}${query}`;

const request = (raw: string): LinkRequest => {
  const r = parseLink(raw);
  if (!r.ok) throw new Error(r.error);
  return r.request;
};
const error = (raw: string) => {
  const r = parseLink(raw);
  if (r.ok) throw new Error("debía fallar: " + raw);
  return r.error;
};

const accounts = [
  { account: { id: "a1", label: "Ventas" } },
  { account: { id: "a2", label: "Soporte" } },
] as unknown as AccountView[];
const lists = [{ id: "l1", name: "VIP" }] as unknown as ContactList[];
const ctx = { accounts, lists, destinations: [] as Destination[] };

describe("parseLink", () => {
  it("con solo la dirección no pide nada más", () => {
    const r = request(link(""));
    expect(r.url).toBe(URL_OK);
    expect(JSON.parse(JSON.stringify(r))).toEqual({ url: URL_OK });
  });

  it("lee todos los parámetros, con la barra que añade Windows", () => {
    const r = request(
      `dconnector://conectar/?v=1&url=${encodeURIComponent(URL_OK)}&token=abc&nombre=Mi%20bot&activo=no&comandos=si&mios=1&grupos=true` +
        "&cuentas=Ventas,a2&canales=WhatsApp&canales=telegram&eventos=message.received,message.sent&listas=VIP&excluir=",
    );
    expect(r).toEqual({
      url: URL_OK,
      token: "abc",
      name: "Mi bot",
      enabled: false,
      allowCommands: true,
      includeFromMe: true,
      includeGroups: true,
      accounts: ["Ventas", "a2"],
      channels: ["whatsapp", "telegram"],
      events: ["message.received", "message.sent"],
      lists: ["VIP"],
      exclude: [],
    });
  });

  it("«todas» y «todos» equivalen a la lista vacía", () => {
    const r = request(link("&cuentas=todas&canales=todos&eventos=*"));
    expect([r.accounts, r.channels, r.events]).toEqual([[], [], []]);
  });

  it("rechaza lo que no entiende", () => {
    expect(error("https://conectar?url=x")).toMatch(/no es de conexión/);
    expect(error("dconnector://otra?url=x")).toMatch(/no es de conexión/);
    expect(error("dconnector://conectar")).toMatch(/Falta la dirección/);
    expect(error("dconnector://conectar?url=ws%3A%2F%2Fexample.com")).toMatch(/wss/);
    expect(error("dconnector://conectar?url=wss%3A%2F%2Fbanco.example%40malo.example")).toMatch(/usuario ni clave/);
    expect(error(link("&comando=si"))).toMatch(/desconocido/);
    expect(error(link("&comandos=quizas"))).toMatch(/si o no/);
    expect(error(link("&token=a&token=b"))).toMatch(/repite/);
    expect(error(link("&canales=sms"))).toMatch(/no admite «sms»/);
    expect(error(link("&eventos=nada"))).toMatch(/no admite «nada»/);
    expect(error(link("&v=2"))).toMatch(/Actualiza/);
  });
});

describe("inviteFromLink", () => {
  it("un destino nuevo sale con todo: todas las cuentas, canales, contactos y eventos", () => {
    const i = inviteFromLink(request(link("&token=t")), ctx);
    expect(i.existing).toBeNull();
    expect(i.warnings).toEqual([]);
    expect(i.form).toMatchObject({
      name: "bot.example.com",
      url: URL_OK,
      token: "t",
      enabled: true,
      allowCommands: false,
      accountIds: [],
      channels: [],
      events: ALL_EVENT_NAMES,
      includeFromMe: false,
      includeGroups: false,
      contactMode: "all",
    });
  });

  it("resuelve cuentas y listas por nombre o id y avisa de las que no existen", () => {
    const i = inviteFromLink(request(link("&cuentas=ventas,a2,Nadie&listas=vip&excluir=Otra")), ctx);
    expect(i.form.accountIds).toEqual(["a1", "a2"]);
    expect([i.form.contactMode, i.form.includeListIds, i.form.excludeListIds]).toEqual(["lists", ["l1"], []]);
    expect(i.warnings).toHaveLength(2);
  });

  it("actualiza el destino con la misma dirección y conserva lo que el enlace no dice", () => {
    const existing = {
      id: "d1",
      name: "Mi bot",
      url: URL_OK,
      token: "viejo",
      enabled: false,
      allowCommands: true,
      filter: { accountIds: ["a1"], channels: ["whatsapp"], events: [], includeFromMe: true, includeGroups: false },
      createdAt: 1,
    } as unknown as Destination;
    const i = inviteFromLink(request(link("&grupos=si&canales=todos")), { ...ctx, destinations: [existing] });
    expect(i.existing?.id).toBe("d1");
    expect(i.form).toMatchObject({
      name: "Mi bot",
      token: "viejo",
      enabled: true,
      allowCommands: true,
      accountIds: ["a1"],
      channels: [],
      includeFromMe: true,
      includeGroups: true,
    });
  });
});
