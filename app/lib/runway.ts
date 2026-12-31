// @ts-nocheck -- plain JavaScript, ported from the Smartduke Studio Liquid section.
// Browser only: Runway.tsx imports it after hydration.
import { CART_DRAWER_ID, openDialogFromLinkClick } from "~/lib/cart-drawer";
import { pickVariant } from "~/lib/product-options";
import { formatCents } from "~/lib/runway-looks";

/* The live look stands in front with one look on either side; the others wait out of sight.
   x: how far apart they stand in vw. shrink: how much smaller the side ones are. */
const WIDE = { x: 23.5, shrink: 1.7, blur: 5, turn: 18 };
const NARROW = { x: 36, shrink: 1.4, blur: 4, turn: 18 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a) * k;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* keyframes along a curve: where(k) gives { x, y, s, r, o, z } for k from 0 to 1 */
const along = (where) =>
  Array.from({ length: 31 }, (_, i) => {
    const p = where(i / 30);
    const frame = {
      transform: `translate(${p.x}px, ${p.y}px) rotate(${p.r || 0}deg) scale(${p.s})`,
    };
    if (p.o !== undefined) frame.opacity = p.o;
    if (p.z !== undefined) frame.zIndex = p.z;
    return frame;
  });
const HIDE_AFTER = 2600; // ms the bag stays after the last piece went in
/* ----- cloth -----
   A product picture as a piece of fabric: it waves by itself, more under the pointer, and can be
   grabbed. One hidden WebGL canvas draws every cloth; each cloth then copies its own picture. */
const VERT = `
  attribute vec2 aUv;
  uniform vec2 uSize, uView, uShift, uPointer, uVelocity;
  uniform float uTime, uHover, uGrab, uRelease;
  varying vec2 vUv;
  varying float vFold, vDepth;
  void main() {
    vUv = aUv;
    vec3 p = vec3((aUv - 0.5) * uSize, 0.0);
    float loose = 1.0 - smoothstep(0.08, 0.96, aUv.y); // the upper edge stays steady
    float power = uHover * 0.42 + uGrab + uRelease * 0.55;
    vec2 delta = aUv - uPointer;
    vec2 d = delta * vec2(1.0, 1.35);
    float grabFalloff = exp(-dot(d, d) * 15.0);
    float flow = sin(aUv.y * 7.2 - uTime * 1.8 + aUv.x * 3.4);
    float crossFlow = sin(aUv.y * 13.0 + aUv.x * 5.0 - uTime * 2.2);
    float fold = flow * 0.72 + crossFlow * 0.28;
    float traveling = sin(aUv.y * 8.0 - uTime * 3.4 + length(delta) * 5.0);
    float amplitude = power * loose;
    p.x += fold * 0.075 * amplitude + uVelocity.x * grabFalloff * loose * 0.12;
    p.y += traveling * 0.045 * amplitude + uVelocity.y * grabFalloff * loose * 0.09;
    p.z += (fold * 0.14 + traveling * 0.08) * amplitude + grabFalloff * uGrab * 0.22;
    vFold = fold * amplitude + grabFalloff * uGrab * 0.45;
    vDepth = p.z;
    gl_Position = vec4((p.xy + uShift) / uView * 2.0, 0.0, 1.0);
  }`;
const FRAG = `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;
  varying float vFold, vDepth;
  vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
  vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main() {
    vec2 uv = vUv;
    uv.x += sin(vUv.y * 10.0 - uTime * 2.0) * vFold * 0.012;
    uv.y += cos(vUv.x * 8.0 + uTime * 1.4) * vFold * 0.006;
    vec4 tex = texture2D(uMap, uv);
    if (tex.a < 0.02) discard;
    float crease = sin(vUv.y * 19.0 + vUv.x * 5.0 - uTime * 2.6 + vDepth * 12.0);
    float shade = 0.96 + crease * vFold * 0.17 + vDepth * 0.12;
    float edgeLight = 1.0 + max(crease, 0.0) * vFold * 0.08;
    vec3 c = toLinear(tex.rgb / tex.a) * shade * edgeLight;
    gl_FragColor = vec4(toSrgb(clamp(c, 0.0, 1.0)) * tex.a, tex.a);
  }`;
const COLS = 72,
  ROWS = 96;

