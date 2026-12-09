/* ==========================================================================
   Portfolio
   Scroll choreography: Lenis + ScrollTrigger, a physically hung lanyard pass,
   a pinned identity scan, a 3D work ring, paper process cards, contact turn.
   ========================================================================== */
(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = reducedMotionQuery.matches;
  const wideQuery = window.matchMedia("(min-width: 1024px)");
  const mediumQuery = window.matchMedia("(min-width: 768px)");

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  const scrollFor = (units) => Math.round(0.35 * window.innerHeight * units);
  const damp = (current, target, dt, rate) =>
    current + (target - current) * (1 - Math.exp(-rate * dt));

  /* Reveal */
  const REVEAL = {
    rise: [
      { opacity: 0, transform: "translateY(30px)", filter: "blur(8px)" },
      { opacity: 1, transform: "none", filter: "none" },
      { duration: 1250, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    ],
    lift: [
      { opacity: 0, transform: "translateY(18px)" },
      { opacity: 1, transform: "none" },
      { duration: 1050, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    ],
    fade: [
      { opacity: 0 },
      { opacity: 1 },
      { duration: 1700, easing: "ease-out" },
    ],
    sign: [
      { opacity: 0, clipPath: "inset(-40% 100% -60% -10%)" },
      { opacity: 1, clipPath: "inset(-40% -15% -60% -10%)" },
      { duration: 1200, delay: 450, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
    ],
  };

  function reveal() {
    const hero = document.querySelector("[data-hero]");
    if (!hero) return;
    const copy = hero.querySelector("[data-hero-copy]");
    const copyNodes = copy ? Array.from(copy.querySelectorAll("[data-reveal]")) : [];

    hero.querySelectorAll("[data-reveal]").forEach((node) => {
      const preset = REVEAL[node.dataset.reveal] || REVEAL.fade;
      const [from, to, options] = preset;
      const inCopy = copyNodes.indexOf(node);
      const delay = (options.delay || 0) + (inCopy < 0 ? 0 : 50 + 100 * inCopy);

      // The inline end state is what shows once the animation has finished,
      // because CSS animations outrank inline styles while running.
      Object.assign(node.style, to);

      if (reduced || typeof node.animate !== "function") return;
      node.animate([from, to], {
        duration: options.duration,
        easing: options.easing,
        delay,
        fill: "backwards",
      });
    });
  }

  const loader = document.querySelector("[data-loader]");
  let lifted = false;

  function liftLoader() {
    if (lifted) return;
    lifted = true;
    reveal();
    if (!loader) return;
    loader.classList.add("loader--out");
    window.setTimeout(() => {
      loader.hidden = true;
    }, 1000);
  }

  /* last-resort reveal: if a motion library throws during setup the page must
     never stay trapped behind the loader */
  window.setTimeout(liftLoader, 4000);

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;

  if (!gsap || !ScrollTrigger) {
    /* no motion library: fall back to the static CSS state, and make sure the
       contact pass shows its details instead of its blank front */
    document.documentElement.classList.add("motion-off");
    liftLoader();
    const yearEl = document.querySelector("[data-year]");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.CustomEase) window.CustomEase.create("glide", "0.25, 0.1, 0.75, 0.9");
  const GLIDE = window.CustomEase ? "glide" : "power2.inOut";

  ScrollTrigger.config({ ignoreMobileResize: true });

  /* Smooth scroll */
  let lenis = null;
  if (!reduced && window.Lenis) {
    /* duration + easing instead of lerp keeps the glide identical on 60, 90
       and 120 Hz screens; a per-frame lerp literally runs at double speed */
    lenis = new window.Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
      gestureOrientation: "vertical",
      autoRaf: false,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#"]');
      /* skip links must keep their native jump so focus follows the target */
      if (!link || link.classList.contains("skip-link")) return;
      const id = link.getAttribute("href");
      const target = id && id !== "#" ? document.querySelector(id) : null;
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { duration: 1.4 });
    });
  }

  /* Sprites */
  function sprite(inner, outer) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(0.35, outer);
    gradient.addColorStop(1, "rgba(128, 124, 118, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    return canvas;
  }

  const moteSprite = sprite("rgba(128, 124, 118, 1)", "rgba(128, 124, 118, 0.6)");

  function dustField(canvas, count) {
    if (!canvas) return null;
    const ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    if (!ctx) return null;

    const motes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.3 + Math.random() * 0.7,
      size: 0.8 + Math.random() * 1.8,
      drift: (Math.random() - 0.5) * 0.02,
      rise: 0.004 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
    }));

    const size = { w: 0, h: 0, ratio: 1 };
    let drawn = -1;

    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      if (w === size.w && h === size.h && ratio === size.ratio) return;
      size.w = w;
      size.h = h;
      size.ratio = ratio;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      drawn = -1;
    };

    fit();

    return {
      fit,
      draw(time, alpha, offset) {
        if (!alpha || !size.w || time - drawn < 0.033) return;
        drawn = time;
        ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
        ctx.clearRect(0, 0, size.w, size.h);
        for (const mote of motes) {
          mote.x = (mote.x + mote.drift + 1) % 1;
          mote.y = (mote.y - mote.rise + 1) % 1;
          const x = (mote.x * size.w + offset * mote.depth) % size.w;
          const y = mote.y * size.h + 8 * Math.sin(time * 0.3 + mote.phase);
          const r = mote.size * (0.6 + 0.7 * mote.depth);
          ctx.globalAlpha =
            (0.1 + 0.2 * mote.depth) * alpha * (0.7 + 0.3 * Math.sin(time * 0.8 + mote.phase));
          ctx.drawImage(moteSprite, x - r, y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
      },
    };
  }

  /* Wall foliage */
  const leavesCanvas = document.querySelector("[data-leaves]");
  if (leavesCanvas && !reduced) {
    const ctx = leavesCanvas.getContext("2d");
    const leafSprite = (() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const g = canvas.getContext("2d");
      if (!g) return canvas;
      g.fillStyle = "rgba(112, 106, 94, 0.5)";
      g.beginPath();
      g.moveTo(64, 6);
      g.bezierCurveTo(104, 40, 108, 84, 64, 122);
      g.bezierCurveTo(20, 84, 24, 40, 64, 6);
      g.fill();
      return canvas;
    })();

    const leaves = Array.from({ length: 16 }, (_, i) => {
      const seed = Math.sin(i * 127.1) * 43758.5453;
      const rnd = seed - Math.floor(seed);
      return {
        x: 0.24 + rnd * 0.72,
        y: -0.05 + ((i * 0.137) % 1) * 0.95,
        scale: 0.35 + rnd * 0.65,
        rot: rnd * Math.PI * 2,
        rate: 0.16 + rnd * 0.24,
        phase: rnd * Math.PI * 2,
        drift: 0.6 + rnd,
      };
    });

    const size = { w: 0, h: 0, ratio: 1 };
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = leavesCanvas.clientWidth;
      const h = leavesCanvas.clientHeight;
      if (!w || !h || (w === size.w && h === size.h && ratio === size.ratio)) return;
      size.w = w;
      size.h = h;
      size.ratio = ratio;
      leavesCanvas.width = Math.round(w * ratio);
      leavesCanvas.height = Math.round(h * ratio);
    };
    fit();
    window.addEventListener("resize", fit);

    let drawn = -1;
    gsap.ticker.add((time) => {
      fit();
      if (!ctx || !size.w || time - drawn < 0.033) return;
      drawn = time;
      ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      for (const leaf of leaves) {
        const sway = Math.sin(time * leaf.rate + leaf.phase) * 0.35;
        const x = leaf.x * size.w + Math.sin(time * leaf.rate * 0.7 + leaf.phase) * 14 * leaf.drift;
        const y = leaf.y * size.h + Math.cos(time * leaf.rate * 0.5 + leaf.phase) * 10;
        const s = 96 * leaf.scale;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(leaf.rot + sway);
        ctx.globalAlpha = 0.2 + 0.12 * Math.sin(time * 0.5 + leaf.phase);
        ctx.drawImage(leafSprite, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    });
  }

  /* The lanyard pass */
  const stage = document.querySelector("[data-stage]");
  const badgeWrap = document.querySelector("[data-badge-wrap]");
  const pass = document.querySelector("[data-badge]");
  const ropeCanvas = document.querySelector("[data-rope]");
  const shadowEl = document.querySelector("[data-shadow]");
  const dust = dustField(document.querySelector("[data-dust]"), 34);

  const L = {
    px: 0,
    py: 0,
    pivotY: 0,
    anchorX: 0,
    anchorY: 0,
    cardW: 300,
    cardH: 450,
    ropeLength: 150,
    cardArm: 200,
    travel: 600,
    pull: 0,
    pullTarget: 0,
    angle: 0,
    yaw: 0,
    yawV: 0,
    pitch: 0,
    flip: 0,
    flipTarget: 0,
    wind: 0,
    pointer: { x: 0, y: 0 },
    hole: { x: 0, y: 0, vx: 0, vy: 0 },
    card: { x: 0, y: 0, vx: 0, vy: 0 },
  };

  /* Flight: on desktop the hero pass is the only pass. It travels into the
     identity frame as the hero leaves, and leaves again with the verdict. */
  const flight = { p: 0, targetP: 0, raw: 0, on: false, target: null };
  const identityEl = document.querySelector("[data-identity]");
  const identityLanyard = document.querySelector("[data-identity] .identity__lanyard");
  const identityPass = document.querySelector("[data-identity-pass]");

  const measureFlight = () => {
    flight.on = false;
    if (reduced || !identityEl || !identityLanyard || !identityPass) return;
    /* One pass for the whole page: the hero pass flies into the identity
       scene on every viewport, so there is never a second, separate card. */
    const width = identityPass.offsetWidth;
    if (!width) return;
    flight.target = {
      left: identityLanyard.offsetLeft + identityPass.offsetLeft,
      top: identityLanyard.offsetTop + identityPass.offsetTop,
      width,
    };
    flight.on = true;
  };

  const PARAMS = {
    gravity: 3000,
    cardMass: 1,
    claspMass: 0.1,
    cardDrag: 1.0,
    claspDrag: 4.0,
  };

  const pivotBase = () => L.anchorY - L.cardArm - L.ropeLength;

  function layoutStage() {
    if (!stage || !pass || !badgeWrap) return;
    const slot = document.querySelector("[data-badge-slot]");
    const box = stage.getBoundingClientRect();
    const rect = slot ? slot.getBoundingClientRect() : box;

    const cardW = pass.offsetWidth;
    const cardH = pass.offsetHeight;

    L.cardW = cardW;
    L.cardH = cardH;
    L.heroAnchorX = rect.left - box.left + rect.width / 2;
    L.anchorX = L.heroAnchorX;
    /* the pass now sits above the copy on phones/tablets, so it starts just
       below the masthead without the old upward lift */
    const heroLift = 0;
    L.anchorY = rect.top - box.top + Math.min(rect.height * 0.46, cardH * 0.92) - heroLift;
    L.ropeLength = clamp(cardH * 0.34, 84, 210);
    L.cardArm = cardH * 0.5 - 26;
    L.travel = L.anchorY + cardH + 80;
    L.pivotY = pivotBase();
    PARAMS.gravity = 3000 * clamp(cardH / 450, 0.6, 1.4);
    measureFlight();

    /* on mobile the pass hangs under the hero copy and scrolls with the page,
       so grow the stage to hold the card and its strap */
    stage.style.height = wideQuery.matches ? "" : `${Math.ceil(L.anchorY + cardH)}px`;
    if (dust) dust.fit();

    if (!L.px && !L.py) {
      const swing = 0.12;
      L.hole.x = L.anchorX - Math.sin(swing) * L.ropeLength * 0.5;
      L.hole.y = L.pivotY + Math.cos(swing) * L.ropeLength;
      L.card.x = L.hole.x - Math.sin(swing) * L.cardArm;
      L.card.y = L.hole.y + Math.cos(swing) * L.cardArm;
      L.px = L.anchorX;
      L.py = L.pivotY;
    }
  }

  function stepLanyard(dt) {
    const p = PARAMS;
    const sub = Math.max(1, Math.round(dt / (1 / 600)));
    const h = dt / sub;
    const dragHole = Math.exp(-p.claspDrag * h);
    const dragCard = Math.exp(-p.cardDrag * h);

    for (let i = 0; i < sub; i++) {
      const px = L.px + (L.anchorX - L.px) * ((i + 1) / sub);
      const py = L.py + (L.pivotY - L.py) * ((i + 1) / sub);

      L.hole.vy += p.gravity * h;
      L.card.vy += p.gravity * h;
      L.card.vx += L.wind * h;
      L.hole.vx *= dragHole;
      L.hole.vy *= dragHole;
      L.card.vx *= dragCard;
      L.card.vy *= dragCard;

      const hx0 = L.hole.x;
      const hy0 = L.hole.y;
      const cx0 = L.card.x;
      const cy0 = L.card.y;

      L.hole.x += L.hole.vx * h;
      L.hole.y += L.hole.vy * h;
      L.card.x += L.card.vx * h;
      L.card.y += L.card.vy * h;

      for (let k = 0; k < 2; k++) {
        let dx = L.hole.x - px;
        let dy = L.hole.y - py;
        let d = Math.hypot(dx, dy) || 1e-6;
        const stretch = d - L.ropeLength;
        if (stretch > 0) {
          L.hole.x -= (dx / d) * stretch;
          L.hole.y -= (dy / d) * stretch;
        }

        dx = L.card.x - L.hole.x;
        dy = L.card.y - L.hole.y;
        d = Math.hypot(dx, dy) || 1e-6;
        const invSum = 1 / p.claspMass + 1 / p.cardMass;
        const corr = -(d - L.cardArm) / invSum;
        const nx = dx / d;
        const ny = dy / d;
        L.card.x += (corr / p.cardMass) * nx;
        L.card.y += (corr / p.cardMass) * ny;
        L.hole.x -= (corr / p.claspMass) * nx;
        L.hole.y -= (corr / p.claspMass) * ny;
      }

      L.hole.vx = (L.hole.x - hx0) / h;
      L.hole.vy = (L.hole.y - hy0) / h;
      L.card.vx = (L.card.x - cx0) / h;
      L.card.vy = (L.card.y - cy0) / h;
    }

    L.px = L.anchorX;
    L.py = L.pivotY;
    L.angle = Math.atan2(-(L.card.x - L.hole.x), L.card.y - L.hole.y);
  }

  let ropeCtx = null;
  const ropeSize = { w: 0, h: 0, ratio: 1 };

  function fitRope() {
    if (!ropeCanvas || typeof ropeCanvas.getContext !== "function") return;
    if (!ropeCtx) ropeCtx = ropeCanvas.getContext("2d");
    if (!stage) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h || (w === ropeSize.w && h === ropeSize.h && ratio === ropeSize.ratio)) return;
    ropeSize.w = w;
    ropeSize.h = h;
    ropeSize.ratio = ratio;
    ropeCanvas.width = Math.round(w * ratio);
    ropeCanvas.height = Math.round(h * ratio);
  }

  const ROPE_STEEL = [
    [0, "#6f6a63"],
    [0.22, "#d9d5ce"],
    [0.4, "#ffffff"],
    [0.62, "#a8a39b"],
    [0.82, "#e6e2dc"],
    [1, "#7d7870"],
  ];
  const ropeX = new Float32Array(28);
  const ropeY = new Float32Array(28);
  const ropeNx = new Float32Array(28);
  const ropeNy = new Float32Array(28);
  const ropeArc = new Float32Array(28);

  function traceRopeSpline(ctx, offset, startIdx, tail = 0) {
    const sx = ropeX[startIdx] + ropeNx[startIdx] * offset;
    const sy = ropeY[startIdx] + ropeNy[startIdx] * offset;
    ctx.beginPath();
    if (tail > 0) {
      ctx.moveTo(sx + ropeNy[startIdx] * tail, sy - ropeNx[startIdx] * tail);
      ctx.lineTo(sx, sy);
    } else {
      ctx.moveTo(sx, sy);
    }
    for (let k = startIdx + 1; k < 27; k++) {
      const x1 = ropeX[k] + ropeNx[k] * offset;
      const y1 = ropeY[k] + ropeNy[k] * offset;
      const x2 = ropeX[k + 1] + ropeNx[k + 1] * offset;
      const y2 = ropeY[k + 1] + ropeNy[k + 1] * offset;
      ctx.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
    }
    ctx.lineTo(ropeX[27] + ropeNx[27] * offset, ropeY[27] + ropeNy[27] * offset);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawRopeBraids(ctx, width, step, side, startArc, minY) {
    const rx = 0.44 * width;
    const ry = 0.215 * width;
    const totalArc = ropeArc[0];
    ctx.beginPath();
    let idx = 27;
    for (let s = startArc; s < totalArc; s += step) {
      while (idx > 1 && ropeArc[idx - 1] < s) idx--;
      const seg = ropeArc[idx - 1] - ropeArc[idx] || 1;
      const t = (s - ropeArc[idx]) / seg;
      const px = ropeX[idx] + (ropeX[idx - 1] - ropeX[idx]) * t;
      const py = ropeY[idx] + (ropeY[idx - 1] - ropeY[idx]) * t;
      if (py < minY) break;
      const tx = ropeX[idx] - ropeX[idx - 1];
      const ty = ropeY[idx] - ropeY[idx - 1];
      const tl = Math.hypot(tx, ty) || 1;
      const cx = px + (ty / tl) * width * 0.2 * side;
      const cy = py + (-tx / tl) * width * 0.2 * side;
      const ang = Math.atan2(ty, tx) + 0.56 * side;
      ctx.moveTo(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * rx);
      ctx.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  }

  function steelGradient(ctx, x0, y0, x1, y1) {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [stop, color] of ROPE_STEEL) grad.addColorStop(stop, color);
    return grad;
  }

    /* Paints one braided lanyard cord from (px, py) to the clasp ring at
     (hx, hy). Shared by the hero pass and the contact pass so both hang from
     the same rope. */
  function paintRope(ctx, px, py, hx, hy, bend1, bend2, a, clipTop) {
    const dx = hx - px;
    const dy = hy - py;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = uy;
    const ny = -ux;

    const r = 8.4 * a;
    const endX = hx - 43 * ux * a;
    const endY = hy - 43 * uy * a;

    for (let k = 0; k < 28; k++) {
      const t = k / 27;
      const off = bend1 * Math.sin(Math.PI * t) + bend2 * Math.sin(2 * Math.PI * t);
      ropeX[k] = px + (endX - px) * t + nx * off;
      ropeY[k] = py + (endY - py) * t + ny * off;
    }
    ropeArc[27] = 0;
    for (let k = 26; k >= 0; k--) {
      ropeArc[k] = ropeArc[k + 1] + Math.hypot(ropeX[k + 1] - ropeX[k], ropeY[k + 1] - ropeY[k]);
    }
    for (let k = 0; k < 28; k++) {
      const prev = Math.max(0, k - 1);
      const next = Math.min(27, k + 1);
      const tx = ropeX[next] - ropeX[prev];
      const ty = ropeY[next] - ropeY[prev];
      const tl = Math.hypot(tx, ty) || 1;
      ropeNx[k] = ty / tl;
      ropeNy[k] = -tx / tl;
    }

    const minY = clipTop == null ? -(3 * r) : clipTop;
    let startIdx = 0;
    while (startIdx < 25 && ropeY[startIdx + 1] < minY) startIdx++;

    const shadowX = 12 * a;
    const shadowY = 16 * a;
    ctx.lineJoin = "round";
    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.lineCap = "round";
    const tail = Math.abs(shadowY) + 60 * a;
    for (const [blurW, alpha] of [[22, 0.011], [15, 0.014], [9, 0.018], [4, 0.022]]) {
      ctx.strokeStyle = `rgba(74, 56, 34, ${alpha})`;
      ctx.lineWidth = r + blurW * a;
      traceRopeSpline(ctx, 0, startIdx, tail);
      ctx.stroke();
      ctx.lineWidth = (13 + blurW) * a;
      ctx.beginPath();
      ctx.moveTo(hx - 45 * ux * a, hy - 45 * uy * a);
      ctx.lineTo(hx - 28 * ux * a, hy - 28 * uy * a);
      ctx.stroke();
    }
    ctx.restore();

    ctx.lineCap = "butt";
    ctx.strokeStyle = "#c6beb1";
    ctx.lineWidth = r + 1.1 * a;
    traceRopeSpline(ctx, 0, startIdx);
    ctx.stroke();

    ctx.strokeStyle = "#e0dacf";
    ctx.lineWidth = r - 0.4 * a;
    traceRopeSpline(ctx, 0, startIdx);
    ctx.stroke();

    const step = 0.62 * r;
    ctx.lineWidth = Math.max(0.5, 0.55 * a);
    ctx.strokeStyle = "rgba(96, 78, 56, 0.3)";
    ctx.fillStyle = "#f5f1ea";
    drawRopeBraids(ctx, r, step, 1, step, minY);
    ctx.fillStyle = "#ffffff";
    drawRopeBraids(ctx, r, step, -1, 0.5 * step, minY);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
    ctx.lineWidth = 0.16 * r;
    traceRopeSpline(ctx, -(0.27 * r), startIdx);
    ctx.stroke();

    ctx.strokeStyle = "rgba(88, 70, 46, 0.15)";
    ctx.lineWidth = 0.3 * r;
    traceRopeSpline(ctx, 0.32 * r, startIdx);
    ctx.stroke();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(Math.atan2(-ux, uy));
    ctx.scale(a, a);

    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(52, 44, 34, 0.5)";
    ctx.beginPath();
    ctx.ellipse(0, -11.5, 5.2, 14.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.3;
    ctx.strokeStyle = steelGradient(ctx, -6, -26, 6, 3);
    ctx.beginPath();
    ctx.ellipse(0, -11.5, 5.2, 14.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = steelGradient(ctx, -3.5, 0, 3.5, 0);
    ctx.strokeStyle = "rgba(52, 44, 34, 0.5)";
    ctx.lineWidth = 0.6;
    roundRectPath(ctx, -3.5, -31.5, 7, 9.5, 3);
    ctx.fill();
    ctx.stroke();

    const halfClasp = 6.5;
    const claspH = 17;
    ctx.fillStyle = steelGradient(ctx, -halfClasp, 0, halfClasp, 0);
    roundRectPath(ctx, -halfClasp, -45, 13, claspH, 2.6);
    ctx.fill();
    ctx.stroke();

    for (const frac of [0.24, 0.76]) {
      const cy = -45 + claspH * frac;
      ctx.fillStyle = "rgba(44, 38, 30, 0.3)";
      ctx.fillRect(-halfClasp + 0.4, cy, 12.2, 0.9);
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.fillRect(-halfClasp + 0.4, cy + 0.9, 12.2, 0.6);
    }

    ctx.restore();
  }

  function drawRope(ctx) {
    const px = L.ropeX == null ? L.anchorX : L.ropeX;
    const py = L.ropeY == null ? L.py : L.ropeY;
    const hx = L.ropeHoleX == null ? L.hole.x : L.ropeHoleX;
    const hy = L.ropeHoleY == null ? L.hole.y : L.ropeHoleY;
    const len = Math.hypot(hx - px, hy - py) || 1;
    const a = clamp(L.cardH / 450, 0.6, 1.4);
    const effLen = Math.max(1, len - 43 * a);
    const slack = Math.max(0, L.ropeLength - len);
    const whip = clamp((L.hole.vx - L.card.vx * 0.3) * 0.018, -28, 28) * a;
    const sCurve = clamp(L.hole.vx * 0.012, -16, 16) * a;
    let bend1 = Math.sin(L.angle) * 18 * a + whip;
    const bend2 = Math.sin(L.angle * 2) * 9 * a + sCurve;
    if (slack > 0.5) {
      const bow = Math.min(0.65 * effLen, ((2 * effLen) / Math.PI) * Math.sqrt(slack / effLen));

      bend1 += bend1 >= 0 ? bow : -bow;
    }

    ctx.clearRect(0, 0, ropeSize.w, ropeSize.h);
    paintRope(ctx, px, py, hx, hy, bend1, bend2, a, -(3 * 8.4 * a));
  }

  if (stage && pass && badgeWrap) {
    layoutStage();
    fitRope();
    pass.style.transition = "opacity .8s ease-out";

    /* without the physics ticker the pass and its cord still need a resting
       position, and resizing the canvas clears the cord unless it is redrawn */
    const placeReducedPass = () => {
      L.px = L.anchorX;
      L.py = L.pivotY;
      L.hole.x = L.anchorX;
      L.hole.y = L.pivotY + L.ropeLength;
      L.card.x = L.anchorX;
      L.card.y = L.hole.y + L.cardArm;
      badgeWrap.style.transform = `translate3d(${L.hole.x}px, ${L.hole.y}px, 0)`;
      pass.style.transform = "none";
      if (!ropeCtx) return;
      ropeCtx.setTransform(ropeSize.ratio, 0, 0, ropeSize.ratio, 0, 0);
      drawRope(ropeCtx);
    };

    if (reduced) {
      placeReducedPass();

      /* the pass belongs to the hero: let it leave with its section */
      const heroEl = document.querySelector("[data-hero]");
      if (heroEl) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: "top top",
          end: "bottom 10%",
          onUpdate: (self) => {
            const alpha = wideQuery.matches
              ? String(clamp(1 - Math.pow(self.progress, 1.4), 0, 1))
              : "1";
            stage.style.opacity = alpha;
            /* the hero layer now sits above later sections, so an invisible
               pass must not keep catching clicks over them */
            pass.style.pointerEvents = alpha === "0" ? "none" : "";
          },
        });
      }
    } else {
      pass.style.opacity = "0";
      let clock = 0;
      let elapsed = 0;
      let live = true;

      const observer = new IntersectionObserver(
        ([entry]) => {
          live = entry.isIntersecting;
          if (!live && dust) dust.draw(0, 0, 0);
        },
        { rootMargin: "120px" }
      );
      observer.observe(stage);

      /* reset the pointer tilt when a touch ends; registered once, not from
         inside the per-frame ticker (which leaked a listener every frame) */
      const releasePointer = (event) => {
        if (event.pointerType === "touch") {
          L.pointer.x = 0;
          L.pointer.y = 0;
        }
      };
      window.addEventListener("pointerup", releasePointer, { passive: true });
      window.addEventListener("pointercancel", releasePointer, { passive: true });

      gsap.ticker.add((time, deltaTime) => {
        const dt = Math.min(deltaTime / 1000, 0.05);
        if (!dt || !live) return;
        /* the pass has handed over to the identity scene: stop stepping the
           rope physics and redrawing the rope/dust canvases behind it */
        if (stageAlpha === "0") return;
        clock += dt;
        elapsed += dt;

        L.pull = damp(L.pull, L.pullTarget, dt, 6);
        L.pivotY = pivotBase() - L.pull * L.travel;
        L.wind = Math.sin(clock * 0.37) * 14 + Math.sin(clock * 0.71 + 1.7) * 7;

        stepLanyard(dt);

        const targetYaw = L.pointer.x * 0.26 + clamp(L.card.vx * 0.00035, -0.35, 0.35);
        const targetPitch = -L.pointer.y * 0.16;
        L.hole.vy = L.hole.vy;
        L.yawV += (targetYaw - L.yaw) * 60 * dt;
        L.yawV *= Math.exp(-4.5 * dt);
        L.yaw += L.yawV * dt;
        L.pitch = damp(L.pitch, targetPitch, dt, 7);
        L.flip = damp(L.flip, L.flipTarget, dt, 6);

        /* the pass flies into the identity frame as the hero scrolls away */
        flight.p = flight.on ? damp(flight.p, flight.targetP, dt, 10) : 0;
        if (Math.abs(flight.p - flight.targetP) < 0.0005) flight.p = flight.targetP;
        /* only hand over once the pass has actually arrived, so a fast scroll
           can never hide it halfway across the screen */
        syncFlightHandoff();
        const fp = flight.on ? flight.p : 0;
        const grip = 1 - fp;
        const target = flight.on ? flight.target : null;
        const scaleTo = target ? target.width / L.cardW : 1;
        const scale = 1 + (scaleTo - 1) * fp;
        const holeX = target ? L.hole.x + (target.left + target.width / 2 - L.hole.x) * fp : L.hole.x;
        const holeY = target ? L.hole.y + (target.top + 26 * scale - L.hole.y) * fp : L.hole.y;

        badgeWrap.style.transform =
          `translate3d(${holeX.toFixed(2)}px, ${holeY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        pass.style.transform =
          `rotate(${(L.angle * grip).toFixed(4)}rad) rotateY(${((L.yaw + L.flip * Math.PI) * grip).toFixed(4)}rad) rotateX(${(L.pitch * grip).toFixed(4)}rad)`;

        /* the strap straightens above the pass as it travels */
        L.ropeHoleX = holeX;
        L.ropeHoleY = holeY;
        L.ropeX = holeX + (L.anchorX - holeX) * grip * grip * grip;
        L.ropeY = -70 * fp + L.py * grip;

        if (shadowEl) {
          const w = L.cardW * 0.88 * scale;
          const cardCenterX = holeX + (L.card.x - L.hole.x) * scale;
          const cardBottomY = holeY + (L.card.y - L.hole.y + L.cardH * 0.5) * scale;
          shadowEl.style.width = `${w.toFixed(0)}px`;
          shadowEl.style.transform =
            `translate3d(${(cardCenterX - w / 2).toFixed(1)}px, ${cardBottomY.toFixed(1)}px, 0) ` +
            `scaleX(${(1 - Math.abs(Math.sin(L.angle)) * 0.3).toFixed(3)})`;
          shadowEl.style.opacity = (clamp(0.55 - L.pull * 0.5, 0, 0.55) * grip).toFixed(3);
        }
        if (ropeCtx) {
          ropeCtx.setTransform(ropeSize.ratio, 0, 0, ropeSize.ratio, 0, 0);
          drawRope(ropeCtx);
        }

        if (dust) dust.draw(clock, clamp(1 - L.pull * 1.2, 0, 1), -(L.card.x - L.anchorX) * 0.3);

        if (elapsed > 0.9 && pass.style.opacity !== "1") pass.style.opacity = "1";
      });

      const heroEl = document.querySelector("[data-hero]");
      const heroCopy = heroEl ? heroEl.querySelector("[data-hero-copy]") : null;

      /* reading the hero height on every scroll update forces a layout read on
         each frame; measure once per refresh instead */
      let heroReach = 0;
      let stageAlpha = "1";
      let flightLanded = null;
      const setStageAlpha = (value) => {
        if (value === stageAlpha) return;
        stageAlpha = value;
        stage.style.opacity = value;
        pass.style.pointerEvents = value === "0" ? "none" : "";
      };
      const measureHero = () => {
        heroReach = heroEl ? heroEl.offsetHeight : window.innerHeight;
      };

      const hideIdentityLanyard = () => {
        if (identityLanyard && !identityLanyard.dataset.flightHidden) {
          identityLanyard.style.opacity = "0";
          identityLanyard.dataset.flightHidden = "1";
        }
      };

      const showIdentityLanyard = () => {
        if (identityLanyard && identityLanyard.dataset.flightHidden) {
          identityLanyard.style.opacity = "";
          /* GSAP's autoAlpha can leave an inline visibility:hidden behind when
             it first initialises while the pass is hidden for the flight, so
             clear it too or the landed pass never reappears. */
          identityLanyard.style.visibility = "";
          delete identityLanyard.dataset.flightHidden;
        }
      };

      /* Swap the flying hero pass for the resting identity pass only when the
         flight has genuinely reached the target. Basing this on scroll alone
         hides the card mid-travel whenever the damped flight lags behind. */
      function syncFlightHandoff() {
        if (!flight.on) return;
        /* raw must be at the pin point too: the identity card is still rising
           into place before that, and swapping early would make it jump */
        const landed =
          flight.raw > 0.998 && flight.targetP > 0.998 && flight.p > 0.998;
        if (flightLanded === landed) return;
        flightLanded = landed;
        setStageAlpha(landed ? "0" : "1");
        pass.style.pointerEvents = landed ? "none" : "";
        if (landed) showIdentityLanyard();
        else hideIdentityLanyard();
      }

      const applyFlight = () => {
        /* the identity pins as the hero's bottom edge reaches the top */
        if (!heroReach) measureHero();
        const raw = clamp(window.scrollY / Math.max(1, heroReach), 0, 1);
        flight.raw = raw;
        L.pullTarget = 0;

        if (!flight.on) {
          flight.p = 0;
          flight.targetP = 0;
          flightLanded = null;
          /* fade the fixed hero pass fully out before the identity scene
             arrives, so it never ghosts behind the resting identity pass */
          setStageAlpha(
            wideQuery.matches ? String(clamp(1 - Math.pow(raw / 0.82, 1.4), 0, 1)) : "1"
          );
          showIdentityLanyard();
          return;
        }

        /* hold the pass briefly in the hero, then glide smoothly to the identity scene */
        const t = clamp((raw - 0.08) / 0.88, 0, 1);
        flight.targetP = t * t * (3 - 2 * t);
        syncFlightHandoff();
        if (!flightLanded) hideIdentityLanyard();
      };

      if (heroEl) {
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onRefresh: () => {
            heroReach = 0;
            applyFlight();
          },
          onUpdate: applyFlight,
        });
        applyFlight();

        const heroFoot = heroEl.querySelector("[data-hero-foot]");
        [heroCopy, heroFoot].forEach((node) => {
          if (!node) return;
          gsap.to(node, {
            autoAlpha: 0,
            y: -40,
            ease: "none",
            scrollTrigger: { trigger: heroEl, start: "10% top", end: "52% top", scrub: 0.4 },
          });
        });
      }

      window.addEventListener(
        "pointermove",
        (event) => {
          L.pointer.x = clamp((event.clientX - L.anchorX) / (window.innerWidth * 0.5), -1, 1);
          L.pointer.y = clamp((event.clientY - L.anchorY) / (window.innerHeight * 0.5), -1, 1);
        },
        { passive: true }
      );

      let lastX = null;
      let lastT = 0;
      window.addEventListener(
        "pointermove",
        (event) => {
          const now = performance.now();
          if (lastX !== null && L.pull < 0.5) {
            const dt = (now - lastT) / 1000;
            if (dt > 0 && dt < 0.08) {
              const speed = clamp((event.clientX - lastX) / dt, -2400, 2400);
              const distance = Math.hypot(event.clientX - L.card.x, event.clientY - L.card.y);
              const near = 1 - clamp((distance - L.cardW * 0.5) / (L.cardW * 1.4), 0, 1);
              if (near > 0) {
                L.card.vx += speed * dt * 0.14 * near;
                L.hole.vx += speed * dt * 0.05 * near;
              }
            }
          }
          lastX = event.clientX;
          lastT = now;
        },
        { passive: true }
      );

      window.addEventListener(
        "pointerup",
        (event) => {
          if (event.pointerType === "touch") {
            L.pointer.x = 0;
            L.pointer.y = 0;
          }
        },
        { passive: true }
      );
      window.addEventListener(
        "pointercancel",
        (event) => {
          if (event.pointerType === "touch") {
            L.pointer.x = 0;
            L.pointer.y = 0;
          }
        },
        { passive: true }
      );
    }

    const frontFace = pass.querySelector(".pass__face--front");
    const backFace = pass.querySelector(".pass__face--back");

    /* backface-visibility only hides the turned-away face visually; without
       this its links stay in the tab order while the card shows the front */
    const syncFaceAccess = () => {
      const flipped = L.flipTarget > 0.5;
      if (frontFace) frontFace.inert = flipped;
      if (backFace) backFace.inert = !flipped;
    };
    syncFaceAccess();

    const flipFaces = () => {
      const flipped = L.flipTarget > 0.5;
      if (frontFace) frontFace.style.transform = flipped ? "rotateY(180deg)" : "";
      if (backFace) backFace.style.transform = flipped ? "rotateY(0deg)" : "rotateY(180deg)";
    };

    const toggleFlip = (event) => {
      if (event.target.closest("a")) return;
      if (event.type === "keydown") {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
      }
      L.flipTarget = L.flipTarget > 0.5 ? 0 : 1;
      pass.dataset.flipped = String(L.flipTarget > 0.5);
      syncFaceAccess();
      if (reduced) flipFaces();
    };

    pass.addEventListener("click", toggleFlip);
    pass.addEventListener("keydown", toggleFlip);

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      /* mobile browser chrome changes the viewport height while scrolling;
         re-measuring (and resizing a canvas) then costs a reflow mid-scroll */
      if (w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w;
      lastH = h;
      layoutStage();
      fitRope();
      if (dust) dust.fit();
      if (reduced) placeReducedPass();
    });
    if (document.fonts) {
      document.fonts.ready.then(() => {
        layoutStage();
        fitRope();
        if (reduced) placeReducedPass();
      });
    }
  }

  /* Identity check: the pass hangs inside a scan frame while the facts resolve */
  const identity = document.querySelector("[data-identity]");
  if (identity) {
    const frame = identity.querySelector("[data-frame]");
    const beam = identity.querySelector("[data-beam]");
    const status = identity.querySelector("[data-status]");
    const counter = identity.querySelector("[data-count]");
    const facts = Array.from(identity.querySelectorAll("[data-fact]"));
    const verdict = Array.from(identity.querySelectorAll("[data-verdict] > :not([data-stamp])"));
    const stamp = identity.querySelector("[data-stamp]");
    const tick = identity.querySelector("[data-stamp-tick]");
    const factPaths = Array.from(identity.querySelectorAll("[data-fact] path"));
    const factText = Array.from(identity.querySelectorAll("[data-fact] dt, [data-fact] dd"));

    /* the identity pass hangs from the same braided cord as the hero and
       closing passes, painted by the shared canvas renderer */
    const identityRopeEl = identity.querySelector("[data-identity-rope]");
    if (identityRopeEl && typeof identityRopeEl.getContext === "function") {
      const identityRopeContext = identityRopeEl.getContext("2d");
      const paintIdentityRope = () => {
        const w = identityRopeEl.clientWidth;
        const h = identityRopeEl.clientHeight;
        if (!w || !h) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        identityRopeEl.width = Math.round(w * ratio);
        identityRopeEl.height = Math.round(h * ratio);
        identityRopeContext.setTransform(ratio, 0, 0, ratio, 0, 0);
        identityRopeContext.clearRect(0, 0, w, h);
        const passEl = identity.querySelector("[data-identity-pass]");
        const a = clamp(((passEl ? passEl.offsetWidth : w) * 1.5) / 450, 0.6, 1.4);
        paintRope(identityRopeContext, w / 2, -30, w / 2, h - 10, 1.8 * a, -1.2 * a, a, -80);
      };
      paintIdentityRope();
      window.addEventListener("resize", paintIdentityRope);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintIdentityRope);
    }

    const stages = [0.08, 0.24, 0.4, 0.56, 0.72, 0.88];
    const START = 1.85;
    const SCAN = 5;
    const VERDICT = 6.85;
    const STAMP = 7.09;
    const END = 8.4;
    const EXIT = 9.3;

    const readout = (time) => {
      const scanned = clamp((time - START) / SCAN, 0, 1);
      if (frame) frame.style.setProperty("--scan", scanned.toFixed(4));
      if (counter) counter.textContent = String(Math.round(scanned * 100)).padStart(3, "0");
      if (status) status.textContent = time >= VERDICT ? "Verified" : time > START ? "Reading" : "Aligning";
    };

    if (reduced) {
      readout(END);
      if (stamp) stamp.style.opacity = "1";
    } else {
      gsap.set(frame, { autoAlpha: 0, scale: 1.035, transformOrigin: "50% 50%" });
      gsap.set(beam, { autoAlpha: 0 });
      gsap.set(facts, { "--rule": 0 });
      gsap.set(factPaths, { strokeDashoffset: 1 });
      gsap.set(factText, { autoAlpha: 0, y: 14 });
      gsap.set(verdict, { autoAlpha: 0, y: 16 });
      if (stamp) gsap.set(stamp, { autoAlpha: 0, scale: 1.55, rotation: -16, transformOrigin: "50% 50%" });
      if (tick) gsap.set(tick, { strokeDashoffset: 1 });

      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });

      tl.to(frame, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "power2.out" }, 1.1);
      tl.to(beam, { autoAlpha: 1, duration: 0.25, ease: "power1.out" }, 1.55);

      facts.forEach((fact, i) => {
        const at = START + SCAN * stages[i % stages.length];
        const term = fact.querySelector("dt");
        const detail = fact.querySelector("dd");
        tl.to(fact, { "--rule": 1, duration: 0.55, ease: "power2.inOut" }, at);
        tl.to(fact.querySelectorAll("path"), { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut" }, at + 0.03);
        if (term) tl.to(term, { autoAlpha: 1, y: 0, duration: 0.45 }, at + 0.03);
        if (detail) tl.to(detail, { autoAlpha: 1, y: 0, duration: 0.55 }, at + 0.08);
      });

      tl.to(beam, { autoAlpha: 0, duration: 0.35, ease: "power1.out" }, VERDICT);
      tl.to(frame, { autoAlpha: 0, scale: 1.02, duration: 0.5, ease: "power1.inOut" }, VERDICT + 0.1);
      tl.to(verdict, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.08 }, VERDICT + 0.06);
      if (stamp) tl.to(stamp, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.22, ease: "power2.in" }, STAMP);
      if (tick) tl.to(tick, { strokeDashoffset: 0, duration: 0.3, ease: "power2.out" }, STAMP + 0.154);
      /* the verdict stands, then the pass swings away with the scene */
      const panel = identity.querySelector("[data-panel]");
      if (panel) tl.to(panel, { autoAlpha: 0, y: -30, duration: 0.8, ease: "power2.in" }, END - 0.1);
      const lanyardEl = identity.querySelector(".identity__lanyard");
      if (lanyardEl) {
        /* Start explicitly from the resting, visible pass. With a plain `to`
           tween GSAP captures the flight-hidden state as its start value and
           writes visibility:hidden, which hides the pass for the whole check.
           immediateRender:false keeps it from touching the pass before the
           exit actually begins. */
        tl.fromTo(
          lanyardEl,
          { x: 0, y: 0, rotation: 0, autoAlpha: 1 },
          { x: "-16vw", y: "-34vh", rotation: -13, autoAlpha: 0, duration: 1.1, ease: "power2.in", immediateRender: false },
          END - 0.2
        );
      }
      tl.to({}, { duration: 0.001 }, EXIT - 0.001);

      /* pinned stage scrubbed by scroll on every viewport, so the check plays
         forward and in reverse in lockstep with the scrollbar (no manual
         seek / stale cache). On mobile this keeps the pass resting in the
         frame while the facts resolve, exactly like the desktop scene. */
      ScrollTrigger.create({
        trigger: identity,
        start: "top top",
        end: () => `+=${scrollFor(EXIT)}`,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        scrub: true,
        animation: tl,
        onUpdate: (self) => readout(self.progress * EXIT),
      });
      readout(0);
    }
  }

  /* Work: pinned 3D ring */
  const workSection = document.querySelector("#work");
  if (workSection) {
    const workStage = workSection.querySelector("[data-stage]");
    const orbit = workSection.querySelector("[data-orbit]");
    const ring = workSection.querySelector("[data-ring]");
    const floor = workSection.querySelector("[data-floor]");
    const rimPaths = Array.from(workSection.querySelectorAll("[data-floor-rim]"));
    const tickPaths = Array.from(workSection.querySelectorAll("[data-floor-ticks]"));
    const stations = Array.from(workSection.querySelectorAll("[data-floor-station]"));
    const lights = Array.from(workSection.querySelectorAll("[data-room-light]"));
    const hint = workSection.querySelector("[data-hint]");
    const roomDust = dustField(workSection.querySelector("[data-room-dust]"), 26);

    const items = Array.from(workSection.querySelectorAll("[data-card]")).map((slot) => ({
      slot,
      tilt: slot.querySelector("[data-tilt]"),
      layers: Array.from(slot.querySelectorAll("[data-layer]")),
      face: slot.querySelector("[data-face]"),
      shadow: slot.querySelector("[data-shadow]"),
      shadowShift: slot.querySelector("[data-shadow-shift]"),
      gloss: slot.querySelector("[data-gloss]"),
      spot: slot.querySelector("[data-spot]"),
      copy: slot.querySelector("[data-copy]"),
      mark: slot.querySelector("[data-mark]"),
      visible: undefined,
      z: undefined,
    }));

    const count = items.length;
    const step = (2 * Math.PI) / count;
    const MIN_SCALE = 0.78;
    const look = { cx: 0, cy: 0, lens: 1, below: 0, x: 0, y: 0, z: 0 };

    const setStyle = (el, prop, value) => {
      if (!el) return false;
      const cache = el.__cache || (el.__cache = {});
      if (cache[prop] === value) return false;
      cache[prop] = value;
      el.style[prop] = value;
      return true;
    };

    const project = (radius, theta) => {
      const a = look.x * radius * Math.sin(theta);
      const r = look.below - look.y + look.y * radius * Math.cos(theta);
      const depth = -look.z + look.z * radius * Math.cos(theta);
      const seen = look.lens / (look.lens - depth);
      return { x: look.cx + a * seen, y: look.cy + r * seen, seen };
    };
    const pair = (p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;

    let progress = 0;
    let render = null;
    const depths = items.map(() => 0);
    const order = items.map((_, i) => i);
    let active = -1;

    function layoutRing() {
      if (!orbit || !ring) return;
      const w = orbit.clientWidth;
      const h = orbit.clientHeight;
      if (!w || !h) return;

      let cardW;
      let finalH;
      if (w < 768) {
        /* portrait, one prominent card at a time (like the reference mobile) */
        cardW = Math.min(w - 40, 340);
        finalH = clamp(Math.max(cardW * 1.5, h * 0.55), 320, h * 0.66);
      } else {
        const cardH = clamp(Math.min(h * 0.56, w * 0.34, 560), 200, 560);
        cardW = cardH * 1.58;
        const maxW = Math.max(240, w - 32);
        if (cardW > maxW) {
          cardW = maxW;
        }
        finalH = cardW / 1.58;
      }

      ring.style.setProperty("--card-w", `${Math.round(cardW)}px`);
      ring.style.setProperty("--card-h", `${Math.round(finalH)}px`);
      ring.style.perspective = `${Math.round(cardW * 2.6)}px`;

      look.x = cardW * Math.max(0.72, 0.49 / Math.sin(step / 2));
      look.z = cardW * 0.42;
      look.y = finalH * 0.07;
      look.cx = w / 2;
      look.cy = h / 2;
      look.lens = Math.round(cardW * 2.3);
      look.below = finalH * 0.62;

      if (floor) floor.setAttribute("viewBox", `0 0 ${Math.round(w)} ${Math.round(h)}`);

      rimPaths.forEach((path, i) => {
        const radius = i === 0 ? 1 : 0.93;
        let d = "";
        for (let s = 0; s <= 120; s++) d += `${s ? "L" : "M"}${pair(project(radius, (s / 120) * Math.PI * 2))}`;
        path.setAttribute("d", `${d}Z`);
      });

      items.forEach((item) => (item.slot.__cache = {}));
      if (render) render(progress);
    }

    function drawFloor(rotation) {
      if (!tickPaths.length) return;
      let front = "";
      let back = "";
      for (let i = 0; i < 72; i++) {
        const theta = wrap((i / 72) * Math.PI * 2 - rotation * step);
        const inner = project(i % 9 === 0 ? 0.91 : 0.942, theta);
        const outer = project(0.985, theta);
        const seg = `M${pair(inner)}L${pair(outer)}`;
        if (Math.cos(theta) > 0) front += seg;
        else back += seg;
      }
      if (tickPaths[0]) tickPaths[0].setAttribute("d", front);
      if (tickPaths[1]) tickPaths[1].setAttribute("d", back);

      stations.forEach((dot, i) => {
        const theta = wrap((i - rotation) * step);
        const p = project((1 + 0.93) / 2, theta);
        dot.setAttribute("cx", p.x.toFixed(1));
        dot.setAttribute("cy", p.y.toFixed(1));
        dot.setAttribute("r", (3.4 * p.seen).toFixed(2));
        dot.toggleAttribute("data-front", Math.cos(theta) > Math.cos(step / 2));
      });
    }

    function drawScene(value) {
      progress = value;
      const rotation = value * (count - 1);
      let moved = false;

      items.forEach((item, index) => {
        const theta = wrap((index - rotation) * step);
        const cos = Math.cos(theta);
        const facing = (1 + cos) / 2;
        depths[index] = facing;

        const visibility = Math.max(0, facing) ** 0.35;
        const visible = visibility > 0.004;

        if (visible !== item.visible) {
          item.visible = visible;
          item.slot.style.visibility = visible ? "" : "hidden";
        }
        if (!visible) return;

        const scale = MIN_SCALE + (1 - MIN_SCALE) * facing;
        const transform =
          `translate3d(${(look.x * Math.sin(theta)).toFixed(2)}px, ${(-look.y * (1 - cos)).toFixed(2)}px, ${(-look.z * (1 - cos)).toFixed(2)}px) ` +
          `rotateY(${(16 * Math.sin(theta)).toFixed(3)}deg) ` +
          `scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)})`;

        if (setStyle(item.slot, "transform", transform)) moved = true;

        const opacity = visibility > 0.999 ? "" : visibility.toFixed(3);
        item.layers.forEach((layer) => setStyle(layer, "opacity", opacity));

        /* a CSS blur on every large card is costly to repaint on phones, so it
           only runs where there is GPU headroom */
        const blur = mediumQuery.matches
          ? 0.5 * Math.round(Math.min(4, 1.9 * ((1 - facing) / 0.5) ** 1.4) / 0.5)
          : 0;
        setStyle(item.face, "filter", blur === 0 ? "" : `blur(${blur}px)`);
        setStyle(item.shadow, "opacity", (facing ** 2.06).toFixed(3));
      });

      if (moved) drawFloor(rotation);

      order.sort((a, b) => depths[a] - depths[b]);
      order.forEach((index, position) => {
        const item = items[index];
        const z = String(position + 1);
        if (item.z !== z) {
          item.z = z;
          item.slot.style.zIndex = z;
        }
      });

      lights.forEach((light, index) => {
        const facing = (1 + Math.cos(wrap((index - rotation) * step))) / 2;
        light.style.opacity = (0.2 + 0.8 * facing ** 3).toFixed(3);
      });

      if (hint) hint.style.opacity = clamp(1 - rotation / 0.35, 0, 1).toFixed(3);

      const next = clamp(Math.round(rotation), 0, count - 1);
      if (next !== active) {
        active = next;
        if (workStage) workStage.dataset.active = String(next);
        items.forEach((item, index) => {
          item.slot.toggleAttribute("data-active", index === next);
          item.slot.toggleAttribute("data-near", Math.abs(index - next) === 1);
        });
      }

      if (roomDust) roomDust.draw(performance.now() / 1000, clamp(1 - value * 0.2, 0.4, 1), -rotation * 20);
    }
    render = drawScene;

    if (count) {
      layoutRing();
      drawScene(0);

      if (reduced) {
        items.forEach((item, index) => {
          item.slot.style.transform = `translate3d(${index * 130}px, 0, ${-index * 200}px)`;
          item.slot.style.opacity = index === 0 ? "1" : "0.15";
        });
        if (roomDust) roomDust.fit();
      } else {
        const pin = ScrollTrigger.create({
          trigger: workStage || orbit,
          start: "top top",
          end: () => `+=${scrollFor(Math.max(1, (count - 1) * 1.7))}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => drawScene(self.progress),
        });

        const setters = items.map((item) => ({
          tiltX: gsap.quickTo(item.tilt, "rotationX", { duration: 0.9, ease: "power3.out" }),
          tiltY: gsap.quickTo(item.tilt, "rotationY", { duration: 0.9, ease: "power3.out" }),
          shadowX: gsap.quickTo(item.shadowShift, "x", { duration: 1.1, ease: "power3.out" }),
          shadowY: gsap.quickTo(item.shadowShift, "y", { duration: 1.1, ease: "power3.out" }),
          glossX: gsap.quickTo(item.gloss, "xPercent", { duration: 1, ease: "power3.out" }),
          spotX: gsap.quickTo(item.spot, "x", { duration: 0.55, ease: "power3.out" }),
          spotY: gsap.quickTo(item.spot, "y", { duration: 0.55, ease: "power3.out" }),
          spotO: gsap.quickTo(item.spot, "opacity", { duration: 0.7, ease: "power3.out" }),
          copyX: gsap.quickTo(item.copy, "x", { duration: 1, ease: "power3.out" }),
          copyY: gsap.quickTo(item.copy, "y", { duration: 1, ease: "power3.out" }),
          markX: gsap.quickTo(item.mark, "x", { duration: 1.2, ease: "power3.out" }),
          markY: gsap.quickTo(item.mark, "y", { duration: 1.2, ease: "power3.out" }),
        }));

        const reset = (index) => {
          const set = setters[index];
          if (!set) return;
          [set.tiltX, set.tiltY, set.shadowX, set.shadowY, set.glossX, set.copyX, set.copyY, set.markX, set.markY].forEach((fn) => fn(0));
          set.spotO(0);
        };

        let hovered = -1;
        if (workStage) {
          workStage.addEventListener("pointermove", (event) => {
            if (active < 0 || event.pointerType === "touch") return;
            if (Math.abs(progress - active) > 0.2) return;
            const item = items[active];
            const set = setters[active];
            if (!item || !set) return;
            const rect = item.face.getBoundingClientRect();
            if (!rect.width) return;
            const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
            const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
            set.tiltX(-3 * ny);
            set.tiltY(3 * nx);
            set.shadowX(-16 * nx);
            set.shadowY(-9.6 * ny);
            set.glossX(46 * nx);
            set.copyX(4 * nx);
            set.copyY(3.2 * ny);
            set.markX(-7 * nx);
            set.markY(-4.2 * ny);
            set.spotX(event.clientX - rect.left);
            set.spotY(event.clientY - rect.top);
            const inside =
              event.clientX >= rect.left &&
              event.clientX <= rect.right &&
              event.clientY >= rect.top &&
              event.clientY <= rect.bottom;
            set.spotO(inside ? 1 : 0);
            hovered = active;
          });
          workStage.addEventListener("pointerleave", () => {
            if (hovered >= 0) reset(hovered);
            hovered = -1;
          });
        }

        const idle = items.map((item, index) => [
          gsap.fromTo(item.tilt, { y: 2.5 }, { y: -2.5, duration: 6.2 + 0.35 * index, ease: "sine.inOut", repeat: -1, yoyo: true, paused: true }),
          gsap.fromTo(item.gloss, { xPercent: -5 }, { xPercent: 6, duration: 10.5 + 0.6 * index, ease: "sine.inOut", repeat: -1, yoyo: true, paused: true }),
        ]);

        const setLive = (on) => idle.forEach((group) => group.forEach((tween) => (on ? tween.play() : tween.pause())));
        const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
        observer.observe(workStage || orbit);

        items.forEach((item, index) => {
          item.slot.addEventListener("click", (event) => {
            if (!item.slot.hasAttribute("data-near")) return;
            event.preventDefault();
            const target = pin.start + (index / Math.max(1, count - 1)) * (pin.end - pin.start);
            if (lenis) lenis.scrollTo(target, { duration: 1.2 });
            else window.scrollTo({ top: target, behavior: "smooth" });
          });
        });

        let ringW = window.innerWidth;
        let ringH = window.innerHeight;
        window.addEventListener("resize", () => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          if (w === ringW && Math.abs(h - ringH) < 120) return;
          ringW = w;
          ringH = h;
          layoutRing();
          drawScene(progress);
          if (roomDust) roomDust.fit();
        });
        ScrollTrigger.addEventListener("refresh", () => {
          layoutRing();
          if (roomDust) roomDust.fit();
        });
      }
    }
  }

  /* Process: paper cards flip in */
  const processSection = document.querySelector("#process");
  if (processSection && !reduced) {
    const steps = Array.from(processSection.querySelectorAll("[data-step]")).map((el, index) => ({
      el,
      sheet: el.querySelector("[data-sheet]"),
      shades: Array.from(el.querySelectorAll("[data-shade]")),
      glint: el.querySelector("[data-glint]"),
      near: el.querySelector("[data-shadow-near]"),
      far: el.querySelector("[data-shadow-far]"),
      words: Array.from(el.querySelectorAll("[data-words]")),
      side: index % 2 ? 1 : -1,
    }));

    const turnEase = gsap.parseEase("power1.out");
    const wordEase = gsap.parseEase("power3.out");
    const cacheMap = new WeakMap();
    const apply = (el, prop, value) => {
      if (!el) return;
      const store = cacheMap.get(el) || {};
      if (store[prop] === value) return;
      store[prop] = value;
      cacheMap.set(el, store);
      el.style[prop] = value;
    };

    const drawStep = (step, value) => {
      const turned = turnEase(clamp(value / 0.7, 0, 1));
      const away = 1 - turned;
      const fade = turnEase(clamp(value / 0.12, 0, 1));
      const rotY = 62 * step.side * away;
      const z = 170 * away;
      const y = 60 * away;

      apply(
        step.sheet,
        "transform",
        away < 0.0005 ? "" : `perspective(1300px) translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(3)}deg)`
      );
      apply(step.sheet, "opacity", fade > 0.999 ? "" : fade.toFixed(3));

      const shade = 0.22 * (1 - clamp(Math.cos((rotY * Math.PI) / 180), -1, 1));
      step.shades.forEach((el) => apply(el, "opacity", away < 0.0005 ? "0" : shade.toFixed(3)));

      const glint = Math.sin(Math.PI * turned) ** 2;
      const shift = step.side < 0 ? 1 - turned : turned;
      apply(step.glint, "opacity", glint < 0.001 ? "0" : (0.85 * glint).toFixed(3));
      apply(step.glint, "transform", `translate3d(${(-100 + 282 * shift).toFixed(1)}%, 0, 0)`);

      const depth = z / 170;
      apply(step.near, "opacity", depth < 0.001 ? "0" : (1 - depth).toFixed(3));
      apply(step.far, "opacity", depth < 0.001 ? "0" : (0.9 * depth).toFixed(3));

      step.words.forEach((word, i) => {
        const p = wordEase(clamp((value - 0.5 - i * 0.06) / 0.28, 0, 1));
        apply(word, "opacity", p > 0.999 ? "" : p.toFixed(3));
        apply(
          word,
          "transform",
          p > 0.999 ? "" : `perspective(520px) translate3d(0, ${(12 * (1 - p)).toFixed(2)}px, 0) rotateX(${(62 * (1 - p)).toFixed(2)}deg)`
        );
      });
    };

    steps.forEach((step) => {
      drawStep(step, 0);
      ScrollTrigger.create({
        trigger: step.el,
        start: "top 88%",
        end: "top 46%",
        onUpdate: (self) => drawStep(step, self.progress),
        onRefresh: (self) => drawStep(step, self.progress),
      });
    });
  }

  /* Contact */
  const contact = document.querySelector("#contact");
  if (contact) {
    const pen = contact.querySelector("[data-pen]");
    const words = Array.from(contact.querySelectorAll("[data-word]"));
    const links = Array.from(contact.querySelectorAll(".contact__links li"));
    const said = contact.querySelector("[data-said]");
    const badge = contact.querySelector("[data-contact-badge]");
    const badgeInner = contact.querySelector("[data-contact-inner]");

    contact.querySelectorAll('[data-for="email"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        if (!navigator.clipboard) return;
        event.preventDefault();
        navigator.clipboard.writeText("jibinedwin2003@gmail.com").then(
          () => {
            link.dataset.state = "done";
            if (said) said.textContent = "Email address copied.";
            window.setTimeout(() => {
              delete link.dataset.state;
              if (said) said.textContent = "";
            }, 1900);
          },
          () => {
            window.location.href = "mailto:jibinedwin2003@gmail.com";
          }
        );
      });
    });

    /* the closing pass hangs from exactly the same braided cord as the hero
       pass, instead of a separate flat ribbon */
    const ropeEl = contact.querySelector("[data-contact-rope]");
    if (ropeEl && typeof ropeEl.getContext === "function") {
      const ropeContext = ropeEl.getContext("2d");
      const paintContactRope = () => {
        const w = ropeEl.clientWidth;
        const h = ropeEl.clientHeight;
        if (!w || !h) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        ropeEl.width = Math.round(w * ratio);
        ropeEl.height = Math.round(h * ratio);
        ropeContext.setTransform(ratio, 0, 0, ratio, 0, 0);
        ropeContext.clearRect(0, 0, w, h);
        const a = clamp(((badge ? badge.offsetWidth : w) * 1.5) / 450, 0.6, 1.4);
        paintRope(ropeContext, w / 2, -30, w / 2, h - 10, 1.8 * a, -1.2 * a, a, -80);
      };
      paintContactRope();
      window.addEventListener("resize", paintContactRope);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(paintContactRope);
    }

    if (!reduced) {
      const contactFront = badge ? badge.querySelector(".pass__face--front") : null;
      const contactBack = badge ? badge.querySelector(".pass__face--back") : null;

      /* a turned-away face still receives pointer events in Chromium, so only
         the face the viewer can actually see may be interactive */
      const setContactFace = (showBack) => {
        if (!badge) return;
        badge.dataset.face = showBack ? "back" : "front";
        if (contactFront) contactFront.inert = showBack;
        if (contactBack) contactBack.inert = !showBack;
      };
      setContactFace(false);

      const syncContactFace = () => {
        if (!badgeInner) return;
        const rotation = Number(gsap.getProperty(badgeInner, "rotationY")) || 0;
        setContactFace(rotation > 90);
      };

      const mm = gsap.matchMedia();

      /* desktop: the closing scene pins and the pass turns where it hangs */
      mm.add("(min-width: 900px)", () => {
        gsap.set(words, { autoAlpha: 1, y: 22, filter: "blur(8px)" });
        gsap.set(links, { autoAlpha: 0, y: 14 });
        /* lowered from just above its resting place, so the pinned frame always
           has the pass in it rather than an empty strip of paper */
        if (badge) gsap.set(badge, { autoAlpha: 0, yPercent: -120, rotation: -4 });
        if (badgeInner) gsap.set(badgeInner, { rotationY: 0 });
        if (pen) gsap.set(pen, { strokeDasharray: 1, strokeDashoffset: 1 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: contact,
            start: "top top",
            end: () => `+=${scrollFor(2.4)}`,
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
          onUpdate: syncContactFace,
        });

        if (badge) tl.to(badge, { autoAlpha: 1, duration: 0.05 }, 0.02).to(badge, { yPercent: 0, rotation: 0, duration: 1.15, ease: "bounce.out" }, 0.02);
        tl.to(words, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.16, ease: "power2.out" }, 0.1);
        if (badgeInner) tl.to(badgeInner, { rotationY: 180, duration: 1.15, ease: "power2.inOut" }, 0.95);
        if (pen) tl.to(pen, { strokeDashoffset: 0, duration: 0.8, ease: "power1.inOut" }, 1.1);
        tl.to(links, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power2.out" }, 1.25);
      });

      /* phones: no pin and no drop - the scene plays as it scrolls in, so the
         viewport never holds an empty pinned frame */
      mm.add("(max-width: 899px)", () => {
        gsap.set(words, { autoAlpha: 1, y: 16, filter: "blur(6px)" });
        if (badge) gsap.set(badge, { autoAlpha: 0, yPercent: -120, rotation: -4 });
        if (badgeInner) gsap.set(badgeInner, { rotationY: 0 });
        if (pen) gsap.set(pen, { strokeDasharray: 1, strokeDashoffset: 1 });

        const tl = gsap.timeline({
          scrollTrigger: { trigger: contact, start: "top 72%", end: "top 4%", scrub: 0.5 },
          onUpdate: syncContactFace,
        });

        if (badge) tl.to(badge, { autoAlpha: 1, duration: 0.05 }, 0.02).to(badge, { yPercent: 0, rotation: 0, duration: 1.0, ease: "bounce.out" }, 0.02);
        tl.to(words, { y: 0, filter: "blur(0px)", duration: 0.85, stagger: 0.12, ease: "power2.out" }, 0.1);
        if (badgeInner) tl.to(badgeInner, { rotationY: 180, duration: 1, ease: "power2.inOut" }, 0.5);
        if (pen) tl.to(pen, { strokeDashoffset: 0, duration: 0.7, ease: "power1.inOut" }, 0.55);
      });
    }
  }

  /* Micro-interactions */
  const magnetic = document.querySelector("[data-magnetic]");
  if (magnetic && !reduced) {
    const knob = magnetic.querySelector(".btn-pill__knob");
    const pos = { x: 0, y: 0 };
    const write = () => {
      magnetic.style.translate = `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px`;
      if (knob) knob.style.translate = `${(pos.x * 0.5).toFixed(2)}px ${(pos.y * 0.5).toFixed(2)}px`;
    };
    const qx = gsap.quickTo(pos, "x", { duration: 0.7, ease: "power3.out", onUpdate: write });
    const qy = gsap.quickTo(pos, "y", { duration: 0.7, ease: "power3.out", onUpdate: write });

    window.addEventListener(
      "pointermove",
      (event) => {
        const rect = magnetic.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2 - pos.x);
        const dy = event.clientY - (rect.top + rect.height / 2 - pos.y);
        const pull = Math.max(0, 1 - Math.max(Math.abs(dx) - rect.width / 2, Math.abs(dy) - rect.height / 2, 0) / 90);
        qx(0.1 * dx * pull);
        qy(0.22 * dy * pull);
      },
      { passive: true }
    );
    document.documentElement.addEventListener("pointerleave", () => {
      qx(0);
      qy(0);
    });
  }

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Boot */
  const ready = Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]),
    new Promise((resolve) => window.setTimeout(resolve, 2400)),
  ]);

  ready.then(() => {
    ScrollTrigger.refresh();
    requestAnimationFrame(liftLoader);
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
