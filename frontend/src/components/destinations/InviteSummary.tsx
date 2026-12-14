// Cabecera de la confirmación de un enlace: a qué servidor se conecta y, en el resumen, con qué alcance.
import { AlertTriangle } from "lucide-react";
import { CHANNEL_ORDER, channelName } from "@/lib/channels";
import { ALL_EVENT_NAMES, contactScopeSummary, joinNames, type DestForm, type ListNames } from "./destinationModel";
import type { Invite } from "./linkModel";

interface Props {
  invite: Invite;
  /** Lo que hay ahora en el formulario (cambia si la persona toca el detalle). */
  form: DestForm;
  accounts: Array<{ id: string; label: string }>;
  listNames: ListNames;
  /** Con el resumen del alcance (el detalle está oculto). */
  brief: boolean;
}

function host(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function Warn({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 rounded-lg bg-[color-mix(in_srgb,var(--warn)_16%,transparent)] px-3 py-2 text-sm text-warn" role="note">
      <AlertTriangle size={16} className="shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export default function InviteSummary({ invite, form, accounts, listNames, brief }: Props) {
  const chosen = accounts.filter((a) => form.accountIds.includes(a.id)).map((a) => a.label);
  const channels = CHANNEL_ORDER.filter((c) => form.channels.includes(c)).map(channelName);
  const allEvents = ALL_EVENT_NAMES.every((n) => form.events.includes(n));
  const rows: Array<[string, string]> = [
    ["Cuentas", form.accountIds.length === 0 ? "Todas" : joinNames(chosen)],
    ["Canales", channels.length === 0 ? "Todos" : joinNames(channels)],
    ["Contactos", contactScopeSummary(form, listNames).replace(/^Recibe: (.)/, (_, c: string) => c.toUpperCase())],
    ["Eventos", allEvents ? "Todos" : `${form.events.length} de ${ALL_EVENT_NAMES.length}`],
    ["Grupos", form.includeGroups ? "Sí" : "No"],
    ["Tus mensajes", form.includeFromMe ? "Sí" : "No"],
  ];
  if (!form.enabled) rows.push(["Activo", "No"]);

  return (
    <div className="mb-4 flex flex-col gap-3" data-testid="invite-summary">
      <div className="rounded-lg border border-line bg-panel2 px-3 py-2">
        <p className="truncate text-sm text-muted" title={form.name}>
          {form.name}
        </p>
        <p className="break-all text-lg font-semibold" data-testid="invite-host">
          {host(form.url)}
        </p>
        <p className="break-all font-mono text-xs text-muted">{form.url}</p>
      </div>
      {brief && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {invite.existing && <p className="text-sm text-muted">Ya tienes un destino con esta dirección: se actualiza.</p>}
      {invite.warnings.map((w) => (
        <Warn key={w}>{w}</Warn>
      ))}
      {brief && form.allowCommands && <Warn>Este servidor podrá enviar mensajes en tu nombre</Warn>}
    </div>
  );
}
