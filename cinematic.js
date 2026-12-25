// Krish Speaks redesign prototype — progressive enhancement only.
// Everything works with JS disabled; this adds scroll reveals, a gentle
// hero parallax and book-card tilt. All motion respects prefers-reduced-motion.
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal
  var revealEls = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  if (reduced) return;

  // Hero parallax (transform only, rAF-throttled)
  var heroImg = document.querySelector("[data-parallax]");
  if (heroImg) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, window.innerHeight);
        heroImg.style.transform = "scale(1.06) translateY(" + y * 0.14 + "px)";
        ticking = false;
      });
    }, { passive: true });
  }

  // Book-card tilt toward cursor (fine pointers only)
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          "rotateY(" + x * 7 + "deg) rotateX(" + y * -7 + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }
})();

// Site-wide behaviours carried over from the previous premium.js,
// plus auto-reveal/tilt for legacy template blocks.
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
  }

  // Books rail arrows (books.html)
  document.querySelectorAll("[data-slide]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var rail = document.getElementById("editionRail");
      if (rail) rail.scrollBy({ left: rail.clientWidth * 0.9 * Number(btn.dataset.slide), behavior: reduced ? "auto" : "smooth" });
    });
  });

  // Auto-reveal legacy blocks that have no .reveal class yet
  var blocks = document.querySelectorAll(
    ".cinematic-main > section, .card, .pillar, .step, .faq-grid article, .book-card, .feature-card, .crosslinks a"
  );
  if (reduced || !("IntersectionObserver" in window)) {
    blocks.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    blocks.forEach(function (el) {
      if (!el.classList.contains("reveal")) el.classList.add("reveal");
      io.observe(el);
    });
  }

  // Tilt for book/feature cards without explicit data-tilt
  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".book-card:not([data-tilt]), .feature-card:not([data-tilt])").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "rotateY(" + x * 6 + "deg) rotateX(" + y * -6 + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }
})();

