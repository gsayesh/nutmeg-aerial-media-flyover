/* Nutmeg Aerial Media · one-page site behaviour. No libraries, no tracking. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Header: solid once the page scrolls */
  var header = $("#header");
  function onScroll() { header.classList.toggle("is-solid", window.scrollY > 40); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Menu (tablet and phone) */
  var toggle = $("#nav-toggle"), nav = $("#nav");
  function closeNav() { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Open menu"); }
  toggle.addEventListener("click", function () {
    var open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) header.classList.add("is-solid"); else onScroll();
  });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", closeNav); });

  /* Hero flyover video: loads after the page, so the poster paints first; skipped for reduced motion and data saver */
  var video = $("#hero-video");
  var saveData = navigator.connection && navigator.connection.saveData;
  function startVideo() {
    if (!video || reduce || saveData) return;
    var portrait = window.matchMedia("(orientation: portrait) and (max-width: 900px)").matches;
    var src = portrait ? video.getAttribute("data-src-portrait") : video.getAttribute("data-src");
    if (!video.canPlayType('video/mp4; codecs="avc1.640028"')) src = src.replace(/\.mp4$/, ".webm");
    video.src = src;
    video.muted = true;
    video.addEventListener("playing", function () { video.classList.add("is-on"); }, { once: true });
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay refused: the poster stays */ });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { var q = video.play(); if (q && q.catch) q.catch(function () {}); } else video.pause();
        });
      }).observe(video);
    }
  }
  if (document.readyState === "complete") setTimeout(startVideo, 150);
  else window.addEventListener("load", function () { setTimeout(startVideo, 150); });

  /* Reveal on scroll + current section in the nav */
  if ("IntersectionObserver" in window) {
    var reveal = $$(".sec-head, .svc, .about__media, .about__text, .quote__intro, .quote__card, .chapter__panel");
    reveal.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveal.forEach(function (el) { io.observe(el); });
    $$(".chapter").forEach(function (el) { io.observe(el); });

    var links = $$("a", nav);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("is-here", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach(function (s) { spy.observe(s); });
  } else {
    $$(".chapter").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Niche buttons preselect the form */
  var form = $("#quote-form");
  $$("[data-pick]").forEach(function (b) {
    b.addEventListener("click", function () {
      var r = $('input[name="type"][data-niche="' + b.getAttribute("data-pick") + '"]', form);
      if (r) { r.checked = true; $(".field--pick", form).classList.remove("is-bad"); }
    });
  });

  /* Gallery filter */
  var items = $$("#gallery .g");
  $$(".filter").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      $$(".filter").forEach(function (b) { var on = b === btn; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      items.forEach(function (li) { li.classList.toggle("is-hidden", f !== "all" && li.getAttribute("data-cat") !== f); });
    });
  });

  /* Lightbox */
  var lb = $("#lightbox"), lbCap = $("#lb-cap"), idx = 0, lastFocus = null;
  var lbImg = document.createElement("img");   // added on first open, so the page holds no empty image
  lbImg.alt = "";
  function visible() { return items.filter(function (li) { return !li.classList.contains("is-hidden"); }); }
  function show(i) {
    var v = visible(); if (!v.length) return;
    idx = (i + v.length) % v.length;
    var a = $("a", v[idx]), im = $("img", v[idx]);
    if (!lbImg.parentNode) $("#lb-fig").insertBefore(lbImg, lbCap);
    lbImg.src = a.getAttribute("href"); lbImg.alt = im.alt;
    lbCap.textContent = im.alt + "  ·  " + (idx + 1) + " / " + v.length;
  }
  function openLb(i) { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-close", lb).focus(); }
  function closeLb() { lb.hidden = true; if (lbImg.parentNode) lbImg.parentNode.removeChild(lbImg); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  items.forEach(function (li) {
    $("a", li).addEventListener("click", function (e) { e.preventDefault(); openLb(visible().indexOf(li)); });
  });
  $(".lb-close", lb).addEventListener("click", closeLb);
  $(".lb-prev", lb).addEventListener("click", function () { show(idx - 1); });
  $(".lb-next", lb).addEventListener("click", function () { show(idx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) { if (e.key === "Escape") closeNav(); return; }
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") show(idx - 1);
    else if (e.key === "ArrowRight") show(idx + 1);
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 45) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* Quote form: checks in the browser, then opens a pre-filled email to Gerry.
     On the WordPress site this becomes an Elementor Pro Form that emails him directly. */
  var thanks = $("#thanks");
  var TO = "gerry@nutmegaerialmedia.com";
  function setBad(el, bad) { var f = el.closest(".field"); if (f) f.classList.toggle("is-bad", bad); }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function check() {
    var ok = true, first = null;
    var name = form.elements.name, email = form.elements.email, type = $('input[name="type"]:checked', form);
    var badType = !type; $(".field--pick", form).classList.toggle("is-bad", badType);
    if (badType) { ok = false; first = first || $('input[name="type"]', form); }
    var badName = !name.value.trim(); setBad(name, badName); if (badName) { ok = false; first = first || name; }
    var badEmail = !emailOk(email.value.trim()); setBad(email, badEmail); if (badEmail) { ok = false; first = first || email; }
    if (first) first.focus();
    return ok;
  }
  ["name", "email"].forEach(function (n) {
    form.elements[n].addEventListener("input", function () {
      var el = form.elements[n];
      if (el.closest(".field").classList.contains("is-bad")) setBad(el, n === "email" ? !emailOk(el.value.trim()) : !el.value.trim());
    });
  });
  $$('input[name="type"]', form).forEach(function (r) { r.addEventListener("change", function () { $(".field--pick", form).classList.remove("is-bad"); }); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!check()) return;
    var v = function (n) { return form.elements[n].value.trim(); };
    var type = $('input[name="type"]:checked', form).value;
    var subject = "Quote request: " + type + (v("town") ? " in " + v("town") : "");
    var body = [
      "Hi Gerry,", "",
      "I'd like a quote for: " + type,
      "Town or location: " + (v("town") || "-"),
      "Preferred dates: " + (v("dates") || "-"), "",
      v("message") || "", "",
      v("name"), v("email")
    ].join("\n");
    var href = "mailto:" + TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    $("#thanks-mail").setAttribute("href", href);
    $("#thanks-name").textContent = ", " + v("name").split(/\s+/)[0];
    form.hidden = true; thanks.hidden = false; thanks.focus();
    window.location.href = href;
  });
  $("#thanks-reset").addEventListener("click", function () {
    form.reset(); thanks.hidden = true; form.hidden = false; form.elements.name.focus();
  });

  /* Phone: hide the sticky quote bar while the form is on screen */
  var mbar = $("#mbar"), quote = $("#quote");
  if (mbar && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { mbar.classList.toggle("is-away", e.isIntersecting); });
    }, { threshold: 0.15 }).observe(quote);
  }
})();
