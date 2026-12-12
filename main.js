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

  // Decision wheel: list and diagram stay in step
  const wheel = document.getElementById("wheel");
  const rows = [...document.querySelectorAll(".decide-list li")];
  const nodes = [["Growth", "Strategy"], ["Fee trends", "Fees"], ["Enrolment", "Capacity"], ["Parent voice", "Curriculum"], ["Sentiment", "Marketing"]];
  const WX = 290, WY = 244, WR = 142, STEP = 360 / nodes.length;
  const at = (i, r) => { const a = (i * STEP - 90) * Math.PI / 180; return [WX + r * Math.cos(a), WY + r * Math.sin(a)]; };

  [232, 190].forEach(r => el("circle", { class: "wheel-halo", cx: WX, cy: WY, r }, wheel));
  el("circle", { class: "wheel-track", cx: WX, cy: WY, r: WR }, wheel);
  const [sx, sy] = at(-1, WR), [ex, ey] = at(0, WR);
  const arc = el("path", { class: "wheel-arc", d: `M${sx} ${sy} A${WR} ${WR} 0 0 1 ${ex} ${ey}` }, wheel);
  el("text", { class: "wheel-centre", x: WX, y: WY + 9, "text-anchor": "middle" }, wheel).textContent = "Your school";

  // where each label sits relative to its node
  const place = [[0, -48, "middle"], [20, -4, "start"], [14, 34, "start"], [-14, 34, "end"], [-20, -4, "end"]];
  const marks = nodes.map(([kicker, name], i) => {
    const [x, y] = at(i, WR), [dx, dy, anchor] = place[i];
    const g = el("g", { class: "wheel-node" }, wheel);
    el("circle", { cx: x, cy: y, r: 9 }, g);
    el("text", { class: "wheel-kicker", x: x + dx, y: y + dy, "text-anchor": anchor }, g).textContent = kicker.toUpperCase();
    el("text", { class: "wheel-name", x: x + dx, y: y + dy + 25, "text-anchor": anchor }, g).textContent = name;
    g.addEventListener("click", () => show(i));
    g.addEventListener("mouseenter", () => show(i));
    return g;
  });

  let current = 0, turn = 0, held = false, seen = false;
  function show(i) {
    turn += ((i - current) % nodes.length + nodes.length) % nodes.length; // always travel clockwise
    current = i;
    arc.style.transform = `rotate(${turn * STEP}deg)`;
    marks.forEach((m, k) => m.classList.toggle("on", k === i));
    rows.forEach((row, k) => {
      row.classList.toggle("on", k === i);
      row.firstElementChild.setAttribute("aria-pressed", k === i);
    });
  }
  show(0);
  rows.forEach((row, i) => ["click", "mouseenter", "focusin"].forEach(ev => row.addEventListener(ev, () => show(i))));

  // Advance on its own while visible, pause while the visitor is exploring
  const stage = document.querySelector(".decide-body");
  stage.addEventListener("mouseenter", () => held = true);
  stage.addEventListener("mouseleave", () => held = false);
  stage.addEventListener("focusin", () => held = true);
  stage.addEventListener("focusout", () => held = false);
  if ("IntersectionObserver" in window) new IntersectionObserver(es => seen = es[0].isIntersecting, { threshold: 0.4 }).observe(stage);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => { if (seen && !held) show((current + 1) % nodes.length); }, 3200);
  }

  // Case studies: sideways row with a reader dialog
  const row = document.querySelector(".case-row");
  const arrows = [...document.querySelectorAll(".case-nav button")];
  const syncArrows = () => {
    arrows[0].disabled = row.scrollLeft < 8;
    arrows[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8;
  };
  arrows.forEach(b => b.addEventListener("click", () => {
    const card = row.querySelector(".case").offsetWidth + 20;
    row.scrollBy({ left: card * b.dataset.dir, behavior: "smooth" });
  }));
  row.addEventListener("scroll", syncArrows, { passive: true });
  window.addEventListener("resize", syncArrows);
  syncArrows();

  const dialog = document.getElementById("case-dialog");
  document.querySelectorAll(".case").forEach(card => card.querySelector(".case-btn").addEventListener("click", () => {
    dialog.querySelector(".case-tag").textContent = card.querySelector(".case-tag").textContent;
    dialog.querySelector("h3").textContent = card.dataset.title;
    dialog.querySelector(".case-body").innerHTML = card.querySelector(".case-detail").innerHTML;
    dialog.showModal();
    dialog.scrollTop = 0;
    if (typeof gtag === "function") gtag("event", "case_study_open", { case_title: card.dataset.title });
  }));
  dialog.querySelector(".case-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".btn").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); }); // backdrop

  // Raised tiles behind the closing banner
  const deco = document.querySelector(".deco");
  for (let i = 0; i < 48; i++) deco.appendChild(document.createElement("i"));

  // Footer shortcuts open the matching decision or case study
  document.querySelectorAll("[data-decision]").forEach(a => a.addEventListener("click", () => rows[a.dataset.decision].querySelector("button").click()));
  document.querySelectorAll("[data-case]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    document.querySelectorAll(".case-btn")[a.dataset.case].click();
  }));

  // Scroll reveal
  const targets = document.querySelectorAll(".block-head, .block-body, .decide-head, .decide-body, .contact-inner");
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
