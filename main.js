(() => {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };

  // Hero chart (sample data): fee trend against the competitive-set median
  const chart = document.getElementById("feechart");
  const YEARS = ["AY23", "AY24", "AY25", "AY26", "AY27"];
  const YOU = [166, 181, 198, 216, 236], SET = [148, 158, 169, 180, 192];
  const tip = document.createElement("div");
  tip.className = "tip"; tip.hidden = true;
  let drawn = false;

  function drawChart() {
    const W = chart.clientWidth, H = 210, L = 30, R = 50, T = 10, B = 26;
    if (!W) return;
    chart.textContent = "";
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, tabindex: 0, role: "img",
      "aria-label": "Your school's fee rose from 166 to 236 thousand rupees between AY23 and AY27; the competitive-set median rose from 148 to 192. Use arrow keys for yearly values." }, chart);
    const x = i => L + i * (W - L - R) / (YEARS.length - 1);
    const y = v => T + (250 - v) / (250 - 125) * (H - T - B);
    [150, 200, 250].forEach(v => {
      el("line", { class: "grid", x1: L, x2: W - R, y1: y(v), y2: y(v) }, svg);
      el("text", { class: "axis", x: 0, y: y(v) + 4 }, svg).textContent = v;
    });
    YEARS.forEach((n, i) => el("text", { class: "axis", x: x(i), y: H - 6, "text-anchor": "middle" }, svg).textContent = n);
    const cross = el("line", { class: "cross", y1: T, y2: H - B, visibility: "hidden" }, svg);
    const dots = [[SET, "set"], [YOU, "you"]].map(([data, cls]) => {
      el("path", { class: `line line-${cls}${drawn ? "" : " draw"}`, pathLength: 1,
        d: data.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("") }, svg);
      el("circle", { class: `end end-${cls}`, cx: x(4), cy: y(data[4]), r: 4.5 }, svg);
      el("text", { class: "end-label", x: x(4) + 10, y: y(data[4]) + 4 }, svg).textContent = "₹" + data[4] + "K";
      return el("circle", { class: `end end-${cls}`, r: 4.5, visibility: "hidden" }, svg);
    });
    drawn = true;
    chart.appendChild(tip);

    let at = -1;
    const show = i => {
      at = i;
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      [SET, YOU].forEach((d, k) => { dots[k].setAttribute("cx", x(i)); dots[k].setAttribute("cy", y(d[i])); });
      [cross, ...dots].forEach(n => n.setAttribute("visibility", "visible"));
      tip.innerHTML = `<b>${YEARS[i]}</b><span><i class="key key-you"></i>₹${YOU[i]}K</span><span><i class="key key-set"></i>₹${SET[i]}K</span>`;
      tip.hidden = false;
      tip.style.left = Math.min(Math.max(x(i) - tip.offsetWidth / 2, 0), W - tip.offsetWidth) + "px";
    };
    const hide = () => { at = -1; tip.hidden = true; [cross, ...dots].forEach(n => n.setAttribute("visibility", "hidden")); };
    svg.addEventListener("pointermove", e => {
      const px = e.clientX - svg.getBoundingClientRect().left;
      show(Math.max(0, Math.min(4, Math.round((px - L) / (W - L - R) * 4))));
    });
    svg.addEventListener("pointerleave", hide);
    svg.addEventListener("blur", hide);
    svg.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      show(Math.max(0, Math.min(4, (at < 0 ? 4 : at) + (e.key === "ArrowLeft" ? -1 : 1))));
    });
  }
  let lastWidth = 0;
  const redraw = () => { if (chart.clientWidth !== lastWidth) { lastWidth = chart.clientWidth; drawChart(); } };
  redraw();
  window.addEventListener("resize", redraw);

  // Decision cards: swipe on touch and trackpads, drag with a mouse, or step with the arrows
  const row = document.querySelector(".steps");
  const arrows = [...document.querySelectorAll(".row-nav button")];
  const syncArrows = () => {
    arrows[0].disabled = row.scrollLeft < 8;
    arrows[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8;
  };
  const stepWidth = () => row.children[1].offsetLeft - row.children[0].offsetLeft;
  arrows.forEach(b => b.addEventListener("click", () => row.scrollBy({ left: stepWidth() * b.dataset.dir, behavior: "smooth" })));
  row.addEventListener("scroll", syncArrows, { passive: true });
  window.addEventListener("resize", syncArrows);
  syncArrows();

  let from = null;
  row.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    from = { x: e.clientX, left: row.scrollLeft };
    row.classList.add("dragging");
    row.setPointerCapture(e.pointerId);
  });
  row.addEventListener("pointermove", e => { if (from) row.scrollLeft = from.left - (e.clientX - from.x); });
  const drop = e => {
    if (!from) return;
    const moved = from.x - e.clientX;
    const start = Math.round(from.left / stepWidth());
    from = null;
    row.classList.remove("dragging");
    // a short flick is enough to move on one card
    const target = Math.abs(moved) > 40 ? Math.round(row.scrollLeft / stepWidth()) : start;
    const next = Math.abs(moved) > 40 && target === start ? start + Math.sign(moved) : target;
    row.scrollTo({ left: next * stepWidth(), behavior: "smooth" });
  };
  row.addEventListener("pointerup", drop);
  row.addEventListener("pointercancel", drop);

  // Raised tiles behind the closing banner
  const deco = document.querySelector(".deco");
  for (let i = 0; i < 48; i++) deco.appendChild(document.createElement("i"));

  // Scroll reveal
  const targets = document.querySelectorAll(".block-head, .block-body, .flow-head, .flow-body, .contact-inner");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    targets.forEach(t => { t.classList.add("reveal"); io.observe(t); });
  }

  // Email, assembled client-side to keep simple scrapers off it
  const u = ["alok", "iitkgp22"].join("."), dmn = ["gmail", "com"].join(".");
  const em = document.getElementById("email");
  em.href = "mailto:" + u + "@" + dmn + "?subject=" + encodeURIComponent("Market intelligence for our school");

  // Count contact clicks as leads in Google Analytics
  document.querySelectorAll('a[href="#contact"], #email').forEach(a => a.addEventListener("click", () => {
    if (typeof gtag === "function") gtag("event", a.id === "email" ? "generate_lead" : "contact_click", { link_text: a.textContent.trim() });
  }));

  document.getElementById("yr").textContent = new Date().getFullYear();
})();
