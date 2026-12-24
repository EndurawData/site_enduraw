/**
 * Quiz de Noël 2026 : dates du jeu et envoi des participations.
 *
 * Le site est statique : les participations partent vers un script Google lié
 * à une feuille de l'équipe. Lui seul calcule le score, sans jamais le
 * renvoyer, et refuse un doublon ou un envoi hors dates. Ce qui est vérifié
 * ici ne sert qu'au confort du visiteur.
 */

/** Adresse du script déployé, en `/exec`. Vide : le quiz reste fermé. */
const DEPLOYED =
  "https://script.google.com/macros/s/AKfycbxBq3qt130il1nD6rNAWx5gpdccwVFIB01lp-vc21mZPYdoZWpXhJ4vwc91SBL_A1Bw/exec";
const ENDPOINT: string = import.meta.env.VITE_NOEL_ENDPOINT ?? DEPLOYED;

const OPENS = Date.parse("2026-12-25T00:00:00+01:00");
const CLOSES = Date.parse("2026-12-29T00:00:00+01:00");

export type Phase = "before" | "open" | "closed";

export function phaseAt(now: number): Phase {
  if (now >= CLOSES) return "closed";
  return now < OPENS || !ENDPOINT ? "before" : "open";
}

export type Entry = {
  /** Le même pour tous les envois de l'onglet : voir `entryId`. */
  id: string;
  email: string;
  answers: number[];
  rules: true;
  lang: string;
  /** Champ caché, vide pour un humain. */
  trap: string;
};

export type Refusal = "already" | "email" | "not_open" | "closed" | "invalid";
export type Outcome =
  | { status: "saved" }
  | { status: "refused"; code: Refusal }
  | { status: "failed" };

type Reply = { ok: true } | { ok: false; code: Refusal | "busy" };

const PAUSES = [0, 1500, 4000];
const TIMEOUT = 25_000;

/* ─── mémoire de l'onglet : un rechargement ou un retour ne perd rien ─── */
const STORE = "ep-noel";
type Draft = { id: string; answers: (number | null)[] };

function uuid() {
  // `randomUUID` manque avant iOS 15.4.
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

let draft: Draft | undefined;

function readDraft(): Draft {
  if (draft) return draft;
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
    if (stored?.id && Array.isArray(stored.answers)) return (draft = stored);
  } catch {
    /* stockage bloqué : la mémoire vaut pour la page */
  }
  return (draft = { id: uuid(), answers: [] });
}

export const savedAnswers = () => readDraft().answers;

export function saveAnswers(answers: (number | null)[]) {
  draft = { ...readDraft(), answers };
  try {
    sessionStorage.setItem(STORE, JSON.stringify(draft));
  } catch {
    /* idem */
  }
}

/** Identifiant d'envoi. S'il est déjà enregistré avec le même email, le script
 *  confirme la participation au lieu de refuser un doublon : une réponse perdue en
 *  route ne coûte rien. */
export const entryId = () => readDraft().id;

async function post(entry: Entry): Promise<Reply> {
  // Corps en texte : la requête reste « simple », sans pré-vol CORS, auquel
  // un script Google ne sait pas répondre.
  // Minuterie à la main : `AbortSignal.timeout` manque avant iOS 16.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      body: JSON.stringify(entry),
      credentials: "omit",
      signal: abort.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Envoie une participation. Réessaie sur une coupure ou un script occupé, avec
 *  un délai aléatoire pour ne pas revenir tous ensemble après une story. */
export async function submitEntry(entry: Entry): Promise<Outcome> {
  for (const pause of PAUSES) {
    if (pause) await new Promise((resolve) => setTimeout(resolve, pause * (1 + Math.random())));
    try {
      const reply = await post(entry);
      if (reply.ok) return { status: "saved" };
      if (reply.code !== "busy") return { status: "refused", code: reply.code };
    } catch {
      /* réseau coupé ou page d'erreur de Google : essai suivant */
    }
  }
  return { status: "failed" };
}
