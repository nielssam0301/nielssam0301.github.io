// Baut die Seiten aus den Daten in data/playlists.js.
// Hier musst du normalerweise nichts ändern.

const icons = {
  spotify: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm5.5 17.3a.75.75 0 0 1-1 .25c-2.85-1.74-6.43-2.13-10.66-1.17a.75.75 0 1 1-.33-1.46c4.62-1.06 8.6-.6 11.74 1.33.36.22.47.69.25 1.05zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.26-2-8.23-2.59-12.08-1.42a.94.94 0 1 1-.55-1.8c4.4-1.33 9.88-.68 13.6 1.62.45.27.59.85.32 1.29zm.13-3.4C15.2 8.3 8.75 8.08 5 9.22a1.13 1.13 0 1 1-.65-2.16c4.3-1.3 11.44-1.05 15.94 1.62a1.13 1.13 0 0 1-1.16 1.94z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function youtubeListId(url) {
  try { return new URL(url).searchParams.get("list"); } catch { return null; }
}
function spotifyPlaylistId(url) {
  const m = String(url || "").match(/playlist\/([A-Za-z0-9]+)/);
  return m ? m[1] : null;
}

function vinylHtml(p, extraClass = "") {
  return `<div class="vinyl ${extraClass}" data-color="${esc(p.farbe || "#ffcf6b")}">
    <canvas width="40" height="40"></canvas><span class="num">${esc(p.id)}</span></div>`;
}

// ---- Pixel-Schallplatte: wird Pixel für Pixel gezeichnet ----
const SIZE = 40, C = 19.5;
function drawVinyl(canvas, color, angle) {
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lab = hex(color), labDark = lab.map(v => v * .8);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = x - C, dy = y - C, r = Math.hypot(dx, dy);
    let c = null;
    if (r <= 19.6) {
      const a = Math.atan2(dy, dx) - angle;
      const shine = Math.cos(2 * a) > .94;             // zwei Glanzstreifen
      if (r > 18.6) c = [21, 15, 32];                  // Rand
      else if (r > 8.4) c = (Math.floor(r) % 3 === 0) ? [52, 42, 70] : [36, 28, 50];
      else if (r > 2.2) c = (r > 7.4) ? labDark : lab; // Label
      else c = null;                                   // Loch
      if (c && shine && r > 8.4 && r < 18.6) c = c.map(v => v + 26);
    }
    const i = (y * SIZE + x) * 4;
    if (c) { img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
}

let vinylItems = [], loopRunning = false;
function startVinyls() {
  vinylItems = vinylItems.filter(v => v.el.isConnected);
  document.querySelectorAll(".vinyl").forEach(el => {
    if (vinylItems.some(v => v.el === el)) return;
    const v = { el, canvas: el.querySelector("canvas"), color: el.dataset.color, angle: .75, speed: 0 };
    drawVinyl(v.canvas, v.color, v.angle);
    const card = el.closest(".record-card, .sleeve");
    if (card) {
      card.addEventListener("mouseenter", () => v.hover = true);
      card.addEventListener("mouseleave", () => v.hover = false);
    }
    vinylItems.push(v);
  });
  if (loopRunning || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  loopRunning = true;
  let last = 0;
  (function tick(t) {
    if (t - last > 90) {                 // ruckelt absichtlich leicht, wie ein altes Spiel
      last = t;
      vinylItems.forEach(v => {
        const target = v.el.classList.contains("playing") ? .5 : v.hover ? .35 : v.el.closest(".hero") ? .08 : 0;
        v.speed += (target - v.speed) * .25;
        if (v.speed > .002) { v.angle += v.speed; drawVinyl(v.canvas, v.color, v.angle); }
      });
    }
    requestAnimationFrame(tick);
  })(0);
}

// ---- Lebendiger Sternenhimmel ----
function addStars() {
  const box = document.createElement("div");
  box.className = "stars";
  document.body.prepend(box);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ruhige Hintergrundsterne, die langsam nach oben treiben
  for (let i = 0; i < 60; i++) {
    const s = document.createElement("i");
    if (Math.random() < .5) s.className = "tiny";
    s.style.left = rnd(0, 100) + "%";
    s.style.top = rnd(0, 100) + "%";
    s.style.animationDelay = -rnd(0, 5) + "s";
    s.style.animationDuration = rnd(2.5, 6) + "s";
    box.appendChild(s);
  }
  if (calm) return;

  // Funkeln: tauchen irgendwo auf, glitzern kurz und verschwinden wieder
  function sparkle() {
    const s = document.createElement("i");
    s.className = "spark pop";
    s.style.left = rnd(2, 98) + "%";
    s.style.top = rnd(2, 98) + "%";
    box.appendChild(s);
    setTimeout(() => s.remove(), 2400);
    setTimeout(sparkle, rnd(250, 900));
  }
  for (let i = 0; i < 4; i++) setTimeout(sparkle, i * 400);

  // ab und zu eine Sternschnuppe
  function shooting() {
    const s = document.createElement("b");
    s.className = "shoot";
    s.style.left = rnd(10, 80) + "%";
    s.style.top = rnd(0, 40) + "%";
    box.appendChild(s);
    setTimeout(() => s.remove(), 1400);
    setTimeout(shooting, rnd(5000, 11000));
  }
  setTimeout(shooting, 2500);

  // leichter Tiefeneffekt beim Bewegen der Maus
  addEventListener("pointermove", e => {
    const x = (e.clientX / innerWidth - .5) * -10, y = (e.clientY / innerHeight - .5) * -10;
    box.style.transform = `translate(${x}px, ${y}px)`;
  });
}

// Nummerierung wie auf einer echten Platte: A1, A2 … B1, B2 …
function trackNo(i, total) {
  if (total > 30) return String(i + 1);
  const half = Math.ceil(total / 2);
  return i < half ? `A${i + 1}` : `B${i - half + 1}`;
}

function renderPlaylist(root) {
  const id = document.body.dataset.id || new URLSearchParams(location.search).get("id");
  const p = (window.PLAYLISTS || []).find(x => x.id === id);

  if (!p) {
    root.innerHTML = `<div class="notfound"><h1>Diese Platte fehlt in der Jukebox.</h1>
      <p class="desc" style="margin:0 auto">Schau mal auf der <a href="/">Startseite</a>.</p></div>`;
    return;
  }

  // Platten mit zwei Seiten: #b in der Adresse öffnet direkt Side B
  const sides = p.seiten || [p];
  let current = sides.length > 1 && location.hash.toLowerCase() === "#b" ? 1 : 0;
  renderSide(root, p, sides, current, false);
  addEventListener("hashchange", () => {
    const want = location.hash.toLowerCase() === "#b" ? 1 : 0;
    if (sides.length > 1 && want !== current) { current = want; renderSide(root, p, sides, current, true); }
  });
}

function renderSide(root, p, sides, idx, flip) {
  if (ytPlayer) { ytPlayer.destroy(); ytPlayer = null; ytList = null; }
  const s = sides[idx];
  document.title = `${s.name} · Vinyl`;
  document.documentElement.style.setProperty("--accent", s.farbe || p.farbe);

  const ytId = youtubeListId(s.youtube);
  const spId = spotifyPlaylistId(s.spotify);

  const buttons = [
    ytId ? `<button class="btn primary" id="playBtn">${icons.play} Press play &amp; float away</button><span class="btn-break"></span>` : "",
    s.spotify ? `<a class="btn" href="${esc(s.spotify)}" target="_blank" rel="noopener">${icons.spotify} Spotify</a>` : "",
    s.youtube ? `<a class="btn" href="${esc(s.youtube.replace("www.youtube.com", "music.youtube.com"))}" target="_blank" rel="noopener">${icons.youtube} YouTube Music</a>` : ""
  ].join("");

  const switcher = sides.length > 1 ? `
    <div class="sides" role="tablist">
      ${sides.map((x, i) => `<a role="tab" href="#${i ? "b" : "a"}" class="side${i === idx ? " on" : ""}" aria-selected="${i === idx}">
        <span>Side ${i ? "B" : "A"}</span>${esc(x.name)}</a>`).join("")}
    </div>` : "";

  const songs = s.songs || [];
  const tracks = songs.map((t, i) => `
    <li><span class="no">${trackNo(i, songs.length)}</span>
        <span class="title">${esc(t.titel)}</span>
        <span class="artist">${esc(t.kuenstler)}</span></li>`).join("");
  const label = sides.length > 1 ? `Side ${idx ? "B" : "A"}` : "";

  root.innerHTML = `
    ${switcher}
    <section class="hero">
      ${vinylHtml({ ...p, farbe: s.farbe || p.farbe }, flip ? "flip" : "")}
      <div>
        ${label ? `<div class="kicker">${esc(label)}</div>` : ""}
        <h1>${esc(s.name)}</h1>
        <p class="desc">${esc(s.beschreibung || "")}</p>
        <div class="buttons">${buttons}</div>
        ${sides.length > 1 ? `<button class="turn" id="turnBtn">↻ Platte umdrehen</button>` : ""}
      </div>
    </section>
    <div class="player" id="player"></div>
    <h2 class="section-title">Titelliste <small>${songs.length ? songs.length + " Songs" : "kommt bald"}</small></h2>
    ${songs.length ? `<ol class="tracks${songs.length > 25 ? " collapsed" : ""}">${tracks}</ol>` : ""}
    ${songs.length > 25 ? `<button class="btn more" id="moreBtn">Alle ${songs.length} Songs anzeigen</button>` : ""}`;
  root.insertAdjacentHTML("beforeend", crateHtml(p, idx));
  startVinyls();

  const turnBtn = document.getElementById("turnBtn");
  if (turnBtn) turnBtn.addEventListener("click", () => { location.hash = idx ? "a" : "b"; });

  const moreBtn = document.getElementById("moreBtn");
  if (moreBtn) moreBtn.addEventListener("click", () => {
    document.querySelector(".tracks").classList.remove("collapsed");
    moreBtn.remove();
  });

  const playBtn = document.getElementById("playBtn");
  if (ytId) {
    playBtn.addEventListener("click", () => playFrom(ytId, 0));
    // Einzelne Songs anklicken: startet die Playlist genau bei diesem Song
    root.querySelectorAll(".tracks li").forEach((li, i) => {
      li.tabIndex = 0;
      li.title = "Diesen Song abspielen";
      li.addEventListener("click", () => playFrom(ytId, i));
      li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); playFrom(ytId, i); } });
    });
    root.querySelector(".tracks")?.classList.add("playable");
  } else if (spId) {
    document.getElementById("player").innerHTML =
      `<iframe class="sp" src="https://open.spotify.com/embed/playlist/${spId}" allow="encrypted-media"></iframe>`;
  }
}

