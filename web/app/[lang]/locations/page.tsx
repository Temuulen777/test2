import type { Metadata } from "next";
import { branchMapUrl, branchOrder, branches } from "@/lib/catalog";
import { isLang, t as tr } from "@/lib/i18n";
import { MapIcon, Pin } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/locations">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLang(lang) ? tr(lang, "Coffee Namu — Байршил") : "Coffee Namu" };
}

export default async function LocationsPage({ params }: PageProps<"/[lang]/locations">) {
  const { lang } = await params;
  const t = (s: string) => (isLang(lang) ? tr(lang, s) : s);
  return (
    <main className="page page--wide locations">
      <h1 className="title">{t("Салбарын байршил")}</h1>
      <p className="branches-lead">{t("Бялуугаа 8 салбарын аль нэгнээс нь очиж аваарай")}</p>
      <ul className="branches branches--grid">
        {branchOrder.map((id) => {
          const b = branches[id];
          return (
            <li className="branch branch-card" key={id}>
              <div className="branch-card__body">
                <span className="branch-card__num">{t(`Салбар-${b.no}`)}</span>
                <h3 className="branch-card__name">{t(b.name)}{b.floor && <> <span>{t(b.floor)}</span></>}</h3>
                <p className="branch-card__desc"><Pin />{t(b.desc || "Хаягийн мэдээлэл удахгүй")}</p>
                <div className="branch-card__actions">
                  <a className="branch-card__map" href={branchMapUrl(b)} target="_blank" rel="noopener"><MapIcon />{t("Газрын зураг")}</a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
