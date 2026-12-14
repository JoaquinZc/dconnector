// Enlaces «dconnector://conectar?…» (docs/15-CONECTAR-POR-ENLACE.md): lectura y conversión al formulario de
// destino. Todo lo que llega en el enlace es de un tercero (cualquier página puede abrirlo): aquí solo se lee y se
// valida; nada se guarda hasta que la persona pulsa «Aceptar».
import type { AccountView, ContactList, Destination } from "@/api/types";
import { CHANNEL_ORDER } from "@/lib/channels";
import { ALL_EVENT_NAMES, emptyDestForm, toForm, validateDestinationUrl, type DestForm } from "./destinationModel";

/** Lo que pide el enlace. Un campo ausente no se toca; una lista vacía significa «todos» (o «ninguna» en `exclude`). */
export interface LinkRequest {
  url: string;
  token?: string;
  name?: string;
  enabled?: boolean;
  allowCommands?: boolean;
  includeFromMe?: boolean;
  includeGroups?: boolean;
  accounts?: string[];
  channels?: string[];
  events?: string[];
  lists?: string[];
  exclude?: string[];
}

export type ParsedLink = { ok: true; request: LinkRequest } | { ok: false; error: string };

const SINGLE = ["v", "url", "token", "nombre", "activo", "comandos", "mios", "grupos"];
const MULTI = ["cuentas", "canales", "eventos", "listas", "excluir"];
const EVERY = ["todas", "todos", "*"];
const YES = ["si", "sí", "1", "true"];
const NO = ["no", "0", "false"];
const MAX_NAME = 100;

class LinkError extends Error {}

function read(raw: string): LinkRequest {
  const m = /^dconnector:(?:\/\/)?([a-z]*)\/?(?:\?(.*))?$/i.exec(raw.trim());
  if (!m || m[1].toLowerCase() !== "conectar") throw new LinkError("Este enlace no es de conexión (dconnector://conectar?…).");
  const q = new URLSearchParams(m[2] ?? "");

  for (const key of new Set(q.keys())) {
    if (!SINGLE.includes(key) && !MULTI.includes(key)) throw new LinkError(`El enlace trae un parámetro desconocido: «${key}».`);
    if (SINGLE.includes(key) && q.getAll(key).length > 1) throw new LinkError(`El enlace repite el parámetro «${key}».`);
  }

  const version = q.get("v");
  if (version !== null && version !== "1") throw new LinkError("El enlace es de una versión que este dConnector no conoce. Actualiza dConnector.");

  const url = (q.get("url") ?? "").trim();
  const bad = validateDestinationUrl(url);
  if (bad) throw new LinkError(`Dirección («url»): ${bad}`);
  const parsed = new URL(url);
  if (parsed.username || parsed.password) throw new LinkError("La dirección («url») no puede llevar usuario ni clave.");

  const out: LinkRequest = { url };

  const token = q.get("token")?.trim();
  if (token) out.token = token;
  const name = q.get("nombre")?.trim();
  if (name) out.name = name.slice(0, MAX_NAME);

  const flag = (key: string): boolean | undefined => {
    const v = q.get(key)?.trim().toLowerCase();
    if (v === undefined) return undefined;
    if (YES.includes(v)) return true;
    if (NO.includes(v)) return false;
    throw new LinkError(`«${key}» solo admite si o no.`);
  };
  out.enabled = flag("activo");
  out.allowCommands = flag("comandos");
  out.includeFromMe = flag("mios");
  out.includeGroups = flag("grupos");

  const list = (key: string): string[] | undefined => {
    if (!q.has(key)) return undefined;
    const values = q
      .getAll(key)
      .flatMap((v) => v.split(","))
      .map((v) => v.trim())
      .filter(Boolean);
    return values.length === 1 && EVERY.includes(values[0].toLowerCase()) ? [] : [...new Set(values)];
  };
  out.accounts = list("cuentas");
  out.lists = list("listas");
  out.exclude = list("excluir");

  const known = (key: string, valid: readonly string[]) => {
    const values = list(key)?.map((v) => v.toLowerCase());
    const unknown = values?.find((v) => !valid.includes(v));
    if (unknown) throw new LinkError(`«${key}» no admite «${unknown}». Valores: ${valid.join(", ")}.`);
    return values;
  };
  out.channels = known("canales", CHANNEL_ORDER);
  out.events = known("eventos", ALL_EVENT_NAMES);
  return out;
}

export function parseLink(raw: string): ParsedLink {
  try {
    return { ok: true, request: read(raw) };
  } catch (e) {
    return { ok: false, error: e instanceof LinkError ? e.message : "El enlace no se pudo leer." };
  }
}

export interface Invite {
  form: DestForm;
  /** El destino que ya usa esa dirección (se actualiza en vez de duplicarlo). */
  existing: Destination | null;
  warnings: string[];
}

export interface LinkContext {
  accounts: AccountView[];
  lists: ContactList[];
  destinations: Destination[];
}

const href = (raw: string) => {
  try {
    return new URL(raw.trim()).href;
  } catch {
    return raw.trim();
  }
};

/** Busca cada valor por id o por nombre (sin distinguir mayúsculas). */
function match(values: string[], items: Array<{ id: string; name: string }>) {
  const ids: string[] = [];
  const missing: string[] = [];
  for (const v of values) {
    const byId = items.filter((i) => i.id === v);
    const found = byId.length > 0 ? byId : items.filter((i) => i.name.toLowerCase() === v.toLowerCase());
    if (found.length === 0) missing.push(v);
    else ids.push(...found.map((i) => i.id));
  }
  return { ids: [...new Set(ids)], missing };
}

export function inviteFromLink(r: LinkRequest, ctx: LinkContext): Invite {
  const existing = ctx.destinations.find((d) => href(d.url) === href(r.url)) ?? null;
  const base = existing ? toForm(existing) : emptyDestForm();
  const warnings: string[] = [];
  const form: DestForm = {
    ...base,
    url: r.url,
    name: r.name ?? (existing?.name || new URL(r.url).host),
    token: r.token ?? base.token,
    enabled: r.enabled ?? true,
    allowCommands: r.allowCommands ?? base.allowCommands,
    includeFromMe: r.includeFromMe ?? base.includeFromMe,
    includeGroups: r.includeGroups ?? base.includeGroups,
    channels: r.channels ?? base.channels,
    events: r.events ? (r.events.length > 0 ? r.events : [...ALL_EVENT_NAMES]) : base.events,
  };

  if (r.accounts) {
    const found = match(
      r.accounts,
      ctx.accounts.map((v) => ({ id: v.account.id, name: v.account.label })),
    );
    form.accountIds = found.ids;
    for (const v of found.missing) warnings.push(`El enlace pide la cuenta «${v}», que no existe aquí. Revisa las cuentas en «Cambiar».`);
  }

  const lists = ctx.lists.map((l) => ({ id: l.id, name: l.name }));
  if (r.lists) {
    const found = match(r.lists, lists);
    form.contactMode = r.lists.length > 0 ? "lists" : "all";
    form.includeListIds = found.ids;
    for (const v of found.missing) warnings.push(`El enlace pide la lista «${v}», que no existe aquí.`);
  }
  if (r.exclude) {
    const found = match(r.exclude, lists);
    form.excludeListIds = found.ids;
    for (const v of found.missing) warnings.push(`El enlace pide excluir la lista «${v}», que no existe aquí.`);
  }
  return { form, existing, warnings };
}
