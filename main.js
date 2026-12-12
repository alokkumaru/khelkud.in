(() => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("iso");
  const C = 300;

  // Seeded RNG so the map looks the same on every visit
  let seed = 20261211;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Shared harmonics: rings stretch along the same "roads", more so further out
  const harm = [[2, 0.11], [3, 0.08], [5, 0.045], [7, 0.025]].map(([n, a]) => [n, a, rnd() * Math.PI * 2]);
  const radius = (base, ang, k) => harm.reduce((r, [n, a, p]) => r + base * a * k * Math.sin(n * ang + p), base);

  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };

  const ringPath = (base, k) => {
    let d = "";
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const r = radius(base, a, k);
      d += (i ? "L" : "M") + (C + r * Math.cos(a)).toFixed(1) + " " + (C + r * Math.sin(a)).toFixed(1);
    }
    return d + "Z";
  };

  // Faint road network
  const roads = el("g", {});
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, b = a + Math.PI + (rnd() - 0.5) * 0.9;
    const bend = (rnd() - 0.5) * 120;
    const x1 = C + 320 * Math.cos(a), y1 = C + 320 * Math.sin(a);
    const x2 = C + 320 * Math.cos(b), y2 = C + 320 * Math.sin(b);
    el("path", { class: "road", d: `M${x1} ${y1} Q${C + bend} ${C - bend} ${x2} ${y2}` }, roads);
  }

  const rings = [
    { base: 82, k: 0.8, cls: "ring ring-1", label: "10 min" },
    { base: 158, k: 1, cls: "ring ring-2", label: "20 min" },
    { base: 238, k: 1.15, cls: "ring ring-3", label: "30 min" },
  ];
  const BAND = rings[1];

  el("path", { class: "ring-fill fade", d: ringPath(BAND.base, BAND.k), style: "animation-delay:1.1s" });

  rings.forEach((r, i) => {
    const p = el("path", { class: r.cls + " draw", d: ringPath(r.base, r.k) });
    const len = p.getTotalLength();
    p.style.setProperty("--len", len);
    p.style.animationDelay = i * 0.25 + "s";
    p.addEventListener("animationend", () => {
      p.classList.remove("draw");
      p.style.removeProperty("stroke-dashoffset");
    });
    // label on the ring at a fixed bearing
    const ang = -Math.PI * 0.27;
    const rr = radius(r.base, ang, r.k);
    const x = C + rr * Math.cos(ang), y = C + rr * Math.sin(ang);
    const g = el("g", { class: "fade", style: `animation-delay:${1 + i * 0.2}s` });
    el("rect", { class: "ring-label-bg", x: x - 24, y: y - 9, width: 48, height: 18, rx: 9 }, g);
    el("text", { class: "ring-label", x, y: y + 3.6, "text-anchor": "middle" }, g).textContent = r.label;
  });

  // Schools
  const pts = [];
  let tries = 0;
  while (pts.length < 54 && tries++ < 2000) {
    const a = rnd() * Math.PI * 2;
    const d = 30 + Math.pow(rnd(), 0.8) * 262;
    const x = C + d * Math.cos(a), y = C + d * Math.sin(a);
    if (pts.some(p => Math.hypot(p.x - x, p.y - y) < 22)) continue;
    if (Math.abs(x - C) < 70 && Math.abs(y - C) < 24) continue; // keep the "Your site" pill clear
    // keep the ring labels readable
    const la = -Math.PI * 0.27;
    if (rings.some(r => { const rr = radius(r.base, la, r.k); return Math.hypot(C + rr * Math.cos(la) - x, C + rr * Math.sin(la) - y) < 34; })) continue;
    const inside = d < radius(BAND.base, a, BAND.k) - 6;
    // fee band: most inside schools qualify, a few don't
    const inSet = inside && rnd() > 0.28;
    pts.push({ x, y, d, inSet });
  }
  pts.sort((p, q) => p.d - q.d);
  pts.forEach((p, i) => {
    el("circle", {
      class: (p.inSet ? "school-in" : "school-out") + " pop",
      cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: p.inSet ? 5.2 : 4.2,
      style: `animation-delay:${1.2 + i * 0.03}s`,
    });
  });

  // Asset school
  el("circle", { class: "asset-pulse", cx: C, cy: C, r: 16 });
  const ag = el("g", { class: "pop", style: "animation-delay:.4s" });
  el("rect", { class: "asset", x: C - 54, y: C - 12, width: 108, height: 24, rx: 12 }, ag);
  el("circle", { cx: C - 41, cy: C, r: 4, fill: "#7fa2ff" }, ag);
  el("text", { class: "asset-label", x: C + 6, y: C + 3.8, "text-anchor": "middle" }, ag).textContent = "Your school";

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
