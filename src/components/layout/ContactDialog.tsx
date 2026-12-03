import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { Check, Copy, Mail, X } from "lucide-react";
import { mailto } from "@/lib/links";

type Target = { address: string; subject?: string };
type CopyState = "copied" | "failed" | null;

/** `mailto:adresse?subject=…` → l'adresse et l'objet, ou rien si le lien est vide. */
function parseMailto(href: string): Target | null {
  try {
    const url = new URL(href);
    const address = decodeURIComponent(url.pathname);
    if (!address) return null;
    return { address, subject: url.searchParams.get("subject") ?? undefined };
  } catch {
    return null;
  }
}

/**
 * Le sas avant la messagerie. Tout lien `mailto:` du site ouvre ce pop-up au
 * lieu de lancer directement l'application mail : sans messagerie configurée
 * (fréquent sur ordinateur), le clic ne faisait rien. Ici on lit l'adresse, on
 * la copie en un geste, ou on ouvre quand même sa messagerie, objet compris.
 *
 * Un seul pop-up pour tout le site, posé dans la coque : les liens restent de
 * simples `<a href="mailto:…">` (prérendu, clic du milieu et copie du lien
 * intacts). Un clic avec une touche de modification garde le comportement natif.
 */
export function ContactDialog() {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [target, setTarget] = useState<Target | null>(null);
  const [copy, setCopy] = useState<CopyState>(null);

  // Interception de tous les liens mail de la page.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="mailto:"]');
      // Le bouton « Ouvrir ma messagerie » du pop-up, lui, part vraiment.
      if (!link || link.closest("dialog")) return;
      const next = parseMailto(link.href);
      if (!next) return;
      event.preventDefault();
      // Rendu immédiat du contenu : le bouton « Copier » doit exister avant
      // l'ouverture pour recevoir le focus.
      flushSync(() => {
        setTarget(next);
        setCopy(null);
      });
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.showModal();
        // Premier geste proposé : copier, qui ne quitte pas la page.
        copyRef.current?.focus();
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Fermeture au clic hors du pop-up là où `closedby` n'existe pas encore
  // (Safari) : on teste la position du pointeur, pas la cible, pour qu'un clic
  // dans le rembourrage du dialogue ne le ferme pas.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const down = (e: PointerEvent) => (pressedOutside = outside(e));
    const up = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", down);
    dialog.addEventListener("pointerup", up);
    return () => {
      dialog.removeEventListener("pointerdown", down);
      dialog.removeEventListener("pointerup", up);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copyAddress = async () => {
    if (!target) return;
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(target.address);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
    timer.current = window.setTimeout(() => setCopy(null), 2000);
  };

  const status = copy === "copied" ? t("contactDialog.copied") : copy === "failed" ? t("contactDialog.copyFailed") : "";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="contact-dialog-title"
      // Échap, geste retour et clic extérieur ferment le pop-up (attribut
      // encore absent des types React).
      {...{ closedby: "any" }}
      className="ep-contact-dialog"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          {/* h2 et non h1 : le prérendu vérifie qu'une page n'a qu'un seul h1. */}
          <h2 id="contact-dialog-title" className="ep-h3 text-white">
            {t("contactDialog.title")}
          </h2>
          <form method="dialog">
            <button
              type="submit"
              aria-label={t("contactDialog.close")}
              className="-mr-2 -mt-2 flex size-9 items-center justify-center text-[color:var(--ep-dim)] transition-colors hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
        <p className="mt-2 text-[14px] text-[color:var(--ep-dim)]">{t("contactDialog.lead")}</p>

        {target && (
          <>
            <div className="mt-6 flex items-stretch border border-[color:var(--ep-line-2)]">
              <span className="min-w-0 flex-1 self-center px-3 py-3 text-[14px] break-all text-white select-all sm:px-4 sm:text-[15px]">
                {target.address}
              </span>
              <button
                ref={copyRef}
                type="button"
                onClick={copyAddress}
                className="flex min-h-11 shrink-0 items-center gap-2 border-l border-[color:var(--ep-line-2)] px-3 text-[14px] sm:px-4 text-white transition-colors hover:bg-[color:var(--ep-s2)]"
              >
                {copy === "copied" ? (
                  <Check className="size-4 text-[color:var(--ep-sky)]" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copy === "copied" ? t("contactDialog.copied") : t("contactDialog.copy")}
              </button>
            </div>
            {/* Annonce du résultat aux lecteurs d'écran, succès comme échec. */}
            <p role="status" className="mt-2 min-h-5 text-[12px] text-[color:var(--ep-faint)]">
              {copy === "failed" ? status : <span className="sr-only">{status}</span>}
            </p>
            {target.subject && (
              <p className="text-[12px] text-[color:var(--ep-faint)]">
                {t("contactDialog.subject")} : {target.subject}
              </p>
            )}

            <div className="mt-6 flex justify-end">
              <a
                href={mailto(target.address, target.subject)}
                onClick={() => dialogRef.current?.close()}
                className="ep-btn ep-btn--primary"
              >
                <span>
                  <Mail className="size-4" aria-hidden="true" />
                  {t("contactDialog.open")}
                </span>
              </a>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
