import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Ribbon, Snow } from "@/components/sections/NoelDecor";
import { NoelQuiz } from "@/components/sections/NoelQuiz";

const RULES = ["free", "who", "when", "winners", "prizes", "contact", "data"] as const;

/** Jeu concours de Noël 2026, ouvert du 25 au 28 décembre. */
export default function NoelPage() {
  const { t } = useTranslation();
  return (
    <div className="noel">
      <section className="noel-stage">
        <Snow />
        <Ribbon />
        <div className="ep-wrap w-full">
          <NoelQuiz />
        </div>
      </section>

      {/* Petit corps, une colonne : un règlement se consulte, il ne se met pas en scène. */}
      <section className="py-10" id="conditions">
        <div className="ep-wrap">
          <div className="mx-auto max-w-[620px]">
            <h2 className="text-[14px] font-medium text-white">{t("noel.rules.title")}</h2>
            <dl className="ep-body mt-3 grid gap-1.5 text-[13px] leading-normal">
              {RULES.map((key) => (
                <div key={key}>
                  <dt className="inline font-medium text-white/85">{t(`noel.rules.${key}.title`)}{" · "}</dt>
                  <dd className="inline">
                    {t(`noel.rules.${key}.text`)}
                    {key === "data" && (
                      <>
                        {" "}
                        <Link to="/politique-confidentialite" className="ep-inline-link">
                          {t("footer.privacy")}
                        </Link>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[12px] text-white/55">{t("noel.rules.instagram")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
