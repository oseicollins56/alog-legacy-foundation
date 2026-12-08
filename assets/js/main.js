// ALOG Legacy Foundation - site behaviour (shared by every page)
(function () {
  "use strict";

  // Main WhatsApp number (international format, no + or spaces)
  var WHATSAPP_NUMBER = "233558472722";

  // Paystack public key (starts with pk_live_ or pk_test_), from the Paystack
  // dashboard: Settings > API Keys & Webhooks. Leave empty until the account is
  // approved; the donate page then shows the MoMo and bank steps instead.
  var PAYSTACK_PUBLIC_KEY = "pk_live_74a41f1b9ea5698fcb012943a71b1e182d07b619";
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
    var emailInput = document.getElementById("donor-email");
    var nameInput = document.getElementById("donor-name");
    var handoff = form.getAttribute("data-handoff"); // home band hands over to the donate page
    var paystackOn = !!PAYSTACK_PUBLIC_KEY && !handoff;

    var monthly = function () { var f = form.querySelector('input[name="frequency"]:checked'); return !!f && f.value === "monthly"; };
    var amount = function () {
      var c = parseFloat(custom.value);
      if (c > 0) return Math.round(c * 100) / 100;
      var r = form.querySelector('input[name="amount"]:checked');
      return r ? parseFloat(r.value) : 0;
    };
    var cedis = function (n) { return "GH₵ " + n.toLocaleString("en-GH", { maximumFractionDigits: 2 }); };
    var useOnline = function () { return paystackOn && !monthly(); };
    var label = function () {
      var a = amount();
      var text = a > 0 ? "Give " + cedis(a) + (monthly() ? " a month" : "") : "Give now";
      if (useOnline() && a > 0) text = "Give " + cedis(a) + " now";
      btn.textContent = text;
      each("[data-paystack-only]", function (el) { el.hidden = !useOnline(); }, form);
      if (emailInput) emailInput.required = useOnline();
    };
    var showError = function (msg, el) { err.textContent = msg; err.hidden = false; if (el) el.focus(); };

    // Pre-fill from links such as donate.html?cause=back-to-school&amount=250
    var wanted = params.get("cause");
    if (wanted) {
      Array.prototype.forEach.call(cause.options, function (o) { if (o.value === wanted) cause.value = wanted; });
    }
    var wantedAmount = parseFloat(params.get("amount"));
    if (wantedAmount > 0) {
      var preset = form.querySelector('input[name="amount"][value="' + wantedAmount + '"]');
      if (preset) preset.checked = true;
      else { custom.value = wantedAmount; each('input[name="amount"]', function (r) { r.checked = false; }, form); }
    }
    if (params.get("freq") === "monthly") {
      var m = form.querySelector('input[name="frequency"][value="monthly"]');
      if (m) m.checked = true;
    }

    // Load Paystack only when it is switched on
    var paystackReady = null;
    var loadPaystack = function () {
      if (!paystackReady) {
        paystackReady = new Promise(function (resolve, reject) {
          var s = document.createElement("script");
          s.src = "https://js.paystack.co/v2/inline.js";
          s.onload = resolve; s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      return paystackReady;
    };
    if (paystackOn) loadPaystack().catch(function () {});

    form.addEventListener("change", function (e) { if (e.target.name === "amount") custom.value = ""; err.hidden = true; label(); });
    custom.addEventListener("input", function () {
      if (custom.value) each('input[name="amount"]', function (r) { r.checked = false; }, form);
      err.hidden = true; label();
    });

    var next = document.getElementById("pay-next");
    var sent = document.getElementById("pay-sent");
    var thanks = document.getElementById("pay-thanks");
    var causeText = function () { return cause.options[cause.selectedIndex].text; };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = amount();
      if (!(a > 0)) { showError("Choose an amount or enter your own to continue.", custom); return; }
      err.hidden = true;

      // Home page: carry the choice over to the donate page
      if (handoff) {
        window.location.href = handoff + "?amount=" + encodeURIComponent(a) + "&cause=" + encodeURIComponent(cause.value) + "#donate-form";
        return;
      }

      if (useOnline()) {
        var email = emailInput.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError("Enter your email so Paystack can send your receipt.", emailInput); return; }
        btn.disabled = true;
        loadPaystack().then(function () {
          var popup = new window.PaystackPop();
          popup.newTransaction({
            key: PAYSTACK_PUBLIC_KEY,
            email: email,
            amount: Math.round(a * 100), // pesewas
            currency: "GHS",
            channels: ["mobile_money", "card"],
            metadata: {
              custom_fields: [
                { display_name: "Program", variable_name: "program", value: causeText() },
                { display_name: "Donor name", variable_name: "donor_name", value: nameInput ? nameInput.value.trim() : "" }
              ]
            },
            onSuccess: function (tx) {
              btn.disabled = false;
              document.getElementById("pay-thanks-amount").textContent = cedis(a);
              document.getElementById("pay-thanks-ref").textContent = tx.reference || "";
              thanks.hidden = false; thanks.focus();
            },
            onCancel: function () { btn.disabled = false; },
            onError: function () {
              btn.disabled = false;
              showError("Online payment couldn't start. Please try again, or pay by MoMo or bank transfer using the details on this page.");
            }
          });
        }).catch(function () {
          btn.disabled = false;
          showError("Online payment couldn't load. Please check your connection, or pay by MoMo or bank transfer using the details on this page.");
        });
        return;
      }

      // Paying by MoMo or bank transfer: show the next step
      document.getElementById("pay-next-amount").textContent = cedis(a) + (monthly() ? " each month" : "");
      next.hidden = false;
      next.focus();
      if (window.innerWidth <= 900) {
        var pay = document.getElementById("pay");
        if (pay) setTimeout(function () { pay.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 900);
      }
    });

    if (sent) sent.addEventListener("click", function () {
      var a = amount();
      var who = nameInput && nameInput.value.trim() ? " My name is " + nameInput.value.trim() + "." : "";
      var mail = emailInput && emailInput.value.trim() ? " Please email my receipt to " + emailInput.value.trim() + "." : "";
      openWhatsApp("Hello ALOG Legacy Foundation, I have sent " + cedis(a) + (monthly() ? " (monthly gift)" : "") +
        " towards: " + causeText() + " by Mobile Money / bank transfer." + who + mail);
    });

    label();
  }

  // ---------- Copy buttons (account numbers) ----------
  each("[data-copy]", function (b) {
    var span = b.querySelector("span");
    var original = span ? span.textContent : "";
    b.addEventListener("click", function () {
      var value = b.getAttribute("data-copy");
      var done = function () {
        b.classList.add("is-copied"); if (span) span.textContent = "Copied";
        setTimeout(function () { b.classList.remove("is-copied"); if (span) span.textContent = original; }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, function () { window.prompt("Copy:", value); });
      else window.prompt("Copy:", value);
    });
  });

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

  // ---------- Event countdown ("In 5 days", "Today", "Held on ...") ----------
  each("[data-countdown]", function (el) {
    var parts = el.getAttribute("data-countdown").split("-");
    var day = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var days = Math.round((day - now) / 86400000);
    var date = el.textContent;
    if (days > 1) el.textContent = date + " (in " + days + " days)";
    else if (days === 1) el.textContent = date + " (tomorrow)";
    else if (days === 0) el.textContent = "Today: " + date;
    else el.textContent = "Held on " + date;
  });

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