// ---- YouTube-Player (IFrame API), damit man einzelne Songs starten kann ----
let ytPlayer = null, ytList = null, ytApi = null, ytTimer = null;
function loadYtApi() {
  if (!ytApi) ytApi = new Promise(res => {
    window.onYouTubeIframeAPIReady = res;
    const sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(sc);
  });
  return ytApi;
}
function markNow(i) {
  document.querySelectorAll(".tracks li").forEach((li, j) => li.classList.toggle("now", j === i));
  const li = document.querySelectorAll(".tracks li")[i], t = document.getElementById("nowTitle");
  if (t && li) t.textContent = "▶ " + li.querySelector(".title").textContent;
}
async function playFrom(list, index) {
  document.querySelector(".hero .vinyl")?.classList.add("playing");
  document.getElementById("playBtn")?.remove();
  document.querySelector(".btn-break")?.remove();
  const box = document.getElementById("player");
  markNow(index);
  if (ytPlayer && ytList === list) {
    ytPlayer.playVideoAt(index);
  } else {
    if (ytPlayer) { ytPlayer.destroy(); ytPlayer = null; }
    box.innerHTML = `
      <div class="win">
        <div class="win-title"><span>♪ now_playing.exe</span><span class="win-btns" aria-hidden="true"><i>_</i><i>□</i><i>x</i></span></div>
        <div class="win-screen"><div id="ytInner"></div></div>
        <div class="win-status"><span>${esc(document.querySelector(".hero h1")?.textContent || "")}</span><span id="nowTitle"></span></div>
      </div>`;
    await loadYtApi();
    ytList = list;
    ytPlayer = new YT.Player("ytInner", {
      host: "https://www.youtube-nocookie.com",
      playerVars: { listType: "playlist", list, index, autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: e => { e.target.getIframe().classList.add("yt"); e.target.playVideoAt(index); },
        onStateChange: () => { const n = ytPlayer.getPlaylistIndex?.(); if (n >= 0) markNow(n); }
      }
    });
  }
  box.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---- Plattenkiste unten auf jeder Playlist-Seite: schnell weiterstöbern ----
function crateHtml(cur, curIdx) {
  const base = document.body.dataset.id ? "../" : "vinyl/";      // vinyl/N/ oder playlist.html
  const items = [];
  (window.PLAYLISTS || []).forEach(p => (p.seiten || [p]).forEach((x, i) => items.push({
    href: `${base}${encodeURIComponent(p.id)}/${i ? "#b" : ""}`,
    name: x.name, farbe: x.farbe || p.farbe, here: p.id === cur.id && i === curIdx,
    side: p.seiten ? `Side ${i ? "B" : "A"}` : ""
  })));
  return `
    <section class="crate-wrap" aria-label="Weitere Platten">
      <h2 class="section-title">Change your mood <small>more to explore</small></h2>
      <div class="crate">
        <div class="crate-rack">${items.map((x, n) => `
          <a class="sleeve${x.here ? " here" : ""}" href="${esc(x.href)}" style="--accent:${esc(x.farbe)};--n:${n}"
             ${x.here ? 'aria-current="page"' : ""}>
            <span class="tag">${esc(x.name)}${x.side ? `<small>${x.side}</small>` : ""}</span>
            ${vinylHtml({ farbe: x.farbe })}
          </a>`).join("")}
        </div>
        <div class="crate-front"><span>♪ Digital Jukebox ♪</span></div>
      </div>
    </section>`;
}

// Erster Buchstabe leuchtet in der Akzentfarbe (zusammen: C-H-A-R-L-I-N-E-S)
const initialHtml = name => `<span class="initial">${esc([...name][0] || "")}</span>${esc([...name].slice(1).join(""))}`;

function renderShelf(root) {
  root.innerHTML = (window.PLAYLISTS || []).map(p => {
    const href = `vinyl/${encodeURIComponent(p.id)}/`;
    if (!p.seiten) return `
    <a class="record-card${p.etikett ? " tagged" : ""}" href="${href}" style="--accent:${esc(p.farbe || "")}">
      ${p.etikett ? `<span class="etikett">${esc(p.etikett)}</span>` : ""}
      ${vinylHtml(p)}
      <h3>${initialHtml(p.name)}</h3>
    </a>`;
    // Platte mit zwei Seiten: Side A / Side B schon im Regal wählbar
    const s = p.seiten;
    return `
    <div class="record-card two-sided" data-id="${esc(p.id)}" style="--accent:${esc(s[0].farbe || p.farbe || "")}">
      <a class="card-main" href="${href}">
        ${vinylHtml({ ...p, farbe: s[0].farbe || p.farbe })}
        <h3>${initialHtml(s[0].name)}</h3>
      </a>
      <div class="pick">${s.map((x, i) => `
        <a class="pick-side${i ? "" : " on"}" href="${href}${i ? "#" + "abcdefgh"[i] : ""}" data-i="${i}">Side ${"ABCDEFGH"[i]}</a>`).join("")}
      </div>
    </div>`;
  }).join("");

  root.querySelectorAll(".two-sided").forEach(card => {
    const p = window.PLAYLISTS.find(x => x.id === card.dataset.id);
    const main = card.querySelector(".card-main"), h3 = card.querySelector("h3"), vinyl = card.querySelector(".vinyl");
    let cur = 0;
    const show = i => {
      if (i === cur) return;
      cur = i;
      const x = p.seiten[i], color = x.farbe || p.farbe;
      card.style.setProperty("--accent", color);
      h3.innerHTML = i ? esc(x.name) : initialHtml(x.name);
      main.href = card.querySelectorAll(".pick-side")[i].getAttribute("href");
      card.querySelectorAll(".pick-side").forEach((b, j) => b.classList.toggle("on", j === i));
      const v = vinylItems.find(v => v.el === vinyl);
      if (v) { v.color = color; drawVinyl(v.canvas, color, v.angle); }
      vinyl.classList.remove("flip"); void vinyl.offsetWidth; vinyl.classList.add("flip");
    };
    const touch = matchMedia("(hover: none)").matches;
    card.querySelectorAll(".pick-side").forEach(b => {
      b.addEventListener("mouseenter", () => show(+b.dataset.i));
      if (!touch) b.addEventListener("focus", () => show(+b.dataset.i));
      // Handy: erster Tipp wählt nur die Seite, zweiter Tipp öffnet sie
      b.addEventListener("click", e => {
        if (touch && +b.dataset.i !== cur) { e.preventDefault(); show(+b.dataset.i); }
      });
    });
    // Handy: über die Platte wischen dreht sie um
    let sx = 0, sy = 0, swiped = false;
    main.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
    main.addEventListener("touchend", e => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; show((cur + 1) % p.seiten.length); }
    });
    main.addEventListener("click", e => { if (swiped) { e.preventDefault(); swiped = false; } });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const pl = document.getElementById("playlist");
  const shelf = document.getElementById("shelf");
  addStars();
  if (pl) renderPlaylist(pl);
  if (shelf) renderShelf(shelf);
  startVinyls();
});
