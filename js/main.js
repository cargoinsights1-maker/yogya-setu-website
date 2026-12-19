/* =========================================================
   Yogya Setu — interactions & motion (vanilla JS, no deps)
   ========================================================= */

/* --- CONFIG --------------------------------------------------------------
   Create a free form at https://formspree.io, then paste its endpoint here,
   e.g. "https://formspree.io/f/abcdwxyz". Until then the form shows a
   "not connected" message instead of pretending to send.                  */
const FORM_ENDPOINT = "";
const FALLBACK_EMAIL = "hello@example.com";
/* ------------------------------------------------------------------------ */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Image helpers: graceful placeholders ---------- */
  const settle = (img, ok, fail) => {
    if (img.complete) return img.naturalWidth > 0 ? ok() : fail();
    img.addEventListener("load", ok, { once: true });
    img.addEventListener("error", fail, { once: true });
  };


  // Hero photo: fall back to the brand gradient if the file is missing
  const heroBg = $(".hero__bg");
  if (heroBg) settle(heroBg, () => {}, () => heroBg.remove());

  // Hero parallax: photo drifts slower than the page, copy fades as it leaves
  const heroMedia = $(".hero__media");
  const heroInner = $(".hero__inner");
  if (heroMedia && !reduce) {
    let raf = 0;
    const onHeroScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY, h = window.innerHeight;
        if (y > h * 1.1) return;
        heroMedia.style.transform = `translate3d(0, ${(y * 0.32).toFixed(1)}px, 0)`;
        heroInner.style.opacity = String(clamp(1 - y / (h * 0.75)));
        heroInner.style.transform = `translate3d(0, ${(y * 0.12).toFixed(1)}px, 0)`;
      });
    };
    window.addEventListener("scroll", onHeroScroll, { passive: true });
  }

  // Career card photos (icon on gradient shows until the photo exists)
  $$(".career__media img").forEach((img) => settle(img, () => {}, () => img.remove()));

  // Big-type band: duplicate content so the -50% loop is seamless
  const band = $(".band__track");
  if (band) band.innerHTML += band.innerHTML;

  // Gallery photos
  $$(".tile img").forEach((img) => {
    const tile = img.closest(".tile");
    settle(img, () => {}, () => { tile.classList.add("is-empty"); img.remove(); });
  });

  // Logos → text wordmark until the file exists
  const logoFallback = (img) => {
    settle(img, () => {}, () => {
      const span = document.createElement("span");
      span.className = "wordmark";
      span.textContent = img.dataset.name || img.alt;
      img.replaceWith(span);
    });
  };

  /* ---------- Marquees (JS-driven so hover can ease the speed) ---------- */
  $$(".marquee").forEach((mq) => {
    const track = $(".marquee__track", mq);
    const originals = [...track.children];
    originals.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      track.appendChild(c);
    });
    $$("img", track).forEach(logoFallback);

    if (reduce) {
      // show only the originals as a wrapped grid
      [...track.children].slice(originals.length).forEach((c) => c.remove());
      mq.classList.add("is-static");
      return;
    }

    const base = Number(mq.dataset.speed || 40); // px per second
    const dir = mq.hasAttribute("data-reverse") ? 1 : -1;
    let speed = base, target = base, x = 0, half = 0, last = 0, running = false;

    const measure = () => { half = track.scrollWidth / 2; };
    new ResizeObserver(measure).observe(track);
    measure();

    mq.addEventListener("mouseenter", () => (target = base * 0.18));
    mq.addEventListener("mouseleave", () => (target = base));

    const tick = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      speed += (target - speed) * 0.06;
      x += dir * speed * dt;
      if (half > 0) {
        if (x <= -half) x += half;
        if (x > 0) x -= half;
      }
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(tick);
    };
    if (dir > 0) x = -1; // start reverse marquee off zero so the wrap works
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
      else if (!e.isIntersecting) running = false;
    }).observe(mq);
  });

  // University logos
  $$(".logo-cell img").forEach(logoFallback);

  /* ---------- Header: solid on scroll, hide on scroll down ---------- */
  const nav = $("#nav");
  const wa = $(".wa");
  let lastY = window.scrollY;
  const onScrollNav = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-solid", y > 8);
    const menuOpen = document.body.classList.contains("menu-open");
    if (!menuOpen && y > 420 && y > lastY + 4) nav.classList.add("is-hidden");
    else if (y < lastY - 4 || y < 420) nav.classList.remove("is-hidden");
    wa.classList.toggle("is-visible", y > window.innerHeight * 0.6);
    lastY = y;
  };
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  /* ---------- Mobile menu ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) { nav.classList.remove("is-hidden"); nav.classList.add("is-solid"); }
    else onScrollNav();
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.matchMedia("(min-width: 961px)").addEventListener("change", (e) => e.matches && setMenu(false));

  /* ---------- Staggered reveals on scroll ---------- */
  const staggerGroups = new Map();
  $$("[data-reveal], .stat, .tile").forEach((el) => {
    const p = el.parentElement;
    if (!staggerGroups.has(p)) staggerGroups.set(p, []);
    staggerGroups.get(p).push(el);
  });
  staggerGroups.forEach((els) => {
    if (els.length < 2) return;
    const step = els[0].classList.contains("tile") ? 0.12 : 0.08;
    els.forEach((el, i) => el.style.setProperty("--d", `${(i * step).toFixed(2)}s`));
  });

  const countUp = (el) => {
    const end = Number(el.dataset.count);
    const fmt = (n) => (el.hasAttribute("data-format") ? n.toLocaleString("en-IN") : String(n));
    if (reduce) { el.textContent = fmt(end); return; }
    const dur = 1800, t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / dur);
      el.textContent = fmt(Math.round(end * easeOut(t)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Tiles are fully clipped before reveal (IO would never fire on them), so
  // observe the gallery container and reveal its tiles together, staggered.
  const revealTargets = $$("[data-reveal], .split, .stat, .gallery");
  if (reduce) {
    revealTargets.forEach((el) => el.classList.add("is-in"));
    $$(".tile").forEach((el) => el.classList.add("is-in"));
    $$("[data-count]").forEach(countUp);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        if (e.target.classList.contains("gallery")) $$(".tile", e.target).forEach((t) => t.classList.add("is-in"));
        $$("[data-count]", e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
  }

  /* ---------- Hero load sequence ---------- */
  const startHero = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    document.body.classList.add("is-loaded");
  }));
  if (reduce) document.body.classList.add("is-loaded");
  else Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(startHero);

  /* ---------- The Bridge: scroll-linked arc + crossing dot ---------- */
  const span = $("#span");
  const spanPath = $("#spanPath");
  const spanDot = $("#spanDot");
  if (span && spanPath) {
    const svg = $(".span__arc", span);
    const len = spanPath.getTotalLength();
    let target = 0, current = 0, ticking = false;

    const place = (p) => {
      spanPath.style.strokeDashoffset = String(1 - p);
      const pt = spanPath.getPointAtLength(p * len);
      spanDot.setAttribute("cx", pt.x.toFixed(2));
      spanDot.setAttribute("cy", pt.y.toFixed(2));
      if (p > 0.5) span.classList.add("is-crossed");
    };

    if (reduce) { place(1); }
    else {
      const read = () => {
        const r = svg.getBoundingClientRect();
        const vh = window.innerHeight;
        target = clamp((vh * 0.92 - r.top) / (vh * 0.6));
        if (!ticking) { ticking = true; requestAnimationFrame(loop); }
      };
      const loop = () => {
        current += (target - current) * 0.1;
        if (Math.abs(target - current) < 0.0008) current = target;
        place(current);
        if (current !== target) requestAnimationFrame(loop);
        else ticking = false;
      };
      window.addEventListener("scroll", read, { passive: true });
      window.addEventListener("resize", read);
      read();
    }
  }

  /* ---------- Gallery lightbox ---------- */
  const lb = $("#lightbox");
  const lbImg = $("img", lb);
  const lbCap = $("figcaption", lb);
  let items = [], idx = 0, lastFocus = null;

  const show = (i) => {
    idx = (i + items.length) % items.length;
    const { src, alt, caption } = items[idx];
    lbImg.src = src; lbImg.alt = alt; lbCap.textContent = caption;
  };
  const openLb = (i) => {
    items = $$(".tile:not(.is-empty)").map((t) => ({ src: $("img", t).currentSrc || $("img", t).src, alt: $("img", t).alt, caption: ($("figcaption", t) || {}).textContent || "" }));
    if (!items.length) return;
    lastFocus = document.activeElement;
    show(i);
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $(".lightbox__close", lb).focus();
  };
  const closeLb = () => {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastFocus && lastFocus.focus();
  };
  $$(".tile").forEach((tile) => {
    $(".tile__btn", tile).addEventListener("click", () => {
      if (tile.classList.contains("is-empty")) return;
      const real = $$(".tile:not(.is-empty)");
      openLb(real.indexOf(tile));
    });
  });
  $(".lightbox__close", lb).addEventListener("click", closeLb);
  $(".lightbox__prev", lb).addEventListener("click", () => show(idx - 1));
  $(".lightbox__next", lb).addEventListener("click", () => show(idx + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });

  /* ---------- Contact form ---------- */
  const form = $("#contactForm");
  const btn = $(".btn--submit", form);
  const status = $(".form__status", form);
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const setStatus = (msg, kind) => {
    status.textContent = msg;
    status.className = "form__status" + (kind ? ` is-${kind}` : "");
  };

  const validate = () => {
    let ok = true;
    $$(".fld", form).forEach((f) => {
      const input = $("input, textarea", f);
      let valid = input.checkValidity();
      if (input.type === "email" && input.value) valid = valid && emailRe.test(input.value.trim());
      f.classList.toggle("is-invalid", !valid);
      if (!valid) ok = false;
    });
    return ok;
  };
  $$(".fld input, .fld textarea", form).forEach((i) =>
    i.addEventListener("input", () => i.closest(".fld").classList.remove("is-invalid"))
  );

  /* "Know more" buttons → contact form, pre-filled with what they clicked */
  const msg = $("#f-msg", form);
  const interestField = $("#f-interest", form);
  $$("[data-interest]").forEach((el) => {
    el.addEventListener("click", () => {
      const interest = el.dataset.interest;
      const type = el.dataset.type;
      const radio = $$("input[name=type]", form).find((r) => r.value === type);
      if (radio) radio.checked = true;
      interestField.value = interest;
      if (!msg.value.trim() || msg.dataset.auto === "1") {
        msg.value = `I would like to know more about ${interest}.`;
        msg.dataset.auto = "1";
      }
      setTimeout(() => $("#f-name", form).focus({ preventScroll: true }), 900);
    });
  });
  msg.addEventListener("input", () => (msg.dataset.auto = "0"));

  // After a successful enquiry: show thank-you panel and start the brochure download
  const BROCHURE = "Yogya-Setu-Brochure.pdf";
  const showDone = (name) => {
    $(".form__done-name", form).textContent = name ? `, ${name.split(" ")[0]}` : "";
    form.classList.add("is-sent");
    const dl = document.createElement("a");
    dl.href = BROCHURE; dl.download = BROCHURE;
    document.body.appendChild(dl); dl.click(); dl.remove();
  };
  $(".form__again", form).addEventListener("click", () => {
    form.classList.remove("is-sent");
    form.reset(); msg.dataset.auto = "0"; interestField.value = "";
    btn.classList.remove("is-done"); setStatus("");
  });

  // Local preview only: without a form service connected, simulate success on localhost
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (btn.classList.contains("is-loading")) return;
    if (!validate()) {
      setStatus("Please fill in the highlighted fields.", "error");
      const first = $(".is-invalid input, .is-invalid textarea", form);
      first && first.focus();
      return;
    }
    const name = $("#f-name", form).value.trim();
    if (!FORM_ENDPOINT) {
      if (isLocal) {
        console.warn("[Yogya Setu] FORM_ENDPOINT not set: simulating a successful submit (localhost only).");
        btn.classList.add("is-loading");
        setTimeout(() => { btn.classList.remove("is-loading"); showDone(name); }, 900);
        return;
      }
      setStatus(`Online enquiries are being set up. Please email us at ${FALLBACK_EMAIL} for now.`, "error");
      return;
    }
    btn.classList.add("is-loading");
    setStatus("");
    try {
      const res = await fetch(FORM_ENDPOINT, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      btn.classList.remove("is-loading");
      showDone(name);
    } catch (err) {
      btn.classList.remove("is-loading");
      setStatus(`Something went wrong. Please try again or email ${FALLBACK_EMAIL}.`, "error");
    }
  });
})();