const loom = {
  pictures: {},

  /* a picture ready to draw; clean is false when its server does not allow WebGL to read it */
  picture(url) {
    const open = (cors) =>
      new Promise((done, fail) => {
        const img = new Image();
        if (cors) img.crossOrigin = "anonymous";
        img.onload = () => done({ img, clean: cors });
        img.onerror = fail;
        img.src = url;
      });
    if (!this.pictures[url])
      this.pictures[url] = open(true)
        .catch(() => open(false))
        .catch(() => null);
    return this.pictures[url];
  },

  setup() {
    if (this.gl !== undefined) return this.gl;
    this.canvas = document.createElement("canvas");
    const gl = (this.gl = this.canvas.getContext("webgl2", { alpha: true, antialias: true }));
    if (!gl) return null;
    this.canvas.addEventListener("webglcontextlost", () => {
      this.gl = null;
    });
    const program = gl.createProgram();
    [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return (this.gl = null);
    gl.useProgram(program);
    const uvs = [],
      cells = [];
    for (let y = 0; y <= ROWS; y++)
      for (let x = 0; x <= COLS; x++) uvs.push(x / COLS, 1 - y / ROWS);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const a = y * (COLS + 1) + x,
          b = a + COLS + 1;
        cells.push(a, b, a + 1, b, b + 1, a + 1);
      }
    this.cells = cells.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cells), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "aUv");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.u = {};
    [
      "uSize",
      "uView",
      "uShift",
      "uPointer",
      "uVelocity",
      "uTime",
      "uHover",
      "uGrab",
      "uRelease",
    ].forEach((name) => {
      this.u[name] = gl.getUniformLocation(program, name);
    });
    return gl;
  },

  /* returns the WebGL canvas and where on it the cloth is */
  weave(cloth, w, h, size, view, shift) {
    const gl = this.setup(),
      u = this.u,
      picture = cloth.picture;
    if (!gl) return null;
    if (this.canvas.width < w) this.canvas.width = w;
    if (this.canvas.height < h) this.canvas.height = h;
    if (!picture.texture) {
      picture.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, picture.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, picture.texture);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uSize, size[0], size[1]);
    gl.uniform2f(u.uView, view[0], view[1]);
    gl.uniform2f(u.uShift, 0, shift);
    gl.uniform2f(u.uPointer, cloth.x, cloth.y);
    gl.uniform2f(u.uVelocity, cloth.vx, cloth.vy);
    gl.uniform1f(u.uTime, cloth.time);
    gl.uniform1f(u.uHover, cloth.hover);
    gl.uniform1f(u.uGrab, cloth.grab);
    gl.uniform1f(u.uRelease, cloth.release);
    gl.drawElements(gl.TRIANGLES, this.cells, gl.UNSIGNED_SHORT, 0);
    return this.canvas;
  },
};

