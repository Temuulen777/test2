// Apple-style scroll reveal: blocks rise and fade in as they scroll into view.
// Watches the whole page, also cards that React draws later. Returns a stop function.
const REVEAL = [
  ".title", ".branch",
  ".home__header", ".pickup-wrap", ".cake",
  ".product__gallery", ".product__details > :not(.product__actions)", // the buy bar is pinned, it does not rise
  ".paylater__card", ".similar__title", ".similar__card",
  ".checkout__title", ".checkout__items", ".summary",
  ".footer__inner > *",
].join(",");

export function startReveal() {
  const root = document.documentElement;
  const motionOK = !matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window;
  if (!motionOK) { root.classList.remove("reveal-on"); return; }
  root.classList.add("reveal-on");

  let batch = 0;
  let batchTimer: ReturnType<typeof setTimeout> | undefined;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.style.transitionDelay = Math.min(batch++ * 70, 420) + "ms";  // things that appear together come one after another
      el.classList.add("in");
      io.unobserve(el);
    });
    clearTimeout(batchTimer);
    batchTimer = setTimeout(() => (batch = 0), 120);
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  const watch = (el: Element) => {
    if (el.classList.contains("rv")) return;
    el.classList.add("rv");
    io.observe(el);
  };
  const scan = (node: Node) => {
    if (!(node instanceof Element)) return;
    if (node.matches(REVEAL)) watch(node);
    node.querySelectorAll(REVEAL).forEach(watch);
  };
  scan(document.body);
  const mo = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan)));
  mo.observe(document.body, { childList: true, subtree: true });

  return () => { io.disconnect(); mo.disconnect(); };
}
