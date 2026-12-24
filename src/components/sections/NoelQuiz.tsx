import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Garland, type Bulb } from "@/components/sections/NoelDecor";
import { cn } from "@/lib/utils";
import { entryId, phaseAt, saveAnswers, savedAnswers, submitEntry, type Phase, type Refusal } from "@/lib/noel";

/** Nombre de réponses proposées par question, dans l'ordre des textes. */
const CHOICES = [2, 3, 3, 3, 3];
const LAST = CHOICES.length - 1;
/** Forme d'une adresse, sans juger si elle existe : le script revérifie. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Step = "intro" | "email" | "saved" | number;

/** Phase du jeu, relue régulièrement. `null` au prérendu, où l'heure n'a pas de sens. */
function usePhase(): Phase | null {
  const [phase, setPhase] = useState<Phase | null>(null);
  useEffect(() => {
    const read = () => setPhase(phaseAt(Date.now()));
    read();
    const timer = window.setInterval(read, 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return phase;
}

export function NoelQuiz() {
  const { t } = useTranslation();
  const phase = usePhase();
  const [step, setStep] = useState<Step>("intro");
  const [answers, setAnswers] = useState<(number | null)[]>(() => CHOICES.map(() => null));
  const [back, setBack] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  // Réponses déjà données dans cet onglet, relues après l'hydratation.
  useEffect(() => {
    const saved = savedAnswers();
    setAnswers(CHOICES.map((n, i) => (Number.isInteger(saved[i]) && saved[i]! < n ? saved[i]! : null)));
  }, []);

  const go = (to: Step, backwards = false) => {
    setBack(backwards);
    setStep(to);
  };
  const answer = (index: number, value: number) => {
    const next = answers.map((a, i) => (i === index ? value : a));
    setAnswers(next);
    saveAnswers(next);
  };

  // Nouvelle étape : le focus va à son titre, et la scène revient en vue.
  const shown = useRef<Step>("intro");
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    stage.current?.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
    if (stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: "start" });
  }, [step]);

  const bulbs = CHOICES.map((_, i): Bulb => {
    if (step === i) return "current";
    if (step === "intro" || step === "saved") return "lit";
    return answers[i] === null ? "off" : "on";
  });

  return (
    <div ref={stage} id="quiz" className="mx-auto flex w-full max-w-[620px] flex-col items-center">
      {step !== "intro" && <h1 className="sr-only">{t("noel.name")}</h1>}
      <Garland bulbs={bulbs} />
      <div key={step} className={cn("mt-8 w-full", step !== "intro" && (back ? "ep-step-back" : "ep-step-forward"))}>
        {step === "intro" && <Intro phase={phase} onStart={() => go(0)} />}
        {typeof step === "number" && (
          <Question
            index={step}
            value={answers[step]}
            onChange={(value) => answer(step, value)}
            onNext={() => go(step === LAST ? "email" : step + 1)}
            onBack={() => go(step === 0 ? "intro" : step - 1, true)}
          />
        )}
        {step === "email" && (
          <EmailForm
            answers={answers as number[]}
            onBack={() => go(LAST, true)}
            onSaved={() => go("saved")}
          />
        )}
        {step === "saved" && <Saved />}
      </div>
    </div>
  );
}

function Intro({ phase, onStart }: { phase: Phase | null; onStart: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="text-center">
      <p className="noel-kicker">{t("noel.kicker")}</p>
      <h1 className="ep-display noel-title mt-5" tabIndex={-1} data-step-title>
        {t("noel.title1")} <span className="ep-accent block">{t("noel.title2")}</span>
      </h1>
      <p className="ep-lead mx-auto mt-6 max-w-[42ch] text-balance">{t("noel.lead")}</p>
      <div className="mt-8 flex min-h-[44px] items-center justify-center">
        {phase === null ? null : phase !== "open" ? (
          <p className="text-[17px] font-medium text-white">{t(phase === "before" ? "noel.before" : "noel.closed")}</p>
        ) : (
          <button type="button" className="ep-btn ep-btn--primary" onClick={onStart}>
            <span>{t("noel.start")}</span>
          </button>
        )}
      </div>
      <p className="ep-body mt-5 text-[14px]">{t("noel.dates")}</p>
    </div>
  );
}

