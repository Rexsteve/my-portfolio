/* Stephen Ochieng — Portfolio
   Vanilla JavaScript, no dependencies. */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ── Loader ─────────────────────────────────────────────────────────────
     Progress follows a short minimum duration and never reaches 100% before
     the page has actually loaded. A timeout guarantees it cannot get stuck, and
     repeat views in the same session skip most of the wait. A CSS and inline
     failsafe in index.html covers the case where this file fails to load. */
  (function initLoader() {
    var loader = document.getElementById("loader");
    var bar = document.getElementById("loaderBar");
    var count = document.getElementById("loaderCount");

    function finish() {
      root.classList.remove("is-loading");
      if (loader) loader.hidden = true;
    }
    if (!loader || !bar || !count) { finish(); return; }

    var seen = false;
    try { seen = sessionStorage.getItem("loaderSeen") === "1"; sessionStorage.setItem("loaderSeen", "1"); } catch (e) {}
    var minDuration = reduceMotion.matches ? 400 : (seen ? 350 : 1000);
    var maxWait = 4000;
    var start = performance.now();
    var loaded = document.readyState === "complete";
    if (!loaded) window.addEventListener("load", function () { loaded = true; });

    function leave() {
      loader.classList.add("is-leaving");
      // Hero entrance starts as the loader fades out
      window.setTimeout(function () { root.classList.remove("is-loading"); }, reduceMotion.matches ? 0 : 550);
      window.setTimeout(function () { loader.hidden = true; }, reduceMotion.matches ? 350 : 1050);
    }

    function tick(now) {
      var elapsed = now - start;
      if (elapsed > maxWait) loaded = true;
      var progress = Math.min(elapsed / minDuration, loaded ? 1 : 0.9);
      bar.style.transform = "scaleX(" + progress + ")";
      count.textContent = Math.floor(progress * 100) + "%";
      if (progress < 1) requestAnimationFrame(tick);
      else leave();
    }
    requestAnimationFrame(tick);
  })();

  /* ── Custom cursor ──────────────────────────────────────────────────────
     Only on devices with a fine pointer and hover (mouse, trackpad). Touch
     devices keep their normal behaviour. Reduced motion removes the trailing
     lag but keeps the cursor. */
  (function initCursor() {
    var dot = document.getElementById("cursor");
    var ring = document.getElementById("cursorRing");
    if (!dot || !ring) return;

    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    var interactive = "a, button, [data-cursor]";
    var mx = 0, my = 0, rx = 0, ry = 0, frame = 0, seen = false;

    function place(el, x, y) {
      el.style.transform = "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    }
    function show() { dot.classList.add("is-visible"); ring.classList.add("is-visible"); }
    function hide() { dot.classList.remove("is-visible"); ring.classList.remove("is-visible"); }

    function loop() {
      var k = reduceMotion.matches ? 1 : 0.16;
      rx += (mx - rx) * k;
      ry += (my - ry) * k;
      place(ring, rx, ry);
      frame = (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) ? requestAnimationFrame(loop) : 0;
    }

    function onMove(e) {
      if (e.pointerType === "touch") return;
      mx = e.clientX; my = e.clientY;
      if (!seen) { rx = mx; ry = my; seen = true; show(); }
      place(dot, mx, my);
      if (!frame) frame = requestAnimationFrame(loop);
    }
    function onOver(e) {
      var hit = e.target.closest && e.target.closest(interactive);
      ring.classList.toggle("is-hover", !!hit);
      dot.classList.toggle("is-hover", !!hit);
    }
    function onLeave() { hide(); seen = false; }

    function enable() {
      root.classList.add("has-cursor");
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerover", onOver);
      document.documentElement.addEventListener("mouseleave", onLeave);
    }
    function disable() {
      root.classList.remove("has-cursor");
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      hide(); seen = false;
    }
    function sync() { finePointer.matches ? enable() : disable(); }

    sync();
    if (finePointer.addEventListener) finePointer.addEventListener("change", sync);
  })();

  /* ── Navigation ───────────────────────────────────────────────────────── */
  (function initNav() {
    var nav = document.getElementById("siteNav");
    var toggle = document.getElementById("navToggle");
    var menu = document.getElementById("mobileMenu");

    // Border appears once the page scrolls
    function onScroll() { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Mobile menu
    if (toggle && menu) {
      var links = menu.querySelectorAll("a");

      var setOpen = function (open, returnFocus) {
        menu.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        root.style.overflow = open ? "hidden" : "";
        if (open && links[0]) links[0].focus();
        if (!open && returnFocus) toggle.focus();
      };

      toggle.addEventListener("click", function () { setOpen(menu.hidden, false); });
      links.forEach(function (a) { a.addEventListener("click", function () { setOpen(false, false); }); });

      document.addEventListener("keydown", function (e) {
        if (menu.hidden) return;
        if (e.key === "Escape") { setOpen(false, true); return; }
        if (e.key !== "Tab") return;
        // Keep keyboard focus inside the open menu
        var focusable = [toggle].concat(Array.prototype.slice.call(links));
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });

      window.matchMedia("(min-width: 901px)").addEventListener("change", function (e) {
        if (e.matches && !menu.hidden) setOpen(false, false);
      });
    }

    // Highlight the section in view
    var sections = ["home", "projects", "skills", "experience", "contact"]
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    var navLinks = document.querySelectorAll(".nav-links a, .mobile-menu li a");

    function setActive(id) {
      navLinks.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { if (entry.isIntersecting) setActive(entry.target.id); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach(function (s) { io.observe(s); });
    }
  })();

  /* ── Certifications ─────────────────────────────────────────────────────
     Add entries below and the Certifications block appears in Skills.
     While the list is empty, nothing is shown on the page.
     Example entry:
       { name: "Certificate name", issuer: "Issuing organisation", url: "https://…" }
     Leave out `url` if there is no public certificate link. */
  var CERTIFICATIONS = [];

  (function initCertifications() {
    var wrap = document.getElementById("certs");
    var list = document.getElementById("certList");
    if (!wrap || !list || !CERTIFICATIONS.length) return;

    CERTIFICATIONS.forEach(function (c) {
      var li = document.createElement("li");
      var info = document.createElement("span");
      var name = document.createElement("span");
      var issuer = document.createElement("span");
      name.className = "cert-name"; name.textContent = c.name;
      issuer.className = "cert-issuer"; issuer.textContent = c.issuer ? " · " + c.issuer : "";
      info.appendChild(name); info.appendChild(issuer);
      li.appendChild(info);
      if (c.url) {
        var a = document.createElement("a");
        a.className = "text-link";
        a.href = c.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.textContent = "View Certificate";
        a.setAttribute("aria-label", "View certificate: " + c.name + " (opens in new tab)");
        li.appendChild(a);
      }
      list.appendChild(li);
    });
    wrap.hidden = false;
  })();

  /* ── Image fallbacks ────────────────────────────────────────────────────
     If a screenshot or the portrait fails to load, show a clean placeholder
     instead of a broken-image icon. */
  (function initImageFallbacks() {
    document.querySelectorAll(".project-media img, .hero-portrait img").forEach(function (img) {
      var holder = img.closest(".project-media, .hero-portrait");
      if (!holder) return;
      function fail() { holder.classList.add("is-missing"); }
      img.addEventListener("error", fail);
      if (img.loading !== "lazy" && img.complete && img.naturalWidth === 0) fail();
    });
  })();
})();
