/* SPNCR-14 — a video display terminal that happens to be a portfolio.
   spsh is the shell: every section is a program, every link is a command. */
(() => {
  "use strict";

  /* ---------- elements ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;
  const screen = $("#screen");
  const raster = $("#raster");
  const term = $("#term");
  const out = $("#out");
  const form = $("#prompt");
  const input = $("#cmd");
  const beforeEl = $("#before");
  const cursorEl = $("#cursor");
  const afterEl = $("#after");
  const progEl = $("#prog");
  const clockEl = $("#clock");
  const baudEl = $("#baud-label");
  const phEl = $("#ph-label");
  const ghost = $("#ghost");
  const powerBtn = $("#power");
  const wakeBtn = $("#wake");
  const saver = $("#saver");
  const sndBtn = $('[data-run="sound"]');

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(pointer: coarse)");

  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const sess = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  /* ---------- state ---------- */
  const PHOSPHORS = {
    green: { code: "P1", label: "P1 green" },
    amber: { code: "P3", label: "P3 amber" },
    white: { code: "P4", label: "P4 white" },
  };
  const BAUDS = [300, 1200, 2400, 9600, 19200, 38400];
  const PS1 = "guest@spncr:~$";

  const state = {
    on: false,
    busy: false,
    skip: false,
    saving: false,
    page: "home",
    readme: -1,
    phosphor: PHOSPHORS[store.get("ph")] ? store.get("ph") : "green",
    baud: BAUDS.includes(+store.get("baud")) ? +store.get("baud") : 9600,
    sound: store.get("snd") === "on",
    fx: store.get("fx") === "off" ? "off" : "on",
    history: JSON.parse(sess.get("hist") || "[]"),
    hi: -1,
    draft: "",
    lastInput: performance.now(),
  };

  const instant = () => reduce.matches;

  /* ---------- content ---------- */
  const ART = {
    site: [
      " .--------------------.",
      " | .----------------. |",
      " | | .------------. | |",
      " | | | .--------. | | |",
      " | | | | $ _    | | | |",
      " | | | '--------' | | |",
      " | | '------------' | |",
      " | '----------------' |",
      " '--------------------'",
      "        _|____|_",
    ],
    pico: [
      "        .----[USB]----.",
      "  GP0 o-|  []         |-o VBUS",
      "  GP1 o-|             |-o VSYS",
      "  GND o-|   .-----.   |-o GND",
      "  GP2 o-|   |RP   |   |-o 3V3",
      "  GP3 o-|   | 2040|   |-o GP28",
      "  GP4 o-|   '-----'   |-o GP27",
      "  GND o-|             |-o GND",
      "  GP5 o-|  [BOOTSEL]  |-o GP26",
      "        '-------------'",
    ],
    todo: [
      " +--------------------------+",
      " | todo                 [x] |",
      " +--------------------------+",
      " | [x] design the data      |",
      " | [x] build the database   |",
      " | [x] Spring UI            |",
      " | [ ] stop adding features |",
      " +--------------------------+",
    ],
  };

  const PROJECTS = [
    {
      id: "portfolio-site",
      short: "site",
      title: "Portfolio website",
      stack: "HTML/CSS, JavaScript",
      tags: ["HTML/CSS", "JavaScript", "UI design", "Tailwind CSS (earlier versions)"],
      body: [
        "This is the website you're using right now.",
        "I've gone through a few versions of it. This one is a terminal you can type into.",
      ],
      src: "https://github.com/SpencerS04/portfolio-website",
      art: ART.site,
    },
    {
      id: "pico-controller",
      short: "pico",
      title: "Custom controller",
      stack: "Rust, Raspberry Pi Pico",
      tags: ["Rust", "Microcontroller programming", "Code efficiency"],
      body: [
        "A custom controller written in Rust, with a Raspberry Pi Pico for the hardware.",
        "It taught me a lot about working with hardware, and gave me a better understanding of programming microcontrollers.",
      ],
      art: ART.pico,
    },
    {
      id: "todo-list",
      short: "todo",
      title: "TODO list",
      stack: "PHP, Java (Spring)",
      tags: ["Data structures", "PHP", "Java UI (Spring)"],
      body: [
        "Maybe an overdone project, but it was still interesting to design.",
        "It gave me more practice with complex data structures and custom databases.",
      ],
      art: ART.todo,
    },
  ];

  // which skill shows up in which project (columns follow PROJECTS order)
  const SKILLS = [
    ["Java", [0, 0, 1]],
    ["HTML/CSS", [1, 0, 0]],
    ["JavaScript", [1, 0, 0]],
    ["Tailwind", [1, 0, 0]],
    ["Rust", [0, 1, 0]],
    ["PHP", [0, 0, 1]],
    ["React", [0, 0, 0]],
    ["MIPS asm", [0, 0, 0]],
  ];

  const LINES = {
    linkedin: { href: "https://www.linkedin.com/in/spencer-s04/", host: "linkedin.com/in/spencer-s04" },
    github: { href: "https://github.com/SpencerS04", host: "github.com/SpencerS04" },
    instagram: { href: "https://instagram.com/sstephen_14", host: "instagram.com/sstephen_14" },
  };

  /* ---------- 5x7 pixel font for banners ---------- */
  const FONT = {
    A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110",
    C: "01110100011000010000100001000101110", D: "11100100101000110001100011001011100",
    E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
    G: "01110100011000010111100011000101111", H: "10001100011000111111100011000110001",
    I: "01110001000010000100001000010001110", J: "00111000100001000010000101001001100",
    K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
    M: "10001110111010110101100011000110001", N: "10001100011100110101100111000110001",
    O: "01110100011000110001100011000101110", P: "11110100011000111110100001000010000",
    Q: "01110100011000110001101011001001101", R: "11110100011000111110101001001010001",
    S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100",
    U: "10001100011000110001100011000101110", V: "10001100011000110001100010101000100",
    W: "10001100011000110101101011010101010", X: "10001100010101000100010101000110001",
    Y: "10001100010101000100001000010000100", Z: "11111000010001000100010001000011111",
    0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110",
    2: "01110100010000100010001000100011111", 3: "11111000100010000010000011000101110",
    4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110",
    6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000",
    8: "01110100011000101110100011000101110", 9: "01110100011000101111000010001001100",
    " ": "00000000000000000000000000000000000", "!": "00100001000010000100001000000000100",
    "?": "01110100010000100010001000000000100", ".": "00000000000000000000000000110001100",
    "-": "00000000000000011111000000000000000", ":": "00000011000110000000011000110000000",
    "/": "00000000010001000100010001000000000", "'": "00100001000000000000000000000000000",
    "_": "00000000000000000000000000000011111", "#": "01010111110101001010111110101000000",
    "<": "00010001000100010000010000010000010", ">": "01000001000001000001000100010001000",
  };

  /* ---------- small helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const frag = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; };
  const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
  const scrollDown = () => { term.scrollTop = term.scrollHeight; };

  // sleeps resolve early when the visitor skips
  const sleepers = new Set();
  function wait(ms) {
    if (state.skip || instant()) return Promise.resolve();
    return new Promise((resolve) => {
      const s = { resolve, t: setTimeout(() => { sleepers.delete(s); resolve(); }, ms) };
      sleepers.add(s);
    });
  }
  function skipNow() {
    if (!state.busy) return;
    state.skip = true;
    sleepers.forEach((s) => { clearTimeout(s.t); s.resolve(); });
    sleepers.clear();
  }

  /* ---------- sound (off until asked for) ---------- */
  let ac = null;
  function audio() {
    if (!state.sound) return null;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch { return null; }
  }
  function tone(freq, dur, { type = "square", vol = 0.03, at = 0, slide = 0 } = {}) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + at;
    const o = a.createOscillator(); const g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, { vol = 0.06, freq = 2400, q = 1.2, at = 0 } = {}) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + at;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t0);
  }
  const sfx = {
    key: () => noise(0.018, { vol: 0.09, freq: 2000 + Math.random() * 900 }),
    enter: () => { noise(0.03, { vol: 0.12, freq: 1400 }); },
    beep: () => tone(988, 0.11, { vol: 0.025 }),
    on: () => { noise(0.25, { vol: 0.12, freq: 120, q: 0.6 }); tone(15600, 0.9, { type: "sine", vol: 0.004, at: 0.05 }); },
    off: () => tone(220, 0.35, { type: "sine", vol: 0.05, slide: 40 }),
    degauss: () => { tone(60, 0.9, { type: "sawtooth", vol: 0.035, slide: 30 }); noise(0.5, { vol: 0.05, freq: 300, q: 0.4 }); },
    dtmf: (digit, at) => {
      const rows = { 1: 697, 2: 697, 3: 697, 4: 770, 5: 770, 6: 770, 7: 852, 8: 852, 9: 852, 0: 941 };
      const cols = { 1: 1209, 2: 1336, 3: 1477, 4: 1209, 5: 1336, 6: 1477, 7: 1209, 8: 1336, 9: 1477, 0: 1336 };
      tone(rows[digit], 0.08, { type: "sine", vol: 0.04, at });
      tone(cols[digit], 0.08, { type: "sine", vol: 0.04, at });
    },
  };

  /* ---------- output ---------- */

  // Collect text nodes and self-animating elements in reading order.
  function collect(node, list) {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) list.push(c);
      else if (c.nodeType === 1) {
        if (c.matches("[data-instant], .banner")) list.push(c);
        else if (!c.matches(".sr-only")) collect(c, list);
      }
    }
    return list;
  }

  function srText(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return c.textContent.replace(/\s+/g, " ").trim();
  }

  function prepDhl(el) {
    el.querySelectorAll(".dhl").forEach((h) => {
      if (h.dataset.ready) return;
      const t = esc(h.textContent.trim());
      h.innerHTML = `<span class="sr-only">${t}</span><span class="t" aria-hidden="true">${t}</span><span class="b" aria-hidden="true">${t}</span>`;
      h.dataset.ready = "1";
    });
  }

  // Print at the current baud rate, with a block cursor riding the text.
  async function print(content, { cls = "", gap = false } = {}) {
    const block = document.createElement("div");
    if (cls) block.className = cls;
    if (gap) block.classList.add("gap");
    block.append(typeof content === "string" ? frag(content) : content);
    prepDhl(block);

    // Screen readers get the whole block at once; the visible copy is
    // hidden from them only while it is still being typed.
    announce(srText(block));
    block.setAttribute("aria-hidden", "true");

    const steps = collect(block, []);
    const texts = steps.map((n) => {
      if (n.nodeType !== 3) { n.classList.add("pending"); return null; }
      const inPre = n.parentElement && n.parentElement.closest("pre");
      const t = inPre ? n.data : n.data.replace(/\s+/g, " ");
      n.data = "";
      return t;
    });

    out.append(block);
    scrollDown();

    const caret = document.createElement("span");
    caret.className = "typing-cursor";
    caret.setAttribute("aria-hidden", "true");

    let budget = 0;
    let last = performance.now();
    // each text node continues from the last one's leftover time
    for (let i = 0; i < steps.length; i++) {
      const n = steps[i];
      if (texts[i] === null) {
        n.classList.remove("pending");
        n.classList.add("in");
        continue;
      }
      const full = texts[i];
      if (!full.trim() || state.skip || instant()) { n.data = full; continue; }
      n.after(caret);
      let pos = 0;
      while (pos < full.length) {
        if (state.skip || instant()) { pos = full.length; break; }
        if (budget < 1) {
          await nextFrame();
          const now = performance.now();
          budget += Math.min(0.25, (now - last) / 1000) * (state.baud / 10);
          last = now;
        }
        const k = Math.min(Math.floor(budget), full.length - pos);
        if (k > 0) {
          budget -= k;
          pos += k;
          n.data = full.slice(0, pos);
          scrollDown();
        }
      }
      n.data = full;
    }
    caret.remove();
    block.removeAttribute("aria-hidden");
    scrollDown();
    return block;
  }

  const line = (html, cls = "") => print(`<div>${html}</div>`, { cls });

  const announcer = $("#announce");
  function announce(text) {
    if (!text) return;
    announcer.textContent = "";
    requestAnimationFrame(() => { announcer.textContent = text; });
  }

  function echo(cmd) {
    const d = document.createElement("div");
    d.className = "echo";
    d.innerHTML = `<span class="ps1">${PS1}</span> ${esc(cmd)}`;
    out.append(d);
    scrollDown();
  }

  // Clearing leaves a fading afterimage, like a slow phosphor.
  function clearScreen() {
    if (out.childElementCount && !instant() && state.fx === "on") {
      const sr = screen.getBoundingClientRect();
      const tr = term.getBoundingClientRect();
      Object.assign(ghost.style, {
        left: `${tr.left - sr.left}px`, top: `${tr.top - sr.top}px`,
        width: `${tr.width}px`, height: `${tr.height}px`,
      });
      const inner = document.createElement("div");
      inner.className = "out";
      inner.style.cssText = `padding:${getComputedStyle(term).padding};transform:translateY(${-term.scrollTop}px)`;
      inner.innerHTML = out.innerHTML;
      inner.querySelectorAll(".sr-only").forEach((n) => n.remove());
      ghost.replaceChildren(inner);
      ghost.classList.remove("fade");
      void ghost.offsetWidth;
      ghost.classList.add("fade");
    }
    out.replaceChildren();
    term.scrollTop = 0;
  }

  function setProg(name) { progEl.textContent = name; }

  /* ---------- pixel banner ---------- */
  function banner(lines, { small = false, label = "" } = {}) {
    lines = lines.map((l) => l.toUpperCase().split("").filter((c) => FONT[c]).join(""));
    const cols = Math.max(...lines.map((l) => l.length)) * 6;
    const W = cols;
    const H = lines.length * 9 - 1;
    const lit = Array.from({ length: H }, () => new Array(W).fill(0));
    lines.forEach((l, li) => {
      [...l].forEach((ch, ci) => {
        const g = FONT[ch];
        for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
          if (g[r * 5 + c] === "1") lit[li * 9 + r][ci * 6 + c] = 1;
        }
      });
    });
    const el = document.createElement("div");
    el.className = "banner" + (small ? " small" : "");
    el.style.setProperty("--w", W);
    el.setAttribute("aria-hidden", "true");
    const total = W * H;
    const html = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (lit[r][c]) {
        html.push(`<span class="px on" style="--x:${c};--y:${r};--d:${((r * W + c) / total * 1.1).toFixed(3)}s"></span>`);
      } else if (r > 0 && c > 0 && lit[r - 1][c - 1]) {
        html.push('<span class="px sh"></span>');
      } else html.push('<span class="px"></span>');
    }
    el.innerHTML = html.join("");
    if (instant()) el.querySelectorAll(".on").forEach((p) => p.style.setProperty("--d", "0s"));

    // the pixels lean toward the pointer, like a magnet near the tube
    if (!instant() && CSS.supports("width", "hypot(1px, 1px)")) {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const cell = r.width / W;
        el.style.setProperty("--mx", ((e.clientX - r.left) / cell).toFixed(2));
        el.style.setProperty("--my", ((e.clientY - r.top) / cell).toFixed(2));
        el.classList.add("near");
      });
      el.addEventListener("pointerleave", () => el.classList.remove("near"));
    }
    const wrap = document.createElement("div");
    if (label) wrap.innerHTML = `<span class="sr-only">${esc(label)}</span>`;
    wrap.append(el);
    return wrap;
  }

  // split free text into lines that fit the screen
  function wrapForBanner(text, small) {
    const cell = small ? 9 : 15;
    const avail = term.clientWidth - 24;
    const per = Math.max(3, Math.floor(avail / (cell * 6)));
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    for (const w of words) {
      for (let i = 0; i < w.length; i += per) {
        const part = w.slice(i, i + per);
        if (!cur) cur = part;
        else if ((cur + " " + part).length <= per) cur += " " + part;
        else { lines.push(cur); cur = part; }
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }

  /* ---------- pages ---------- */
  const cmdBtn = (run, label = run) => `<button type="button" class="cmd" data-run="${esc(run)}">${esc(label)}</button>`;

  async function home() {
    state.page = "home";
    setProg("SPSH");
    const h = document.createElement("h1");
    h.className = "sr-only";
    h.textContent = "Spencer Stephen";
    out.append(h);
    const b = banner(["Spencer", "Stephen"]);
    out.append(b);
    scrollDown();
    await wait(1250);
    await print(`<p class="hot">I code things sometimes.</p>`);
    await print(
      `<p>Third-year computer science student. This is my terminal: type a command and press enter, or pick one.</p>
       <div class="cmds">${cmdBtn("about")}${cmdBtn("projects")}${cmdBtn("skills")}${cmdBtn("contact")}${cmdBtn("help")}</div>`,
      { gap: true },
    );
  }

  async function about() {
    state.page = "about";
    setProg("ABOUT.TXT");
    await print($("#t-about").content.cloneNode(true));
  }

  async function projects() {
    state.page = "projects";
    setProg("~/PROJECTS");
    const rows = PROJECTS.map((p, i) =>
      `<button type="button" class="row" data-run="open ${i + 1}"><span>${i + 1}</span><span>${esc(p.id)}/</span><span class="dim">${esc(p.stack)}</span></button>`,
    ).join("");
    await print(`
      <section class="page">
        <h2 class="dhl" data-instant>Projects</h2>
        <div class="dir">
          <div class="row head" aria-hidden="true"><span>#</span><span>name</span><span>built with</span></div>
          ${rows}
        </div>
        <p class="dim">Choose a row, or type open and a number.</p>
      </section>`);
  }

  async function openProject(n) {
    const p = PROJECTS[n];
    state.page = "readme";
    state.readme = n;
    setProg(`~/PROJECTS/${p.id.toUpperCase()}/README`);
    const prev = (n + PROJECTS.length - 1) % PROJECTS.length;
    const next = (n + 1) % PROJECTS.length;
    await print(`
      <section class="page">
        <h2 class="dhl" data-instant>${esc(p.title)}</h2>
        <div class="readme">
          <div>
            ${p.body.map((t) => `<p>${esc(t)}</p>`).join("")}
            <p><span class="dim">Skills used:</span> ${p.tags.map(esc).join(", ")}</p>
            ${p.src ? `<p><span class="dim">Source:</span> <a href="${p.src}" target="_blank" rel="noopener">${esc(p.src.replace("https://", ""))}</a></p>` : ""}
            <div class="cmds">${cmdBtn(`open ${prev + 1}`, "previous")}${cmdBtn(`open ${next + 1}`, "next")}${cmdBtn("projects", "all projects")}</div>
          </div>
          <pre aria-hidden="true">${esc(p.art.join("\n"))}</pre>
        </div>
      </section>`);
  }

  async function skills() {
    state.page = "skills";
    setProg("SKILLS.DB");
    const head = `<span class="h">language</span>${PROJECTS.map((p) => `<span class="h">${esc(p.short)}</span>`).join("")}`;
    const rows = SKILLS.map(([name, used]) =>
      `<span>${esc(name)}</span>${used.map((u, i) => `<span><span class="pip${u ? " on" : ""}" title="${u ? `used in ${PROJECTS[i].id}` : ""}"></span><span class="sr-only">${u ? "used in " + PROJECTS[i].title : ""}</span></span>`).join("")}`,
    ).join("");
    await print(`
      <section class="page">
        <h2 class="dhl" data-instant>Skills</h2>
        <p>What I've been writing lately, and where it shows up.</p>
        <div class="matrix">${head}${rows}</div>
        <p class="dim">React and MIPS Assembly don't have a project here yet.</p>
        <div class="cmds">${cmdBtn("open 1", "site")}${cmdBtn("open 2", "pico")}${cmdBtn("open 3", "todo")}</div>
      </section>`);
  }

  async function contact() {
    state.page = "contact";
    setProg("CONTACT");
    await print($("#t-contact").content.cloneNode(true));
  }

  async function dial(name, open) {
    const l = LINES[name];
    if (!l) return line(`dial: no line called ${esc(name)}. Try linkedin, github or instagram.`, "err");
    setProg("MODEM");
    const digits = [...l.host].map((c) => c.charCodeAt(0) % 10).slice(0, 7);
    digits.forEach((d, i) => sfx.dtmf(d, i * 0.1));
    await line(`<span class="modem">ATDT ${digits.join("")}</span>`);
    await wait(instant() ? 0 : 700);
    await line(`<span class="modem">RINGING</span>`);
    await wait(450);
    sfx.beep();
    await line(`<span class="hot">CONNECT ${state.baud}</span> <span class="dim">${esc(l.host)}</span>`);
    if (open) window.open(l.href, "_blank", "noopener");
  }

  const HELP = [
    ["about", "about", "who I am"],
    ["projects", "projects", "things I've built"],
    ["open <n>", "open 1", "read one project"],
    ["skills", "skills", "languages, and where I used them"],
    ["contact", "contact", "where to find me"],
    ["phosphor", "phosphor", "switch screen color: green, amber, white"],
    ["baud <rate>", "baud", "change how fast text arrives"],
    ["sound", "sound", "key clicks and beeps, on or off"],
    ["fx", "fx", "scanlines and flicker, on or off"],
    ["banner <text>", "banner hello", "print text in big pixels"],
    ["degauss", "degauss", "shake the picture clean"],
    ["clear", "clear", "clear the screen (ctrl+l)"],
    ["reboot", "reboot", "restart the terminal"],
    ["exit", "exit", "switch it off"],
  ];

  async function help() {
    state.page = "help";
    setProg("HELP");
    await print(`
      <section class="page">
        <h2 class="dhl" data-instant>Help</h2>
        <div class="help">
          ${HELP.map(([n, run, d]) => `<div>${cmdBtn(run, n)}</div><div class="dim">${esc(d)}</div>`).join("")}
        </div>
        <p class="dim">Up and down recall earlier commands. Tab completes. Any key skips the typing.</p>
      </section>`);
  }

  /* ---------- effects ---------- */
  function degauss() {
    sfx.degauss();
    if (instant() || state.fx === "off") return;
    raster.classList.remove("degauss");
    void raster.offsetWidth;
    raster.classList.add("degauss");
  }
  raster.addEventListener("animationend", (e) => { if (e.animationName === "degauss") raster.classList.remove("degauss"); });

  function applyPhosphor() {
    root.dataset.phosphor = state.phosphor;
    phEl.textContent = PHOSPHORS[state.phosphor].code;
    const c = { green: "#020904", amber: "#0a0602", white: "#05070b" }[state.phosphor];
    document.querySelector('link[rel="icon"]').href =
      `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='${c}'/><rect x='4' y='3' width='6' height='10' fill='${getComputedStyle(root).getPropertyValue("--ph").trim() || "#5cff8a"}'/></svg>`)}`;
  }
  function applyBaud() { baudEl.textContent = `${state.baud} baud`; }
  function applySound() { sndBtn.setAttribute("aria-pressed", String(state.sound)); }
  function applyFx() { root.dataset.fx = state.fx; }

  /* ---------- commands ---------- */
  const COMMANDS = {
    help: async () => { clearScreen(); await help(); },
    about: async () => { clearScreen(); await about(); },
    projects: async () => { clearScreen(); await projects(); },
    ls: async (a) => {
      if (a[0] && /proj/.test(a[0])) return COMMANDS.projects();
      await line(`about.txt   ${cmdBtn("projects", "projects/")}   skills.db   contact`);
    },
    cd: async (a) => {
      if (!a[0] || a[0] === "~" || a[0] === "..") return line("", "");
      if (/proj/.test(a[0])) return COMMANDS.projects();
      const n = PROJECTS.findIndex((p) => a[0].replace(/\/$/, "").endsWith(p.id));
      if (n >= 0) return COMMANDS.open([String(n + 1)]);
      return line(`cd: ${esc(a[0])}: no such directory`, "err");
    },
    cat: async (a) => {
      const f = (a[0] || "").toLowerCase();
      if (f.startsWith("about")) return COMMANDS.about();
      if (f.startsWith("skills")) return COMMANDS.skills();
      if (f.startsWith("contact")) return COMMANDS.contact();
      if (f.includes("readme") && state.readme >= 0) return COMMANDS.open([String(state.readme + 1)]);
      return line(`cat: ${esc(a[0] || "")}: no such file. Try ${cmdBtn("ls")}.`, "err");
    },
    open: async (a) => {
      const arg = (a[0] || "").toLowerCase();
      let n = /^\d+$/.test(arg) ? +arg - 1 : PROJECTS.findIndex((p) => p.id.startsWith(arg) || p.id.includes(arg));
      if (!arg) return line(`open: which one? ${PROJECTS.map((p, i) => cmdBtn(`open ${i + 1}`, String(i + 1))).join(" ")}`, "err");
      if (!(n >= 0 && n < PROJECTS.length)) return line(`open: there's no project ${esc(arg)}. There are ${PROJECTS.length}: ${cmdBtn("projects")}`, "err");
      clearScreen();
      await openProject(n);
    },
    skills: async () => { clearScreen(); await skills(); },
    contact: async () => { clearScreen(); await contact(); },
    dial: async (a) => dial((a[0] || "").toLowerCase(), a[1] !== "--link"),
    linkedin: async () => dial("linkedin", true),
    github: async () => dial("github", true),
    instagram: async () => dial("instagram", true),
    clear: async () => clearScreen(),
    cls: async () => clearScreen(),
    home: async () => { clearScreen(); await home(); },
    phosphor: async (a) => {
      const names = Object.keys(PHOSPHORS);
      const want = (a[0] || "").toLowerCase();
      const map = { p1: "green", p3: "amber", p4: "white", g: "green", a: "amber", w: "white" };
      const next = names.includes(want) ? want : map[want] || (want ? null : names[(names.indexOf(state.phosphor) + 1) % names.length]);
      if (!next) return line(`phosphor: pick green, amber or white`, "err");
      state.phosphor = next;
      store.set("ph", next);
      degauss();
      applyPhosphor();
      await line(`<span class="dim">phosphor</span> ${PHOSPHORS[next].label}`);
    },
    color: (a) => COMMANDS.phosphor(a),
    baud: async (a) => {
      const want = +(a[0] || 0);
      if (!a[0]) {
        return line(`<span class="dim">line speed</span> ${state.baud} <span class="dim">baud. Set it:</span> ${BAUDS.map((b) => cmdBtn(`baud ${b}`, String(b))).join(" ")}`);
      }
      if (!BAUDS.includes(want)) return line(`baud: use one of ${BAUDS.join(", ")}`, "err");
      state.baud = want;
      store.set("baud", String(want));
      applyBaud();
      await line(`<span class="dim">line speed set to</span> ${want} <span class="dim">baud. This sentence arrived at that speed.</span>`);
    },
    sound: async (a) => {
      const v = (a[0] || "").toLowerCase();
      state.sound = v === "on" ? true : v === "off" ? false : !state.sound;
      store.set("snd", state.sound ? "on" : "off");
      applySound();
      if (state.sound) sfx.beep();
      await line(`<span class="dim">sound</span> ${state.sound ? "on" : "off"}`);
    },
    fx: async (a) => {
      const v = (a[0] || "").toLowerCase();
      state.fx = v === "on" ? "on" : v === "off" ? "off" : state.fx === "on" ? "off" : "on";
      store.set("fx", state.fx);
      applyFx();
      await line(`<span class="dim">crt effects</span> ${state.fx}`);
    },
    banner: async (a) => {
      const text = a.join(" ").trim();
      if (!text) return line(`banner: give it some text, like ${cmdBtn("banner hello")}`, "err");
      const small = text.length > 10;
      const b = banner(wrapForBanner(text, small), { small, label: text });
      out.append(b);
      scrollDown();
      await wait(1100);
    },
    degauss: async () => { degauss(); await wait(900); },
    history: async () => {
      if (!state.history.length) return line(`<span class="dim">no history yet</span>`);
      await print(`<pre>${state.history.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join("\n")}</pre>`);
    },
    echo: async (a) => line(esc(a.join(" "))),
    date: async () => line(esc(new Date().toString())),
    whoami: async () => line(`guest. Spencer is root.`),
    pwd: async () => line("/home/guest"),
    hello: async () => line("hi."),
    hi: async () => line("hello."),
    sudo: async () => line("guest is not in the sudoers file. This incident will be reported.", "err"),
    rm: async () => line("rm: read-only file system", "err"),
    vim: async () => line("no editors on this terminal. It's read-only, so you can't get stuck in one either."),
    reboot: async () => { await powerOff(); await bootSeq(true); },
    exit: async () => powerOff(),
  };
  ["logout", "shutdown", "poweroff", "quit"].forEach((k) => (COMMANDS[k] = COMMANDS.exit));
  COMMANDS.nano = COMMANDS.emacs = COMMANDS.vi = COMMANDS.vim;
  COMMANDS.man = COMMANDS["?"] = COMMANDS.help;

  const VISIBLE = ["help", "about", "projects", "open", "skills", "contact", "dial", "phosphor", "baud", "sound", "fx", "banner", "degauss", "clear", "history", "reboot", "exit", "ls", "cat", "cd", "echo", "date", "whoami"];

  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[a.length][b.length];
  }

  async function exec(raw) {
    const cmdline = raw.trim();
    state.busy = true;
    state.skip = false;
    form.classList.add("waiting");
    try {
      echo(cmdline);
      if (!cmdline) return;
      if (state.history[state.history.length - 1] !== cmdline) state.history.push(cmdline);
      state.history = state.history.slice(-50);
      sess.set("hist", JSON.stringify(state.history));
      const [name, ...args] = cmdline.split(/\s+/);
      const fn = COMMANDS[name.toLowerCase()];
      if (fn) await fn(args);
      else {
        const best = VISIBLE.map((c) => [c, lev(name.toLowerCase(), c)]).sort((x, y) => x[1] - y[1])[0];
        const hint = best && best[1] <= 2 ? ` Did you mean ${cmdBtn(best[0])}?` : ` Type ${cmdBtn("help")} for a list.`;
        await line(`spsh: ${esc(name)}: command not found.${hint}`, "err");
      }
    } finally {
      state.busy = false;
      state.skip = false;
      form.classList.remove("waiting");
      scrollDown();
    }
  }

  let chain = Promise.resolve();
  function run(cmdline) {
    skipNow();
    chain = chain.then(() => (state.on ? exec(cmdline) : null)).catch((e) => console.error(e));
    return chain;
  }

  // a click types the command into the prompt first, so people learn the words
  let autotyping = false;
  async function clickRun(cmdline) {
    if (!state.on) return;
    if (autotyping) return;
    if (state.busy) { skipNow(); await chain; }
    if (!instant()) {
      autotyping = true;
      input.value = "";
      for (const ch of cmdline) {
        input.value += ch;
        renderInput(true);
        sfx.key();
        await new Promise((r) => setTimeout(r, 22));
      }
      autotyping = false;
    }
    input.value = "";
    renderInput();
    sfx.enter();
    await run(cmdline);
  }

  /* ---------- prompt editing ---------- */
  function renderInput(atEnd = false) {
    const v = input.value;
    const p = atEnd ? v.length : input.selectionStart ?? v.length;
    beforeEl.textContent = v.slice(0, p);
    cursorEl.textContent = v[p] || " ";
    afterEl.textContent = v.slice(p + 1);
  }

  function complete() {
    const v = input.value;
    const parts = v.split(/\s+/);
    let pool;
    if (parts.length <= 1) pool = VISIBLE;
    else {
      const c = parts[0].toLowerCase();
      pool = {
        open: PROJECTS.map((p) => p.id),
        phosphor: Object.keys(PHOSPHORS),
        baud: BAUDS.map(String),
        dial: Object.keys(LINES),
        sound: ["on", "off"],
        fx: ["on", "off"],
        cat: ["about.txt", "skills.db", "contact"],
        cd: ["projects/", ...PROJECTS.map((p) => `projects/${p.id}`)],
      }[c] || [];
    }
    const word = parts[parts.length - 1];
    const hits = pool.filter((p) => p.startsWith(word.toLowerCase()));
    if (hits.length === 1) {
      parts[parts.length - 1] = hits[0];
      input.value = parts.join(" ") + (parts.length === 1 ? " " : "");
    } else if (hits.length > 1) {
      let pre = hits[0];
      hits.forEach((h) => { while (!h.startsWith(pre)) pre = pre.slice(0, -1); });
      if (pre.length > word.length) {
        parts[parts.length - 1] = pre;
        input.value = parts.join(" ");
      } else {
        const d = document.createElement("div");
        d.className = "dim";
        d.textContent = hits.join("   ");
        out.append(d);
        scrollDown();
      }
    }
    input.setSelectionRange(input.value.length, input.value.length);
    renderInput();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (autotyping) return;
    const v = input.value;
    input.value = "";
    state.hi = -1;
    renderInput();
    sfx.enter();
    run(v);
  });

  input.addEventListener("input", () => { renderInput(); });
  input.addEventListener("focus", () => form.classList.add("focused"));
  input.addEventListener("blur", () => form.classList.remove("focused"));
  document.addEventListener("selectionchange", () => { if (document.activeElement === input) renderInput(); });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!state.history.length) return;
      e.preventDefault();
      if (state.hi === -1) state.draft = input.value;
      if (e.key === "ArrowUp") state.hi = state.hi === -1 ? state.history.length - 1 : Math.max(0, state.hi - 1);
      else state.hi = state.hi === -1 ? -1 : state.hi + 1;
      if (state.hi >= state.history.length) state.hi = -1;
      input.value = state.hi === -1 ? state.draft : state.history[state.hi];
      input.setSelectionRange(input.value.length, input.value.length);
      renderInput();
    } else if (e.key === "Tab") {
      if (!input.value) return; // let Tab move focus when empty
      e.preventDefault();
      complete();
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      run("clear");
    } else if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd) {
      e.preventDefault();
      if (state.busy) skipNow();
      const d = document.createElement("div");
      d.innerHTML = `<span class="ps1">${PS1}</span> ${esc(input.value)}^C`;
      out.append(d);
      input.value = "";
      renderInput();
      scrollDown();
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !input.value && state.page === "readme" && !state.busy) {
      e.preventDefault();
      const n = (state.readme + (e.key === "ArrowRight" ? 1 : PROJECTS.length - 1)) % PROJECTS.length;
      clickRun(`open ${n + 1}`);
    }
  });

  /* ---------- global input ---------- */
  const FKEYS = {};
  document.querySelectorAll("[data-key]").forEach((b) => (FKEYS[b.dataset.key] = b.dataset.run));

  document.addEventListener("keydown", (e) => {
    state.lastInput = performance.now();
    if (state.saving) { e.preventDefault(); stopSaver(); return; }
    if (!state.on) {
      if (screen.dataset.state === "off") {
        if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1 && document.activeElement !== powerBtn) { e.preventDefault(); boot(false); }
      } else if (screen.dataset.state === "idle" && document.activeElement !== input) {
        // typing before the first boot lands in the prompt, queued behind it
        input.focus({ preventScroll: true });
      }
      return;
    }
    if (FKEYS[e.key]) { e.preventDefault(); clickRun(FKEYS[e.key]); return; }
    if (state.busy && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) skipNow();
    const printable = e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey;
    if (printable) {
      sfx.key();
      const a = document.activeElement;
      if (a !== input && !(a && a.matches("input, textarea")) && !(e.key === " " && a && a.matches("button, a"))) {
        input.focus({ preventScroll: true });
      }
    } else if (e.key === "Backspace" || e.key === "Enter") sfx.key();
  });

  document.addEventListener("click", (e) => {
    state.lastInput = performance.now();
    if (state.saving) { stopSaver(); return; }
    const runEl = e.target.closest("[data-run]");
    if (runEl) { e.preventDefault(); clickRun(runEl.dataset.run); return; }
    const dialEl = e.target.closest("a[data-dial]");
    // the link opens its tab itself; the modem plays alongside
    if (dialEl) { run(`dial ${dialEl.dataset.dial} --link`); return; }
    if (state.busy) skipNow();
    if (!state.on) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    if (e.target.closest("a, button, input")) return;
    if (coarse.matches && !e.target.closest(".prompt")) return;
    if (e.target.closest("#term")) input.focus({ preventScroll: true });
  });

  /* ---------- power ---------- */
  // boot runs on the same queue as commands, so nothing typed early can
  // print over the start-up sequence
  let booting = false;
  function boot(full) {
    if (state.on || booting) return chain;
    booting = true;
    chain = chain.then(() => bootSeq(full)).catch((e) => console.error(e)).finally(() => { booting = false; });
    return chain;
  }

  async function bootSeq(full) {
    if (state.on) return;
    stopSaver();
    state.on = true;
    state.busy = true;
    state.skip = false;
    powerBtn.setAttribute("aria-pressed", "true");
    // the prompt stays focusable while booting so early typing isn't lost
    form.hidden = false;
    form.classList.add("waiting");
    if (!coarse.matches) input.focus({ preventScroll: true });
    out.replaceChildren();
    setProg("SPSH");
    sfx.on();
    screen.dataset.state = "warming";
    await wait(950);
    screen.dataset.state = "on";

    if (full) {
      setProg("POST");
      await line(`SPNCR-14 video display terminal <span class="dim">rom rev 1.4</span>`);
      const mem = document.createElement("div");
      mem.innerHTML = `<span class="dim">memory test</span>  <span>000000K</span>`;
      out.append(mem);
      const num = mem.lastElementChild;
      for (let k = 0; k <= 640 && !state.skip && !instant(); k += 32) {
        num.textContent = String(k).padStart(6, "0") + "K";
        await wait(28);
      }
      num.textContent = "000640K ok";
      await line(`<span class="dim">phosphor .......</span> ${PHOSPHORS[state.phosphor].label} ok`);
      await line(`<span class="dim">keyboard .......</span> ok`);
      await line(`<span class="dim">line ...........</span> ${state.baud} 8-N-1 ok`);
      await line(`<span class="dim">loading spsh ...</span>`);
      sfx.beep();
      await wait(500);
      clearScreen();
    }
    // a key pressed during start-up fast-forwards all of it
    if (!state.on) return;
    await home();
    if (!state.on) return;
    sess.set("booted", "1");
    state.busy = false;
    state.skip = false;
    form.classList.remove("waiting");
    renderInput();
    if (!coarse.matches) input.focus({ preventScroll: true });
    scrollDown();
  }

  async function powerOff() {
    if (!state.on) return;
    state.on = false;
    stopSaver();
    sfx.off();
    powerBtn.setAttribute("aria-pressed", "false");
    input.blur();
    screen.dataset.state = "cooling";
    await new Promise((r) => setTimeout(r, instant() ? 0 : 2100));
    if (state.on) return;
    screen.dataset.state = "off";
    out.replaceChildren();
    form.hidden = true;
    wakeBtn.focus({ preventScroll: true });
  }

  powerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.on) { skipNow(); state.busy = false; powerOff(); }
    else boot(!sess.get("booted"));
  });
  wakeBtn.addEventListener("click", (e) => { e.stopPropagation(); boot(false); });

  /* ---------- screensaver: a text-mode starfield ---------- */
  let saverRaf = 0;
  function startSaver() {
    if (state.saving || instant()) return;
    state.saving = true;
    screen.classList.add("saving");
    const ctx = saver.getContext("2d");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = (saver.width = saver.clientWidth * dpr);
    const H = (saver.height = saver.clientHeight * dpr);
    const fs = 18 * dpr;
    ctx.font = `${fs}px VT323, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const stars = Array.from({ length: 160 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
    const cs = getComputedStyle(root);
    const ph = cs.getPropertyValue("--ph").trim();
    const glass = cs.getPropertyValue("--glass").trim();
    let t = 0;
    const tick = () => {
      t++;
      ctx.fillStyle = glass;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.fillStyle = ph;
      ctx.shadowColor = ph;
      ctx.shadowBlur = 8 * dpr;
      for (const s of stars) {
        s.z -= 0.006;
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; }
        const px = W / 2 + (s.x / s.z) * W * 0.35;
        const py = H / 2 + (s.y / s.z) * H * 0.35;
        if (px < 0 || px > W || py < 0 || py > H) { s.z = 0; continue; }
        const ch = s.z > 0.66 ? "." : s.z > 0.33 ? "+" : "*";
        ctx.font = `${fs * (1.6 - s.z)}px VT323, monospace`;
        ctx.fillText(ch, px, py);
      }
      ctx.shadowBlur = 0;
      ctx.font = `${fs}px VT323, monospace`;
      ctx.fillStyle = ph;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t / 40);
      ctx.fillText("press any key", W / 2, H - fs * 2);
      ctx.globalAlpha = 1;
      saverRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  function stopSaver() {
    if (!state.saving) return;
    state.saving = false;
    cancelAnimationFrame(saverRaf);
    screen.classList.remove("saving");
    state.lastInput = performance.now();
  }
  ["pointermove", "wheel", "touchstart"].forEach((ev) =>
    document.addEventListener(ev, () => { state.lastInput = performance.now(); if (state.saving) stopSaver(); }, { passive: true }),
  );

  /* ---------- clock + idle ---------- */
  function tickClock() {
    const d = new Date();
    clockEl.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    clockEl.dateTime = d.toISOString();
    if (state.on && !state.busy && !state.saving && performance.now() - state.lastInput > 90000 && document.visibilityState === "visible") startSaver();
  }
  setInterval(tickClock, 1000);
  tickClock();

  /* ---------- start ---------- */
  applyPhosphor();
  applyBaud();
  applySound();
  applyFx();
  const firstVisit = !sess.get("booted");
  const start = () => setTimeout(() => boot(firstVisit), instant() ? 0 : 350);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  else start();
})();
