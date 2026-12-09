import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { isLang, locales, t } from "@/lib/i18n";
import { LangProvider } from "@/components/lang";
import { ToastProvider } from "@/components/toast";
import { SiteChrome } from "@/components/chrome";
import { Footer } from "@/components/footer";
import { CatalogProvider } from "@/components/catalog";
import { AvailabilityProvider } from "@/components/availability";
import { getCakes } from "@/lib/server/cakes";
import "../globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter" });

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    title: { default: t(lang, "Coffee Namu — Шинэ жилийн бялуу"), template: "%s" },
    description: t(lang, "Coffee Namu-гийн 9 төрлийн баярын бялууг урьдчилан захиалаад") + " 12/30 · 12/31.",
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Runs before the page paints, so the chosen look shows at once (no flash)
const prePaint = `(function(){try{var r=document.documentElement,s=localStorage;
r.classList.toggle("festive",s.getItem("namu-festive")!=="off"&&s.getItem("namu-site-festive")!=="off");
r.classList.toggle("dark",s.getItem("namu-dark")==="on");
if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&"IntersectionObserver" in window)r.classList.add("reveal-on");
}catch(e){}})()`;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const cakes = await getCakes();
  return (
    <html lang={lang} className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaint }} />
        {/* Cloudflare Web Analytics: page views per step (no cookies). The token is public by design. */}
        <script defer src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "dc7e239e24a1402cabf34acb1e28340f", "spa": true}' />
      </head>
      <body>
        <LangProvider lang={lang}>
          <CatalogProvider cakes={cakes}>
          <AvailabilityProvider>
          <ToastProvider>
            <SiteChrome>
              {children}
              <Footer lang={lang} />
            </SiteChrome>
          </ToastProvider>
          </AvailabilityProvider>
          </CatalogProvider>
        </LangProvider>
      </body>
    </html>
  );
}
