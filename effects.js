// ===============================================
// effects.js
// The animations: a 3D rotating "core" on the login page,
// cards that tilt in 3D, confetti, numbers that count up,
// a glow that follows the mouse, and cards that fade in.
// If the computer is set to "reduce motion" we turn these off.
// ===============================================

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- 1. The 3D core (drawn on a <canvas>) ----------
// A sphere of dots with a glowing knot inside. We do the 3D maths ourselves:
// rotate each point, then make far points smaller (perspective).
function start3DCore(canvas) {
  const ctx = canvas.getContext("2d");
  let width = 0, height = 0;
  let mouseX = 0, mouseY = 0, turnX = 0, turnY = 0;
  let running = true;

  // Points spread evenly over a sphere ("Fibonacci sphere")
  const dots = [];
  const count = 380;
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    dots.push([Math.cos(angle) * r, y, Math.sin(angle) * r]);
  }

  // A "torus knot" - a loop that winds round itself
  const knot = [];
  for (let i = 0; i <= 300; i++) {
    const t = (i / 300) * Math.PI * 2;
    const r = 0.5 * (2 + Math.cos(3 * t)) / 3;
    knot.push([r * Math.cos(2 * t), 0.28 * Math.sin(3 * t), r * Math.sin(2 * t)]);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  window.addEventListener("pointermove", function (e) {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 0.9;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 0.6;
  });

  // colour goes from cyan (close) to purple to pink (far away)
  function depthColour(d, alpha) {
    const c1 = [34, 211, 238], c2 = [124, 92, 255], c3 = [236, 72, 153];
    const a = d < 0.5 ? c1 : c2, b = d < 0.5 ? c2 : c3;
    const t = d < 0.5 ? d * 2 : (d - 0.5) * 2;
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return "rgba(" + r + "," + g + "," + bl + "," + alpha + ")";
  }

  function project(p, spinY, spinX) {
    let x = p[0], y = p[1], z = p[2];
    // rotate round the Y axis
    let x2 = x * Math.cos(spinY) - z * Math.sin(spinY);
    let z2 = x * Math.sin(spinY) + z * Math.cos(spinY);
    // rotate round the X axis
    let y2 = y * Math.cos(spinX) - z2 * Math.sin(spinX);
    let z3 = y * Math.sin(spinX) + z2 * Math.cos(spinX);
    const size = Math.min(width, height) * 0.38;
    const perspective = 2.8 / (2.8 + z3);
    return { x: width / 2 + x2 * size * perspective, y: height / 2 + y2 * size * perspective, z: z3, scale: perspective };
  }

  function draw(time) {
    if (!running) return;
    const t = time / 1000;
    turnX += (mouseX - turnX) * 0.05;
    turnY += (mouseY - turnY) * 0.05;
    const spinY = t * 0.3 + turnX;
    const spinX = 0.4 + Math.sin(t * 0.25) * 0.25 + turnY;

    ctx.clearRect(0, 0, width, height);

    // soft glow behind
    const glow = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, Math.min(width, height) * 0.6);
    glow.addColorStop(0, "rgba(124,92,255,0.35)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // dots, far ones first so near ones are drawn on top
    const points = dots.map(function (d) { return project(d, spinY, spinX); });
    points.sort(function (a, b) { return b.z - a.z; });
    points.forEach(function (p) {
      const depth = (1 - p.z) / 2;
      ctx.fillStyle = depthColour(1 - depth, 0.25 + depth * 0.65);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6 * p.scale, 0, Math.PI * 2);
      ctx.fill();
    });

    // glowing knot, spinning the other way
    const k = knot.map(function (p) { return project(p, -spinY * 1.7, spinX + t * 0.2); });
    ctx.lineCap = "round";
    ctx.shadowBlur = 20;
    for (let i = 1; i < k.length; i++) {
      const colour = depthColour((k[i].z + 1) / 2, 1);
      ctx.strokeStyle = colour;
      ctx.shadowColor = colour;
      ctx.lineWidth = 3.5 * k[i].scale;
      ctx.beginPath();
      ctx.moveTo(k[i - 1].x, k[i - 1].y);
      ctx.lineTo(k[i].x, k[i].y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    if (!reduceMotion) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // return a function that stops the animation (used when we log in)
  return function stop() { running = false; };
}

// ---------- 2. 3D tilt on cards ----------
// Any element with data-tilt leans towards the mouse.
function setUpTilt() {
  if (reduceMotion) return;
  let current = null;

  document.addEventListener("pointermove", function (e) {
    const card = e.target.closest ? e.target.closest("[data-tilt]") : null;
    if (current && current !== card) {
      current.style.transform = "";
      current = null;
    }
    if (!card || card.classList.contains("dragging")) return;
    current = card;
    const box = card.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    const amount = Number(card.dataset.tilt) || 10;
    card.style.transform = "perspective(800px) rotateX(" + (-y * amount) + "deg) rotateY(" + (x * amount) + "deg) translateZ(10px)";
    card.style.setProperty("--shine-x", (x + 0.5) * 100 + "%");
    card.style.setProperty("--shine-y", (y + 0.5) * 100 + "%");
  });
}

// ---------- 3. A glow that follows the mouse around the page ----------
function setUpCursorGlow() {
  if (reduceMotion) return;
  const glow = document.getElementById("cursorGlow");
  if (!glow) return;
  document.addEventListener("pointermove", function (e) {
    glow.style.transform = "translate(" + (e.clientX - 200) + "px," + (e.clientY - 200) + "px)";
  });
}

// ---------- 4. Numbers that count up ----------
function countUp(element, target, format) {
  format = format || function (n) { return Math.round(n).toLocaleString("en-GB"); };
  if (reduceMotion) { element.textContent = format(target); return; }
  const start = performance.now();
  const duration = 1200;
  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3); // fast then slow
    element.textContent = format(target * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- 5. Confetti! (when a request is submitted) ----------
function confetti() {
  if (reduceMotion) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colours = ["#7c5cff", "#22d3ee", "#ec4899", "#f59e0b", "#a855f7", "#34d399"];
  const pieces = [];
  for (let i = 0; i < 160; i++) {
    pieces.push({
      x: canvas.width / 2,
      y: canvas.height / 2.5,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 4,
      size: Math.random() * 8 + 4,
      spin: Math.random() * 360,
      spinSpeed: (Math.random() - 0.5) * 20,
      colour: colours[i % colours.length]
    });
  }

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(function (p) {
      p.vy += 0.35; // gravity
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += p.spinSpeed;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin * Math.PI / 180);
      ctx.scale(1, Math.cos(p.spin * Math.PI / 90)); // makes it look like it's flipping in 3D
      ctx.fillStyle = p.colour;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    frame++;
    if (frame < 160) requestAnimationFrame(animate);
    else canvas.remove();
  }
  animate();
}

// ---------- 6. Cards fade and float in as they appear ----------
function revealCards(container) {
  const items = container.querySelectorAll(".reveal");
  items.forEach(function (item, i) {
    item.style.animationDelay = (i * 60) + "ms";
  });
}

// ---------- 7. Little popup message ("toast") ----------
function showToast(message, type) {
  const box = document.getElementById("toasts");
  const toast = document.createElement("div");
  toast.className = "toast " + (type || "success");
  toast.setAttribute("role", "status");
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(function () { toast.classList.add("leaving"); }, 2800);
  setTimeout(function () { toast.remove(); }, 3300);
}
