// Every branch with its address and a map link. Used by /locations and by the home page.
import { branchMapUrl, branchOrder, branches } from "@/lib/catalog";
import { isLang, t as tr } from "@/lib/i18n";
import { MapIcon, Pin } from "./icons";
import { BranchMap } from "./branch-map";

export function BranchList({ lang, heading = "h1" }: { lang: string; heading?: "h1" | "h2" }) {
  const t = (s: string) => (isLang(lang) ? tr(lang, s) : s);
  const H = heading;
  return (
    <>
      <H className="title">{t("Салбарын байршил")}</H>
      <p className="branches-lead">{t("Бялуугаа 8 салбарын аль нэгнээс нь очиж аваарай")}</p>
      <section className="branch-all" aria-labelledby="branch-all-title">
        <h3 className="branch-all__title" id="branch-all-title">{t("Бүх салбар")} <span>· {t("газрын зураг дээр")}</span></h3>
        <BranchMap label={t("Бүх салбарын газрын зураг")} linkText={t("Google Maps-д нээх")}
          pins={branchOrder.map((id) => {
            const b = branches[id];
            return { id, no: b.no, name: t(b.name), desc: t(b.desc), lat: b.lat, lng: b.lng, url: branchMapUrl(b) };
          })} />
      </section>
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
    </>
  );
}
