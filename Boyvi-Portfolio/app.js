(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(hover:hover) and (pointer:fine)").matches;

  /* scroll: nav, progress, parallax, back-to-top */
  var nav = $(".nav"), prog = $("#prog"), top = $("#totop"), par = $("[data-parallax] img");
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (nav) nav.classList.toggle("solid", y > 24);
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    if (top) top.classList.toggle("show", y > 700);
    if (par && !reduce && y < 1200) par.style.transform = "translateY(" + (y * -0.06) + "px)";
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (top) top.addEventListener("click", function () { scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

  /* Lagos clock */
  var clock = $("#clock");
  function tick() {
    if (!clock) return;
    try { clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date()); }
    catch (e) { clock.textContent = "--:--"; }
  }
  tick(); setInterval(tick, 20000);

  /* reveal (visible at rest, only shifts) */
  var rv = $$(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* count-up */
  $$("[data-count]").forEach(function (el) {
    var end = parseInt(el.getAttribute("data-count"), 10);
    if (reduce || !("IntersectionObserver" in window)) return;
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; o.disconnect();
        var s = null;
        (function step(ts) {
          if (s === null) s = ts;
          var p = Math.min((ts - s) / 1400, 1);
          el.firstChild.nodeValue = String(p < 1 ? Math.round(end * (1 - Math.pow(1 - p, 3))) : end);
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    o.observe(el);
  });

  /* hero: cursor spotlight + role highlight cycle */
  var hero = $("#hero");
  if (hero && fine && !reduce) {
    hero.addEventListener("mousemove", function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", (e.clientX - r.left) + "px");
      hero.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }
  var roles = $$(".roles span");
  if (roles.length && !reduce) {
    var ri = 0; roles[0].classList.add("on");
    setInterval(function () { roles[ri].classList.remove("on"); ri = (ri + 1) % roles.length; roles[ri].classList.add("on"); }, 1800);
  }

  /* magnetic buttons + card glow */
  if (fine && !reduce) {
    $$(".mag").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18) + "px," + ((e.clientY - r.top - r.height / 2) * 0.28) + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
    $$(".svc").forEach(function (c) {
      c.addEventListener("mousemove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--x", (e.clientX - r.left) + "px"); c.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });
  }

  /* work filters */
  var chips = $$(".chip[data-f]"), rows = $$(".row[data-cat]"), count = $("#count");
  var names = { all: "all", film: "film & TV", brand: "brand & artist", corp: "corporate" };
  function applyFilter(f) {
    var n = 0, total = rows.length;
    chips.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-f") === f ? "true" : "false"); });
    rows.forEach(function (r) {
      var show = f === "all" || r.getAttribute("data-cat") === f;
      r.hidden = !show; r.classList.remove("pop");
      if (show) {
        n++; r.querySelector(".no").textContent = String(n).padStart(2, "0");
        r.style.setProperty("--i", n); void r.offsetWidth; r.classList.add("pop");
      }
    });
    if (count) count.textContent = f === "all" ? "Showing all " + total + " credits" : "Showing " + n + " of " + total + " · " + names[f];
    try { history.replaceState(null, "", f === "all" ? location.pathname : "#" + f); } catch (e) {}
  }
  chips.forEach(function (c) { c.addEventListener("click", function () { applyFilter(c.getAttribute("data-f")); }); });
  if (chips.length) {
    var h = (location.hash || "").slice(1);
    if (names[h] && h !== "all") applyFilter(h);
    document.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      var m = { "1": "all", "2": "film", "3": "brand", "4": "corp" }[e.key];
      if (m && !e.metaKey && !e.ctrlKey && !e.altKey) applyFilter(m);
    });
  }

  /* hover preview */
  var peek = $("#peek");
  if (peek && rows.length && fine) {
    var pi = $("img", peek), srcs = ["img/still-1.jpg", "img/still-2.jpg"], k = 0;
    rows.forEach(function (r) {
      r.addEventListener("mouseenter", function () { pi.src = srcs[k++ % 2]; peek.classList.add("on"); });
      r.addEventListener("mouseleave", function () { peek.classList.remove("on"); });
      r.addEventListener("mousemove", function (e) { peek.style.left = e.clientX + 190 + "px"; peek.style.top = e.clientY + "px"; });
    });
  }

  /* film strip: buttons, keys, drag, counter */
  var strip = $("#strip");
  if (strip) {
    var slides = $$(".slide", strip), sc = $("#sc");
    function cur() {
      var c = strip.scrollLeft + strip.clientWidth / 2, best = 0, bd = 1e9;
      slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      strip.scrollTo({ left: slides[i].offsetLeft - (strip.clientWidth - slides[i].offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    }
    function upd() { if (sc) sc.textContent = String(cur() + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0"); }
    strip.addEventListener("scroll", upd, { passive: true });
    $("#sp").addEventListener("click", function () { go(cur() - 1); });
    $("#sn").addEventListener("click", function () { go(cur() + 1); });
    strip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur() + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur() - 1); }
    });
    var down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener("pointermove", function (e) {
      if (!down) return; var dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add("drag"); strip.scrollLeft = sl - dx; }
    });
    addEventListener("pointerup", function () {
      if (!down) return; down = false; strip.classList.remove("drag"); if (moved) go(cur());
    });
    strip.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    upd();
  }

  /* lightbox */
  var lb = $("#lb"), items = $$("[data-lb]"), li = 0, lastFocus = null;
  if (lb && items.length) {
    var limg = $("img", lb), lcap = $("figcaption", lb);
    function show(i) {
      li = (i + items.length) % items.length;
      var im = $("img", items[li]), cp = $("figcaption", items[li]);
      limg.src = im.getAttribute("src"); limg.alt = im.alt; lcap.textContent = (cp ? cp.textContent + " · " : "") + (li + 1) + " / " + items.length;
    }
    function open(i) { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-x", lb).focus(); }
    function close() { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    items.forEach(function (it, i) { it.addEventListener("click", function () { open(i); }); });
    $(".lb-x", lb).addEventListener("click", close);
    $(".lb-p", lb).addEventListener("click", function () { show(li - 1); });
    $(".lb-n", lb).addEventListener("click", function () { show(li + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") show(li + 1);
      if (e.key === "ArrowLeft") show(li - 1);
    });
  }

  /* page transition on internal links */
  $$("a[href]").forEach(function (a) {
    var h = a.getAttribute("href");
    if (!/^[a-z]+\.html$/.test(h) || reduce) return;
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); document.body.classList.add("leaving");
      setTimeout(function () { location.href = h; }, 220);
    });
  });
  addEventListener("pageshow", function () { document.body.classList.remove("leaving"); });
})();
