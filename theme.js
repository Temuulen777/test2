// New Year theme toggle + snowfall, shared by every page.
// Loaded in <head> so the theme class is applied before the page paints (no flash).
(function () {
  const KEY = "namu-festive";
  const root = document.documentElement;
  const isOn = () => localStorage.getItem(KEY) !== "off"; // on by default

  root.classList.toggle("festive", isOn());
  // Dark mode (Settings, inside the customer dialog). Off unless turned on.
  root.classList.toggle("dark", localStorage.getItem("namu-dark") === "on");

  document.addEventListener("DOMContentLoaded", () => {
    const snow = createSnow();

    // ---- Toggle button ----
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.innerHTML =
      '<span class="theme-toggle__label">🎄 Шинэ жил</span><span class="theme-toggle__switch" aria-hidden="true"></span>';

    const sync = () => {
      const on = root.classList.contains("festive");
      btn.setAttribute("aria-pressed", on);
      btn.title = on ? "Энгийн загвар руу буцах" : "Шинэ жилийн загвар асаах";
      on ? snow.start() : snow.stop();
    };

    btn.addEventListener("click", () => {
      const on = !root.classList.contains("festive");
      root.classList.toggle("festive", on);
      localStorage.setItem(KEY, on ? "on" : "off");
      sync();
    });

    // ---- Page top: logo in the top-left corner, New Year switch in the top-right corner ----
    const branch = localStorage.getItem("namu-branch");
    const q = branch ? "?branch=" + branch : "";
    const page = location.pathname.split("/").pop() || "index.html";

    const logo = document.createElement("a");
    logo.className = "site-logo";
    logo.href = "home.html" + q;
    logo.setAttribute("aria-label", "Coffee Namu — нүүр");
    logo.innerHTML = '<img src="assets/namu-logo.png" alt="coffee namu" width="67" height="39" />';
    document.body.prepend(logo);
    document.body.appendChild(btn);

    // ---- Pinned "liquid glass" navigation: page links in the middle, cart + customer icons on the right ----
    const nav = document.createElement("nav");
    nav.className = "glass-nav";
    nav.setAttribute("aria-label", "Үндсэн цэс");
    nav.innerHTML = `
      <div class="glass-nav__links">
        <a href="index.html" ${page === "index.html" || page === "" ? 'aria-current="page"' : ""}>Нүүр</a>
        <a href="home.html${q}" ${page === "home.html" ? 'aria-current="page"' : ""}>Бялуу</a>
        <a href="locations.html" ${page === "locations.html" ? 'aria-current="page"' : ""}>Байршил</a>
      </div>
      <div class="glass-nav__end">
        <a class="glass-nav__icon" href="cart.html${q}" aria-label="Сагс" title="Сагс" ${page === "cart.html" ? 'aria-current="page"' : ""}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
          <span class="glass-nav__badge" hidden>0</span>
        </a>
        <button class="glass-nav__icon js-customer-open" type="button" aria-label="Захиалагчийн мэдээлэл" title="Захиалагчийн мэдээлэл">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>
          <span class="glass-nav__dot" hidden></span>
        </button>
      </div>`;
    logo.after(nav);

    // Number of cakes in the cart, kept up to date
    const badge = nav.querySelector(".glass-nav__badge");
    const syncBadge = () => {
      const cart = JSON.parse(localStorage.getItem("namu-cart") || "{}");
      const n = Object.values(cart).reduce((a, b) => a + (Number(b) || 0), 0);
      badge.textContent = n;
      badge.hidden = n === 0;
    };
    window.addEventListener("namu-cart", syncBadge);   // fired by the page after a change
    window.addEventListener("storage", syncBadge);     // changed in another tab
    syncBadge();

    // ---- Customer details (name + phone), kept for the order ----
    const dialog = document.createElement("dialog");
    dialog.className = "customer-dialog";
    dialog.setAttribute("aria-labelledby", "customer-title");
    dialog.innerHTML = `
      <form method="dialog" class="customer-form" novalidate>
        <div class="customer-form__head">
          <h2 id="customer-title">Захиалагчийн мэдээлэл</h2>
          <button type="button" class="customer-form__gear" aria-label="Тохиргоо" title="Тохиргоо"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>
        </div>
        <p class="customer-form__note">Захиалгаа энэ утасны дугаараар хүлээн авна.</p>
        <label>Нэр<input name="name" type="text" autocomplete="name" required placeholder="Таны нэр" /></label>
        <label>Утасны дугаар<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" required placeholder="8 оронтой дугаар" pattern="[0-9]{8}" maxlength="8" /></label>
        <label>Нэмэлт утас <span>(заавал биш)</span><input name="phone2" type="tel" inputmode="numeric" placeholder="8 оронтой дугаар" pattern="[0-9]{8}" maxlength="8" /></label>
        <p class="customer-form__error" hidden></p>
        <div class="customer-form__actions">
          <button type="button" class="customer-form__cancel">Болих</button>
          <button type="submit" class="customer-form__save">Хадгалах</button>
        </div>
      </form>

      <!-- Settings: dark mode + language -->
      <div class="settings" hidden>
        <div class="customer-form__head">
          <button type="button" class="customer-form__gear settings__back" aria-label="Буцах" title="Буцах"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>
          <h2>Тохиргоо</h2>
        </div>
        <div class="settings__row">
          <span>Харанхуй горим</span>
          <button type="button" class="settings__switch" role="switch" aria-checked="false" aria-label="Харанхуй горим"></button>
        </div>
        <div class="settings__row">
          <span>Хэл</span>
          <div class="settings__seg" role="radiogroup" aria-label="Хэл">
            <button type="button" role="radio" data-lang="mn">Монгол</button>
            <button type="button" role="radio" data-lang="en">English</button>
          </div>
        </div>
        <div class="customer-form__actions">
          <button type="button" class="customer-form__save settings__close">Хаах</button>
        </div>
      </div>`;
    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");
    const error = dialog.querySelector(".customer-form__error");
    const dot = nav.querySelector(".glass-nav__dot");
    const getCustomer = () => JSON.parse(localStorage.getItem("namu-customer") || "null");
    const syncDot = () => (dot.hidden = !getCustomer());   // small dot once the details are saved
    syncDot();

    // ---- Settings view inside the same dialog ----
    const settings = dialog.querySelector(".settings");
    const darkSwitch = settings.querySelector(".settings__switch");
    const showSettings = (on) => {
      form.hidden = on;
      settings.hidden = !on;
      (on ? darkSwitch : dialog.querySelector(".customer-form__gear")).focus();
    };
    const syncSettings = () => {
      darkSwitch.setAttribute("aria-checked", root.classList.contains("dark"));
      const lang = window.namuLang ? window.namuLang.get() : "mn";
      settings.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-checked", b.dataset.lang === lang));
    };
    syncSettings();
    form.querySelector(".customer-form__gear").addEventListener("click", () => showSettings(true));
    settings.querySelector(".settings__back").addEventListener("click", () => showSettings(false));
    settings.querySelector(".settings__close").addEventListener("click", () => dialog.close());
    darkSwitch.addEventListener("click", () => {
      const on = !root.classList.contains("dark");
      root.classList.toggle("dark", on);
      localStorage.setItem("namu-dark", on ? "on" : "off");
      syncSettings();
    });
    settings.querySelector(".settings__seg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-lang]");
      if (b && window.namuLang && b.dataset.lang !== window.namuLang.get()) window.namuLang.set(b.dataset.lang);
    });

    const openCustomer = () => {
      form.hidden = false;
      settings.hidden = true;
      const c = getCustomer() || {};
      form.name.value = c.name || "";
      form.phone.value = c.phone || "";
      form.phone2.value = c.phone2 || "";
      error.hidden = true;
      dialog.showModal();
    };
    nav.querySelector(".js-customer-open").addEventListener("click", openCustomer);
    dialog.querySelector(".customer-form__cancel").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });   // tap outside

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.name.value.trim();
      const phone = form.phone.value.replace(/\D/g, "");
      const phone2 = form.phone2.value.replace(/\D/g, "");
      const msg = !name ? "Нэрээ оруулна уу"
        : phone.length !== 8 ? "Утасны дугаар 8 оронтой байна"
        : phone2 && phone2.length !== 8 ? "Нэмэлт утас 8 оронтой байна" : "";
      if (msg) { error.textContent = msg; error.hidden = false; return; }
      localStorage.setItem("namu-customer", JSON.stringify({ name, phone, phone2 }));
      dialog.close();
      syncDot();
      window.dispatchEvent(new Event("namu-customer"));
    });

    // Pages (e.g. the checkout) can ask for the details
    window.namuCustomer = { get: getCustomer, open: openCustomer };

    sync();
  });

  // ---- Footer at the very bottom of every page (and of the cake page overlay) ----
  document.addEventListener("DOMContentLoaded", () => {
    const branch = localStorage.getItem("namu-branch");
    const home = "home.html" + (branch ? "?branch=" + branch : "");
    const year = new Date().getFullYear();
    const html = `
      <div class="footer__inner">
        <div class="footer__brand">
          <a class="footer__logo" href="${home}">
            <span class="footer__logo-mark"><img src="assets/namu-logo.png" alt="" width="52" height="30" /></span>
            Coffee Namu
          </a>
          <p><b>Шинэ жилийн бялууны урьдчилсан захиалга</b></p>
          <p>Баярын ширээгээ Coffee Namu-гийн амтат бялуугаар чимээрэй. Урьдчилан захиалаад
            <b>12-р сарын 30, 31</b>-нд өөрт ойр салбараасаа очиж аваарай.</p>
          <div class="footer__social">
            <a href="https://www.facebook.com/coffeenamumongolia/" target="_blank" rel="noopener" aria-label="Facebook — Coffee Namu Mongolia" title="Facebook">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z"/></svg>
            </a>
            <a href="https://www.instagram.com/coffeenamumongolia/" target="_blank" rel="noopener" aria-label="Instagram — @coffeenamumongolia" title="Instagram">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>
            </a>
          </div>
        </div>
        <nav class="footer__col" aria-label="Туслах цэс">
          <h2>Туслах цэс</h2>
          <a href="${home}">Бялуунууд</a>
          <a href="locations.html">Салбарын байршил</a>
          <a href="cart.html${branch ? "?branch=" + branch : ""}">Сагс</a>
        </nav>
        <div class="footer__col">
          <h2>Холбоо барих</h2>
          <p>Хаяг: СБД 1-р хороо, IC Tower 2 давхарт; СБД 8-р хороо, Central Tower 2 давхарт болон бусад 6 салбар</p>
          <p>Захиалга авах: 12-р сарын 30, 31 · 09:00–17:00</p>
          <p>Утас: <a href="tel:77724422">7772-4422</a></p>
        </div>
      </div>
      <div class="footer__bottom">© ${year} Coffee Namu · Урьдчилсан захиалга. Хүргэлтийн үйлчилгээ байхгүй.</div>`;

    const make = () => {
      const f = document.createElement("footer");
      f.className = "footer";
      f.innerHTML = html;
      return f;
    };
    document.body.appendChild(make());
    const product = document.getElementById("product");   // the cake page scrolls on its own
    if (product) product.appendChild(make());
  });

  // ---- Apple-style scroll reveal: blocks rise and fade in as they scroll into view ----
  // Works on every page, also for cards that the page script draws later.
  const REVEAL = [
    ".title", ".branch",                                   // branch page
    ".home__header", ".pickup-wrap", ".cake",              // cake list
    ".product__gallery", ".product__details > *",          // product page
    ".paylater__card", ".similar__title", ".similar__card",
    ".checkout__title", ".checkout__items", ".summary",    // checkout page
    ".footer__inner > *",                                  // footer
  ].join(",");

  const motionOK = !matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window;
  if (motionOK) root.classList.add("reveal-on");

  document.addEventListener("DOMContentLoaded", () => {
    if (!motionOK) return;

    let batch = 0, batchTimer = 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        // Things that appear together come in one after another
        e.target.style.transitionDelay = Math.min(batch++ * 70, 420) + "ms";
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
      clearTimeout(batchTimer);
      batchTimer = setTimeout(() => (batch = 0), 120);
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    const watch = (el) => {
      if (el.classList.contains("rv")) return;
      el.classList.add("rv");
      io.observe(el);
    };
    const scan = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(REVEAL)) watch(node);
      node.querySelectorAll(REVEAL).forEach(watch);
    };

    scan(document.body);
    new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan)))
      .observe(document.body, { childList: true, subtree: true });

    // Let a page play the reveal again (e.g. when another cake's page opens)
    window.namuReveal = (container) => {
      container.querySelectorAll(".rv").forEach((el) => {
        el.style.transition = "none";              // snap back to hidden, no fade-out
        el.classList.remove("in");
        void el.offsetWidth;
        el.style.transition = "";
        el.style.transitionDelay = "0ms";
        io.observe(el);
      });
    };
  });

  // ---- Snowfall that slowly piles up at the bottom of the screen ----
  function createSnow() {
    const canvas = document.createElement("canvas");
    canvas.className = "snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const BIN = 4;            // width of one column of the snow pile, px
    const MAX_PILE = 18;      // pile never grows above this, px
    let w = 0, h = 0, dpr = 1;
    let flakes = [];
    let pile = [];            // pile height per column
    let base = [];            // thin layer that never melts away
    const MELT_EVERY = 10;    // seconds between melts
    const MELT_FOR = 2.5;     // how long a melt lasts, seconds
    let sinceMelt = 0, melting = 0;
    let raf = 0, last = 0, running = false;

    const rand = (a, b) => a + Math.random() * (b - a);

    function makeFlake(anywhere) {
      const r = Math.pow(Math.random(), 2.2) * 3.2 + 0.8;   // many small, few big
      return {
        x: rand(0, w),
        y: anywhere ? rand(-h, h) : rand(-40, -5),
        r,
        vy: 18 + r * 14 + rand(-6, 6),                      // bigger flakes fall faster
        sway: rand(8, 26),                                  // side-to-side drift
        phase: rand(0, Math.PI * 2),
        freq: rand(0.4, 1.2),
        alpha: rand(0.55, 0.95),
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const oldPile = pile;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep the existing pile when the window is resized; start with a thin uneven layer
      const n = Math.ceil(w / BIN) + 1;
      base = Array.from({ length: n }, (_, i) => 4 + 1.5 * Math.sin(i * 0.09) + 1 * Math.sin(i * 0.23 + 1));
      pile = Array.from({ length: n }, (_, i) =>
        oldPile[i] !== undefined ? oldPile[i] : base[i] + 2 + 1.5 * Math.sin(i * 0.17) + rand(0, 1));

      const count = Math.round(Math.min(220, (w * h) / 4500));
      while (flakes.length < count) flakes.push(makeFlake(true));
      flakes.length = count;
    }

    function land(f) {
      // Add the flake to the pile, spread over neighbouring columns so it stays smooth
      const i = Math.round(f.x / BIN);
      const add = f.r * 2.2;
      for (let k = -3; k <= 3; k++) {
        const j = i + k;
        if (j < 0 || j >= pile.length) continue;
        pile[j] = Math.min(MAX_PILE, pile[j] + add * (1 - Math.abs(k) / 4));
      }
    }

    function drawPile() {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < pile.length; i++) ctx.lineTo(i * BIN, h - pile[i]);
      ctx.lineTo(w, h);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, h - MAX_PILE, 0, h);
      g.addColorStop(0, "#f7fafd");
      g.addColorStop(1, "#ffffff");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(110, 140, 175, 0.35)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = -2;
      ctx.fill();
      ctx.shadowColor = "transparent";

      // Soft blue edge on top so the white snow reads against the white page
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(150, 175, 205, 0.55)";
      ctx.beginPath();
      for (let i = 0; i < pile.length; i++) {
        const y = h - pile[i];
        i ? ctx.lineTo(i * BIN, y) : ctx.moveTo(0, y);
      }
      ctx.stroke();
    }

    function drawFlake(f, t) {
      const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
      // Soft white flake with a faint cool halo so it shows on the white page
      ctx.shadowColor = `rgba(95, 125, 160, ${0.5 * f.alpha})`;
      ctx.shadowBlur = f.r * 2.2;
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      return x;
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);

      // Every MELT_EVERY seconds the pile melts back down to the thin base layer
      sinceMelt += dt;
      if (sinceMelt >= MELT_EVERY) { sinceMelt = 0; melting = MELT_FOR; }
      if (melting > 0) {
        melting -= dt;
        const k = 1 - Math.exp(-1.3 * dt);
        for (let i = 0; i < pile.length; i++) pile[i] -= (pile[i] - base[i]) * k;
      }

      for (let k = 0; k < flakes.length; k++) {
        const f = flakes[k];
        f.y += f.vy * dt;
        const x = drawFlake(f, t);
        const col = Math.max(0, Math.min(pile.length - 1, Math.round(x / BIN)));
        if (f.y >= h - pile[col]) {
          f.x = x;
          land(f);
          flakes[k] = makeFlake(false);
        }
      }
      drawPile();
      if (running) raf = requestAnimationFrame(frame);
    }

    function drawStill() {
      ctx.clearRect(0, 0, w, h);
      flakes.forEach((f) => drawFlake(f, 0));
      drawPile();
    }

    window.addEventListener("resize", () => {
      resize();
      if (running && reduceMotion) drawStill();
    });

    return {
      start() {
        if (running) return;
        running = true;
        canvas.hidden = false;
        resize();
        if (reduceMotion) return drawStill();
        last = performance.now();
        raf = requestAnimationFrame(frame);
      },
      stop() {
        running = false;
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, w, h);
        canvas.hidden = true;
      },
    };
  }
})();
