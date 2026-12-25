"use client";

import { clsx } from "clsx";
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { play } from "@/lib/game/sound";

const CloseContext = createContext<(() => void) | null>(null);
/** Ferme le panneau qui contient l'appelant ; rien hors d'un panneau. */
export const useClosePanel = () => useContext(CloseContext);

type PanelProps = {
  /** Le bouton qui ouvre le panneau. */
  trigger: ReactNode;
  triggerClass?: string;
  triggerLabel?: string;
  /** Touche du clavier, et le mot qui l'accompagne dans la barre de commandes. */
  shortcut?: string;
  hint?: string;
  eyebrow: string;
  title: string;
  /** Emblème rond de l'en-tête. */
  image?: string;
  closeLabel: string;
  wide?: boolean;
  id?: string;
  children: ReactNode;
};

/** Un panneau de La Boussole : une fenêtre du jeu, par-dessus la page. Échap la ferme. */
export function Panel({
  trigger,
  triggerClass = "btn",
  triggerLabel,
  shortcut,
  hint,
  eyebrow,
  title,
  image,
  closeLabel,
  wide,
  id,
  children,
}: PanelProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const show = useCallback((dialog: HTMLDialogElement | null) => {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    play("ouvre");
    dialog
      .querySelector<HTMLElement>(
        "[data-autofocus], .hud-corps :is(input, textarea, select):not([type=hidden])",
      )
      ?.focus();
  }, []);
  const [node, setNode] = useState<HTMLDialogElement | null>(null);
  const attach = useCallback(
    (dialog: HTMLDialogElement | null) => {
      setNode(dialog);
      show(dialog);
    },
    [show],
  );
  const close = useCallback(() => node?.close(), [node]);

  return (
    <>
      <button
        type="button"
        className={triggerClass}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        data-key={shortcut}
        data-hint={hint}
        data-sound="off"
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      {open
        ? createPortal(
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- toucher le fond ferme ; au clavier, Échap le fait déjà
            <dialog
              ref={attach}
              id={id}
              className={clsx("panneau co", wide && "large")}
              aria-labelledby={titleId}
              onClose={(event: SyntheticEvent<HTMLDialogElement>) => {
                // Un panneau ouvert dans celui-ci remonte aussi son « close ».
                if (event.target !== event.currentTarget) return;
                play("ferme");
                setOpen(false);
              }}
              onClick={(event) => {
                if (event.target === event.currentTarget) event.currentTarget.close();
              }}
            >
              <header className="hud-tete">
                {image ? (
                  <span className="hud-emb">
                    <svg viewBox="0 0 64 64" aria-hidden="true">
                      <circle
                        cx="32"
                        cy="32"
                        r="30"
                        fill="none"
                        stroke="#eab04c"
                        strokeOpacity=".7"
                        strokeWidth="1.2"
                        strokeDasharray="2 3"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="26.5"
                        fill="none"
                        stroke="#93a1b8"
                        strokeOpacity=".45"
                      />
                      <path d="M32 0v5M32 59v5M0 32h5M59 32h5" stroke="#eab04c" strokeWidth="1.4" />
                    </svg>
                    {/* eslint-disable-next-line @next/next/no-img-element -- image privée, servie au propriétaire seul */}
                    <img src={image} alt="" />
                  </span>
                ) : null}
                <div className="hud-tt">
                  <p>{eyebrow}</p>
                  <h2 id={titleId}>{title}</h2>
                </div>
                <button type="button" className="hud-x" aria-label={closeLabel} onClick={close}>
                  <kbd aria-hidden="true">Échap</kbd>
                </button>
              </header>
              <CloseContext value={close}>{children}</CloseContext>
            </dialog>,
            document.body,
          )
        : null}
    </>
  );
}
