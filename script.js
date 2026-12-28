(function () {
  "use strict";
  const C = window.CONTENT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const paragraphs = (box, list) => box.replaceChildren(...list.map(t => el("p", "", t)));
  const store = {
    get() { try { return localStorage.getItem("egi25wish"); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem("egi25wish", v); } catch (e) { /* private mode */ } }
  };

  /* ---------- text from content.js ---------- */
  $$("[data-t]").forEach(n => { n.textContent = n.dataset.t.split(".").reduce((o, k) => o[k], C); });
  $("#wish").placeholder = C.finale.placeholder;
  paragraphs($("#main-letter"), C.mainLetter.body);

  /* ---------- audio ---------- */
  const Audio5 = (() => {
    const FADE = 1.2;
    // Web Audio gives real fades on iPhone (which ignores element.volume), but needs http(s).
    const Ctx = location.protocol.startsWith("http") && (window.AudioContext || window.webkitAudioContext);
    let ctx = null, players = null, current = 0, wanted = false, muted = false;

    function setup() {
      if (players) return;
      if (Ctx) { try { ctx = new Ctx(); } catch (e) { ctx = null; } }
      players = C.tracks.map(t => {
        const a = new window.Audio();
        a.loop = true; a.preload = "none"; a.src = t.src;
        const p = { a, gain: null, missing: false, timer: 0, raf: 0 };
        a.addEventListener("error", () => { p.missing = true; });
        if (ctx) {
          p.gain = ctx.createGain(); p.gain.gain.value = 0;
          ctx.createMediaElementSource(a).connect(p.gain).connect(ctx.destination);
        } else a.volume = 0;
        return p;
      });
      // Unlock every track inside this first tap so later crossfades are allowed.
      players.forEach((p, i) => {
        const r = p.a.play();
        if (r) r.then(() => { if (i !== current || !wanted) p.a.pause(); }).catch(() => {});
      });
    }

    function fade(p, to, done) {
      clearTimeout(p.timer); cancelAnimationFrame(p.raf);
      if (p.gain) {
        const g = p.gain.gain, now = ctx.currentTime;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, now + FADE);
      } else {
        const from = p.a.volume, start = performance.now();
        const step = t => {
          const k = Math.min(1, Math.max(0, (t - start) / (FADE * 1000)));
          p.a.volume = from + (to - from) * k;
          if (k < 1) p.raf = requestAnimationFrame(step);
        };
        p.raf = requestAnimationFrame(step);
      }
      if (done) p.timer = setTimeout(done, FADE * 1000 + 60);
    }

    function apply() {
      if (!players) return render();
      if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
      players.forEach((p, i) => {
        p.a.muted = muted;
        if (i === current && wanted) {
          if (!p.missing) { const r = p.a.play(); if (r) r.catch(() => {}); fade(p, 1); }
        } else if (!p.a.paused) fade(p, 0, () => p.a.pause());
      });
      render();
    }

    const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    function render() {
      $$(".mute").forEach(m => {
        m.innerHTML = icon(muted ? "M3 9h4l5-4v14l-5-4H3zM15 9l6 6-1.4 1.4-6-6zM19.6 7.6L21 9l-6 6-1.4-1.4z" : "M3 9h4l5-4v14l-5-4H3zM15 8a5 5 0 010 8v-2a3 3 0 000-4z");
        m.setAttribute("aria-pressed", muted);
        m.setAttribute("aria-label", muted ? "Unmute music" : "Mute music");
      });
    }

    // Stop the music when she leaves the tab or locks her phone.
    document.addEventListener("visibilitychange", () => {
      if (!players) return;
      if (document.hidden) players.forEach(p => p.a.pause());
      else apply();
    });

    render();
    return {
      start() { if (!players) { wanted = true; setup(); apply(); } },
      stage(i) { current = i; apply(); },
      mute() { muted = !muted; apply(); }
    };
  })();
  $$(".mute").forEach(m => m.addEventListener("click", Audio5.mute));

  /* ---------- stages ---------- */
  const stages = $$(".stage");
  const names = ["Opening gate", "Memory map", "Star jar", "Your letter", "Make a wish"];
  let stage = 0;
  names.forEach((n, i) => {
    const b = el("button", "", "✦");
    b.setAttribute("aria-label", `Stage ${i + 1}: ${n}`);
    b.addEventListener("click", () => { Audio5.start(); go(i); });
    $(".progress").append(b);
  });
  function mark() {
    $$(".progress button").forEach((b, i) => i === stage ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
    stages.forEach((s, i) => { s.classList.toggle("active", i === stage); s.inert = i !== stage; });
  }
  function go(i) {
    if (i === stage) return;
    stage = i;
    stages[i].scrollTop = 0;
    mark();
    Audio5.stage(i);
    if (i === 4) resetWish();
    const h = $("h1, h2", stages[i]);
    if (h) setTimeout(() => h.focus({ preventScroll: true }), 60);
  }
  // Music begins with her first tap on the opening screen.
  stages[0].addEventListener("click", () => Audio5.start());
  $("#enter").addEventListener("click", () => { Audio5.start(); go(1); });
  $$("[data-go]").forEach(b => b.addEventListener("click", () => go(+b.dataset.go)));
  mark();

  /* ---------- dialogs ---------- */
  function openDialog(d) {
    if (!d.open) d.showModal();
    $(".scroll", d).scrollTop = 0;
    requestAnimationFrame(() => d.classList.add("show"));
  }
  function closeDialog(d) {
    d.classList.remove("show");
    setTimeout(() => { if (!d.classList.contains("show") && d.open) d.close(); }, reduced.matches ? 0 : 500);
  }
  $$("dialog").forEach(d => {
    $(".close", d).addEventListener("click", () => closeDialog(d));
    d.addEventListener("click", e => { if (e.target === d) closeDialog(d); });
    d.addEventListener("cancel", e => { e.preventDefault(); closeDialog(d); });
    d.addEventListener("close", () => d.classList.remove("show"));
  });

  /* ---------- constellation + gallery ---------- */
  const tall = [[28, 11], [72, 35], [28, 61], [72, 85]];
  const wide = [[12, 62], [37, 28], [63, 66], [88, 32]];
  C.eras.forEach((era, i) => {
    const s = el("div", "star");
    s.style.cssText = `--x:${tall[i][0]}%;--y:${tall[i][1]}%;--wx:${wide[i][0]}%;--wy:${wide[i][1]}%`;
    const b = el("button");
    b.setAttribute("aria-label", `${era.name}: ${era.subtitle}`);
    b.addEventListener("click", () => openEra(i));
    const label = el("span", "", era.name);
    label.append(el("small", "", era.subtitle));
    s.append(b, label);
    $(".map").append(s);
  });

  const rail = $(".track-x");
  let era = 0, photo = 0;
  function openEra(i) {
    era = (i + C.eras.length) % C.eras.length;
    const e = C.eras[era];
    $("#m-title").textContent = e.name;
    $("#m-sub").textContent = e.subtitle;
    paragraphs($("#m-letter"), e.letter);
    rail.replaceChildren(...e.photos.map((p, n) => {
      const fig = el("figure", "slide"), frame = el("div", "frame"), img = el("img");
      img.alt = p.caption || `${e.name}, photo ${n + 1}`;
      img.addEventListener("error", () => {
        const ph = el("div", "placeholder");
        ph.append(el("b", "", "a memory goes here"), el("span", "", p.src.replace(/^\.\//, "")));
        frame.replaceChildren(ph);
      });
      img.src = p.src;
      frame.append(img); fig.append(frame);
      if (p.caption) fig.append(el("figcaption", "", p.caption));
      return fig;
    }));
    $(".dots").replaceChildren(...e.photos.map((_, n) => {
      const d = el("button");
      d.setAttribute("aria-label", `Photo ${n + 1} of ${e.photos.length}`);
      d.addEventListener("click", () => show(n));
      return d;
    }));
    openDialog($("#memory"));
    rail.scrollLeft = 0;
    setPhoto(0);
  }
  function setPhoto(n) {
    photo = n;
    $$(".dots button").forEach((d, i) => i === n ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"));
    $(".arrow.prev").disabled = n === 0;
    $(".arrow.nxt").disabled = n === C.eras[era].photos.length - 1;
  }
  function show(n) {
    n = Math.max(0, Math.min(C.eras[era].photos.length - 1, n));
    rail.scrollTo({ left: n * rail.clientWidth, behavior: reduced.matches ? "auto" : "smooth" });
    setPhoto(n);
  }
  let settle;
  rail.addEventListener("scroll", () => {
    clearTimeout(settle);
    settle = setTimeout(() => { if (rail.clientWidth) setPhoto(Math.round(rail.scrollLeft / rail.clientWidth)); }, 90);
  });
  rail.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); show(photo + (e.key === "ArrowRight" ? 1 : -1)); }
  });
  $(".arrow.prev").addEventListener("click", () => show(photo - 1));
  $(".arrow.nxt").addEventListener("click", () => show(photo + 1));
  $("#era-prev").addEventListener("click", () => openEra(era - 1));
  $("#era-next").addEventListener("click", () => openEra(era + 1));

  /* ---------- star jar ---------- */
  C.cards.forEach(card => {
    const b = el("button", "card glass", card.title);
    b.addEventListener("click", () => {
      $("#r-title").textContent = card.title;
      paragraphs($("#r-letter"), card.letter);
      openDialog($("#reading"));
    });
    $(".cards").append(b);
  });

  /* ---------- sky ---------- */
  function fit(canvas) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    const g = canvas.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return g;
  }
  const sky = $("#sky"), trail = $("#trail");
  let g, tg, stars = [], shot = null, nextShot = 4000, raf = 0;
  function resize() {
    g = fit(sky); tg = fit(trail);
    stars = Array.from({ length: Math.min(260, Math.round(innerWidth * innerHeight / 5200)) }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 1.3 + .3, p: Math.random() * 6.28, s: Math.random() * .8 + .25,
      c: Math.random() < .12 ? "#f3e5ab" : "#f5f3ff"
    }));
    if (reduced.matches) draw(0);
  }
  function draw(t) {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) {
      g.globalAlpha = reduced.matches ? .7 : .45 + .45 * Math.sin(s.p + t / 1000 * s.s);
      g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (reduced.matches) return;
    if (!shot && t > nextShot) shot = { x: Math.random() * innerWidth * .7, y: Math.random() * innerHeight * .4, t };
    if (shot) {
      const k = (t - shot.t) / 1600;
      if (k >= 1) { shot = null; nextShot = t + 6000 + Math.random() * 8000; }
      else {
        const x = shot.x + k * 300, y = shot.y + k * 150;
        const lg = g.createLinearGradient(x - 90, y - 45, x, y);
        lg.addColorStop(0, "rgba(245,243,255,0)");
        lg.addColorStop(1, `rgba(245,243,255,${Math.sin(k * Math.PI) * .9})`);
        g.strokeStyle = lg; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x - 90, y - 45); g.lineTo(x, y); g.stroke();
      }
    }
  }
  function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
  function motion() {
    cancelAnimationFrame(raf);
    if (reduced.matches) draw(0); else raf = requestAnimationFrame(loop);
  }
  let lastW = 0, lastH = 0, rt;
  addEventListener("resize", () => {
    clearTimeout(rt);
    // ignore the small height changes from a phone's address bar
    rt = setTimeout(() => { if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 120) { lastW = innerWidth; lastH = innerHeight; resize(); } }, 150);
  });
  lastW = innerWidth; lastH = innerHeight;
  resize(); motion();
  if (reduced.addEventListener) reduced.addEventListener("change", motion);

  /* ---------- wish ---------- */
  const form = $("#wish-form"), closing = $("#closing");
  let flight = 0, sending = false;
  function resetWish() {
    cancelAnimationFrame(flight); sending = false;
    tg.clearRect(0, 0, innerWidth, innerHeight);
    $("#wish-msg").textContent = ""; form.reset(); form.hidden = false; form.style.opacity = 1; closing.hidden = true;
  }
  function finish() {
    form.hidden = true; closing.hidden = false; sending = false;
    $(".saved", stages[0]).hidden = false;
    $(".closing").focus({ preventScroll: true });
  }
  function release(text) {
    if (sending) return;
    sending = true;
    store.set(JSON.stringify({ wish: text, at: new Date().toISOString() }));
    $("#wish").blur();
    form.style.opacity = 0;
    if (reduced.matches) return void setTimeout(finish, 500);
    const W = innerWidth, H = innerHeight, start = performance.now(), dust = [];
    const at = k => {
      const u = 1 - k; // quadratic curve from the input up into the sky
      return [u * u * W * .5 + 2 * u * k * W * .1 + k * k * W * .82, u * u * H * .6 + 2 * u * k * H * .3 + k * k * H * .08];
    };
    const frame = now => {
      const raw = Math.min(1, Math.max(0, (now - start) / 4200));
      const k = raw * raw * (3 - 2 * raw);
      const [x, y] = at(k);
      tg.clearRect(0, 0, W, H);
      if (raw < .92) dust.push({ x: x + (Math.random() - .5) * 10, y: y + (Math.random() - .5) * 10, l: 1, vx: (Math.random() - .5) * .5, vy: Math.random() * .6 });
      for (const d of dust) {
        d.x += d.vx; d.y += d.vy; d.l -= .015;
        if (d.l <= 0) continue;
        tg.globalAlpha = d.l; tg.fillStyle = "#f3e5ab";
        tg.beginPath(); tg.arc(d.x, d.y, d.l * 2.4, 0, 7); tg.fill();
      }
      const size = 34 * (1 - k * .75);
      const halo = tg.createRadialGradient(x, y, 0, x, y, size);
      halo.addColorStop(0, "#fff"); halo.addColorStop(.25, "#f3e5ab"); halo.addColorStop(1, "rgba(200,182,255,0)");
      tg.globalAlpha = Math.min(1, (1 - raw) * 5);
      tg.fillStyle = halo; tg.beginPath(); tg.arc(x, y, size, 0, 7); tg.fill();
      if (text && raw < .3) { // the words dissolve into the orb
        tg.globalAlpha = 1 - raw / .3;
        tg.fillStyle = "#f5f3ff"; tg.textAlign = "center"; tg.font = "600 26px Caveat, cursive";
        tg.fillText(text.length > 40 ? text.slice(0, 40) + "…" : text, W / 2, y - 40);
      }
      tg.globalAlpha = 1;
      if (raw < 1) flight = requestAnimationFrame(frame);
      else { tg.clearRect(0, 0, W, H); finish(); }
    };
    flight = requestAnimationFrame(frame);
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = $("#wish").value.trim();
    if (!v) { $("#wish-msg").textContent = C.ui.emptyWish; $("#wish").focus(); return; }
    release(v);
  });
  $("#wish").addEventListener("input", () => { $("#wish-msg").textContent = ""; });
  $("#silent").addEventListener("click", () => release(""));
  $("#replay").addEventListener("click", () => go(0));
  if (store.get()) $(".saved", stages[0]).hidden = false;
})();
