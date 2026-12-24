// Projects, certificates, blog, navigation highlight and the experience path.
(() => {
  const make = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const link = (label, url) => {
    const a = make("a", label);
    a.href = url;
    return a;
  };
  const dashed = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" stroke-width="4" stroke-dasharray="9 7"/><circle cx="50" cy="50" r="36" stroke-width="2" stroke-dasharray="6 6"/></g></svg>';

  const fill = (section, items, note, build) => {
    const box = document.getElementById(section + "List");
    const outer = box.closest("section");
    if (!items.length) {
      if (!window.CONTENT.showEmptySections) {
        outer.remove();
        document.querySelector(`nav a[href="#${outer.id}"]`).parentNode.remove();
        return;
      }
      const e = make("div", "", "empty");
      e.innerHTML = dashed;
      const p = make("p", note.text + " ");
      if (note.url) p.append(link(note.label, note.url));
      e.append(p);
      box.append(e);
      return;
    }
    const ul = make("ul", "", "items");
    ul.append(...items.map(build));
    box.append(ul);
  };

  fill("project", window.CONTENT.projects,
    { text: "Write-ups are on the way. Until then, my code is on GitHub.", label: "See my repositories", url: "https://github.com/gargi95?tab=repositories" },
    p => {
      const li = make("li"), links = make("div", "", "links");
      li.append(make("h3", p.title));
      const meta = [p.year, p.tools].filter(Boolean).join(", ");
      if (meta) li.append(make("p", meta));
      if (p.summary) li.append(make("p", p.summary));
      if (p.code) links.append(link("View the code", p.code));
      if (p.demo) links.append(link("Open the demo", p.demo));
      if (links.children.length) li.append(links);
      return li;
    });

  fill("certificate", window.CONTENT.certificates, { text: "Certificates will be listed here, each with a link to verify it." },
    c => {
      const li = make("li");
      li.append(make("h3", c.title), make("p", [c.issuer, c.date].filter(Boolean).join(", ")));
      if (c.link) {
        const d = make("div", "", "links");
        d.append(link("Verify this certificate", c.link));
        li.append(d);
      }
      return li;
    });

  document.getElementById("blogList").append(...window.CONTENT.blogs.map(b => {
    const row = make("article"), side = make("div"), ul = make("ul");
    side.append(make("h3", b.name), make("p", b.about));
    if (b.link) side.append(link(b.label, b.link));
    ul.append(...b.posts.map(p => {
      const li = make("li");
      li.append(link(p.title, p.link), make("time", p.date));
      return li;
    }));
    row.append(side, ul);
    return row;
  }));

  // Navigation highlight and path progress follow the scroll position.
  const links = [...document.querySelectorAll("nav a")];
  const targets = links.map(a => document.querySelector(a.hash));
  const path = document.getElementById("path"), stops = [...path.children];
  let current = -1, queued = false;
  const update = () => {
    queued = false;
    const line = innerHeight * 0.4;
    let i = targets.reduce((best, t, n) => (t.getBoundingClientRect().top <= line ? n : best), 0);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = targets.length - 1;
    if (i !== current) {
      links.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      const bar = links[i].closest("ul"), a = links[i].parentNode;
      bar.scrollLeft = a.offsetLeft - bar.clientWidth / 2 + a.clientWidth / 2;
      current = i;
    }
    const mark = innerHeight * 0.6, r = path.getBoundingClientRect();
    path.style.setProperty("--done", Math.max(0, Math.min(1, (mark - r.top) / r.height)));
    stops.forEach(s => s.classList.toggle("on", s.getBoundingClientRect().top + 24 < mark));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();
})();