class Cloth {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.pen = this.canvas.getContext("2d");
    Object.assign(this, {
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      hover: 0,
      wish: 0,
      grab: 0,
      release: 0,
      time: Math.random() * 9,
    });
  }

  async load(url) {
    this.url = url;
    const picture = await loom.picture(url);
    if (this.url === url) this.picture = picture;
    return picture;
  }

  /* let go, or a gust: the fabric swings and calms down */
  kick(vx) {
    this.release = 1;
    this.vx = vx || 0;
  }

  tick(dt) {
    this.time += dt * (6 + Math.min(1, Math.hypot(this.vx, this.vy)) * 0.4);
    this.hover += (this.wish - this.hover) * (1 - Math.pow(0.85, dt * 60));
    const calmer = Math.pow(0.88, dt * 60);
    this.vx *= calmer;
    this.vy *= calmer;
    if (!this.grab) this.release = Math.max(0, this.release - dt / 0.74);
  }

  /* the size of the picture inside a box, in CSS pixels */
  fit(boxW, boxH) {
    const { naturalWidth: iw, naturalHeight: ih } = this.picture.img;
    const k = Math.min(boxW / iw, boxH / ih);
    return [iw * k, ih * k];
  }

  /* the picture hangs from the top of the box; the canvas is a bit larger, with room to wave */
  draw(boxW, boxH, sharp) {
    if (!this.picture || boxW < 2 || boxH < 2) return;
    const room = boxW * 0.2;
    const w = boxW + room * 2,
      h = boxH + room * 2;
    const key = [boxW, boxH].join();
    if (this.key !== key) {
      this.key = key;
      Object.assign(this.canvas.style, {
        left: -room + "px",
        top: -room + "px",
        width: w + "px",
        height: h + "px",
      });
    }
    const px = Math.min(window.devicePixelRatio || 1, 2) * (sharp || 1);
    const W = Math.round(w * px),
      H = Math.round(h * px),
      pen = this.pen;
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    } else pen.clearRect(0, 0, W, H);
    const [pw, ph] = this.fit(boxW, boxH);
    const unit = Math.min(3.25 / pw, 4.15 / ph); // cloth units per CSS pixel
    const up = h / 2 - (room + ph / 2);
    const woven =
      this.picture.clean &&
      loom.weave(this, W, H, [pw * unit, ph * unit], [w * unit, h * unit], up * unit);
    if (woven) pen.drawImage(woven, 0, woven.height - H, W, H, 0, 0, W, H);
    else this.strips(W, H, pw * px, ph * px, unit / px, room * px);
  }

  /* without WebGL: the same waves, in thin strips */
  strips(w, h, sw, sh, unit, top) {
    const { img } = this.picture,
      pen = this.pen,
      n = 110;
    const power = this.hover * 0.42 + this.grab + this.release * 0.55;
    const row = img.naturalHeight / n,
      left = (w - sw) / 2;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n;
      const k = clamp((y - 0.08) / 0.88, 0, 1);
      const a = power * (1 - k * k * (3 - 2 * k));
      const near = Math.exp(-Math.pow((y - this.y) * 1.35, 2) * 15);
      const fold =
        Math.sin(y * 7.2 - this.time * 1.8 + 1.7) * 0.72 +
        Math.sin(y * 13 + 2.5 - this.time * 2.2) * 0.28;
      const dx = (fold * 0.075 * a + this.vx * near * 0.12) / unit;
      const y0 = top + (i * sh) / n + (Math.sin(y * 8 - this.time * 3.4) * -0.02 * a) / unit;
      pen.drawImage(img, 0, i * row, img.naturalWidth, row, left + dx, y0, sw, sh / n + 1.5);
      const shade = Math.sin(y * 19 + 2.5 - this.time * 2.6) * fold * a * 0.3;
      if (Math.abs(shade) > 0.01) {
        pen.globalCompositeOperation = "source-atop";
        pen.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.6})` : `rgba(0,0,0,${-shade})`;
        pen.fillRect(0, y0, w, sh / n + 0.4);
        pen.globalCompositeOperation = "source-over";
      }
    }
  }
}

class SoleneRunway extends HTMLElement {
  connectedCallback() {
    if (this.started) return;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.isConnected && this.start(), {
        once: true,
      });
    } else {
      this.start();
    }
  }

  disconnectedCallback() {
    if (this.abort) this.abort.abort();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    cancelAnimationFrame(this.wafting);
    if (this.eye) this.eye.disconnect();
    clearTimeout(this.idle);
    clearTimeout(this.toastTimer);
    clearTimeout(this.hideTimer);
    if (this.layer) this.layer.remove();
    this.layer = this.bag = null;
    this.busy = false;
    this.started = false;
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.root = this.querySelector(".rw");
    this.stage = this.querySelector(".rw-stage");
    this.figures = [...this.querySelectorAll(".rw-figure")];
    this.looks = [...this.querySelectorAll(".rw-look")];
    this.lists = this.looks.map((look) => [...look.querySelectorAll(".rw-piece")]);
    this.chip = this.querySelector(".rw-chip");
    this.ticks = [...this.querySelectorAll(".rw-ticks button")];
    this.words = [...this.querySelectorAll(".rw-words span")];
    this.toastBox = this.querySelector(".rw-toast");
    this.N = this.figures.length;
    if (!this.N) return;

    const N = this.N;
    this.base = 0; // the look chosen with arrows, ticks, clicks and drags
    this.walked = 0; // looks walked by scrolling the page
    this.pull = 0; // looks pulled by the hand right now
    this.turn = -1.2; // where the ring is; it follows base + walked + pull
    this.speed = 0;
    this.open = 0; // 0 to 1 while the looks arrive
    this.dragging = false;
    this.front = this.shown = 0;
    this.drag = null;
    this.basket = new Set(); // the pieces put in the bag with +, not yet in the cart
    this.mq = window.matchMedia("(max-width: 820px)");

    this.abort = new AbortController();
    const signal = this.abort.signal;
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal });

    on(this.mq, "change", () => this.wake());
    on(window, "resize", () => this.scrolled());
    on(window, "scroll", () => this.scrolled());
    this.stage.addEventListener("wheel", (e) => this.wheel(e), { signal, passive: false });
    on(this.root, "pointermove", (e) => this.follow(e));
    on(this.stage, "pointerdown", (e) => this.down(e));
    on(this.stage, "pointermove", (e) => this.move(e));
    on(this.stage, "keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        this.go(1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.go(-1);
      }
    });
    ["pointerup", "pointercancel", "blur"].forEach((type) => on(window, type, () => this.up()));

    this.figures.forEach((figure, i) => {
      on(figure, "click", () => {
        const d = Math.round(this.place(i, this.goal()));
        if (d && !this.dragged) this.go(d);
      });
    });
    this.querySelectorAll(".rw-piece").forEach((piece) => {
      on(piece.querySelector(".rw-add"), "click", () => this.toggle(piece));
      const groups = [...piece.querySelectorAll(".rw-sizes")].map((group) => [
        ...group.querySelectorAll("button"),
      ]);
      const variants = JSON.parse(piece.dataset.variants);
      const checked = (b) => b.getAttribute("aria-checked") === "true";
      groups.forEach((buttons, g) =>
        buttons.forEach((button) =>
          on(button, "click", () => {
            const chosen = groups.map((all) => all.find(checked)?.dataset.value);
            chosen[g] = button.dataset.value;
            const variant = pickVariant(variants, chosen, g);
            if (!variant) return;
            groups.forEach((all, i) =>
              all.forEach((b) =>
                b.setAttribute("aria-checked", String(b.dataset.value === variant.values[i])),
              ),
            );
            this.pick(piece, variant);
          }),
        ),
      );
    });
    this.hang(on);
    this.looks.forEach((look, i) => {
      const all = look.querySelector(".rw-all");
      const total = all.querySelector("[data-total]");
      total.dataset.text = total.textContent;
      on(all, "click", () => this.checkout(i));
    });
    this.querySelectorAll("[data-go]").forEach((b) =>
      on(b, "click", () => this.go(Number(b.dataset.go))),
    );
    this.ticks.forEach((b, i) => on(b, "click", () => this.goTo(i)));
    this.pin();
    this.scrolled();
    this.root.classList.add("is-ready");
    this.wake();
  }

  /* ----- the ring ----- */
  goal() {
    return this.base + this.walked + this.pull;
  }

  /* how many looks figure i stands from the front: negative is left, positive is right */
  place(i, turn) {
    const N = this.N;
    const v = (((i - turn) % N) + N) % N;
    return v > N / 2 ? v - N : v;
  }

  wake() {
    if (this.frame) return;
    this.last = performance.now();
    const tick = (now) => {
      const dt = clamp((now - this.last) / 1000, 0, 0.12);
      this.last = now;
      const goal = this.goal();
      if (calm()) {
        this.turn = goal;
        this.speed = 0;
        this.open = 1;
      } else {
        /* a spring with no bounce: quicker under the hand */
        const w = this.dragging ? 22 : 6.5;
        const parts = Math.ceil(dt / 0.016) || 1; // small steps, so slow screens keep the same pace
        for (let n = 0; n < parts; n++) {
          this.speed += ((w * w * (goal - this.turn) - 2 * w * this.speed) * dt) / parts;
          this.turn += (this.speed * dt) / parts;
        }
        this.open = Math.min(1, this.open + dt / 1.5);
      }
      const rest =
        this.open === 1 && Math.abs(goal - this.turn) < 0.0008 && Math.abs(this.speed) < 0.004;
      if (rest) {
        this.turn = goal;
        this.speed = 0;
      }
      this.render(rest);
      this.frame = rest ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  render(rest) {
    const N = this.N;
    const ring = this.mq.matches ? NARROW : WIDE;
    const front = ((Math.round(this.goal()) % N) + N) % N;
    const open = 1 - Math.pow(1 - this.open, 3);

    this.figures.forEach((figure, i) => {
      const v = this.place(i, this.turn);
      const angle = v * (N === 2 ? Math.PI : 1.257);
      const depth = (1 - Math.cos(angle)) / 2; // 0 in front, about 0.35 beside it
      /* two looks only: the second one stands to the side, not hidden behind the first */
      const side = N === 2 ? 0.95 * depth : Math.sin(angle);
      const edge = Math.min(1.75, N / 2);
      const seen = N === 2 ? 1 : clamp((edge - Math.abs(v)) / (edge - 1.1), 0, 1);
      const isFront = i === front && !this.dragging;
      const st = figure.style;
      st.setProperty("--x", (side * ring.x * open).toFixed(3));
      st.setProperty("--y", (-depth * 1.5 - (1 - open) * 4).toFixed(3));
      st.setProperty(
        "--s",
        ((1 / (1 + (N === 2 ? depth * 0.35 : depth) * ring.shrink)) * lerp(0.75, 1, open)).toFixed(
          4,
        ),
      );
      st.setProperty("--r", (side * ring.turn).toFixed(2) + "deg");
      st.setProperty("--b", Math.round(depth * ring.blur * 4) / 4 + "px");
      st.setProperty("--o", (open * seen).toFixed(3));
      st.pointerEvents = seen < 0.3 ? "none" : "";
      st.zIndex = Math.round(10 + Math.cos(angle) * 9);
      st.cursor = i === front ? "grab" : "pointer";
      if (figure.isLive !== isFront) {
        figure.isLive = isFront;
        figure.classList.toggle("is-front", isFront);
        figure.setAttribute("aria-hidden", String(!isFront));
      }
    });
    this.root.classList.toggle("is-drag", this.dragging);
    this.root.classList.toggle("is-moving", !rest);

    if (this.shown !== front) {
      this.front = this.shown = front;
      this.looks.forEach((el, i) => {
        el.hidden = i !== front;
      });
      this.words.forEach((el, i) => el.classList.toggle("is-on", i === front));
      const { tone } = this.looks[front].dataset;
      if (tone) this.root.style.setProperty("--glow", tone);
      else this.root.style.removeProperty("--glow");
      this.ticks.forEach((el, i) => {
        el.classList.toggle("is-on", i === front);
        el.setAttribute("aria-current", String(i === front));
      });
      this.unfold();
    }
  }

  go(d) {
    if (this.N < 2) return;
    this.base += d;
    this.wake();
  }

  goTo(i) {
    this.go(Math.round(this.place(i, Math.round(this.goal()))));
  }

  /* ----- scrolling the page turns the ring ----- */
  pin() {
    if (this.dataset.scroll !== "true" || this.N < 2) return;
    /* position: sticky does nothing inside a clipped wrapper, so leave those themes unpinned */
    for (let el = this.parentElement; el && el !== document.body; el = el.parentElement) {
      if (/hidden|auto|scroll/.test(getComputedStyle(el).overflow)) return;
    }
    this.style.setProperty("--walk", this.N - 1);
    this.classList.add("is-pinned");
  }

  scrolled() {
    if (!this.classList.contains("is-pinned")) return;
    const r = this.getBoundingClientRect();
    const room = r.height - this.root.offsetHeight;
    const p = room > 0 ? clamp(-r.top / room, 0, 1) * (this.N - 1) : 0;
    /* each look holds for a moment, then hands over to the next */
    const at = Math.min(Math.floor(p), this.N - 2);
    const t = clamp((p - at - 0.2) / 0.6, 0, 1);
    const walked = at + t * t * (3 - 2 * t);
    clearTimeout(this.idle);
    /* never stop halfway between two looks */
    this.idle = setTimeout(() => {
      this.walked = Math.round(walked);
      this.wake();
    }, 160);
    if (Math.abs(walked - this.walked) < 0.0005) return;
    this.walked = walked;
    this.wake();
  }

  /* ----- the pieces hang as cloth ----- */
  hang(on) {
    this.cloths = new Map();
    if (calm()) return;
    const REST = 0.4; // how much the cloth moves when nobody touches it (0: not at all, 1: as under the pointer)
    this.lists.flat().forEach((piece) => {
      const box = piece.querySelector(".rw-cloth");
      const img = box.querySelector("img");
      if (!img) return;
      const cloth = new Cloth();
      this.cloths.set(piece, cloth);
      cloth.box = box;
      cloth.source = img.src;
      cloth.wish = REST;
      cloth.canvas.setAttribute("aria-hidden", "true");
      let last = null;
      const uv = (e) => {
        const r = box.getBoundingClientRect();
        const [w, h] = cloth.picture ? cloth.fit(r.width, r.height) : [r.width, r.height];
        cloth.x = clamp((e.clientX - r.left - (r.width - w) / 2) / w, 0, 1);
        cloth.y = clamp(1 - (e.clientY - r.top) / h, 0, 1);
        return { w, h };
      };
      const drop = () => {
        if (!cloth.grab) return;
        cloth.grab = 0;
        cloth.kick(cloth.vx);
        box.classList.remove("is-held");
      };
      on(box, "pointerenter", () => {
        cloth.wish = 1;
      });
      on(box, "pointerleave", () => {
        cloth.wish = REST;
      });
      on(box, "pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        uv(e);
        cloth.vx = cloth.vy = cloth.release = 0;
        cloth.grab = 1;
        last = { x: e.clientX, y: e.clientY };
        box.classList.add("is-held");
        box.setPointerCapture(e.pointerId);
      });
      on(box, "pointermove", (e) => {
        const { w, h } = uv(e);
        if (!cloth.grab || !last) return;
        cloth.vx = clamp(((e.clientX - last.x) / w) * 7, -1, 1);
        cloth.vy = clamp((-(e.clientY - last.y) / h) * 7, -1, 1);
        last = { x: e.clientX, y: e.clientY };
      });
      on(box, "pointerup", drop);
      on(box, "pointercancel", drop);
    });
    this.unfold();
    /* draw only while the section is on screen */
    let then = 0;
    const waft = (now) => {
      const dt = clamp((now - then) / 1000, 0, 0.05);
      then = now;
      this.lists[this.front].forEach((piece) => {
        const cloth = this.cloths.get(piece);
        if (!cloth || !cloth.picture) return;
        cloth.tick(dt);
        cloth.draw(cloth.box.clientWidth, cloth.box.clientHeight);
      });
      this.wafting = requestAnimationFrame(waft);
    };
    this.eye = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(this.wafting);
      if (entry.isIntersecting) this.wafting = requestAnimationFrame(waft);
    });
    this.eye.observe(this.root);
  }

  /* a new look comes in: its pieces swing on the rail */
  unfold() {
    const load = (i) =>
      this.lists[(i + this.N) % this.N].map((piece) => {
        const cloth = this.cloths.get(piece);
        if (!cloth || cloth.asked) return;
        cloth.asked = true;
        cloth.load(cloth.source).then((picture) => {
          if (!picture) return;
          cloth.box.append(cloth.canvas);
          cloth.draw(cloth.box.clientWidth, cloth.box.clientHeight);
          cloth.box.classList.add("is-cloth");
          cloth.kick(0.8);
        });
      });
    load(this.front);
    this.lists[this.front].forEach((piece) => {
      const cloth = this.cloths.get(piece);
      if (cloth) cloth.kick(0.8);
    });
    load(this.front + 1); // the neighbours, ready for their turn
    load(this.front - 1);
  }

  /* a sideways swipe on a trackpad */
  wheel(e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (Math.abs(e.deltaX) < 12 || now - (this.swiped || 0) < 520) return;
    this.swiped = now;
    this.go(e.deltaX > 0 ? 1 : -1);
  }

  /* ----- pointer ----- */
  /* a round label under the pointer that says what a click or a drag does there */
  follow(e) {
    const text = e.pointerType === "mouse" ? this.hint(e.target) : "";
    this.chip.classList.toggle("is-on", Boolean(text));
    if (!text) return;
    const r = this.root.getBoundingClientRect();
    this.chip.textContent = text;
    this.chip.style.transform = `translate(${e.clientX - r.left + 26}px, ${e.clientY - r.top + 42}px)`;
  }

  hint(target) {
    if (this.dragging) return "Drag";
    const button = target.closest(".rw-add:not([disabled]), .rw-all");
    if (button) return button.getAttribute("aria-pressed") === "true" ? "Undo" : "Add";
    if (target.closest(".rw-cloth")) return "Grab";
    const figure = target.closest(".rw-figure");
    if (!figure || this.N < 2) return "";
    return figure.classList.contains("is-front") ? "Drag" : "View";
  }

  down(e) {
    this.dragged = false;
    if (this.N < 2) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    this.drag = { x: e.clientX, y: e.clientY, moved: false };
  }

  move(e) {
    const d = this.drag;
    if (!d) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      d.moved = true;
      this.dragged = true;
      this.dragging = true;
      this.stage.setPointerCapture(e.pointerId);
    }
    const width = this.root.clientWidth || 1;
    this.pull = clamp(-dx / (width * (this.mq.matches ? 0.36 : 0.22)), 1 - this.N, this.N - 1);
    this.wake();
  }

  up() {
    const d = this.drag;
    this.drag = null;
    if (!d || !d.moved) return;
    const pull = this.pull;
    this.pull = 0;
    this.dragging = false;
    this.base += Math.abs(pull) > 0.22 ? Math.round(pull) || Math.sign(pull) : 0;
    this.wake();
  }

  /* ----- buying ----- */
  pick(piece, variant) {
    piece.dataset.variant = variant.id;
    piece.dataset.price = variant.cents;
    piece.querySelector(".rw-price b").textContent = this.money(variant.cents);
    const reduced = variant.compareAtCents > variant.cents;
    const was = piece.querySelector(".rw-price s");
    was.textContent = reduced ? this.money(variant.compareAtCents) : "";
    was.hidden = !reduced;

    const img = piece.querySelector(".rw-cloth img");
    if (img && variant.image && variant.image !== img.src) {
      img.src = variant.image;
      const cloth = this.cloths.get(piece);
      if (cloth) {
        cloth.source = variant.image;
        void cloth.load(variant.image);
        cloth.kick(0.8);
      }
    }

    const i = this.lists.findIndex((list) => list.includes(piece));
    const total = this.looks[i].querySelector("[data-total]");
    const sum = this.lists[i]
      .filter((p) => p.dataset.available === "true")
      .reduce((n, p) => n + Number(p.dataset.price), 0);
    total.dataset.now = sum === Number(total.dataset.total) ? total.dataset.text : this.money(sum);
    this.label();
  }

  money(cents) {
    return formatCents(cents, this.dataset.currency);
  }

  /* the main button: buys the look, or whatever is waiting in the bag */
  label() {
    const sum = [...this.basket].reduce((n, p) => n + Number(p.dataset.price), 0);
    this.looks.forEach((look) => {
      const text = look.querySelector("[data-label]");
      const total = look.querySelector("[data-total]");
      if (!text.dataset.look) text.dataset.look = text.textContent;
      text.textContent = this.basket.size ? text.dataset.cartLabel : text.dataset.look;
      total.textContent = this.basket.size
        ? this.money(sum)
        : total.dataset.now || total.dataset.text;
    });
    this.lists.flat().forEach((piece) => {
      if (piece.dataset.available !== "true") return;
      const inside = this.basket.has(piece);
      const button = piece.querySelector(".rw-add");
      const adding = button.classList.contains("is-adding");
      button.textContent = adding ? "Adding" : inside ? "Added" : "Add";
      button.setAttribute("aria-pressed", String(inside));
    });
  }

  /* the red "Adding" while a piece is on its way */
  adding(piece, on) {
    piece.querySelector(".rw-add").classList.toggle("is-adding", on);
    this.label();
  }

  /* Add puts a piece in the bag, pressing it again takes it back out */
  toggle(piece) {
    if (this.busy) return;
    const title = piece.dataset.title;
    if (piece.querySelector(".rw-add").classList.contains("is-adding")) return;
    const out = this.basket.has(piece);
    if (out) this.basket.delete(piece);
    else this.basket.add(piece);
    this.label();
    this.say(title + (out ? " taken out of the bag" : " is in the bag"));
    this.showBag();
    if (!out) this.adding(piece, true);
    this.fly(piece, 0, out).then(() => {
      this.adding(piece, false);
      if (!this.busy) this.hideSoon();
    });
  }

  async checkout(i) {
    if (this.busy) return;
    const whole = !this.basket.size;
    const pieces = whole
      ? this.lists[i].filter((p) => p.dataset.available === "true")
      : [...this.basket];
    if (!pieces.length) {
      this.toast("Sold out");
      return;
    }

    this.busy = true;
    this.showBag();
    const sent = this.send(pieces).catch((error) => error);
    if (whole) {
      await Promise.all(
        pieces.map((p, n) => {
          this.adding(p, true);
          return this.fly(p, n * 180).then(() => this.adding(p, false));
        }),
      );
    } else await wait(calm() ? 0 : 420);
    const error = await sent;
    if (!this.isConnected) return;

    if (error) {
      this.bag.animate(
        {
          transform: ["none", "translateX(-12px)", "translateX(10px)", "translateX(-6px)", "none"],
        },
        { duration: 420 },
      );
      this.toast(error.message || "Could not add this to your cart");
      this.busy = false;
      this.hideSoon();
      return;
    }

    await this.flyToCart();
    const n = pieces.length;
    this.toast(n + (n === 1 ? " piece" : " pieces") + " added to your cart", true);
    this.basket.clear();
    this.label();
    this.busy = false;
  }

  /* the real add to cart */
  async send(pieces) {
    const lines = pieces.map((p) => ({ merchandiseId: p.dataset.variant, quantity: 1 }));
    /* before the cart has loaded, Shopify's default handler would run and hide the shopper's other lines */
    const updateCart = window.Shopify?.actions?.updateCart;
    if (this.dataset.cartReady !== "true" || !updateCart || updateCart.isDefault()) {
      throw new Error("Your cart is still loading. Please try again");
    }
    const { userErrors } = await updateCart({ lines });
    if (userErrors?.length) throw new Error(userErrors[0].message);
  }

  /* ----- the bag ----- */
  showBag() {
    clearTimeout(this.hideTimer);
    if (this.bag && !this.leaving) return;
    if (this.layer) this.layer.remove();
    this.leaving = false;
    const make = (name, parent) => {
      const el = document.createElement("div");
      el.className = name;
      parent.append(el);
      return el;
    };
    this.layer = make("slr-fly", document.body);
    this.layer.setAttribute("aria-hidden", "true");
    this.bag = make("slr-bag", this.layer);
    this.sides = [make("slr-bag-back", this.bag), make("slr-bag-front", this.bag)];

    /* beside the model, always inside the visible part of the page */
    const r = this.root.getBoundingClientRect();
    const small = this.mq.matches;
    const vh = window.innerHeight;
    const w = small ? Math.min(170, r.width * 0.42) : Math.max(170, Math.min(270, r.width * 0.18));
    const h = (w * 698) / 520;
    const top = r.top + r.height * (small ? 0.42 : 0.965) - h;
    this.bag.style.width = w + "px";
    this.bag.style.left = r.left + r.width * (small ? 0.7 : 0.535) - w / 2 + "px";
    this.bag.style.top = Math.max(90, Math.min(vh - h - 24, top)) + "px";
    this.sides.forEach((el) =>
      el.animate(
        calm()
          ? { opacity: [0, 1] }
          : [
              { opacity: 0, transform: "translateY(60px) scale(0.4)" },
              { opacity: 1, transform: "translateY(-10px) scale(1.06)", offset: 0.65 },
              { opacity: 1, transform: "none" },
            ],
        { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      ),
    );
  }

  hideSoon() {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hideBag(), HIDE_AFTER);
  }

  hideBag() {
    if (!this.bag) return;
    const layer = this.layer;
    this.leaving = true;
    this.bag
      .animate(
        calm()
          ? { opacity: [1, 0] }
          : { opacity: [1, 0], transform: ["none", "translateY(40px) scale(0.7)"] },
        { duration: 380, easing: "ease-in", fill: "forwards" },
      )
      .finished.then(
        () => {
          layer.remove();
          if (this.layer === layer) {
            this.layer = this.bag = null;
            this.leaving = false;
          }
        },
        () => {},
      );
  }

  /* one piece from its card into the bag, big to small (or back out again) */
  async fly(piece, delay, out) {
    const bag = this.bag,
      sides = this.sides;
    const hung = this.cloths.get(piece);
    if (!hung || calm()) return;
    const picture = await hung.load(hung.source);
    if (!picture || !bag.isConnected) return;

    /* a second cloth takes off from where the first one hangs */
    const spot = hung.box.getBoundingClientRect();
    const [w, h] = hung.fit(spot.width, spot.height);
    const to = bag.getBoundingClientRect();
    const tall = h / w;
    const wide = to.width * 0.8; // its size at scale 1
    const last = Math.min(0.42 * to.width, (0.66 * to.width) / tall) / wide; // small enough to vanish in the bag
    const cloth = new Cloth();
    cloth.picture = picture;
    cloth.time = hung.time;
    cloth.canvas.className = "slr-item";
    cloth.wish = cloth.hover = 1;
    cloth.grab = 0.75; // held by the shoulders, the rest trails behind
    cloth.y = 0.85;
    const sharp = Math.max(1, w / wide);
    cloth.draw(wide, wide * tall, sharp);
    cloth.canvas.style.left = cloth.canvas.style.top = 0;
    bag.append(cloth.canvas);
    let then = performance.now(),
      loop = 0,
      before = null;
    const wave = (now) => {
      const dt = clamp((now - then) / 1000, 0, 0.05);
      then = now;
      const r = cloth.canvas.getBoundingClientRect();
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      cloth.tick(dt);
      if (before && dt) {
        cloth.vx = clamp((before.x - x) / 14, -1, 1);
        cloth.vy = clamp((y - before.y) / 14, -1, 1);
      }
      before = { x, y };
      cloth.draw(wide, wide * tall, sharp);
      loop = requestAnimationFrame(wave);
    };
    wave(then);

    /* in the bag's own coordinates, by the middle of the picture */
    const a = {
      x: spot.left + spot.width / 2 - to.left,
      y: spot.top + h / 2 - to.top,
      s: w / wide,
    };
    const halfW = (wide * 1.4) / 2,
      halfH = (wide * tall + wide * 0.4) / 2;
    const over = last * 1.3; // its scale above the bag
    const mouth = { x: to.width * 0.52, y: to.height * 0.33 - (wide * tall * over) / 2 };
    const inside = to.height * 0.68;
    const peak = Math.min(a.y, mouth.y) - to.height * 0.12;
    const DROP = 0.7; // up to here it travels, from here it drops in behind the front panel
    const frames = along((k) => {
      const p = { z: k < DROP ? 3 : 1, r: Math.sin(k * Math.PI) * -10 };
      if (k < DROP) {
        const t = k / DROP,
          e = t * t * (3 - 2 * t);
        p.x = lerp(lerp(a.x, (a.x + mouth.x) / 2, e), lerp((a.x + mouth.x) / 2, mouth.x, e), e);
        p.y = lerp(lerp(a.y, peak, e), lerp(peak, mouth.y, e), e);
        p.s = t < 0.3 ? a.s * lerp(1, 1.15, t / 0.3) : lerp(a.s * 1.15, over, (t - 0.3) / 0.7);
      } else {
        const t = (k - DROP) / (1 - DROP);
        p.x = mouth.x;
        p.y = lerp(mouth.y, inside, t * t);
        p.s = lerp(over, last, t);
      }
      p.x -= halfW;
      p.y -= halfH;
      return p;
    });
    /* the one on the rail is gone meanwhile, then the next one hangs there */
    const gone = [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }];
    hung.canvas.animate(gone, { duration: 1600 + (delay || 0), delay: delay || 0 });
    const flight = cloth.canvas.animate(frames, {
      duration: 1250,
      delay: delay || 0,
      fill: "both",
      direction: out ? "reverse" : "normal",
    });
    await flight.finished.catch(() => {});
    cancelAnimationFrame(loop);
    cloth.canvas.remove();
    if (out) return;
    sides.forEach((el) =>
      el.animate(
        { transform: ["none", "scale(1.06, 0.93)", "scale(0.97, 1.04)", "none"] },
        { duration: 380, easing: "ease-out" },
      ),
    );
  }

  async flyToCart() {
    const icon = document.querySelector('header a[href$="/cart"]');
    const layer = this.layer,
      bag = this.bag;
    const from = bag.getBoundingClientRect();
    const r = icon && icon.getBoundingClientRect();
    /* header out of reach: leave through the top right corner */
    const to = r
      ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      : { x: document.documentElement.clientWidth - 50, y: -30 };
    const dx = to.x - (from.left + from.width / 2);
    const dy = to.y - (from.top + from.height / 2);
    const end = 26 / from.width;
    this.leaving = true;
    const frames = calm()
      ? { opacity: [1, 0] }
      : along((k) => {
          if (k < 0.2) {
            // a small dip, like taking a run-up
            const t = Math.sin((k / 0.2) * (Math.PI / 2));
            return { x: 0, y: 16 * t, s: lerp(1, 1.1, t), r: -4 * t, o: 1 };
          }
          const t = (k - 0.2) / 0.8,
            e = t * t * (3 - 2 * t);
          return {
            x: lerp(lerp(0, dx * 0.25, e), lerp(dx * 0.25, dx, e), e),
            y: lerp(lerp(16, dy * 0.95, e), lerp(dy * 0.95, dy, e), e),
            s: lerp(1.1, end, e),
            r: lerp(-4, 14, e),
            o: t > 0.93 ? lerp(1, 0, (t - 0.93) / 0.07) : 1,
          };
        });
    await bag
      .animate(frames, { duration: calm() ? 200 : 1150, fill: "forwards" })
      .finished.catch(() => {});
    layer.remove();
    if (this.layer === layer) {
      this.layer = this.bag = null;
      this.leaving = false;
    }
    if (icon && !calm()) {
      icon.animate({ scale: ["1", "1.3", "0.92", "1"] }, { duration: 460, easing: "ease-out" });
    }
  }

  /* for screen readers: the bag itself is only a picture */
  say(text) {
    const span = document.createElement("span");
    span.className = "rw-sr";
    span.textContent = text;
    this.toastBox.replaceChildren(span);
  }

  toast(text, linkToCart) {
    clearTimeout(this.toastTimer);
    const p = document.createElement("p");
    const span = document.createElement("span");
    span.textContent = text;
    p.append(span);
    if (linkToCart) {
      const a = document.createElement("a");
      a.href = "/cart";
      a.textContent = "View cart";
      a.addEventListener("click", (e) => openDialogFromLinkClick(e, CART_DRAWER_ID));
      p.append(a);
    } else {
      p.className = "is-note";
    }
    this.toastBox.replaceChildren(p);
    this.toastTimer = setTimeout(() => this.toastBox.replaceChildren(), 3200);
  }
}

if (!customElements.get("solene-runway")) customElements.define("solene-runway", SoleneRunway);