// Promotions layer: weekday rotating offers (Asia/Kolkata), promo-code
// price estimate, and first-purchase capture. Estimates only — the final
// price is always confirmed server-side before payment.
(function () {
  "use strict";
  var OFFERS = {
    Mon: "Temple Monday — 15% off சிதம்பர ரகசியம் with TEMPLE15",
    Tue: "Java Tuesday — 15% off Prambanan with JAVA15",
    Wed: "Midweek Reads — 10% off any ebook with READ10",
    Thu: "Tamil Thursday — 15% off Tamil titles with TAMIL15",
    Fri: "Bundle Friday — Two Sacred Worlds bundle ₹599 (save ₹99)",
    Sat: "Weekend Reading — 20% off orders with WEEKEND20",
    Sun: "Sacred Sunday — 15% off temple books with SACRED15"
  };
  var CODES = { FIRST30: 30, TEMPLE15: 15, JAVA15: 15, TAMIL15: 15, SACRED15: 15, READ10: 10, WEEKEND20: 20 };

  var day = "Mon";
  try {
    day = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Kolkata" }).format(new Date());
  } catch (e) { /* fall back to Monday offer */ }

  // Bold animated top banner: traditional Tamil war + temple spirit.
  // Rotating offers, session dismiss, synthesized parai beat that plays on
  // entry (first-interaction fallback where browsers block autoplay) with a
  // persistent mute choice.
  var dismissed = false;
  try { dismissed = sessionStorage.getItem("ks-banner-dismissed") === "1"; } catch (e) {}
  if (!dismissed) {
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var SLIDES = [
      { ta: "இன்றைய சலுகை", en: OFFERS[day] || OFFERS.Mon, href: "/books.html" },
      { ta: "முதல் வாங்குதல்", en: "First purchase? 30% off with FIRST30", href: "/books.html" },
      { ta: "இரு புனித உலகங்கள்", en: "Two Sacred Worlds bundle ₹599 — save ₹99", href: "/books.html#bundles" },
      { ta: "தமிழ் தொகுப்பு", en: "Tamil Collection ₹749 — save ₹248", href: "/books.html#bundles" },
      { ta: "கோயில் & பிரபஞ்சம்", en: "Temple & Cosmos ₹899 — save ₹298", href: "/books.html#bundles" },
      { ta: "தமிழ் புனைவு இரட்டை", en: "Tamil Fiction Duo ₹449 — save ₹149", href: "/books.html#bundles" },
      { ta: "முழு நூலகம்", en: "Complete Krish Speaks Library ₹1,299 — save ₹496", href: "/books.html#bundles" },
      { ta: "உடனடி விநியோகம்", en: "Paid? Your ebook is delivered automatically by email", href: "/books.html" }
    ];
    var gopuram = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 1l3 6h-6zM18 9h12l2 6H16zM14 17h20l2 7H12zM10 26h28l2 8H8zM20 34v-6a4 4 0 0 1 8 0v6z" fill="currentColor"/></svg>';
    var drum = '<svg viewBox="0 0 48 40" aria-hidden="true"><ellipse cx="24" cy="20" rx="17" ry="15" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="24" cy="20" rx="10" ry="8" fill="currentColor" opacity=".55"/><path d="M8 8l10 8M40 6L29 16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
    var trident = '<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M16 38V14M6 4v8a10 10 0 0 0 20 0V4M6 4l-2-3M26 4l2-3M16 14V3M16 3l-3-3h6z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
    var bar = document.createElement("div");
    bar.className = "promo-bar ks-banner";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Current offers");
    bar.innerHTML =
      '<span class="ks-rays" aria-hidden="true"></span>' +
      '<span class="ks-motif ks-motif-l">' + gopuram + '</span>' +
      '<a class="ks-slide" href="/books.html"><span class="ks-ta"></span><span class="ks-en"></span></a>' +
      '<span class="ks-motif ks-motif-r">' + drum + trident + '</span>' +
      '<span class="ks-dots" aria-hidden="true"></span>' +
      '<button type="button" class="ks-sound" aria-pressed="true" aria-label="Mute parai music">🔊 Mute</button>' +
      '<button type="button" class="ks-close" aria-label="Dismiss offers banner">×</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.classList.add("ks-banner-on");
    var slideEl = bar.querySelector(".ks-slide");
    var taEl = bar.querySelector(".ks-ta");
    var enEl = bar.querySelector(".ks-en");
    var dotsEl = bar.querySelector(".ks-dots");
    var idx = 0, timer = null, paused = false;
    SLIDES.forEach(function (_, i) {
      var d = document.createElement("i");
      if (i === 0) d.className = "on";
      dotsEl.appendChild(d);
    });
    function show(i) {
      idx = (i + SLIDES.length) % SLIDES.length;
      taEl.textContent = SLIDES[idx].ta;
      enEl.textContent = SLIDES[idx].en;
      slideEl.href = SLIDES[idx].href;
      dotsEl.querySelectorAll("i").forEach(function (d, j) { d.classList.toggle("on", j === idx); });
    }
    function advance() {
      if (paused || document.hidden) return;
      bar.classList.add("ks-out");
      setTimeout(function () { show(idx + 1); bar.classList.remove("ks-out"); }, reducedMotion ? 0 : 320);
    }
    show(0);
    if (!reducedMotion) timer = setInterval(advance, 4000);
    ["mouseenter", "focusin", "touchstart"].forEach(function (ev) {
      bar.addEventListener(ev, function () { paused = true; }, { passive: true });
    });
    ["mouseleave", "focusout"].forEach(function (ev) {
      bar.addEventListener(ev, function () { paused = false; });
    });
    function setBannerHeight() {
      document.documentElement.style.setProperty("--ks-banner-h", bar.offsetHeight + "px");
    }
    setBannerHeight();
    window.addEventListener("resize", setBannerHeight);
    if (window.ResizeObserver) new ResizeObserver(setBannerHeight).observe(bar);

    // Ambient parai beat: original WebAudio synthesis, no audio files.
    // Plays on entry: autoplay is attempted on load; where the browser
    // blocks it, the visitor's first interaction anywhere starts it.
    // Muting is remembered (localStorage) and disables autoplay for good
    // until the visitor unmutes.
    var audio = null;
    var soundBtn = bar.querySelector(".ks-sound");
    var musicMuted = false;
    try { musicMuted = localStorage.getItem("ks-music-muted") === "1"; } catch (e) {}
    function setSoundBtn() {
      soundBtn.textContent = musicMuted ? "🔇 Play" : "🔊 Mute";
      soundBtn.setAttribute("aria-pressed", musicMuted ? "false" : "true");
      soundBtn.setAttribute("aria-label", musicMuted ? "Play parai music" : "Mute parai music");
      bar.classList.toggle("ks-playing", !!audio && !musicMuted);
    }
    function stopAudio() {
      if (!audio) { setSoundBtn(); return; }
      var a = audio; audio = null;
      clearInterval(a.scheduler);
      try {
        var t = a.ctx.currentTime;
        a.master.gain.cancelScheduledValues(t);
        a.master.gain.setValueAtTime(a.master.gain.value, t);
        a.master.gain.linearRampToValueAtTime(0, t + 0.3);
        setTimeout(function () { try { a.ctx.close(); } catch (e) {} }, 350);
      } catch (e) { try { a.ctx.close(); } catch (e2) {} }
      setSoundBtn();
    }
    function startAudio() {
      if (musicMuted) { setSoundBtn(); return; }
      if (audio) {
        if (audio.ctx.state === "suspended") audio.ctx.resume();
        setSoundBtn();
        return;
      }
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { soundBtn.textContent = "No audio"; return; }
      var ctx = new Ctx();
      // Gentle fade-in from silence over ~2s so entry is never a shock.
      var master = ctx.createGain();
      master.gain.setValueAtTime(0, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 2);
      master.connect(ctx.destination);
      // Drone (tanpura-like Sa-Pa)
      [110, 165, 220].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
        o.type = "sawtooth"; o.frequency.value = f;
        flt.type = "lowpass"; flt.frequency.value = 520;
        g.gain.value = i === 0 ? 0.05 : 0.022;
        o.connect(flt); flt.connect(g); g.connect(master); o.start();
      });
      var noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var n = 0; n < data.length; n++) data[n] = (Math.random() * 2 - 1) * (1 - n / data.length);
      function drumHit(t, accent) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(accent ? 196 : 164, t);
        o.frequency.exponentialRampToValueAtTime(72, t + 0.16);
        g.gain.setValueAtTime(accent ? 0.9 : 0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.24);
        var src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
        src.buffer = noiseBuf; bp.type = "bandpass"; bp.frequency.value = accent ? 2400 : 1800; bp.Q.value = 0.8;
        ng.gain.setValueAtTime(accent ? 0.28 : 0.14, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        src.connect(bp); bp.connect(ng); ng.connect(master); src.start(t);
      }
      function pluck(t, f) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.95);
      }
      // 16-step parai groove at 132 BPM; 1 = accent, 2 = soft, 0 = rest
      var pattern = [1,0,2,0, 1,0,2,2, 1,0,2,0, 1,2,1,0];
      var notes = [220, 261.63, 293.66, 329.63, 392];
      var step = 0, nextT = ctx.currentTime + 0.06, stepDur = 60 / 132 / 2;
      var scheduler = setInterval(function () {
        while (nextT < ctx.currentTime + 0.18) {
          var v = pattern[step % 16];
          if (v) drumHit(nextT, v === 1);
          if (step % 16 === 0) pluck(nextT, notes[(step / 16) % notes.length]);
          if (step % 16 === 10) pluck(nextT, notes[((step / 16) + 2) % notes.length]);
          step++; nextT += stepDur;
        }
      }, 60);
      audio = { ctx: ctx, master: master, scheduler: scheduler };
      if (ctx.state === "suspended") ctx.resume();
      setSoundBtn();
    }
    soundBtn.addEventListener("click", function () {
      musicMuted = !musicMuted;
      try {
        if (musicMuted) localStorage.setItem("ks-music-muted", "1");
        else localStorage.removeItem("ks-music-muted");
      } catch (e) {}
      if (musicMuted) stopAudio(); else startAudio();
      setSoundBtn();
    });
    // Autoplay on entry, with first-interaction fallback: browsers block
    // audio before a user gesture, so if the context is still suspended,
    // the first click/tap/key/scroll-touch anywhere starts the beat once.
    setSoundBtn();
    if (!musicMuted) {
      startAudio();
      var armEvents = ["pointerdown", "touchstart", "keydown", "wheel"];
      var onFirstInteraction = function (ev) {
        if (ev.target && ev.target.closest &&
            ev.target.closest(".ks-sound, .ks-close")) return;
        if (musicMuted) { disarm(); return; }
        startAudio();
        if (audio && audio.ctx.state === "running") disarm();
      };
      var disarm = function () {
        armEvents.forEach(function (ev) {
          document.removeEventListener(ev, onFirstInteraction, true);
        });
      };
      if (!audio || audio.ctx.state !== "running") {
        armEvents.forEach(function (ev) {
          document.addEventListener(ev, onFirstInteraction, { capture: true, passive: true });
        });
      }
    }
    document.addEventListener("visibilitychange", function () {
      if (!audio) return;
      if (document.hidden) audio.ctx.suspend();
      else if (!musicMuted) audio.ctx.resume();
    });
    bar.querySelector(".ks-close").addEventListener("click", function () {
      stopAudio();
      if (timer) clearInterval(timer);
      try { sessionStorage.setItem("ks-banner-dismissed", "1"); } catch (e) {}
      bar.remove();
      document.body.classList.remove("ks-banner-on");
      document.documentElement.style.setProperty("--ks-banner-h", "0px");
    });
  }

  // Promo-code estimated price in every order/bundle form
  document.querySelectorAll("form[data-price]").forEach(function (form) {
    var input = form.querySelector('input[name="promo_code"]');
    var out = form.querySelector(".promo-estimate");
    if (!input || !out) return;
    var base = parseFloat(String(form.dataset.price).replace(/[^0-9.]/g, ""));
    input.addEventListener("input", function () {
      var code = input.value.trim().toUpperCase();
      if (!code) { out.textContent = ""; return; }
      if (CODES[code] && base > 0) {
        var est = Math.round(base * (100 - CODES[code]) / 100);
        out.textContent = code + " applied: estimated ₹" + est + " (was ₹" + Math.round(base) +
          "). Final price confirmed securely at payment.";
      } else {
        out.textContent = "Code not recognised here — it will still be checked securely at payment.";
      }
    });
  });

  // First-purchase capture: reveal FIRST30, best-effort lead record, non-blocking
  document.querySelectorAll(".first30-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = form.querySelector('input[name="email"]');
      var result = form.querySelector(".first30-result");
      if (!email || !email.value || email.value.indexOf("@") < 1) {
        if (email) email.focus();
        return;
      }
      if (result) result.hidden = false;
      try {
        fetch("https://formsubmit.co/ajax/krishnanravindren9@gmail.com", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            email: email.value,
            interest: "First-purchase 30% code FIRST30",
            page: location.href,
            _subject: "New Krish Speaks first-purchase lead — " + email.value,
            _template: "table"
          })
        }).catch(function () { /* code already revealed; never block */ });
      } catch (e) { /* ignore */ }
    });
  });
})();

// Extreme-rich polish: magnetic CTAs, tilt for catalogue/bundle cards,
// hero pointer parallax. Fine pointers only; reduced-motion respected.
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(pointer: fine)").matches) return;
  document.querySelectorAll(".btn-gold, .buy, .subscribe-button").forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = "translate(" + x * 6 + "px," + (y * 5 - 2) + "px)";
    });
    el.addEventListener("pointerleave", function () { el.style.transform = ""; });
  });
  document.querySelectorAll(".book, .bundle-card, .inside-card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(1100px) rotateY(" + x * 4 + "deg) rotateX(" + y * -4 + "deg) translateY(-3px)";
    });
    card.addEventListener("pointerleave", function () { card.style.transform = ""; });
  });
  var hero = document.querySelector(".hero-home");
  var books = hero && hero.querySelector(".hero-books");
  if (hero && books) {
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      books.style.transform = "translate(" + x * -14 + "px," + y * -10 + "px)";
    });
    hero.addEventListener("pointerleave", function () { books.style.transform = ""; });
  }
})();
