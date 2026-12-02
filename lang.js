// Language: Монгол (default) or English. Shared by every page; loaded in <head> before theme.js.
// The pages are written in Mongolian. In English mode every Mongolian text on the page
// (also text the page scripts add later) is swapped for its English line below.
(function () {
  const KEY = "namu-lang";
  const lang = localStorage.getItem(KEY) === "en" ? "en" : "mn";
  document.documentElement.lang = lang;

  window.namuLang = {
    get: () => lang,
    set(next) {
      localStorage.setItem(KEY, next === "en" ? "en" : "mn");
      location.reload();                       // simplest way to redraw every text in the new language
    },
  };
  if (lang !== "en") return;

  // ---- Whole texts ----
  const EN = {
    // Titles
    "Coffee Namu — Шинэ жилийн бялуу": "Coffee Namu — New Year Cakes",
    "Coffee Namu — Бялуу": "Coffee Namu — Cakes",
    "Coffee Namu — Сагс": "Coffee Namu — Cart",
    "Coffee Namu — Байршил": "Coffee Namu — Locations",
    "Coffee Namu — нүүр": "Coffee Namu — home",

    // Navigation, corner switch
    "Үндсэн цэс": "Main menu",
    "Нүүр": "Home",
    "Бялуу": "Cakes",
    "Байршил": "Locations",
    "Сагс": "Cart",
    "🎄 Шинэ жил": "🎄 New Year",
    "Энгийн загвар руу буцах": "Back to the plain look",
    "Шинэ жилийн загвар асаах": "Turn on the New Year look",

    // Customer details + settings
    "Захиалагчийн мэдээлэл": "Your details",
    "Захиалгаа энэ утасны дугаараар хүлээн авна.": "You'll pick up your order with this phone number.",
    "Нэр": "Name",
    "Таны нэр": "Your name",
    "Утасны дугаар": "Phone number",
    "8 оронтой дугаар": "8-digit number",
    "Нэмэлт утас": "Second phone",
    "(заавал биш)": "(optional)",
    "Болих": "Cancel",
    "Хадгалах": "Save",
    "Нэрээ оруулна уу": "Please enter your name",
    "Утасны дугаар 8 оронтой байна": "The phone number has 8 digits",
    "Нэмэлт утас 8 оронтой байна": "The second phone has 8 digits",
    "Тохиргоо": "Settings",
    "Харанхуй горим": "Dark mode",
    "Хэл": "Language",
    "Хаах": "Close",

    // Footer
    "Шинэ жилийн бялууны урьдчилсан захиалга": "New Year cake pre-orders",
    "Баярын ширээгээ Coffee Namu-гийн амтат бялуугаар чимээрэй. Урьдчилан захиалаад":
      "Make your holiday table sweeter with Coffee Namu cakes. Pre-order and pick up on",
    "Туслах цэс": "Quick links",
    "Бялуунууд": "Cakes",
    "Салбарын байршил": "Our branches",
    "Холбоо барих": "Contact",
    "Хаяг: СБД 1-р хороо, IC Tower 2 давхарт; СБД 8-р хороо, Central Tower 2 давхарт болон бусад 6 салбар":
      "Address: IC Tower, 2nd floor; Central Tower, 2nd floor and 6 more branches",
    "Захиалга авах: 12-р сарын 30, 31 · 09:00–17:00": "Pick-up: December 30–31 · 09:00–17:00",
    "Утас:": "Phone:",

    // Home page hero
    "Шинэ жилийн урьдчилсан захиалга эхэллээ": "New Year pre-orders are open",
    "Баярын ширээгээ": "Celebrate with",
    "амтат бялуугаар": "sweet cakes",
    "чимээрэй": "this New Year",
    "Coffee Namu-гийн 9 төрлийн баярын бялууг урьдчилан захиалаад":
      "Pre-order one of Coffee Namu's 9 holiday cakes and pick it up on",
    "12-р сарын 30, 31": "December 30–31",
    "-нд өөрт ойр салбараасаа очиж аваарай.": " at the branch nearest you.",
    "Салбараа сонгох": "Choose a branch",
    "Бялуунуудыг үзэх": "See the cakes",
    "8 салбар": "8 branches",
    "Бялуугаа авах хүртэл": "Until pick-up",
    "өдөр": "days",
    "цаг": "hours",
    "минут": "min",
    "секунд": "sec",
    "Бялуу сонгох": "Choose a cake",
    "Энэ жилийн захиалга дууслаа. Баярлалаа!": "This year's orders are closed. Thank you!",
    "Бялуугаа авах өдөр боллоо — 17:00 хүртэл": "Pick-up day is here — until 17:00",

    // Cake list + product page
    "Очиж авах": "Pick up at",
    "Буцах": "Back",
    "Зураг 1": "Photo 1",
    "Хуваалцах": "Share",
    "Эрэлттэй": "Popular",
    "САГСЛАХ": "ADD TO CART",
    "ЗАХИАЛАХ": "ORDER NOW",
    "Захиалах": "Order",
    "🎄 Шинэ жилийн баярын ширээг тань чимэх Coffee Namu-гийн амтат, дэгжин бялууны 12-р сарын 30, 31-ний өдрүүдийн урьдчилсан захиалга эхэллээ.🎂":
      "🎄 Pre-orders are open for Coffee Namu's elegant holiday cakes, ready for pick-up on December 30 and 31 to make your New Year table special.🎂",
    "Хүргэлтийн үйлчилгээ байхгүй тул та доорх салбаруудаас өөрт ойр салбараа сонгон, урьдчилсан захиалгаа хийнэ үү.":
      "We don't deliver, so please choose the branch nearest you when you pre-order.",
    "Бүтээгдэхүүний код:": "Product code:",
    "Хэмжээ": "Size",
    "Хэмжээ:": "Size:",
    "Захиалга очиж авах өдөр": "Pick-up date",
    "Захиалга очиж авах цаг": "Pick-up time",
    "Захиалга очиж авах салбар": "Pick-up branch",
    "Захиалга очиж авах өдөр:": "Pick-up date:",
    "Захиалга очиж авах цаг:": "Pick-up time:",
    "Захиалга очиж авах салбар:": "Pick-up branch:",
    "Өдөр": "Date",
    "Цаг": "Time",
    "Салбар": "Branch",
    "Тоо ширхэг": "Quantity",
    "Хасах": "Decrease",
    "Нэмэх": "Add",
    "Дэлгэрэнгүй мэдээлэл": "More details",
    "Онцлог, шинж чанар:": "Highlights:",
    "Бялууны хэмжээний сонголт:": "Sizes:",
    "Урьдчилсан захиалгын үед гарч болох эрсдэлээс сэргийлэн доорх бяцхан санамжийг хүргэж байна. Үйлчлүүлэгч та бүхэн доорх мэдээлэлтэй сайтар танилцаж, өөрийн захиалгаа хийнэ үү. Баярлалаа.":
      "To keep your pre-order trouble-free, please read the notes below before you order. Thank you.",
    "Захиалгын санамж:": "Order notes:",
    "Та бялуугаа авах өдөр, цаг, салбараа сайтар нягталж баталгаажуулна уу. Захиалсан бялуугаа зөвхөн сонгосон салбараасаа авах боломжтойг анхаараарай.":
      "Please double-check the pick-up date, time and branch. Your cake can only be picked up at the branch you chose.",
    "Захиалгын цагийг өөрчлөх, хойшлуулах боломжгүй тул товлосон цагтаа ирэхийг хүсье.":
      "Pick-up times can't be changed or postponed, so please come at your chosen time.",
    "Хоцорсон тохиолдолд хуваарийн дагуу ирсэн үйлчлүүлэгчдийн захиалгыг эхэлж олгохыг анхаарна уу.":
      "If you're late, customers who arrive on schedule will be served first.",
    "E-barimt-аа бялуугаа хүлээн авах үедээ тухайн салбараас авна.":
      "You'll get your E-barimt receipt at the branch when you pick up your cake.",
    "Та захиалгаа бүртгүүлсэн утасны дугаараар хүлээн авах тул төлбөрийн гүйлгээний утга дээр өөрийн болон нэмэлт холбоо барих утасны дугаараа бичиж үлдээнэ үү.":
      "Orders are picked up with the registered phone number, so please write your phone number (and a second contact number) in the payment description.",
    "Хүргэлтийн үйлчилгээ байхгүй тул өөрт ойр салбарыг сонгоорой.":
      "We don't deliver, so please choose the branch nearest you.",
    "Зөвлөмж:": "Tip:",
    "Бялууны амт, чанарыг бүрэн мэдрэхийн тулд хөргүүрээс гаргасны дараа удаалгүй хэрэглэхийг зөвлөж байна.":
      "For the best taste, enjoy the cake soon after taking it out of the fridge.",
    "Төлбөрийн нөхцөл:": "Payment:",
    "Та бүх төрлийн төлбөрийн хэрэгслээр худалдан авалт хийх боломжтой. Мөн дараах дараа төлөлтийн үйлчилгээг ашиглан төлбөрөө хүүгүй, хуваан төлөх нөхцөлөөр бялуугаа захиалаарай.":
      "All payment methods are accepted. You can also split the payment interest-free with these pay-later services:",
    "📍Хаяг, байршил:": "📍Addresses:",
    "☎️ Холбогдох дугаар:": "☎️ Contact number:",
    "Pocket урьдчилгаагүй хувааж төл": "Pocket — split it, no down payment",
    "Урьдчилгаагүй, шимтгэлгүй 30-90 хоногт 2-6 хувааж төл.": "No down payment, no fees: 2–6 payments over 30–90 days.",
    "Ашиглан 4 хуваан төлөх боломжтой": "Split into 4 payments",
    "Төстэй бүтээгдэхүүн": "You may also like",
    "Сагсанд": "In your cart",
    "Нийт": "Total",
    "Сагс хоосон байна": "Your cart is empty",
    "Устгах": "Remove",
    "Холбоос хуулагдлаа": "Link copied",
    "Какаоны нунтгаар бүрсэн, зөөлөн маскарпоне кремтэй сонгодог тирамису бялуу. Кофены анхилуун амттай баярын ширээний сонголт.":
      "A classic tiramisu with soft mascarpone cream under a dusting of cocoa — a coffee-scented pick for the holiday table.",

    // Cart page
    "Сагсан дахь бялуу": "Cakes in your cart",
    "Захиалгын мэдээлэл": "Order summary",
    "Хүргэлт": "Delivery",
    "Салбараас очиж авна": "Pick up at the branch",
    "Нийт дүн": "Total",
    "ХУДАЛДАН АВАЛТ ҮРГЭЛЖЛҮҮЛЭХ": "CONTINUE SHOPPING",
    "Захиалагч": "Customer",
    "Засах": "Edit",
    "Нэр, утасны дугаараа оруулна уу": "Add your name and phone number",
    "Төлбөр төлөх алхам удахгүй нэмэгдэнэ": "The payment step is coming soon",

    // Locations page + branch notes
    "Бялуугаа 8 салбарын аль нэгнээс нь очиж аваарай": "Pick up your cake at any of our 8 branches",
    "Хаягийн мэдээлэл удахгүй": "Address coming soon",
    "Газрын зураг": "Map",
    "Буянгийн зам дагуу": "Along Buyant road",
    "Талбайн хажууд": "Next to Sükhbaatar Square",
    "Хан-Уул Имартын хажууд": "Next to Emart Khan-Uul",
    "Циркийн хойно": "North of the State Circus",
    "Рапит хотхоны зүүн талд": "East of the Rapid complex",
  };

  // ---- Words inside longer texts (names, addresses, sizes, counts) ----
  const PARTS = [
    [/Хуримын ордны зүүн хаалга/g, "Wedding Palace, east gate"],
    [/Хуримын ордон/g, "Wedding Palace"],
    [/Урьдчилсан захиалга\. Хүргэлтийн үйлчилгээ байхгүй\./g, "Pre-order only. No delivery."],
    [/12-р сарын (\d+)/g, "December $1"],
    [/Салбар (\d+):/g, "Branch $1:"],
    [/Салбар-(\d+)/g, "Branch $1"],
    [/СБД/g, "Sükhbaatar dist."],
    [/ХУД/g, "Khan-Uul dist."],
    [/(\d+)-р хороо/g, "khoroo $1"],
    [/(\d+)-р давхар/g, "floor $1"],
    [/(\d+) давхарт/g, "floor $1"],
    [/([\d/]+)-р байр/g, "building $1"],
    [/хотхон/g, "complex"],
    [/(\d+) ?см/g, "$1 cm"],
    [/(\d+) зүсэм/g, "$1 slices"],
    [/(\d+)ш сагсанд нэмэгдлээ/g, "$1 added to cart"],
    [/(\d+)ш/g, "$1 pcs"],
    [/Бүтээгдэхүүн \((\d+)\)/g, "Items ($1)"],
    [/^(.+) салбар$/, "$1 branch"],
    [/^(.+) сагслах$/, "Add $1 to cart"],
    [/^(.+) устгах$/, "Remove $1"],
  ];

  const CYR = /[А-Яа-яЁёӨөҮү]/;
  function translate(text) {
    if (!text || !CYR.test(text)) return null;
    const core = text.replace(/\s+/g, " ").trim();
    let out = EN[core];
    if (out === undefined) {
      out = core;
      for (const [re, rep] of PARTS) out = out.replace(re, rep);
      if (out === core) return null;
    }
    // keep the spaces around the text, so words next to <b> stay apart
    return text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0];
  }

  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  function walk(root) {
    if (root.nodeType === 3) {
      const t = translate(root.nodeValue);
      if (t !== null) root.nodeValue = t;
      return;
    }
    if (root.nodeType !== 1 || root.nodeName === "SCRIPT" || root.nodeName === "STYLE") return;
    ATTRS.forEach((a) => {
      if (!root.hasAttribute(a)) return;
      const t = translate(root.getAttribute(a));
      if (t !== null) root.setAttribute(a, t);
    });
    for (let n = root.firstChild; n; n = n.nextSibling) walk(n);
  }

  const fixTitle = () => { const t = translate(document.title); if (t !== null) document.title = t.trim(); };

  document.addEventListener("DOMContentLoaded", () => {
    walk(document.body);
    fixTitle();
    // Text the page scripts add or change later
    new MutationObserver((list) => list.forEach((m) => {
      if (m.type === "characterData") walk(m.target);
      else if (m.type === "attributes") walk(m.target);
      else m.addedNodes.forEach(walk);
    })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const title = document.querySelector("title");
    if (title) new MutationObserver(fixTitle).observe(title, { childList: true, characterData: true, subtree: true });
  });
})();
