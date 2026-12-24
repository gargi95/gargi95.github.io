// The opening animation: a black box that opens into the neural network inside it.
// The network is real (weights from model/train.py), and every answer below is
// computed from it: attributions, signal paths, what-ifs and the check on the explanation.
(() => {
  const M = window.MODEL, $ = id => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INPUTS = [
    { name: "Humidity", unit: "%", word: "humidity" },
    { name: "Clouds", unit: "%", word: "cloud cover" },
    { name: "Pressure", unit: " hPa", word: "air pressure" },
    { name: "Wind", unit: " km/h", word: "wind speed" },
  ];
  const sig = v => 1 / (1 + Math.exp(-v));
  const pct = v => (v > 0.99 ? "over 99" : Math.round(v * 100)) + "%";

  // ---------- the network ----------
  function forward(z) { // activations of every layer; the last one is the raw score
    const acts = [z];
    M.layers.forEach((l, k) => {
      const prev = acts[k];
      acts.push(l.w.map((row, i) => {
        const s = row.reduce((t, w, j) => t + w * prev[j], l.b[i]);
        return k < M.layers.length - 1 ? Math.tanh(s) : s;
      }));
    });
    return acts;
  }
  const score = z => forward(z)[M.layers.length][0];

  function backward(acts) { // d(score) / d(activation) for every layer
    const g = [];
    g[M.layers.length] = [1];
    for (let k = M.layers.length - 1; k >= 0; k--) {
      const l = M.layers[k], last = k === M.layers.length - 1;
      const pre = g[k + 1].map((d, i) => (last ? d : d * (1 - acts[k + 1][i] ** 2)));
      g[k] = acts[k].map((_, j) => pre.reduce((t, d, i) => t + d * l.w[i][j], 0));
      g[k].pre = pre;
    }
    return g;
  }

  // Integrated Gradients, from a typical day (all readings average) to this one.
  function why(z) {
    const steps = 50, total = z.map(() => 0);
    for (let s = 0; s < steps; s++) backward(forward(z.map(v => v * (s + 0.5) / steps)))[0].forEach((d, i) => { total[i] += d * z[i] / steps; });
    return total;
  }

  // How much each connection carried toward the score.
  function flow(z) {
    const acts = forward(z), g = backward(acts);
    return M.layers.map((l, k) => l.w.map((row, i) => row.map((w, j) => Math.abs(w * acts[k][j] * g[k].pre[i]))));
  }

  // The smallest change to a single reading that flips the answer.
  function whatIf(z) {
    const side = score(z) > 0;
    let best = null;
    z.forEach((v, i) => {
      const lo = (M.low[i] - M.mean[i]) / M.sd[i], hi = (M.high[i] - M.mean[i]) / M.sd[i];
      for (let d = 0.02; d < 8; d += 0.02) {
        if (best && d >= best.d) break;
        for (const t of [v - d, v + d]) {
          if (t < lo || t > hi) continue;
          const n = [...z]; n[i] = t;
          if (score(n) > 0 !== side) { best = { i, d, z: n }; break; }
        }
      }
    });
    return best;
  }

  // ---------- the scene ----------
  const NS = "http://www.w3.org/2000/svg", svg = $("box");
  const el = (tag, attrs, parent, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  const CX = 360, TOPY = 442, HALF = 140, DEPTH = 46;
  svg.innerHTML = `<defs><linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  const crate = el("g", {}, svg);
  const inside = el("path", { d: `M${CX - HALF} ${TOPY}L${CX - HALF + 26} ${TOPY - DEPTH}H${CX + HALF - 26}L${CX + HALF} ${TOPY}z`, fill: "#fff" }, crate);
  const light = el("path", { d: `M${CX - HALF + 8} ${TOPY}L${CX - 330} 0H${CX + 330}L${CX + HALF - 8} ${TOPY}z`, fill: "url(#ray)" }, crate);
  const net = el("g", {}, svg), front = el("g", {}, svg);
  el("rect", { x: CX - HALF, y: TOPY, width: HALF * 2, height: 160, fill: "#160619" }, front);
  const flaps = [-1, 1].map(() => el("path", { fill: "#2c1436", stroke: "#160619", "stroke-width": 3, "stroke-linejoin": "round" }, front));
  const said = el("text", { x: CX, y: TOPY + 86, "text-anchor": "middle", class: "said" }, front);
  const sure = el("text", { x: CX, y: TOPY + 122, "text-anchor": "middle", class: "sure" }, front);

  const ROWS = [[135, 285, 435, 585], [212, 286, 360, 434, 508], [230, 317, 403, 490], [360]], Y = [306, 226, 148, 66];
  const links = [], nodes = ROWS.map(() => []);
  const wires = el("g", {}, net), sparks = el("g", {}, net);
  M.layers.forEach((l, k) => l.w.forEach((row, i) => row.forEach((_, j) => links.push({ k, i, j, e: el("line", { stroke: "#32123f", "stroke-linecap": "round" }, wires) }))));
  ROWS.forEach((xs, k) => xs.forEach((_, i) => nodes[k].push(el("circle", { stroke: "#32123f", "stroke-width": 3 }, net))));
  const names = INPUTS.map(n => el("text", { "text-anchor": "middle", class: "lab strong" }, net, n.name));
  const values = INPUTS.map(() => el("text", { "text-anchor": "middle", class: "lab" }, net));
  const verdict = el("text", { "text-anchor": "middle", class: "lab strong" }, net);

  const ASK = {
    what: { word: "What?", at: [80, 226] }, why: { word: "Why?", at: [92, 110] },
    how: { word: "How?", at: [628, 110] }, whatif: { word: "What if?", at: [640, 222] },
    trust: { word: "Trust it?", at: [620, 556] },
  };
  for (const k in ASK) {
    ASK[k].e = el("text", { "text-anchor": "middle", class: "ask" }, svg, ASK[k].word);
    ASK[k].e.addEventListener("click", () => ask(k));
  }

  // ---------- state ----------
  let z, target, open = 0, mode = "closed", shares, carried, sparkT = -1, frame = 0;
  const real = (v, i) => Math.round(v * M.sd[i] + M.mean[i]);

  function setDay(day) {
    z = day; target = [...day];
    const a = why(z), sum = a.reduce((t, v) => t + Math.abs(v), 0);
    shares = a.map(v => ({ v, share: Math.abs(v) / sum }));
    const f = flow(z);
    carried = f.map(layer => { const m = Math.max(...layer.flat()); return layer.map(r => r.map(v => v / m)); });
  }
  const answer = s => (s > 0 ? "Rain" : "Dry");
  const ease = t => t * t * (3 - 2 * t);
  let now = [0, 0, 0, 0];

  function place(k, i) { // nodes start inside the box and rise out of it
    const t = ease(Math.max(0, Math.min(1, open * 1.7 - 0.35 - k * 0.1)));
    return [CX + (ROWS[k][i] - CX) * t, TOPY + 30 + (Y[k] - TOPY - 30) * t, t];
  }

  function draw() {
    const s = score(now), p = sig(Math.abs(s)), acts = forward(now);
    const angle = Math.PI * 1.03 * ease(Math.min(1, open * 1.5));
    [-1, 1].forEach((side, n) => {
      const hx = CX + side * HALF, bx = CX + side * (HALF - 26);
      const dx = -side * Math.cos(angle), dy = -Math.sin(angle);
      flaps[n].setAttribute("d", `M${hx} ${TOPY}L${hx + dx * HALF} ${TOPY + dy * HALF}L${bx + dx * (HALF - 26)} ${TOPY - DEPTH + dy * (HALF - 26)}L${bx} ${TOPY - DEPTH}z`);
    });
    light.setAttribute("opacity", open);
    inside.setAttribute("opacity", Math.min(1, open * 3));
    const shake = open > 0 && open < 0.12 ? Math.sin(open * 260) * 5 : 0;
    front.setAttribute("transform", `translate(${shake} 0)`);
    said.textContent = answer(s); sure.textContent = pct(p) + " sure";
    net.style.display = open > 0.15 ? "" : "none";

    links.forEach(({ k, i, j, e }) => {
      const [x1, y1, t] = place(k, j), [x2, y2] = place(k + 1, i), c = mode === "how" ? carried[k][i][j] : 0;
      for (const [a, v] of [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2]]) e.setAttribute(a, v);
      e.setAttribute("stroke-width", mode === "how" ? 0.6 + c * 9 : 1.4);
      e.setAttribute("stroke", mode === "how" && c > 0.35 ? "#a80b45" : "#32123f");
      e.setAttribute("opacity", t * (mode === "how" ? 0.25 + 0.75 * c : 0.5));
    });
    nodes.forEach((row, k) => row.forEach((e, i) => {
      const [x, y, t] = place(k, i), out = k === 3;
      let r = out ? 24 : k ? 13 : 17, fill = "#fff";
      if (k && !out) fill = acts[k][i] > 0 ? "#ffb31a" : "#fff";
      if (out) fill = s > 0 ? "#a80b45" : "#fff";
      if (!k && mode === "why") { r = 9 + 24 * Math.sqrt(shares[i].share); fill = shares[i].v > 0 ? "#a80b45" : "#fff"; }
      if (!k && mode !== "why" && Math.abs(now[i] - z[i]) > 0.01) fill = "#ffb31a";
      e.setAttribute("cx", x); e.setAttribute("cy", y); e.setAttribute("r", r * t); e.setAttribute("fill", fill);
    }));
    INPUTS.forEach((n, i) => {
      const [x, , t] = place(0, i), a = Math.max(0, t * 3 - 2);
      names[i].setAttribute("x", x); values[i].setAttribute("x", x);
      names[i].setAttribute("y", Y[0] + 50); values[i].setAttribute("y", Y[0] + 50);
      values[i].setAttribute("dy", "1.15em");
      names[i].setAttribute("opacity", a); values[i].setAttribute("opacity", a);
      values[i].textContent = mode === "why" ? `${Math.round(shares[i].share * 100)}% to ${shares[i].v > 0 ? "rain" : "dry"}` : real(now[i], i) + n.unit;
    });
    const [vx, vy, vt] = place(3, 0);
    verdict.setAttribute("x", vx); verdict.setAttribute("y", vy - 34); verdict.setAttribute("opacity", Math.max(0, vt * 3 - 2));
    verdict.textContent = `${answer(s)}, ${pct(p)}`;

    for (const k in ASK) {
      const { at, e } = ASK[k], t = ease(Math.max(0, Math.min(1, open * 2 - 0.9)));
      e.setAttribute("x", CX + (at[0] - CX) * t); e.setAttribute("y", TOPY + (at[1] - TOPY) * t);
      e.setAttribute("opacity", t); e.classList.toggle("on", mode === k);
    }

    sparks.replaceChildren();
    if (mode === "how" && sparkT >= 0) links.forEach(({ k, i, j }) => {
      const c = carried[k][i][j], t = sparkT * 3 - k;
      if (c < 0.25 || t < 0 || t > 1) return;
      const [x1, y1] = place(k, j), [x2, y2] = place(k + 1, i);
      el("circle", { cx: x1 + (x2 - x1) * t, cy: y1 + (y2 - y1) * t, r: 3 + 5 * c, fill: "#ffb31a", stroke: "#32123f", "stroke-width": 2 }, sparks);
    });
  }

  // ---------- answers ----------
  const list = a => a.join(", ").replace(/, ([^,]*)$/, " and $1");
  function reply(k) {
    const s = score(z), said = answer(s).toLowerCase(), p = sig(Math.abs(s));
    const order = shares.map((q, i) => ({ ...q, i })).sort((a, b) => b.share - a.share);
    const helps = order.filter(q => q.v > 0 === s > 0), top = helps[0];
    if (k === "closed") return ["A black box gives you an answer and nothing else.", `This one says "${said}" and that it is ${pct(p)} sure. Would you trust it?`];
    if (k === "open") return ["Open it, and you can start asking questions.", "Inside is a small neural network: four readings go in at the bottom, and one answer comes out at the top."];
    if (k === "what") return ["What did it look at?", `Four readings for one day: ${list(INPUTS.map((n, i) => `${n.word} ${real(z[i], i)}${n.unit}`))}. Nothing else.`];
    if (k === "why") {
      const against = order.filter(q => q.v > 0 !== s > 0 && q.share > 0.03).map(q => INPUTS[q.i].word);
      return ["Why did it decide that?", `Mostly because of ${INPUTS[top.i].word}, which made up ${Math.round(top.share * 100)}% of the total push compared with a typical day.` + (against.length ? ` ${list(against)[0].toUpperCase() + list(against).slice(1)} pushed the other way.` : " Nothing pushed hard the other way.")];
    }
    if (k === "how") return ["How did it get there?", "Each reading passes through two layers of small units. The thicker the line, the more that connection mattered to this answer."];
    if (k === "whatif") {
      const w = whatIf(z);
      if (!w) return ["What would change its mind?", `No single reading could. Even at the extremes, changing one alone still gives "${said}".`];
      return ["What would change its mind?", `If ${INPUTS[w.i].word} were ${real(w.z[w.i], w.i)}${INPUTS[w.i].unit} instead of ${real(z[w.i], w.i)}${INPUTS[w.i].unit}, it would say "${answer(score(w.z)).toLowerCase()}".`];
    }
    // trust: replace the reading the explanation ranks first, then the one it ranks last, with a typical value
    const chance = v => sig(s > 0 ? v : -v), last = order[order.length - 1];
    const drop = i => { const n = [...z]; n[i] = 0; return chance(score(n)); };
    const a = drop(top.i), b = drop(last.i), holds = p - a > Math.abs(p - b);
    return ["Can you trust the explanation?", `Test it. Give the network a typical ${INPUTS[top.i].word} and its confidence in "${said}" goes from ${pct(p)} to ${pct(a)}. Do the same with ${INPUTS[last.i].word}, ranked least important, and it goes to ${pct(b)}. ${holds ? "The top reason matters more than the last one, so the ranking holds for this day." : "The top reason matters no more than the last one, so the ranking does not hold for this day."}`];
  }

  function tell(k) {
    const [q, a] = reply(k);
    $("question").textContent = q; $("reply").textContent = a;
    document.querySelectorAll("[data-ask]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ask === k));
  }

  // ---------- motion ----------
  function run(step, length, done) { // step(0..1) on each frame
    cancelAnimationFrame(frame);
    if (still) { step(1); draw(); return done && done(); }
    const t0 = performance.now();
    const tick = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / length));
      step(k); draw();
      if (k < 1) frame = requestAnimationFrame(tick); else if (done) done();
    };
    frame = requestAnimationFrame(tick);
  }

  function enter(k) {
    const from = [...now], wasOpen = open;
    mode = k; sparkT = -1; target = [...z];
    if (k === "whatif") { const w = whatIf(z); if (w) target = w.z; }
    if (k === "trust") { const s = score(z) > 0, best = shares.map((q, i) => ({ ...q, i })).filter(q => q.v > 0 === s).sort((a, b) => b.share - a.share)[0]; target[best.i] = 0; }
    tell(k);
    const end = k === "closed" ? 0 : 1, moves = wasOpen !== end;
    run(t => {
      open = wasOpen + (end - wasOpen) * t;
      const e = ease(moves ? t : Math.min(1, t * 1.2));
      now = from.map((v, i) => v + (target[i] - v) * e);
    }, moves ? 2600 : 1100, () => {
      if (k === "how" && !still) run(t => { sparkT = t < 1 ? (t * 3) % 1 : -1; }, 6000);
    });
  }

  // ---------- the tour ----------
  const TOUR = [["closed", 4200], ["open", 5200], ["what", 5200], ["why", 6500], ["how", 7600], ["whatif", 6500], ["trust", 0]];
  let at = 0, timer = 0, playing = false, visible = true;
  const label = () => { $("tour").textContent = playing ? "Pause" : at >= TOUR.length ? "Play again" : "Play"; };
  function next() {
    if (!playing) return;
    if (!visible) { timer = setTimeout(next, 500); return; }
    const [k, wait] = TOUR[at++];
    enter(k);
    if (at < TOUR.length) timer = setTimeout(next, wait); else playing = false;
    label();
  }
  function stop() { playing = false; clearTimeout(timer); label(); $("answer").setAttribute("aria-live", "polite"); }
  function ask(k) { stop(); at = TOUR.findIndex(t => t[0] === k) + 1; label(); enter(k); }

  document.querySelectorAll("[data-ask]").forEach(b => b.addEventListener("click", () => ask(b.dataset.ask)));
  $("tour").addEventListener("click", () => {
    if (playing) return stop();
    if (at >= TOUR.length) at = 0;
    playing = true; label(); next();
  });
  $("newDay").addEventListener("click", () => {
    const g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const day = M.mean.map((m, i) => (Math.max(M.low[i], Math.min(M.high[i], Math.round(m + M.sd[i] * g()))) - m) / M.sd[i]);
    setDay(day);
    ask(["closed", "open"].includes(mode) ? "what" : mode);
  });

  const watch = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; });
  watch.observe(svg);
  setDay([76, 58, 1010, 22].map((v, i) => (v - M.mean[i]) / M.sd[i]));
  now = [...z];
  if (still) ask("why");
  else { draw(); playing = true; next(); }
  window.BOX = { score, why, whatIf, setDay, reply, ask, get z() { return z; } };
})();