function Question({
  index,
  value,
  onChange,
  onNext,
  onBack,
}: {
  index: number;
  value: number | null;
  onChange: (value: number) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [missing, setMissing] = useState(false);
  const error = useId();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (value !== null) return onNext();
    setMissing(true);
    e.currentTarget.querySelector("input")?.focus();
  };

  return (
    <form onSubmit={submit} noValidate>
      <fieldset aria-describedby={missing ? error : undefined}>
        <legend className="w-full text-center" tabIndex={-1} data-step-title>
          <span className="noel-count">{t("noel.count", { n: index + 1, total: CHOICES.length })}</span>
          <span className="ep-display noel-question mt-4 block">{t(`noel.questions.q${index + 1}.title`)}</span>
        </legend>
        <div className="mt-6 grid gap-3 sm:mt-8">
          {Array.from({ length: CHOICES[index] }, (_, i) => (
            <label key={i} className="noel-choice">
              <input
                type="radio"
                name={`q${index + 1}`}
                value={i}
                checked={value === i}
                onChange={() => {
                  setMissing(false);
                  onChange(i);
                }}
              />
              <span>{t(`noel.questions.q${index + 1}.a${i + 1}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormError id={error}>{missing && t("noel.pick")}</FormError>
      <StepButtons onBack={onBack} next={t("noel.next")} />
    </form>
  );
}

function EmailForm({
  answers,
  onBack,
  onSaved,
}: {
  answers: number[];
  onBack: () => void;
  onSaved: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [rules, setRules] = useState(false);
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ field: "email" | "rules" | "form"; key: string } | null>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const rulesInput = useRef<HTMLInputElement>(null);
  const ids = { email: useId(), hint: useId(), emailError: useId(), rulesError: useId(), title: useId() };

  const REFUSALS: Record<Refusal, { field: "email" | "form"; key: string }> = {
    already: { field: "email", key: "noel.errors.already" },
    email: { field: "email", key: "noel.errors.email" },
    not_open: { field: "form", key: "noel.before" },
    closed: { field: "form", key: "noel.closed" },
    invalid: { field: "form", key: "noel.errors.failed" },
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) {
      setError({ field: "email", key: "noel.errors.email" });
      emailInput.current?.focus();
      return;
    }
    if (!rules) {
      setError({ field: "rules", key: "noel.errors.rules" });
      rulesInput.current?.focus();
      return;
    }
    setError(null);
    setSending(true);
    const outcome = await submitEntry({
      id: entryId(),
      email: address,
      answers,
      rules: true,
      lang: i18n.language,
      trap,
    });
    if (outcome.status === "saved") return onSaved();
    setSending(false);
    const next = outcome.status === "refused" ? REFUSALS[outcome.code] : undefined;
    setError(next ?? { field: "form", key: "noel.errors.failed" });
    if (next?.field === "email") emailInput.current?.focus();
  };

  const errorOf = (field: "email" | "rules" | "form") => error?.field === field && t(error.key);

  return (
    <form onSubmit={submit} noValidate aria-labelledby={ids.title}>
      <h2 id={ids.title} className="ep-display noel-question text-center" tabIndex={-1} data-step-title>
        {t("noel.email.title")}
      </h2>
      <div className="mt-8">
        <label htmlFor={ids.email} className="ep-label ep-label--bright block">
          {t("noel.email.label")}
        </label>
        <input
          ref={emailInput}
          id={ids.email}
          className="ep-input noel-input mt-2"
          type="email"
          name="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          required
          maxLength={254}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error?.field !== "rules") setError(null);
          }}
          aria-invalid={error?.field === "email" || undefined}
          aria-describedby={`${ids.hint} ${ids.emailError}`}
        />
        <FormError id={ids.emailError}>{errorOf("email")}</FormError>
        <p id={ids.hint} className="ep-body mt-2 text-[14px]">
          {t("noel.email.hint")}
        </p>
      </div>

      {/* Champ piège : hors écran, hors tabulation, ignoré des lecteurs d'écran. */}
      <div className="noel-trap" aria-hidden="true">
        <input type="text" name="noel-extra" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </div>

      <div className="mt-5">
        <label className="noel-consent">
          <input
            ref={rulesInput}
            type="checkbox"
            name="rules"
            required
            checked={rules}
            onChange={(e) => {
              setRules(e.target.checked);
              if (error?.field === "rules") setError(null);
            }}
            aria-invalid={error?.field === "rules" || undefined}
            aria-describedby={ids.rulesError}
          />
          <span>{t("noel.email.accept")}</span>
        </label>
        <a href="#conditions" className="ep-inline-link ml-[34px] inline-flex min-h-11 items-center text-[14px]">
          {t("noel.email.read")}
        </a>
        <FormError id={ids.rulesError}>{errorOf("rules")}</FormError>
      </div>
      <FormError>{errorOf("form")}</FormError>
      <StepButtons onBack={onBack} next={t(sending ? "noel.email.sending" : "noel.email.send")} busy={sending} />
    </form>
  );
}

/** Ni score ni corrigé : le visiteur sait seulement que sa participation est prise. */
function Saved() {
  const { t } = useTranslation();
  return (
    <div className="text-center">
      <h2 className="ep-display noel-question" tabIndex={-1} data-step-title>
        {t("noel.result.saved")}
      </h2>
      <p className="ep-lead mx-auto mt-5 max-w-[42ch] text-balance">{t("noel.result.text")}</p>
    </div>
  );
}

/** Pendant l'envoi, `aria-disabled` plutôt que `disabled` : le focus reste en place. */
function StepButtons({ onBack, next, busy }: { onBack: () => void; next: string; busy?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="mt-8 flex items-center justify-between gap-4">
      <button type="button" className="ep-btn ep-btn--ghost" onClick={() => !busy && onBack()} aria-disabled={busy || undefined}>
        <span>{t("noel.back")}</span>
      </button>
      <button type="submit" className="ep-btn ep-btn--primary" aria-disabled={busy || undefined}>
        <span>{next}</span>
      </button>
      <span role="status" className="sr-only">
        {busy && next}
      </span>
    </div>
  );
}

/** Zone d'annonce toujours présente : un lecteur d'écran lit le message quand il arrive. */
function FormError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="noel-error">
      {children}
    </p>
  );
}
