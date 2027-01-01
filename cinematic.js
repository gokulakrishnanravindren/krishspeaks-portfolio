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
  var CODES = { FIRST30: 30, LEAD35: 35, TEMPLE15: 15, JAVA15: 15, TAMIL15: 15, SACRED15: 15, READ10: 10, WEEKEND20: 20 };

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
      { ta: "முதல் கொள்வனவு", en: "First purchase? 30% off with FIRST30", href: "/books.html" },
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
      '<a class="ks-download" href="/assets/Krishspeaks.mp3" download="Krishspeaks.mp3" aria-label="Download Krishspeaks music">⬇ Music</a>' +
      '<button type="button" class="ks-sound" aria-pressed="true" aria-label="Mute temple music">🔊 Mute</button>' +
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


    // Krishspeaks theme music (assets/Krishspeaks.mp3), downloadable.
    // Autoplay attempted on entry; first interaction starts it where blocked.
    // Mute is remembered and disables autoplay until unmuted.
    var soundBtn = bar.querySelector(".ks-sound");
    var musicMuted = false;
    try { musicMuted = localStorage.getItem("ks-music-muted") === "1"; } catch (e) {}
    var track = new Audio("/assets/Krishspeaks.mp3");
    track.loop = true; track.preload = "auto"; track.volume = 0.65;
    function setSoundBtn() {
      soundBtn.textContent = musicMuted ? "🔇 Play" : "🔊 Mute";
      soundBtn.setAttribute("aria-pressed", musicMuted ? "false" : "true");
      soundBtn.setAttribute("aria-label", musicMuted ? "Play Krishspeaks music" : "Mute Krishspeaks music");
    }
    function startAudio() {
      if (musicMuted) return;
      var p = track.play();
      if (p && p.catch) p.catch(function () {});
    }
    function stopAudio() { track.pause(); }
    soundBtn.addEventListener("click", function () {
      musicMuted = !musicMuted;
      try {
        if (musicMuted) localStorage.setItem("ks-music-muted", "1");
        else localStorage.removeItem("ks-music-muted");
      } catch (e) {}
      if (musicMuted) stopAudio(); else startAudio();
      setSoundBtn();
    });
    setSoundBtn();
    if (!musicMuted) {
      startAudio();
      var armEvents = ["pointerdown", "touchstart", "keydown", "wheel"];
      var onFirst = function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest(".ks-sound, .ks-close, .ks-download")) return;
        if (musicMuted) { disarm(); return; }
        startAudio();
        if (!track.paused) disarm();
      };
      var disarm = function () {
        armEvents.forEach(function (ev) { document.removeEventListener(ev, onFirst, true); });
      };
      armEvents.forEach(function (ev) {
        document.addEventListener(ev, onFirst, { capture: true, passive: true });
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) track.pause();
      else if (!musicMuted && track.currentTime > 0) startAudio();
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

  // Promo-code estimated price in every order/bundle form.
  // Prefill: ?promo=<known code> wins; any utm_* parameter (social/bio
  // traffic) prefills FIRST30. The FIRST30 effective price is shown by
  // default so first-time buyers see what they would actually pay.
  // Estimates only — eligibility and final price are confirmed server-side.
  var prefillCode = "";
  try {
    var params = new URLSearchParams(window.location.search);
    var promoParam = (params.get("promo") || "").trim().toUpperCase();
    if (CODES[promoParam]) {
      prefillCode = promoParam;
    } else {
      params.forEach(function (value, key) {
        if (key.toLowerCase().indexOf("utm_") === 0) prefillCode = "FIRST30";
      });
    }
  } catch (e) { /* no prefill */ }
  document.querySelectorAll("form[data-price]").forEach(function (form) {
    var input = form.querySelector('input[name="promo_code"]');
    var out = form.querySelector(".promo-estimate");
    if (!input || !out) return;
    var base = parseFloat(String(form.dataset.price).replace(/[^0-9.]/g, ""));
    if (prefillCode && !input.value) input.value = prefillCode;
    function updateEstimate() {
      var code = input.value.trim().toUpperCase();
      if (!code) {
        if (base > 0) {
          out.textContent = "First purchase? Enter FIRST30 for 30% off — estimated ₹" +
            Math.round(base * 70 / 100) + " instead of ₹" + Math.round(base) +
            ". Final price confirmed securely at payment.";
        } else { out.textContent = ""; }
        return;
      }
      if (CODES[code] && base > 0) {
        var est = Math.round(base * (100 - CODES[code]) / 100);
        out.textContent = code + " applied: estimated ₹" + est + " (was ₹" + Math.round(base) +
          "). Final price confirmed securely at payment.";
      } else {
        out.textContent = "Code not recognised here — it will still be checked securely at payment.";
      }
    }
    input.addEventListener("input", updateEstimate);
    updateEstimate();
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

// Full-size entry offer: once per session, clear close, lead capture.
(function(){
"use strict";
if(/payment-success/.test(location.pathname))return;
try{if(sessionStorage.getItem("ks-entry-seen")==="1")return;}catch(e){}
var style=document.createElement("style");
style.textContent=".ks-entry{position:fixed;inset:0;z-index:2147483000;background:rgba(10,5,2,.92);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}.ks-entry-card{position:relative;width:min(560px,100%);max-height:94dvh;overflow:auto;background:linear-gradient(160deg,#2a0f0f,#17130f 60%);color:#fff7e6;border:2px solid #c59b4a;border-radius:20px;padding:34px 26px;text-align:center;box-shadow:0 24px 80px rgba(0,0,0,.6);font-family:system-ui,-apple-system,Segoe UI,sans-serif;box-sizing:border-box}.ks-entry h2{font-size:clamp(30px,7vw,46px);line-height:1.08;margin:8px 0}.ks-entry .code{font-size:clamp(34px,9vw,54px);font-weight:900;letter-spacing:2px;color:#f6cf78;margin:14px 0}.ks-entry input[type=text],.ks-entry input[type=email],.ks-entry input[type=tel]{width:100%;box-sizing:border-box;padding:15px;font-size:17px;border-radius:10px;border:1px solid #c59b4a;margin:7px 0;background:#fff;color:#17130f}.ks-entry .consent{display:flex;gap:9px;text-align:left;font-size:14px;line-height:1.45;margin:12px 2px}.ks-entry .consent a{color:#f6cf78}.ks-entry button{cursor:pointer;font:inherit}.ks-entry .claim{width:100%;padding:16px;border:0;border-radius:12px;background:#f6cf78;color:#17130f;font-weight:900;font-size:18px}.ks-entry .skip{margin-top:12px;background:transparent;border:0;color:#fff7e6;text-decoration:underline;padding:10px}.ks-entry .x{position:absolute;top:10px;right:12px;width:44px;height:44px;border-radius:50%;border:1px solid #c59b4a;background:#17130f;color:#fff;font-size:28px;line-height:1}.ks-entry .small{font-size:14px;opacity:.88;line-height:1.5}";
document.head.appendChild(style);
var overlay=document.createElement("div");
overlay.className="ks-entry";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","ks-entry-title");
overlay.innerHTML='<div class="ks-entry-card"><button type="button" class="x" aria-label="Close offer and enter site">&times;</button><div>KRISH SPEAKS &bull; \u0b9a\u0bbf\u0ba4\u0bae\u0bcd\u0baa\u0bb0 \u0bb0\u0b95\u0b9a\u0bbf\u0baf\u0bae\u0bcd</div><h2 id="ks-entry-title">Get 30% + additional 5% off</h2><div class="code">LEAD35</div><p class="small"><strong>Enter your name and your details below &mdash; mandatory to avail the additional 5%.</strong> Name + phone or email are mandatory for the additional 5%; that makes <strong>35% total</strong> with code <strong>LEAD35</strong>. Two Sacred Worlds bundle \u20b9599 &rarr; <strong>\u20b9389</strong> with LEAD35. Final price confirmed at checkout.</p><form novalidate><input type="text" name="name" autocomplete="name" placeholder="Your name (mandatory)" required><input type="tel" name="phone" autocomplete="tel" inputmode="tel" placeholder="Phone / WhatsApp number (details mandatory)"><input type="email" name="email" autocomplete="email" placeholder="Email address (details mandatory)"><p class="small"><strong>Name and details are mandatory to avail the additional 5% (35% total, LEAD35, bundle \u20b9389).</strong> Phone or email: enter at least one.</p><label class="consent"><input type="checkbox" name="consent" required><span>I agree Krish Speaks may contact me about this offer and books. See <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</span></label><button class="claim" type="submit">Claim additional 5% &mdash; LEAD35 &amp; enter</button></form><p class="small ks-entry-result" role="status"></p><button type="button" class="skip">No thanks, close and enter site</button></div>';
document.body.appendChild(overlay);
var prevOverflow=document.documentElement.style.overflow;
document.documentElement.style.overflow="hidden";
function close(){try{sessionStorage.setItem("ks-entry-seen","1");}catch(e){}overlay.remove();document.documentElement.style.overflow=prevOverflow;document.removeEventListener("keydown",onKey);}
function onKey(e){if(e.key==="Escape")close();}
document.addEventListener("keydown",onKey);
overlay.querySelector(".x").addEventListener("click",close);
overlay.querySelector(".skip").addEventListener("click",close);
var form=overlay.querySelector("form");
form.addEventListener("submit",function(e){
 e.preventDefault();
 var name=form.name.value.trim(),phone=form.phone.value.trim(),email=form.email.value.trim();
 var result=overlay.querySelector(".ks-entry-result");
 if(name.length<2){result.textContent="Please enter your name \u2014 it is mandatory for the extra 5%.";form.name.focus();return;} if(phone.replace(/\D/g,"").length<10 && email.indexOf("@")<1){result.textContent="Please enter a valid phone number or email \u2014 mandatory for the extra 5%.";(phone?form.phone:form.email).focus();return;}
 try{fetch("https://formsubmit.co/ajax/krishnanravindren9@gmail.com",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({name:name,phone:phone,email:email,interest:"Entry popup LEAD35 extra 5%",consent:"Yes - contact about offer/books",page:location.href,_subject:"New Krish Speaks entry-popup lead",_template:"table"})}).catch(function(){});}catch(err){}
 document.querySelectorAll('input[name="promo_code"]').forEach(function(i){i.value="LEAD35";i.dispatchEvent(new Event("input",{bubbles:true}));});
 result.innerHTML='Extra 5% unlocked. Your code is <strong>LEAD35</strong> (35% total). <a style="color:#f6cf78" href="/books.html?promo=LEAD35#bundles">See books with 35% off</a>';
 form.querySelector(".claim").textContent="Continue to site";
 form.onsubmit=function(ev){ev.preventDefault();close();};
});
setTimeout(function(){var p=overlay.querySelector('input[name="name"]');if(p&&window.matchMedia("(pointer:fine)").matches)p.focus();},50);
})();
