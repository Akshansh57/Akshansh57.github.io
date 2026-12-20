// Builds the whole page from /api/portfolio (data/portfolio.json).
const $ = (id) => document.getElementById(id);

// Small helper to build elements safely (uses textContent, never innerHTML)
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else el.setAttribute(k, v);
  }
  kids.flat().forEach((c) => c != null && el.append(c.nodeType ? c : document.createTextNode(c)));
  return el;
}
const isExternal = (u) => /^https?:/i.test(u);
const link = (l, cls) =>
  h("a", { href: l.url, class: cls, ...(isExternal(l.url) && { target: "_blank", rel: "noopener noreferrer" }) }, l.label);

function renderHero(p, socials) {
  const email = socials.find((s) => /^mailto:/i.test(s.url));
  const photo = h("img", { class: "avatar", src: p.photo, alt: `Photo of ${p.name}` });
  photo.onerror = () => photo.remove();
  $("hero").append(
    h("div", {},
      h("span", { class: "status" }, h("i"), p.status),
      h("h1", {}, p.name),
      h("span", { class: "role" }, p.role),
      h("p", { class: "tagline" }, p.tagline),
      p.location && h("p", { class: "meta" }, p.location),
      h("div", { class: "cta" },
        h("a", { class: "btn primary", href: "#projects" }, "See my projects"),
        p.resume && h("a", { class: "btn", href: p.resume, target: "_blank", rel: "noopener" }, "Download résumé"),
        email && h("a", { class: "btn", href: email.url }, "Email me"))),
    photo
  );
  document.title = `${p.name} | ${p.role}`;
  $("brand").textContent = p.name;
  $("foot").textContent = `© ${new Date().getFullYear()} ${p.name}`;
}

// A single image, with a fallback message if the file is missing
function singleImage(src, alt) {
  const img = h("img", { src, alt, loading: "lazy" });
  img.onerror = () => img.replaceWith(document.createTextNode("Add an image in /media"));
  return img;
}

const videoEl = (src) => h("video", { src, controls: "", muted: "", playsinline: "", preload: "metadata" });

// Swipeable carousel (CSS scroll-snap) with arrows and dots for 2+ items (videos and/or images)
function carousel(media, title, srcs) {
  media.classList.add("carousel");
  const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  const track = h("div", { class: "track", tabindex: "0", role: "group", "aria-label": `${title} images` });
  srcs.forEach((it, i) => {
    let el;
    if (it.type === "video") el = videoEl(it.src);
    else {
      el = h("img", { src: it.src, alt: `${title} image ${i + 1} of ${srcs.length}`, loading: "lazy" });
      el.onerror = () => el.replaceWith(document.createTextNode("Image not found"));
    }
    track.append(h("div", { class: "slide" }, el));
  });

  const prev = h("button", { type: "button", class: "nav-btn prev", "aria-label": "Previous image" }, "‹");
  const next = h("button", { type: "button", class: "nav-btn next", "aria-label": "Next image" }, "›");
  const dots = srcs.map((_, i) => h("button", { type: "button", class: "dot", "aria-label": `Show image ${i + 1}` }));

  const index = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = (i) => track.scrollTo({ left: Math.max(0, Math.min(srcs.length - 1, i)) * track.clientWidth, behavior: smooth });
  const sync = () => {
    const i = index();
    dots.forEach((d, j) => d.setAttribute("aria-current", j === i));
    prev.disabled = i === 0;
    next.disabled = i === srcs.length - 1;
    track.querySelectorAll(".slide").forEach((s, j) => j !== i && s.querySelector("video")?.pause());
  };

  prev.onclick = () => go(index() - 1);
  next.onclick = () => go(index() + 1);
  dots.forEach((d, i) => (d.onclick = () => go(i)));
  track.addEventListener("scroll", sync, { passive: true });
  track.onkeydown = (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index() - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(index() + 1); }
  };

  media.append(track, prev, next, h("div", { class: "dots" }, dots));
  sync();
}

function renderProjects(projects) {
  const tags = [...new Set(projects.flatMap((p) => p.tags || []))];
  let active = "All";
  const draw = () => {
    $("projects-body").replaceChildren(
      ...projects.filter((p) => active === "All" || (p.tags || []).includes(active)).map(card)
    );
    [...$("filters").children].forEach((b) => b.setAttribute("aria-pressed", b.textContent === active));
  };
  const card = (p) => {
    const media = h("div", { class: "media" });
    // "image"/"images" and "video"/"videos" each accept one string or an array.
    // Videos come first, then images; 2+ items become a carousel.
    const list = (v) => [].concat(v ?? []).filter(Boolean);
    const items = [
      ...list(p.videos ?? p.video).map((src) => ({ type: "video", src })),
      ...list(p.images ?? p.image).map((src) => ({ type: "image", src })),
    ];
    if (items.length === 1) media.append(items[0].type === "video" ? videoEl(items[0].src) : singleImage(items[0].src, `${p.title} screenshot`));
    else if (items.length > 1) carousel(media, p.title, items);
    else media.append("No preview yet");
    return h("article", { class: "card" }, media,
      h("div", { class: "body" },
        h("h3", {}, p.title), h("p", {}, p.description),
        p.links?.length > 0 && h("div", { class: "links" }, p.links.map((l) => link(l))),
        h("div", { class: "chips" }, (p.tags || []).map((t) => h("span", { class: "chip" }, t)))));
  };
  if (tags.length > 1) {
    ["All", ...tags].forEach((t) =>
      $("filters").append(h("button", { type: "button", "aria-pressed": "false" }, t)));
    $("filters").onclick = (e) => { if (e.target.tagName === "BUTTON") { active = e.target.textContent; draw(); } };
  }
  draw();
}

async function init() {
  try {
    const res = await fetch("data/portfolio.json");
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();

    renderHero(d.profile, d.socials);
    $("about-body").append(...d.profile.about.map((t) => h("p", {}, t)));

    $("skills-body").append(...d.skills.map((s) =>
      h("div", { class: "skill-row" }, h("h3", {}, s.group),
        h("div", { class: "chips" }, s.items.map((i) => h("span", { class: "chip" }, i))))));

    renderProjects(d.projects);

    $("experience-body").append(...d.experience.map((e) =>
      h("li", {}, h("h3", {}, e.title), h("div", { class: "sub" }, e.org),
        h("div", { class: "when" }, e.period), h("ul", {}, e.points.map((p) => h("li", {}, p))))));

    $("education-body").append(...d.education.map((e) =>
      h("div", { class: "edu" }, h("h3", {}, e.school), h("div", { class: "when" }, `${e.degree} · ${e.period}`),
        e.details && h("p", {}, e.details))));

    // Year and detail are optional, so blank ones don't leave empty gaps
    $("achievements-body").append(...d.achievements.map((a) =>
      h("li", {}, a.year && h("b", {}, a.year), h("h3", {}, a.title), a.detail && h("p", {}, a.detail))));

    $("socials-body").append(...d.socials.map((s) => link(s)));
  } catch (err) {
    document.querySelector("main").prepend(h("p", { class: "wrap" }, "Could not load portfolio data. Check that the Flask server is running."));
    console.error(err);
  }
}
init();