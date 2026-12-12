import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { branchOrder, branches, cakeBySlug, priceOf, slicesOf, tintOf, tugrik } from "@/lib/catalog";
import { getCakes } from "@/lib/server/cakes";
import { isLang, t as tr, type Lang } from "@/lib/i18n";
import { ProductBuy, ProductGallery, ProductLayer, Similar } from "@/components/product";
import { Footer } from "@/components/footer";

export async function generateMetadata({ params }: PageProps<"/[lang]/cakes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cake = cakeBySlug(await getCakes(), slug);
  return cake ? { title: `${cake.name} — Coffee Namu` } : {};
}

export default async function CakePage({ params }: PageProps<"/[lang]/cakes/[slug]">) {
  const { lang, slug } = await params;
  const cakes = await getCakes();
  const cake = cakeBySlug(cakes, slug);
  if (!cake || !isLang(lang)) notFound();
  const t = (s: string) => tr(lang, s);

  return (
    <ProductLayer>
      <div className="product__inner">
        <ProductGallery cake={cake} />

        <div className="product__details" style={tintOf(cake.slug)}>
          <ProductBuy cake={cake}>
            <div className="product__desc">
              <p>{t("🎄 12-р сарын 30, 31-нд авах шинэ жилийн бялууны урьдчилсан захиалга эхэллээ. Хүргэлтгүй тул өөрт ойр салбараасаа очиж авна уу.")}</p>
            </div>
          </ProductBuy>

          <div className="paylater paylater--line">
            <b className="paylater__title">{t("Хувааж төлөх")}</b>
            <span className="paylater__item"><img src="/assets/pocket.png" alt="" width={24} height={22} /><b>Pocket</b> {t("2–6 удаа")}</span>
            <span className="paylater__item"><img src="/assets/storepay.jpg" alt="" width={24} height={24} /><b>StorePay</b> {t("4 удаа")}</span>
          </div>

          <details className="product__info">
            <summary>
              <span className="product__info-head"><b>{t("Дэлгэрэнгүй мэдээлэл")}</b><small>{t("Онцлог, хэмжээ, тэжээллэг чанар, санамж")}</small></span>
              <span className="product__info-toggle"><span className="when-closed">{t("Дэлгэх")}</span><span className="when-open">{t("Хураах")}</span></span>
            </summary>
            <div className="product__info-body">
              {cake.feature && (
                <div>
                  <h3>{t("Онцлог, шинж чанар:")}</h3>
                  <p>{lang === "en" ? cake.featureEn || cake.feature : cake.feature}</p>
                </div>
              )}
              <h3>{t("Бялууны хэмжээний сонголт:")}</h3>
              <ul className="size-table">
                {cake.sizes.map((s) => (
                  <li key={s}>
                    <b>{t(`${s} см`)}</b>
                    <span>{t(`${slicesOf(s)} зүсэм`)}</span>
                    <strong>{tugrik(priceOf(cake, s))}</strong>
                  </li>
                ))}
              </ul>
              {cake.nutrition && (
                <>
                  <h3>{t("Тэжээллэг чанар:")}</h3>
                  <p>
                    {t("Чийглэг")} — {cake.nutrition.water}%<br />
                    {t("Тослог")} — {cake.nutrition.fat}%<br />
                    {t("Чихэрлэг")} — {cake.nutrition.sugar}%<br />
                    {t("Илчлэг")} — {cake.nutrition.kcal} {t("кКал")}
                  </p>
                </>
              )}
              <ShopNotes lang={lang} />
            </div>
          </details>

        </div>
      </div>

      <Similar cake={cake} cakes={cakes} />
      <Footer lang={lang} />
    </ProductLayer>
  );
}

// Notes from the shop page: order rules, tip, payment, addresses, phone
function ShopNotes({ lang }: { lang: Lang }) {
  const t = (s: string) => tr(lang, s);
  const byNumber = [...branchOrder].sort((a, b) => branches[a].no - branches[b].no);
  return (
    <>
      <p>{t("Урьдчилсан захиалгын үед гарч болох эрсдэлээс сэргийлэн доорх бяцхан санамжийг хүргэж байна. Үйлчлүүлэгч та бүхэн доорх мэдээлэлтэй сайтар танилцаж, өөрийн захиалгаа хийнэ үү. Баярлалаа.")}</p>
      <h3>{t("Захиалгын санамж:")}</h3>
      <ol>
        <li>{t("Та бялуугаа авах өдөр, цаг, салбараа сайтар нягталж баталгаажуулна уу. Захиалсан бялуугаа зөвхөн сонгосон салбараасаа авах боломжтойг анхаараарай.")}</li>
        <li>{t("Захиалгын цагийг өөрчлөх, хойшлуулах боломжгүй тул товлосон цагтаа ирэхийг хүсье.")} <b>{t("Хоцорсон тохиолдолд хуваарийн дагуу ирсэн үйлчлүүлэгчдийн захиалгыг эхэлж олгохыг анхаарна уу.")}</b></li>
        <li>{t("E-barimt-аа бялуугаа хүлээн авах үедээ тухайн салбараас авна.")}</li>
        <li>{t("Та захиалгаа бүртгүүлсэн утасны дугаараар хүлээн авах тул төлбөрийн гүйлгээний утга дээр өөрийн болон нэмэлт холбоо барих утасны дугаараа бичиж үлдээнэ үү.")}</li>
        <li>{t("Хүргэлтийн үйлчилгээ байхгүй тул өөрт ойр салбарыг сонгоорой.")}</li>
      </ol>
      <h3>{t("Зөвлөмж:")}</h3>
      <ul><li>{t("Бялууны амт, чанарыг бүрэн мэдрэхийн тулд хөргүүрээс гаргасны дараа удаалгүй хэрэглэхийг зөвлөж байна.")}</li></ul>
      <h3>{t("Төлбөрийн нөхцөл:")}</h3>
      <p>{t("Та бүх төрлийн төлбөрийн хэрэгслээр худалдан авалт хийх боломжтой. Мөн дараах дараа төлөлтийн үйлчилгээг ашиглан төлбөрөө хүүгүй, хуваан төлөх нөхцөлөөр бялуугаа захиалаарай.")}</p>
      <ul><li>PocketZero</li><li>Storepay</li><li>Sono</li></ul>
      <h3>{t("📍Хаяг, байршил:")}</h3>
      <p className="product__addresses">
        {byNumber.map((id, k) => (
          <span key={id}>{k > 0 && <br />}{t(`Салбар ${branches[id].no}: ${branches[id].address}`)}</span>
        ))}
      </p>
      <p><b>{t("☎️ Холбогдох дугаар:")}</b> <a href="tel:77724422">7772-4422</a></p>
    </>
  );
}
