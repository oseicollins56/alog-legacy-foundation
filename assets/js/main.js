// ALOG Legacy Foundation - site behaviour (shared by every page)
(function () {
  "use strict";

  // Main WhatsApp number (international format, no + or spaces)
  var WHATSAPP_NUMBER = "233558472722";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var params = new URLSearchParams(window.location.search);

  function openWhatsApp(text) {
    var url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
    window.open(url, "_blank", "noopener");
  }
  function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }

  var header = document.querySelector(".site-header");

  // ---------- Mobile navigation ----------
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setNav = function (open) {
      if (open) nav.style.setProperty("--nav-top", Math.max(0, header.getBoundingClientRect().bottom) + "px");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", function () { setNav(!nav.classList.contains("is-open")); });
    window.addEventListener("resize", function () { if (window.innerWidth > 900 && nav.classList.contains("is-open")) setNav(false); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); }
    });
  }

  // ---------- Header shadow ----------
  function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Hero slider (home page) ----------
  var hero = document.querySelector(".hero");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".slide"));
    var dots = Array.prototype.slice.call(hero.querySelectorAll(".hero__dots button"));
    var current = 0, timer = null;
    var show = function (i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var active = n === current;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-hidden", String(!active));
        each("a", function (a) { a.tabIndex = active ? 0 : -1; }, s);
      });
      dots.forEach(function (d, n) { d.setAttribute("aria-selected", String(n === current)); });
    };
    var start = function () { if (!reduceMotion && !timer) timer = setInterval(function () { show(current + 1); }, 6500); };
    var stop = function () { clearInterval(timer); timer = null; };

    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); stop(); start(); }); });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", start);

    // Finger swipe on phones (auto-advance carries on afterwards)
    var touchX = null, touchY = null;
    var slideBox = hero.querySelector(".hero__slides");
    slideBox.addEventListener("touchstart", function (e) {
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; stop();
    }, { passive: true });
    slideBox.addEventListener("touchend", function (e) {
      if (touchX !== null) {
        var dx = e.changedTouches[0].clientX - touchX;
        var dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
      }
      touchX = null; start();
    }, { passive: true });

    // Pause while the tab is hidden, so phones don't burn battery
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    show(0);
    start();
  }

  // ---------- Swipeable card rows (phones and tablets) ----------
  each("[data-swipe]", function (row) {
    var items = Array.prototype.slice.call(row.children);
    if (items.length < 2) return;
    var dotsBox = document.createElement("div");
    dotsBox.className = "swipe-dots";
    var dotBtns = items.map(function (item, n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show item " + (n + 1) + " of " + items.length);
      b.addEventListener("click", function () {
        row.scrollTo({ left: item.offsetLeft - row.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
      });
      dotsBox.appendChild(b);
      return b;
    });
    row.insertAdjacentElement("afterend", dotsBox);
    function mark() {
      var mid = row.scrollLeft + row.clientWidth / 2, best = 0, bestD = Infinity;
      items.forEach(function (item, n) {
        var c = item.offsetLeft - row.offsetLeft + item.offsetWidth / 2;
        var d = Math.abs(c - mid); if (d < bestD) { bestD = d; best = n; }
      });
      if (row.scrollLeft < 8) best = 0;
      if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 8) best = items.length - 1;
      dotBtns.forEach(function (b, n) { b.setAttribute("aria-current", String(n === best)); });
    }
    row.addEventListener("scroll", function () { window.requestAnimationFrame(mark); }, { passive: true });
    mark();
  });

  // Hide the bottom action bar while someone is typing in a form
  document.addEventListener("focusin", function (e) {
    if (e.target.matches("input, textarea, select")) document.body.classList.add("is-typing");
  });
  document.addEventListener("focusout", function () { document.body.classList.remove("is-typing"); });

  // ---------- Donation form (home band and donate page) ----------
  var form = document.getElementById("donate-form");
  if (form) {
    var btn = document.getElementById("donate-btn");
    var err = document.getElementById("donate-error");
    var cause = document.getElementById("donate-cause");
    var custom = form.elements.custom;
    var monthly = function () { var f = form.querySelector('input[name="frequency"]:checked'); return f && f.value === "monthly"; };
    var amount = function () {
      var c = parseFloat(custom.value);
      if (c > 0) return c;
      var r = form.querySelector('input[name="amount"]:checked');
      return r ? parseFloat(r.value) : 0;
    };
    var cedis = function (n) { return "GH₵ " + n.toLocaleString("en-GH", { maximumFractionDigits: 2 }); };
    var label = function () {
      var a = amount();
      btn.textContent = a > 0 ? "Give " + cedis(a) + (monthly() ? " a month" : "") + " via WhatsApp" : "Give via WhatsApp";
    };

    // Pre-select a cause from links such as donate.html?cause=back-to-school
    var wanted = params.get("cause");
    if (wanted) {
      Array.prototype.forEach.call(cause.options, function (o) {
        var key = o.value || o.text.toLowerCase().replace(/&/g, "").replace(/[^a-z]+/g, "-");
        if (key === wanted || o.value === wanted) cause.value = o.value;
      });
    }

    form.addEventListener("change", function (e) { if (e.target.name === "amount") custom.value = ""; label(); });
    custom.addEventListener("input", function () {
      if (custom.value) each('input[name="amount"]', function (r) { r.checked = false; }, form);
      err.hidden = true; label();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = amount();
      if (!(a > 0)) { err.textContent = "Choose an amount or enter your own to continue."; err.hidden = false; custom.focus(); return; }
      err.hidden = true;
      var causeText = cause.options[cause.selectedIndex].text;
      openWhatsApp("Hello ALOG Legacy Foundation, I would like to give " + cedis(a) + (monthly() ? " every month" : "") +
        " towards: " + causeText + ". Please send me the payment details.");
    });
    label();
  }

  // ---------- WhatsApp forms (contact, volunteer, sponsorship) ----------
  each("form.wa-form", function (f) {
    var note = f.querySelector(".form-note");

    // Pre-select the reason from links such as contact.html?reason=partner
    var reason = params.get("reason");
    var reasonSel = f.querySelector('select[name="reason"]');
    if (reason && reasonSel) {
      Array.prototype.forEach.call(reasonSel.options, function (o) { if (o.value === reason) reasonSel.value = reason; });
    }

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var missing = null;
      each("[required]", function (el) {
        var empty = el.type === "checkbox" ? !el.checked : !el.value.trim();
        el.setAttribute("aria-invalid", String(empty));
        if (empty && !missing) missing = el;
      }, f);
      if (missing) {
        var what = missing.type === "checkbox"
          ? "Please tick the box to agree before sending."
          : "Please fill in " + (missing.closest(".field").querySelector("span").firstChild.textContent.trim().toLowerCase()) + " before sending.";
        note.textContent = what;
        note.hidden = false;
        missing.focus();
        return;
      }
      note.hidden = true;

      var lines = ["Hello ALOG Legacy Foundation, this is a " + f.getAttribute("data-wa-form").toLowerCase() + " from your website.", ""];
      each("[data-label]", function (el) {
        var v = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : (el.type === "checkbox" ? (el.checked ? el.value : "") : el.value.trim());
        if (v) lines.push(el.getAttribute("data-label") + ": " + v);
      }, f);
      var picked = Array.prototype.map.call(f.querySelectorAll('input[name="skills"]:checked'), function (c) { return c.value; });
      if (picked.length) lines.push("Would like to help with: " + picked.join(", "));
      openWhatsApp(lines.join("\n"));
    });
    f.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true") e.target.setAttribute("aria-invalid", "false");
    });
  });

  // ---------- Share buttons (story pages) ----------
  each(".share", function (box) {
    var url = window.location.href.split("#")[0];
    var title = document.querySelector("h1") ? document.querySelector("h1").textContent.trim() : document.title;
    var wa = box.querySelector('[data-share="whatsapp"]');
    var fb = box.querySelector('[data-share="facebook"]');
    var copy = box.querySelector('[data-share="copy"]');
    var done = box.querySelector(".share__done");
    if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(title + " " + url);
    if (fb) fb.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
    if (copy) copy.addEventListener("click", function () {
      var ok = function () { done.hidden = false; setTimeout(function () { done.hidden = true; }, 2500); };
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { window.prompt("Copy this link:", url); });
      else window.prompt("Copy this link:", url);
    });
  });

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
