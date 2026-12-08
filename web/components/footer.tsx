// Footer at the very bottom of every page (and of the cake page).
import Link from "next/link";
import { t as tr, href as hr, type Lang } from "@/lib/i18n";
import { Year } from "./year";

export function Footer({ lang }: { lang: Lang }) {
  const t = (s: string) => tr(lang, s);
  const href = (p: string) => hr(lang, p);
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <Link className="footer__logo" href={href("/cakes")}>
            <span className="footer__logo-mark"><img src="/assets/namu-logo.png" alt="" width={52} height={30} /></span>
            Coffee Namu
          </Link>
          <p><b>{t("Шинэ жилийн бялууны урьдчилсан захиалга")}</b></p>
          <p>
            {t("Баярын ширээгээ Coffee Namu-гийн амтат бялуугаар чимээрэй. Урьдчилан захиалаад")}{" "}
            <b>{t("12-р сарын 30, 31")}</b>{t("-нд өөрт ойр салбараасаа очиж аваарай.")}
          </p>
          <div className="footer__social">
            <a href="https://www.facebook.com/coffeenamumongolia/" target="_blank" rel="noopener" aria-label="Facebook — Coffee Namu Mongolia" title="Facebook">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" /></svg>
            </a>
            <a href="https://www.instagram.com/coffeenamumongolia/" target="_blank" rel="noopener" aria-label="Instagram — @coffeenamumongolia" title="Instagram">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg>
            </a>
          </div>
        </div>
        <nav className="footer__col" aria-label={t("Туслах цэс")}>
          <h2>{t("Туслах цэс")}</h2>
          <Link href={href("/cakes")}>{t("Бялуунууд")}</Link>
          <Link href={href("/locations")}>{t("Салбарын байршил")}</Link>
          <Link href={href("/cart")}>{t("Сагс")}</Link>
        </nav>
        <div className="footer__col">
          <h2>{t("Холбоо барих")}</h2>
          <p>{t("Хаяг: СБД 1-р хороо, IC Tower 2 давхарт; СБД 8-р хороо, Central Tower 2 давхарт болон бусад 6 салбар")}</p>
          <p>{t("Захиалга авах: 12/30 · 09:00–19:00, 12/31 · 09:00–17:00")}</p>
          <p>{t("Утас:")} <a href="tel:77724422">7772-4422</a></p>
        </div>
      </div>
      <div className="footer__bottom">© <Year /> Coffee Namu · {t("Урьдчилсан захиалга. Хүргэлтийн үйлчилгээ байхгүй.")}</div>
    </footer>
  );
}
