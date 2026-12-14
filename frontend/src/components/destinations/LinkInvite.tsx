// Recibe los enlaces dconnector:// del escritorio y muestra la confirmación. Mientras hay una abierta no se toma
// otro enlace: así nadie cambia lo que se está a punto de aceptar.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/api";
import { desktop, onDesktopEvent } from "@/api/desktop";
import Modal from "@/components/common/Modal";
import { useUI } from "@/store/ui";
import DestinationForm from "./DestinationForm";
import { inviteFromLink, parseLink, type Invite } from "./linkModel";

/** Lo escucha la página de Destinos para recargar. */
export const DESTINATIONS_CHANGED_EVENT = "dc:destinations-changed";

type State = { invite: Invite } | { error: string } | null;

export default function LinkInvite() {
  const [state, setState] = useState<State>(null);
  const busy = useRef(false);

  const take = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    let raw = "";
    try {
      raw = await desktop.takeLink();
    } catch {
      /* sin escritorio */
    }
    if (!raw) {
      busy.current = false;
      return;
    }
    const parsed = parseLink(raw);
    if (!parsed.ok) {
      setState({ error: parsed.error });
      return;
    }
    try {
      const [accounts, lists, destinations] = await Promise.all([api.accounts.List(), api.contacts.Lists(), api.destinations.List()]);
      setState({ invite: inviteFromLink(parsed.request, { accounts, lists, destinations }) });
    } catch {
      setState({ error: "No se pudo preparar la conexión. Abre el enlace otra vez." });
    }
  }, []);

  useEffect(() => {
    void take();
    return onDesktopEvent("desktop:link", () => void take());
  }, [take]);

  const close = () => {
    setState(null);
    busy.current = false;
    void take();
  };

  if (!state) return null;
  if ("error" in state) {
    return (
      <Modal
        open
        onClose={close}
        size="sm"
        title="No se pudo usar el enlace"
        footer={
          <button className="btn btn-primary" onClick={close}>
            Cerrar
          </button>
        }
      >
        <p role="alert">{state.error}</p>
      </Modal>
    );
  }
  return (
    <DestinationForm
      destination={state.invite.existing}
      invite={state.invite}
      onClose={close}
      onSaved={() => {
        useUI.getState().setPage("destinations");
        window.dispatchEvent(new CustomEvent(DESTINATIONS_CHANGED_EVENT));
      }}
    />
  );
}
