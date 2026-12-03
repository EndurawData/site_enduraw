import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/**
 * Retours d'athlètes, posés juste avant un prix ou une réservation.
 *
 * Uniquement des retours réels, cités tels quels (coupes et traduction
 * seulement), anonymes : un profil et le produit, ni nom ni photo ni note.
 * Pas de carte : la citation se lit en typographie, un filet sépare les
 * suivantes (voir PeopleList). Textes : `testimonials.items.<id>`.
 */
export type TestimonialId = "report" | "matrixProgression" | "matrixData" | "matrixGeek" | "support" | "trail";

/** Guillemets propres à chaque langue. */
const MARKS: Record<string, [string, string]> = {
  fr: ["« ", " »"],
  es: ["«", "»"],
  de: ["„", "“"],
  ja: ["「", "」"],
};

export function Testimonials({
  ids,
  label = true,
  className,
}: {
  ids: TestimonialId[];
  /** Le libellé « Ce qu'en disent les athlètes » au-dessus. */
  label?: boolean;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  if (ids.length === 0) return null;
  const [open, close] = MARKS[(i18n.resolvedLanguage ?? "en").slice(0, 2)] ?? ["“", "”"];
  const quote = (id: TestimonialId) => `${open}${t(`testimonials.items.${id}.quote`)}${close}`;
  const [lead, ...rest] = ids;

  return (
    <div className={cn("ep-reveal", className)}>
      {label && <p className="ep-label">{t("testimonials.label")}</p>}
      <div
        className={cn(
          "grid gap-10",
          label && "mt-6",
          rest.length > 0 && "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16",
        )}
      >
        <figure>
          <blockquote className="max-w-[34ch] text-[22px] font-light leading-[1.3] text-white sm:text-[26px]">
            {quote(lead)}
          </blockquote>
          <figcaption className="ep-label mt-5">{t(`testimonials.items.${lead}.who`)}</figcaption>
        </figure>
        {rest.length > 0 && (
          <div className="ep-lines ep-lines--tight lg:self-end">
            {rest.map((id) => (
              <figure key={id}>
                <blockquote className="ep-lead text-white">{quote(id)}</blockquote>
                <figcaption className="ep-label mt-3">{t(`testimonials.items.${id}.who`)}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
