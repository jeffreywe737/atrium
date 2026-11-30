// @ts-nocheck -- legacy walkthrough renderer, wrapped by engine/web/WebTourEngine.ts
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ART } from '../art';
/* Atrium walkthrough engine: builds furnished 3D interiors with Three.js and lets the viewer
   stand inside them, look around 360°, and walk between rooms through real doorways. */
  const T = () => THREE;
  const PI = Math.PI;

  /* ---------- Floor plans (metres; x = east, z = south) ---------- */
  const LAYOUTS = {
    apartment: {
      H: 2.85, outside: 'high',
      rooms: [
        { id: 'entry', name: 'Entrance hall', kind: 'entry', x0: 0, x1: 2.6, z0: -3.6, z1: 0, stand: [1.4, -1.5], look: PI },
        { id: 'living', name: 'Living room', kind: 'living', x0: 0, x1: 7.4, z0: 0, z1: 5.6, stand: [5.9, 1.3], look: 2.3 },
        { id: 'kitchen', name: 'Kitchen', kind: 'kitchen', x0: 2.6, x1: 7.4, z0: -3.6, z1: 0, stand: [6.6, -0.5], look: 0.62 },
        { id: 'balcony', name: 'Balcony', kind: 'balcony', outdoor: true, x0: 0, x1: 7.4, z0: 5.6, z1: 7.6, stand: [4.6, 6.4], look: 2.2 },
        { id: 'bedroom', name: 'Main bedroom', kind: 'bedroom', x0: 7.4, x1: 11.8, z0: 0, z1: 5.6, stand: [8.3, 1.1], look: -2.3 },
        { id: 'bath', name: 'Bathroom', kind: 'bath', x0: 7.4, x1: 11.8, z0: -3.6, z1: 0, stand: [8.5, -0.7], look: -0.75 },
      ],
      doors: [
        { a: 'entry', b: 'living', axis: 'z', c: 0, from: 0.6, to: 1.8, h: 2.25 },
        { a: 'entry', b: 'kitchen', axis: 'x', c: 2.6, from: -2.6, to: -1.4, h: 2.25 },
        { a: 'kitchen', b: 'living', axis: 'z', c: 0, from: 3.2, to: 7.0, h: 2.55, open: true },
        { a: 'living', b: 'balcony', axis: 'z', c: 5.6, from: 0.5, to: 6.9, h: 2.5, slide: true },
        { a: 'living', b: 'bedroom', axis: 'x', c: 7.4, from: 0.8, to: 1.8, h: 2.25 },
        { a: 'bedroom', b: 'bath', axis: 'z', c: 0, from: 8.0, to: 9.0, h: 2.25 },
      ],
      windows: [
        { room: 'kitchen', side: 'n', from: 3.6, to: 6.4, y0: 1.05, y1: 2.25 },
        { room: 'bath', side: 'n', from: 9.7, to: 11.2, y0: 1.5, y1: 2.3 },
        { room: 'bedroom', side: 's', from: 8.0, to: 11.3, y0: 0.15, y1: 2.55 },
        { room: 'living', side: 'w', from: 1.0, to: 4.8, y0: 0.15, y1: 2.55 },
        { room: 'entry', side: 'w', from: -2.9, to: -1.9, y0: 0, y1: 2.2, solid: true },
      ],
    },
    villa: {
      H: 3.1, outside: 'ground',
      rooms: [
        { id: 'hall', name: 'Gallery hall', kind: 'hall', x0: 0, x1: 18, z0: -2.4, z1: 0, stand: [6.6, -1.2], look: -1.57 },
        { id: 'living', name: 'Living room', kind: 'living', x0: 0, x1: 8, z0: 0, z1: 6.5, stand: [6.6, 1.3], look: 2.3 },
        { id: 'kitchen', name: 'Kitchen & dining', kind: 'kitchen', x0: 8, x1: 13, z0: 0, z1: 6.5, stand: [9.0, 1.0], look: -2.5 },
        { id: 'terrace', name: 'Pool terrace', kind: 'terrace', outdoor: true, x0: 0, x1: 18, z0: 6.5, z1: 11.5, stand: [11.9, 7.25], look: 2.15 },
        { id: 'bedroom', name: 'Main suite', kind: 'bedroom', x0: 13, x1: 18, z0: 0, z1: 6.5, stand: [14.3, 4.8], look: -0.45 },
        { id: 'bath', name: 'Main bathroom', kind: 'bath', x0: 13, x1: 18, z0: -6.4, z1: -2.4, stand: [15.1, -3.1], look: -0.35 },
        { id: 'guest', name: 'Guest bedroom', kind: 'guest', x0: 3, x1: 8, z0: -6.4, z1: -2.4, stand: [4.3, -3.1], look: -1.0 },
      ],
      doors: [
        { a: 'hall', b: 'living', axis: 'z', c: 0, from: 1.0, to: 2.6, h: 2.5 },
        { a: 'hall', b: 'kitchen', axis: 'z', c: 0, from: 9.0, to: 10.4, h: 2.5 },
        { a: 'hall', b: 'bedroom', axis: 'z', c: 0, from: 13.6, to: 14.6, h: 2.4 },
        { a: 'hall', b: 'bath', axis: 'z', c: -2.4, from: 14.6, to: 15.6, h: 2.4 },
        { a: 'hall', b: 'guest', axis: 'z', c: -2.4, from: 4.5, to: 5.6, h: 2.4 },
        { a: 'living', b: 'kitchen', axis: 'x', c: 8, from: 1.0, to: 5.6, h: 2.8, open: true },
        { a: 'living', b: 'terrace', axis: 'z', c: 6.5, from: 0.8, to: 7.2, h: 2.8, slide: true },
        { a: 'kitchen', b: 'terrace', axis: 'z', c: 6.5, from: 9.0, to: 12.4, h: 2.8, slide: true },
        { a: 'bedroom', b: 'terrace', axis: 'z', c: 6.5, from: 14.0, to: 17.2, h: 2.8, slide: true },
      ],
      windows: [
        { room: 'living', side: 'w', from: 1.0, to: 5.6, y0: 0.1, y1: 2.85 },
        { room: 'bedroom', side: 'e', from: 1.2, to: 5.4, y0: 0.6, y1: 2.6 },
        { room: 'guest', side: 'n', from: 4.2, to: 6.8, y0: 0.9, y1: 2.5 },
        { room: 'guest', side: 'w', from: -5.6, to: -3.4, y0: 0.9, y1: 2.5 },
        { room: 'bath', side: 'n', from: 15.0, to: 17.0, y0: 1.5, y1: 2.5 },
        { room: 'hall', side: 'n', from: 8.6, to: 12.4, y0: 0.1, y1: 2.9 },
        { room: 'hall', side: 'w', from: -1.9, to: -0.7, y0: 0, y1: 2.4, solid: true },
      ],
    },
  };

  /* ---------- texture helpers ---------- */
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    t.anisotropy = 4; return t;
  }
  const rgb = (hex, d) => { const S = ART.shade; return S(hex, d); };
  function woodTex(col, seed) {
    const R = ART.rng(seed);
    return canvasTex(512, 512, (g, w, h) => {
      const pw = 64;
      for (let x = 0; x < w; x += pw) {
        let y = -R() * 300;
        while (y < h) {
          const L = 180 + R() * 220; g.fillStyle = rgb(col, (R() - .5) * .18); g.fillRect(x, y, pw, L);
          for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(60,35,20,${.05 + R() * .06})`; g.beginPath(); const gx = x + 6 + R() * (pw - 12); g.moveTo(gx, y); g.bezierCurveTo(gx + 4, y + L * .3, gx - 4, y + L * .6, gx + 2, y + L); g.stroke(); }
          g.fillStyle = 'rgba(40,25,15,.35)'; g.fillRect(x, y, pw, 1.5); y += L;
        }
        g.fillStyle = 'rgba(40,25,15,.4)'; g.fillRect(x, 0, 1.5, h);
      }
    }, [3, 3]);
  }
  function tileTex(col, n, grout) {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = grout; g.fillRect(0, 0, w, h); const s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = rgb(col, (Math.sin(i * 7 + j * 13) * .03)); g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
    }, [1, 1]);
  }
  function rugTex(a, b, seed) {
    const R = ART.rng(seed);
    return canvasTex(512, 384, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h);
      g.strokeStyle = b; g.lineWidth = 10; g.strokeRect(22, 22, w - 44, h - 44);
      g.globalAlpha = .5; for (let i = 0; i < 4000; i++) { g.fillStyle = R() < .5 ? rgb(a, .08) : rgb(a, -.08); g.fillRect(R() * w, R() * h, 2, 2); }
      g.globalAlpha = .9; g.fillStyle = b; for (let i = 0; i < 3; i++) g.fillRect(60 + i * 140, h / 2 - 3, 90, 6);
    });
  }
  function artTex(seed) {
    const R = ART.rng(seed);
    const pal = [['#e9e4da', '#c46e4e', '#2f3d4f', '#d8b468'], ['#efece6', '#3346ff', '#1d1d22', '#b7c2cf'], ['#e5ddd0', '#6e7f62', '#c9a46a', '#2c2c30']][seed % 3];
    return canvasTex(400, 300, (g, w, h) => {
      g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) { g.fillStyle = pal[1 + (i % 3)]; g.globalAlpha = .85; g.beginPath(); g.arc(R() * w, R() * h, 30 + R() * 90, 0, PI * 2); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = pal[2]; g.fillRect(w * .1, h * .62, w * .8, 4);
    });
  }

  /* Painted 360° environment beyond the windows (sea to the west/south, mountains to the east). */
  function panoTex(prop, high) {
    const R = ART.rng(prop.seed + 5);
    const coast = prop.coast, mountain = !coast || prop.region === 'Mount Lebanon';
    return canvasTex(2048, 1024, (g, w, h) => {
      const hz = h / 2;
      let gr = g.createLinearGradient(0, 0, 0, hz);
      gr.addColorStop(0, '#5f8fc0'); gr.addColorStop(.6, '#a8c4dc'); gr.addColorStop(1, '#e6ecef');
      g.fillStyle = gr; g.fillRect(0, 0, w, hz);
      // sun glow, west-southwest
      const sx = w * .12, sy = hz * .55; const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 260);
      sg.addColorStop(0, 'rgba(255,250,230,.95)'); sg.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, hz);
      g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(R() * w, hz * (.2 + R() * .55), 60 + R() * 140, 8 + R() * 12, 0, 0, PI * 2); g.fill(); }
      // horizon contents per column: u=0 west, .25 south, .5 east, .75 north
      const seaW = u => coast ? Math.max(0, Math.cos((u - .125) * PI * 2)) : 0; // centred west-southwest
      for (let x = 0; x < w; x += 2) {
        const u = x / w, s = seaW(u);
        if (s > .35) { // sea
          const sgd = g.createLinearGradient(0, hz, 0, h); sgd.addColorStop(0, '#9db9cc'); sgd.addColorStop(.08, '#6f97b4'); sgd.addColorStop(1, '#2f5a78');
          g.fillStyle = sgd; g.fillRect(x, hz, 2, h - hz);
        } else {
          const lg = g.createLinearGradient(0, hz, 0, h); lg.addColorStop(0, '#b7bcb8'); lg.addColorStop(.2, high ? '#a49f92' : '#8f9a7c'); lg.addColorStop(1, high ? '#6f6b62' : '#5e6b4d');
          g.fillStyle = lg; g.fillRect(x, hz, 2, h - hz);
        }
      }
      // mountains to the east / north-east
      for (let k = 0; k < 2; k++) {
        g.fillStyle = k ? '#98a8b0' : '#b3c0c8'; g.beginPath(); g.moveTo(0, hz);
        for (let x = 0; x <= w; x += 16) {
          const u = x / w, m = mountain ? .5 + .5 * Math.cos((u - .55) * PI * 2) : Math.max(0, Math.cos((u - .55) * PI * 2));
          g.lineTo(x, hz - m * (70 + k * 40) * (.7 + .3 * Math.sin(x * .013 + k * 3) + .15 * Math.sin(x * .05)) - 2);
        }
        g.lineTo(w, hz); g.closePath(); g.fill();
      }
      // city skyline (north / north-east), more if urban
      const urban = prop.region === 'Beirut' || /Dbayeh|Kaslik|Jounieh|Saida|Yarzeh|Hazmieh/.test(prop.city + ' ' + prop.hood);
      for (let x = 0; x < w; x += 6 + R() * 10) {
        const u = x / w; if (seaW(u) > .25) continue;
        const dens = urban ? .8 : .25; if (R() > dens) continue;
        const bh = 6 + R() * (urban ? 46 : 14), bw = 6 + R() * 14;
        g.fillStyle = R() < .5 ? '#c3c6c4' : '#b2b5b3'; g.fillRect(x, hz - bh, bw, bh + 4);
      }
      // rooftops / fields below horizon
      for (let i = 0; i < 1600; i++) {
        const x = R() * w, u = x / w; if (seaW(u) > .35) continue;
        const y = hz + 4 + Math.pow(R(), 1.8) * (h - hz) * .9, sc = (y - hz) / (h - hz);
        g.fillStyle = `rgba(${190 + R() * 30 | 0},${186 + R() * 24 | 0},${176 + R() * 22 | 0},${.12 + sc * .25})`;
        g.fillRect(x, y, 4 + sc * 40, 2 + sc * 18);
      }
      const hzG = g.createLinearGradient(0, hz - 30, 0, hz + 90); hzG.addColorStop(0, 'rgba(230,236,239,0)'); hzG.addColorStop(.3, 'rgba(230,236,239,.55)'); hzG.addColorStop(1, 'rgba(230,236,239,0)'); g.fillStyle = hzG; g.fillRect(0, hz - 30, w, 120);
      // sun sparkle on the sea
      g.fillStyle = 'rgba(255,255,240,.55)';
      for (let i = 0; i < 400; i++) { const x = sx + (R() - .5) * 260, y = hz + 4 + R() * 120; if (seaW(x / w) > .4) g.fillRect(x, y, 6 + R() * 10, 1.2); }
    });
  }

  /* ---------- world builder ---------- */
  function buildWorld(prop) {
    const THREE = T();
    const L = LAYOUTS[prop.layout] || LAYOUTS.apartment, H = L.H, P = prop.palette;
    const root = new THREE.Group();
    const mats = {};
    const M = (key, c, r = .8, m = 0, extra) => mats[key] || (mats[key] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, extra || {})));
    const add = (mesh, parent, cast = true) => { mesh.castShadow = cast; mesh.receiveShadow = true; (parent || root).add(mesh); return mesh; };
    const box = (w, h, d, mat, x, y, z, parent, cast) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); return add(m, parent, cast); };
    const cyl = (rt, rb, h, mat, x, y, z, parent, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y + h / 2, z); return add(m, parent); };
    const grp = (x, z, rot, parent) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot || 0; (parent || root).add(g); return g; };

    const wallM = M('wall', P.wall, .95), trimM = M('trim', P.trim, .5, .2), ceilM = M('ceil', '#f4f2ee', 1);
    const floorT = woodTex(P.floor, prop.seed), floorM = new THREE.MeshStandardMaterial({ map: floorT, roughness: .42, envMapIntensity: .55 });
    const tileM = new THREE.MeshStandardMaterial({ map: tileTex('#d9d6d0', 6, '#bdb8b0'), roughness: .35 });
    const bathWallT = tileTex('#ecebe7', 8, '#d6d3cc'); bathWallT.wrapS = bathWallT.wrapT = THREE.RepeatWrapping; bathWallT.repeat.set(3, 2);
    const bathWallM = new THREE.MeshStandardMaterial({ map: bathWallT, roughness: .3 });
    const deckT = tileTex('#cfc6b6', 4, '#b3aa9a'); deckT.repeat.set(6, 3);
    const deckM = new THREE.MeshStandardMaterial({ map: deckT, roughness: .9 });
    const glassM = new THREE.MeshStandardMaterial({ color: '#d6e8f0', transparent: true, opacity: .16, roughness: .02, metalness: .35, envMapIntensity: 1.2, depthWrite: false });
    const fabric = M('fabric', P.fabric, 1), fabric2 = M('fabric2', rgb(P.fabric, .25), 1), linen = M('linen', '#ecebe6', 1), cushion = M('cush', P.accent, 1);
    const wood = M('wood', P.wood, .6), darkWood = M('dwood', rgb(P.wood, -.4), .6), stone = M('stone', '#e8e6e1', .25), black = M('black', '#1d1e21', .4, .3), metal = M('metal', '#b9b9b6', .3, .9), brass = M('brass', '#b89a5e', .3, .9), white = M('white', '#f7f7f5', .3), leaf = M('leaf', '#5f7a4e', .9), leaf2 = M('leaf2', '#47613d', .9), pot = M('pot', '#d7cfc2', .9), water = new THREE.MeshStandardMaterial({ color: '#3fa4bf', roughness: .1, metalness: .1, transparent: true, opacity: .85 });
    const lampM = M('lamp', '#fff3dc', 1, 0, { emissive: '#ffdca8', emissiveIntensity: .9 });

    const byId = Object.fromEntries(L.rooms.map(r => [r.id, r]));

    /* walls with openings */
    const T_W = 0.12;
    function wallRun(room, side) {
      const horiz = side === 'n' || side === 's';
      const a0 = horiz ? room.x0 : room.z0, a1 = horiz ? room.x1 : room.z1;
      const line = side === 'n' ? room.z0 : side === 's' ? room.z1 : side === 'w' ? room.x0 : room.x1;
      const inward = side === 'n' || side === 'w' ? 1 : -1;
      const ops = [];
      for (const d of L.doors) {
        if ((d.a !== room.id && d.b !== room.id)) continue;
        if (horiz && d.axis === 'z' && Math.abs(d.c - line) < 1e-6) ops.push({ a: d.from, b: d.to, y0: 0, y1: d.h, door: d });
        if (!horiz && d.axis === 'x' && Math.abs(d.c - line) < 1e-6) ops.push({ a: d.from, b: d.to, y0: 0, y1: d.h, door: d });
      }
      for (const w of L.windows) if (w.room === room.id && w.side === side) ops.push({ a: w.from, b: w.to, y0: w.y0, y1: w.y1, win: w });
      ops.sort((p, q) => p.a - q.a);
      const mat = room.kind === 'bath' ? bathWallM : wallM;
      const seg = (s0, s1, y0, y1) => {
        if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
        const c = (s0 + s1) / 2, off = line + inward * T_W / 2;
        if (horiz) box(s1 - s0, y1 - y0, T_W, mat, c, y0, off); else box(T_W, y1 - y0, s1 - s0, mat, off, y0, c);
      };
      let cur = a0;
      for (const o of ops) {
        seg(cur, o.a, 0, H); seg(o.a, o.b, 0, o.y0); seg(o.a, o.b, o.y1, H); cur = o.b;
        const c = (o.a + o.b) / 2, len = o.b - o.a, off = line + inward * T_W / 2, hh = o.y1 - o.y0;
        const place = (w, h, d, m, along, y, depthOff = 0, cast) => horiz ? box(w, h, d, m, along, y, off + depthOff, null, cast) : box(d, h, w, m, off + depthOff, y, along, null, cast);
        if (o.win && o.win.solid) { place(len, hh, .06, darkWood, c, o.y0); place(.04, .3, .06, brass, o.a + .15, 1.0, inward * .05); continue; }
        if (o.win) {
          const g = place(len, hh, .02, glassM, c, o.y0, 0, false); g.castShadow = false; g.receiveShadow = false; g.renderOrder = 2;
          place(len + .04, .05, .16, trimM, c, o.y0 - .05); place(len, .04, .14, trimM, c, o.y1 - .04);
          place(.04, hh, .14, trimM, o.a + .02, o.y0); place(.04, hh, .14, trimM, o.b - .02, o.y0);
          const n = Math.max(1, Math.round(len / 1.3)); for (let i = 1; i < n; i++) place(.035, hh, .1, trimM, o.a + len * i / n, o.y0);
          continue;
        }
        if (o.door && !o.door.open) {
          place(.05, hh, T_W + .04, trimM, o.a + .025, 0); place(.05, hh, T_W + .04, trimM, o.b - .025, 0); place(len, .05, T_W + .04, trimM, c, hh - .05);
          if (o.door.slide) { const g = place(len * .32, hh - .1, .02, glassM, o.a + len * .17, 0, inward * .1, false); g.castShadow = false; g.renderOrder = 2; place(.04, hh - .1, .06, trimM, o.a + len * .34, 0, inward * .1); }
        }
      }
      seg(cur, a1, 0, H);
    }
    function railing(room, side) {
      const horiz = side === 'n' || side === 's';
      const a0 = horiz ? room.x0 : room.z0, a1 = horiz ? room.x1 : room.z1;
      const line = side === 'n' ? room.z0 : side === 's' ? room.z1 : side === 'w' ? room.x0 : room.x1;
      const c = (a0 + a1) / 2, len = a1 - a0;
      const g = horiz ? box(len, 1.05, .02, glassM, c, 0, line, null, false) : box(.02, 1.05, len, glassM, line, 0, c, null, false);
      g.renderOrder = 2; g.castShadow = false;
      horiz ? box(len, .05, .08, metal, c, 1.05, line) : box(.08, .05, len, metal, line, 1.05, c);
      horiz ? box(len, .12, .2, M('slab', '#d9d5cd', .9), c, -.12, line) : box(.2, .12, len, M('slab', '#d9d5cd', .9), line, -.12, c);
    }
    function touchesIndoor(room, side) {
      return L.rooms.some(o => !o.outdoor && o !== room && (
        (side === 'n' && Math.abs(o.z1 - room.z0) < 1e-6 && o.x1 > room.x0 && o.x0 < room.x1) ||
        (side === 's' && Math.abs(o.z0 - room.z1) < 1e-6 && o.x1 > room.x0 && o.x0 < room.x1) ||
        (side === 'w' && Math.abs(o.x1 - room.x0) < 1e-6 && o.z1 > room.z0 && o.z0 < room.z1) ||
        (side === 'e' && Math.abs(o.x0 - room.x1) < 1e-6 && o.z1 > room.z0 && o.z0 < room.z1)));
    }

    for (const r of L.rooms) {
      const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      const fm = r.outdoor ? deckM : r.kind === 'bath' ? tileM : floorM;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm.clone());
      if (fl.material.map) { fl.material.map = fl.material.map.clone(); fl.material.map.needsUpdate = true; fl.material.map.repeat.set(w / (r.outdoor ? 2 : r.kind === 'bath' ? 1.8 : 2.6), d / (r.outdoor ? 2 : r.kind === 'bath' ? 1.8 : 2.6)); }
      fl.rotation.x = -PI / 2; fl.position.set(cx, 0, cz); fl.receiveShadow = true; fl.userData.floor = r.id; root.add(fl);
      if (!r.outdoor) {
        box(w + .02, .14, d + .02, ceilM, cx, H, cz).userData.ceil = true;
        for (const s of ['n', 's', 'w', 'e']) wallRun(r, s);
        // recessed lights
        for (let i = 0; i < Math.max(1, Math.round(w / 2.2)); i++) for (let j = 0; j < Math.max(1, Math.round(d / 2.2)); j++) {
          const m = new THREE.Mesh(new THREE.CircleGeometry(.07, 16), lampM); m.rotation.x = PI / 2;
          m.position.set(r.x0 + (i + .5) * w / Math.max(1, Math.round(w / 2.2)), H - .005, r.z0 + (j + .5) * d / Math.max(1, Math.round(d / 2.2))); m.userData.ceil = true; root.add(m);
        }
        // skirting
        box(w - .24, .07, .015, M('skirt', rgb(P.wall, -.06), .6), cx, 0, r.z0 + T_W + .008, null, false);
        box(w - .24, .07, .015, M('skirt', rgb(P.wall, -.06), .6), cx, 0, r.z1 - T_W - .008, null, false);
      } else {
        for (const s of ['n', 's', 'w', 'e']) if (!touchesIndoor(r, s)) railing(r, s);
      }
    }

    /* ---------- furniture kit ---------- */
    function sofa(g, len, m = fabric) {
      box(len, .42, .95, m, 0, .06, 0, g); box(len, .48, .22, m, 0, .4, -.38, g);
      box(.2, .62, .95, m, -len / 2 + .1, 0, 0, g); box(.2, .62, .95, m, len / 2 - .1, 0, 0, g);
      const n = Math.max(2, Math.round(len / .9)); const cw = (len - .44) / n;
      for (let i = 0; i < n; i++) { box(cw - .03, .14, .72, m, -len / 2 + .22 + cw * (i + .5), .48, .08, g); box(cw - .1, .38, .14, i % 2 ? cushion : fabric2, -len / 2 + .22 + cw * (i + .5), .58, -.22, g); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.04, .06, .04, darkWood, sx * (len / 2 - .08), 0, sz * .4, g);
    }
    function coffeeTable(g, w = 1.2, d = .65, m = stone) { box(w, .05, d, m, 0, .36, 0, g); cyl(.035, .035, .36, black, -w / 2 + .1, 0, -d / 2 + .1, g); cyl(.035, .035, .36, black, w / 2 - .1, 0, -d / 2 + .1, g); cyl(.035, .035, .36, black, -w / 2 + .1, 0, d / 2 - .1, g); cyl(.035, .035, .36, black, w / 2 - .1, 0, d / 2 - .1, g); box(.3, .06, .22, M('book', '#8b3e2f', .8), .2, .41, 0, g); }
    function rug(x, z, w, d, rot = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: rugTex(rgb(P.accent, .3), rgb(P.fabric, .1), prop.seed + x * 10 | 0), roughness: 1 })); m.rotation.set(-PI / 2, 0, rot); m.position.set(x, .006, z); m.receiveShadow = true; root.add(m); }
    function chair(g, m = wood) { box(.46, .04, .46, m, 0, .44, 0, g); box(.46, .46, .04, m, 0, .48, -.21, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.03, .44, .03, darkWood, sx * .2, 0, sz * .2, g); }
    function diningTable(x, z, len, rot = 0, top = wood) {
      const g = grp(x, z, rot); box(len, .05, .95, top, 0, .72, 0, g); box(.08, .72, .7, black, -len / 2 + .3, 0, 0, g); box(.08, .72, .7, black, len / 2 - .3, 0, 0, g);
      const n = Math.max(2, Math.round(len / .75));
      for (let i = 0; i < n; i++) { const cx = -len / 2 + len * (i + .5) / n; chair(grp(cx, -.72, 0, g)); chair(grp(cx, .72, PI, g)); }
      box(.5, .12, .5, M('bowl', '#f1ede6', .4), 0, .77, 0, g);
      pendant(x, z, 1.85);
    }
    function pendant(x, z, y, r = .28) { const c = cyl(.006, .006, L.H - y, black, x, y, z); c.castShadow = false; const s = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, PI * 2, 0, PI / 2), M('shade', '#1f2022', .5, .4, { side: THREE.DoubleSide })); s.position.set(x, y - .02, z); root.add(s); const bulb = new THREE.Mesh(new THREE.CircleGeometry(r * .85, 24), lampM); bulb.rotation.x = PI / 2; bulb.position.set(x, y - .01, z); root.add(bulb); }
    function plant(x, z, h = 1.4, big) {
      cyl(.2, .15, .42, pot, x, 0, z); cyl(.012, .012, h * .6, darkWood, x, .4, z);
      for (let i = 0; i < (big ? 14 : 9); i++) { const a = i * 2.4, rr = .12 + (i % 4) * .07; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.13 + (i % 3) * .04, 0), i % 2 ? leaf : leaf2); m.position.set(x + Math.cos(a) * rr, .45 + h * .45 + (i % 5) * h * .09, z + Math.sin(a) * rr); m.scale.y = .6; add(m); }
    }
    function floorLamp(x, z) { cyl(.16, .16, .03, black, x, 0, z); cyl(.012, .012, 1.45, black, x, 0, z); const s = new THREE.Mesh(new THREE.CylinderGeometry(.18, .24, .3, 24, 1, true), M('lshade', '#efe6d6', 1, 0, { emissive: '#ffd9a0', emissiveIntensity: .35, side: THREE.DoubleSide })); s.position.set(x, 1.55, z); root.add(s); }
    function art(x, y, z, w, h, side, seed) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: artTex(seed), roughness: .8 }));
      const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .06, h + .06, .03), black);
      const rot = { n: 0, s: PI, w: PI / 2, e: -PI / 2 }[side]; const nx = { n: 0, s: 0, w: 1, e: -1 }[side], nz = { n: 1, s: -1, w: 0, e: 0 }[side];
      fr.position.set(x + nx * .015, y, z + nz * .015); fr.rotation.y = rot; m.position.set(x + nx * .032, y, z + nz * .032); m.rotation.y = rot; root.add(fr); root.add(m);
    }
    function shelf(g, len, h = 2.0) {
      box(len, .03, .36, wood, 0, 0, 0, g); for (let i = 1; i <= 4; i++) box(len, .03, .36, wood, 0, i * h / 4 - .03, 0, g);
      box(.03, h, .36, wood, -len / 2, 0, 0, g); box(.03, h, .36, wood, len / 2, 0, 0, g);
      const R = ART.rng(prop.seed + len * 10 | 0); const cols = ['#8b3e2f', '#2f3d4f', '#d9cbb2', '#556b55', '#c9a15a', '#1f1f23', '#e6e2da'];
      for (let i = 0; i < 4; i++) { let x = -len / 2 + .06; while (x < len / 2 - .2) { const bw = .03 + R() * .05, bh = .2 + R() * .18; if (R() < .82) box(bw, bh, .24, M('bk' + ((((i * 3 + (x * 100 | 0)) % 7) + 7) % 7), cols[(((i * 3 + (x * 100 | 0)) % 7) + 7) % 7], .9), x + bw / 2, i * h / 4, 0, g); x += bw + .004 + (R() < .1 ? .25 : 0); } }
    }
    function sideboard(g, len) { box(len, .7, .45, darkWood, 0, .12, 0, g); for (let i = 1; i < 4; i++) box(.01, .66, .01, black, -len / 2 + len * i / 4, .14, .226, g); box(.28, .35, .28, M('vase', '#cfc4b3', .6), -len / 3, .82, 0, g); }
    function kitchenRun(x0, x1, zWall, dir, withUppers, gapA, gapB) {
      // run along x at wall z (dir=+1 means cabinets extend toward +z)
      const len = x1 - x0, cx = (x0 + x1) / 2, cz = zWall + dir * (T_W + .31);
      const front = M('cabf', ['#2f3237', rgb(P.fabric, .05), rgb(P.wood, -.2), '#5d6a62'][prop.seed % 4], .5);
      box(len, .86, .62, front, cx, .04, cz); box(len + .02, .04, .66, stone, cx, .9, cz);
      for (let x = x0 + .6; x < x1 - .1; x += .6) box(.008, .82, .01, black, x, .05, cz + dir * .312);
      box(.6, .06, .4, black, cx - len * .15, .9, cz, null, false); // sink
      const tap = cyl(.015, .015, .3, metal, cx - len * .15, .92, zWall + dir * (T_W + .08));
      box(.6, .02, .5, M('hob', '#121214', .2, .4), cx + len * .25, .925, cz, null, false);
      if (withUppers) {
        const segs = gapA != null ? [[x0, gapA], [gapB, x1]] : [[x0, x1]];
        for (const [a, b] of segs) if (b - a > .3) box(b - a, .72, .35, front, (a + b) / 2, 1.5, zWall + dir * (T_W + .18));
      }
    }
    function island(x, z, len, rotY = 0) {
      const g = grp(x, z, rotY); const front = M('cab2', rgb(P.wood, -.15), .55);
      box(len, .88, .9, front, 0, 0, 0, g); box(len + .1, .05, 1.1, stone, 0, .88, .1, g);
      for (let i = 0; i < 3; i++) { const s = grp(-len / 2 + len * (i + .5) / 3, .85, 0, g); cyl(.19, .19, .05, black, 0, .66, 0, s); cyl(.02, .12, .66, metal, 0, 0, 0, s); }
      box(.5, .1, .3, M('bowl2', '#efe9df', .4), -len / 4, .93, 0, g);
    }
    function bed(x, z, rot, w = 1.8, duvet = linen) {
      const g = grp(x, z, rot);
      box(w + .1, .3, 2.15, M('bedframe', rgb(P.wood, -.1), .7), 0, .05, 0, g); box(w, .22, 2.0, white, 0, .35, .02, g);
      box(w + .06, .1, 1.35, duvet, 0, .54, .36, g); box(w + .06, .14, .35, cushion, 0, .5, .9, g);
      for (const sx of [-1, 1]) { box(w / 2 - .12, .16, .4, white, sx * w / 4, .57, -.7, g); box(w / 2 - .2, .14, .3, fabric2, sx * w / 4, .6, -.5, g); }
      box(w + .3, 1.05, .1, fabric, 0, .05, -1.1, g);
      for (const sx of [-1, 1]) { const n = grp(sx * (w / 2 + .42), -.85, 0, g); box(.5, .45, .42, wood, 0, .05, 0, n); cyl(.08, .1, .3, M('lampb', '#d9cfbf', .6), 0, .5, 0, n); const s = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, .2, 20, 1, true), M('lshade', '#efe6d6', 1, 0, { emissive: '#ffd9a0', emissiveIntensity: .35, side: THREE.DoubleSide })); s.position.set(0, .9, 0); n.add(s); }
      box(1.2, .42, .4, fabric, 0, 0, 1.35, g);
    }
    function wardrobe(x0, x1, zWall, dir) { const len = x1 - x0; box(len, 2.4, .6, M('ward', rgb(P.wall, -.04), .7), (x0 + x1) / 2, 0, zWall + dir * (T_W + .3)); for (let x = x0 + .6; x < x1; x += .6) box(.008, 2.36, .01, black, x, .02, zWall + dir * (T_W + .605)); }
    function wardrobeZ(z0, z1, xWall, dir) { const len = z1 - z0; box(.6, 2.4, len, M('ward', rgb(P.wall, -.04), .7), xWall + dir * (T_W + .3), 0, (z0 + z1) / 2); }
    function tub(x, z, rot = 0) { const g = grp(x, z, rot); const m = new THREE.Mesh(new THREE.CylinderGeometry(.5, .45, .56, 32), white); m.scale.set(1.7, 1, .78); m.position.y = .28; add(m, g); const w = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .02, 32), water); w.scale.set(1.7, 1, .74); w.position.y = .5; g.add(w); cyl(.015, .015, .9, metal, .9, 0, 0, g); }
    function vanity(x, z, rot, len = 1.3) { const g = grp(x, z, rot); box(len, .45, .5, wood, 0, .42, 0, g); box(len, .04, .52, stone, 0, .87, 0, g); box(.5, .12, .38, white, 0, .91, .02, g); cyl(.012, .012, .22, metal, 0, .91, -.2, g); const mir = box(len * .85, .8, .02, M('mirror', '#cdd6dc', .05, .9), 0, 1.25, -.24, g); }
    function toilet(x, z, rot) { const g = grp(x, z, rot); box(.38, .4, .55, white, 0, 0, .05, g); box(.4, .5, .16, white, 0, .3, -.22, g); }
    function showerGlass(x0, z0, x1, z1) { const g = box(Math.max(.02, x1 - x0), 2.1, Math.max(.02, z1 - z0), glassM, (x0 + x1) / 2, 0, (z0 + z1) / 2, null, false); g.renderOrder = 2; }
    function lounger(x, z, rot) { const g = grp(x, z, rot); box(.65, .3, 1.9, M('lounger', '#f1ede5', .9), 0, 0, 0, g); const b = box(.65, .08, .7, M('lounger', '#f1ede5', .9), 0, .35, -.6, g); b.rotation.x = -.6; box(.6, .08, 1.2, cushion, 0, .3, .3, g); }
    function outdoorChair(x, z, rot) { const g = grp(x, z, rot); box(.7, .35, .7, M('teak', '#a27b55', .8), 0, 0, 0, g); box(.7, .45, .12, M('teak', '#a27b55', .8), 0, .35, -.3, g); box(.6, .1, .6, linen, 0, .35, .03, g); }
    function umbrella(x, z) { cyl(.025, .025, 2.4, M('teak', '#a27b55', .8), x, 0, z); const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, .45, 8, 1, true), M('canvas', '#f2ede2', 1, 0, { side: THREE.DoubleSide })); c.position.set(x, 2.35, z); add(c); }
    function fireplace(x, z, w) { box(w, .55, .5, stone, x, 0, z); box(w * .7, .4, .05, black, x, .08, z + .23); const f = new THREE.Mesh(new THREE.PlaneGeometry(w * .6, .18), M('flame', '#ffb55c', 1, 0, { emissive: '#ff8a2a', emissiveIntensity: 1.2 })); f.position.set(x, .2, z + .26); root.add(f); box(1.5, .86, .04, M('tv', '#111214', .2, .3), x, 1.25, z - .2); }

    /* ---------- furnish per layout ---------- */
    if (prop.layout !== 'villa') {
      // entrance
      box(1.4, .78, .38, darkWood, 1.3, 0, -3.6 + T_W + .2); box(.03, .03, .03, brass, 1.3, .78, -3.4);
      const mir = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), M('mirror', '#cdd6dc', .05, .9)); mir.position.set(1.3, 1.55, -3.6 + T_W + .01); root.add(mir);
      plant(2.2, -3.1, 1.1); box(.25, .3, .25, M('vase', '#cfc4b3', .6), .9, .78, -3.4); art(2.6 - T_W - .01, 1.5, -.9, .6, .8, 'e', prop.seed + 1);
      // living
      rug(2.7, 2.9, 3.4, 2.6); sofa(grp(2.6, 2.0, 0), 2.6); coffeeTable(grp(2.6, 3.15, 0)); const ac = grp(4.55, 3.0, -PI / 2); sofa(ac, .95, fabric2);
      floorLamp(.75, 1.55); plant(.55, 5.0, 1.6, true); plant(.5, .55, 1.0);
      art(2.5, 1.6, T_W + .01, 1.0, .75, 'n', prop.seed + 2);
      sideboard(grp(7.4 - T_W - .25, 3.8, -PI / 2), 1.8); art(7.4 - T_W - .01, 1.65, 3.8, 1.2, .8, 'e', prop.seed + 3);
      diningTable(5.6, 4.35, 1.8);
      // kitchen
      kitchenRun(2.8, 6.6, -3.6, 1, true, 3.5, 6.5);
      box(.75, 2.25, .65, M('cab', '#2f3237', .5), 7.4 - T_W - .4, 0, -3.6 + T_W + .4); box(.75, 2.25, .65, M('fridge', '#c9c9c7', .3, .6), 7.4 - T_W - .4, 0, -3.6 + T_W + 1.08);
      island(4.4, -1.95, 1.9); pendant(3.95, -1.95, 1.9, .16); pendant(4.85, -1.95, 1.9, .16);
      // bedroom
      rug(10.4, 2.8, 2.6, 3.2); bed(10.6, 2.8, -PI / 2);
      wardrobe(9.3, 11.6, 0, 1); plant(7.9, 5.0, 1.2); sofa(grp(9.0, 4.9, PI), .9, fabric2);
      art(7.4 + T_W + .01, 1.6, 3.6, .9, .65, 'w', prop.seed + 4); art(10.4, 1.7, T_W + .01, 1.1, .75, 'n', prop.seed + 5);
      // bath
      tub(10.55, -3.0, 0); vanity(7.4 + T_W + .26, -2.0, PI / 2, 1.3); toilet(7.4 + T_W + .3, -3.1, PI / 2);
      showerGlass(10.5, -1.5, 11.8 - T_W, -1.48); cyl(.12, .12, .02, metal, 11.2, 2.1, -.7); box(.5, .5, .04, M('towel', '#e9e2d6', 1), 11.8 - T_W - .03, 1.2, -2.0);
      // balcony
      box(7.4, .25, 2.0, M('canopy', '#efece6', .9), 3.7, L.H, 6.6).userData.ceil = true;
      outdoorChair(1.3, 6.7, PI - .3); outdoorChair(2.5, 6.8, PI); coffeeTable(grp(1.9, 7.2, 0), .7, .5, M('teak', '#a27b55', .8));
      plant(6.9, 7.1, 1.6, true); plant(.4, 7.15, .9);
      const tg = grp(5.4, 6.7, 0); box(1.1, .04, .75, M('teak', '#a27b55', .8), 0, .72, 0, tg); box(.06, .72, .06, black, 0, 0, 0, tg); outdoorChair(4.7, 6.7, PI / 2); outdoorChair(6.1, 6.7, -PI / 2);
    } else {
      // hall / gallery
      art(5.0, 1.6, -T_W - .01, 1.6, 1.1, 's', prop.seed + 1); box(2.2, .45, .45, darkWood, 5.0, 0, -T_W - .26); plant(7.8, -.5, 1.4, true);
      art(11.5, 1.6, -T_W - .01, 1.0, 1.0, 's', prop.seed + 2); plant(.6, -1.9, 1.2); plant(17.4, -1.9, 1.0);
      // living
      rug(3.6, 3.2, 3.8, 2.8); sofa(grp(3.6, 2.4, 0), 3.0); coffeeTable(grp(3.6, 3.55, 0), 1.3, .75);
      sofa(grp(1.3, 3.7, PI / 2), .95, fabric2); sofa(grp(5.9, 3.7, -PI / 2), .95, fabric2);
      fireplace(5.5, T_W + .28, 2.4); floorLamp(.6, 1.4); plant(.6, 6.0, 1.7, true); shelf(grp(.0 + T_W + .2, .9, PI / 2), 1.2, 2.2);
      pendant(3.6, 3.4, 2.3, .4);
      // kitchen & dining
      const kz = 13 - T_W - .31; const front = M('cab', '#2f3237', .5);
      box(.62, .86, 3.6, front, kz, .04, 2.3); box(.66, .04, 3.62, stone, kz, .9, 2.3); box(.35, .72, 3.6, front, 13 - T_W - .18, 1.55, 2.3);
      box(.65, 2.4, 1.3, M('fridge', '#c9c9c7', .3, .6), kz, 0, .75); box(.6, .02, .5, M('hob', '#121214', .2, .4), kz, .925, 2.8, null, false);
      island(10.4, 2.6, 2.4, PI / 2); pendant(10.4, 2.1, 2.2, .16); pendant(10.4, 3.1, 2.2, .16);
      diningTable(10.6, 5.15, 2.2);
      // main suite
      rug(15.8, 1.9, 3.0, 3.4); bed(15.8, 1.25, 0, 1.9); wardrobeZ(2.4, 5.2, 13, 1); sofa(grp(17.2, 5.4, -PI * .75), .9, fabric2); plant(17.5, .5, 1.1);
      art(15.8, 2.1, T_W + .01, 1.4, .7, 'n', prop.seed + 3);
      // main bath
      tub(16.0, -5.9, 0); vanity(18 - T_W - .26, -4.0, -PI / 2, 1.8); toilet(13 + T_W + .3, -3.4, PI / 2); showerGlass(13 + T_W, -5.0, 14.7, -4.98); showerGlass(14.68, -6.4 + T_W, 14.7, -5.0);
      plant(17.5, -2.9, .8);
      // guest bedroom
      bed(6.9, -4.4, -PI / 2, 1.6, M('duvet2', '#dfe3e6', 1)); const desk = grp(3 + T_W + .35, -3.4, PI / 2); box(1.2, .04, .6, wood, 0, .74, 0, desk); box(.04, .74, .55, black, -.55, 0, 0, desk); box(.04, .74, .55, black, .55, 0, 0, desk); chair(grp(3 + T_W + .9, -3.4, -PI / 2));
      // terrace + pool
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.4), water); pool.rotation.x = -PI / 2; pool.position.set(7, .02, 9.2); root.add(pool);
      const poolIn = new THREE.Mesh(new THREE.BoxGeometry(8, .6, 2.4), M('poolin', '#7fc4d4', .4)); poolIn.position.set(7, -.29, 9.2); root.add(poolIn);
      box(8.3, .04, .18, stone, 7, 0, 7.92); box(8.3, .04, .18, stone, 7, 0, 10.48); box(.18, .04, 2.6, stone, 2.92, 0, 9.2); box(.18, .04, 2.6, stone, 11.08, 0, 9.2);
      for (let i = 0; i < 3; i++) lounger(4.2 + i * 1.3, 7.5, PI);
      umbrella(8.6, 7.4); const og = grp(15.2, 9.0, 0); box(2.0, .05, .95, M('teak', '#a27b55', .8), 0, .72, 0, og); box(.08, .72, .6, black, -.7, 0, 0, og); box(.08, .72, .6, black, .7, 0, 0, og);
      for (const dx of [-.6, .6]) { outdoorChair(15.2 + dx, 8.25, 0); outdoorChair(15.2 + dx, 9.75, PI); }
      for (const px of [13.6, 16.8]) for (const pz of [7.6, 10.4]) box(.1, 2.7, .1, M('teak', '#a27b55', .8), px, 0, pz);
      for (let i = 0; i < 12; i++) box(.06, .14, 3.0, M('teak', '#a27b55', .8), 13.6 + i * .29, 2.7, 9.0);
      plant(.6, 11.0, 1.6, true); plant(17.4, 11.0, 1.4, true); plant(12.2, 11.0, 1.0);
      // garden around the villa
      const lawnT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7f9466'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = Math.random() < .5 ? '#748a5c' : '#8aa070'; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }, [60, 60]);
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: lawnT, roughness: 1 })); lawn.rotation.x = -PI / 2; lawn.position.set(9, -.03, 2); lawn.receiveShadow = true; root.add(lawn);
      const R = ART.rng(prop.seed + 9);
      for (let i = 0; i < 26; i++) {
        const a = R() * PI * 2, d = 16 + R() * 26, x = 9 + Math.cos(a) * d, z = 2 + Math.sin(a) * d;
        if (R() < .5) { const c = new THREE.Mesh(new THREE.ConeGeometry(.7, 5 + R() * 3, 10), leaf2); c.position.set(x, 3, z); add(c); }
        else { cyl(.12, .16, 1.6, darkWood, x, 0, z); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + R(), 1), leaf); s.position.set(x, 2.6, z); s.scale.y = .7; add(s); }
      }
      box(40, .9, .3, stone, 9, 0, 18); box(.3, .9, 30, stone, -11, 0, 3); box(.3, .9, 30, stone, 29, 0, 3);
    }

    return { root, layout: L, byId };
  }

  /* ---------- scene / renderer ---------- */
  function makeScene(prop, world, q) {
    const THREE = T();
    const scene = new THREE.Scene();
    const L = world.layout;
    const xs = L.rooms.flatMap(r => [r.x0, r.x1]), zs = L.rooms.flatMap(r => [r.z0, r.z1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.MeshBasicMaterial({ map: panoTex(prop, L.outside === 'high'), side: THREE.BackSide, fog: false }));
    sky.position.set(cx, L.outside === 'high' ? 0 : 0, cz); scene.add(sky);
    scene.add(world.root);
    // Image-based lighting: soft studio environment gives realistic reflections on floors, glass, metal and stone.
    if (q && q.renderer && RoomEnvironment) { try { const pm = new THREE.PMREMGenerator(q.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); world.root.traverse(o => { if (o.material && o.material.isMeshStandardMaterial && o.material.envMapIntensity === 1) o.material.envMapIntensity = .22; }); } catch (e) { } }
    scene.add(new THREE.HemisphereLight('#dfe9f2', '#a8927a', scene.environment ? .28 : .42));
    scene.add(new THREE.AmbientLight('#ffffff', .06));
    const sun = new THREE.DirectionalLight('#ffeccc', 1.9);
    sun.position.set(cx - 16, 15, cz + 9); sun.target.position.set(cx, 0, cz); scene.add(sun.target);
    sun.castShadow = true; const sm = (q && q.shadow) || 2048; sun.shadow.mapSize.set(sm, sm);
    const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 70;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
    for (const r of L.rooms) if (!r.outdoor) { const p = new THREE.PointLight('#ffd6a6', .5, 10, 2); p.position.set((r.x0 + r.x1) / 2, L.H - .35, (r.z0 + r.z1) / 2); scene.add(p); }
    return scene;
  }
  function makeRenderer(canvas, w, h, keep, maxDpr) {
    const THREE = T();
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!keep, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr || 2)); r.setSize(w, h, false);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .86;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    return r;
  }
  const EYE = 1.6;

  function supported() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  /* ---------- stills for the listing gallery (one shared offscreen renderer) ---------- */
  let stillR = null, stillCanvas = null; const stillCache = new Map(); let queue = Promise.resolve();
  function renderStills(prop, w = 960, h = 640) {
    if (stillCache.has(prop.id)) return Promise.resolve(stillCache.get(prop.id));
    if (!supported() || prop.type === 'Land' || prop.type === 'Commercial') return Promise.resolve([]);
    queue = queue.then(() => new Promise(res => setTimeout(() => {
      try {
        const THREE = T();
        if (!stillR) { stillCanvas = document.createElement('canvas'); stillR = makeRenderer(stillCanvas, w, h, true); stillR.setPixelRatio(1); }
        stillR.setSize(w, h, false);
        const world = buildWorld(prop), scene = makeScene(prop, world, { renderer: stillR });
        const cam = new THREE.PerspectiveCamera(68, w / h, .05, 800); cam.rotation.order = 'YXZ';
        const picks = prop.layout === 'villa' ? ['living', 'kitchen', 'bedroom', 'terrace', 'bath'] : ['living', 'kitchen', 'bedroom', 'balcony', 'bath'];
        const out = [];
        for (const id of picks) {
          const r = world.byId[id]; cam.position.set(r.stand[0], EYE, r.stand[1]); cam.rotation.set(-.06, r.look, 0);
          stillR.render(scene, cam); out.push({ src: stillCanvas.toDataURL('image/jpeg', .86), label: r.name });
        }
        disposeScene(scene); stillCache.set(prop.id, out); res(out);
      } catch (e) { console.warn('stills failed', e); res([]); }
    }, 30)));
    return queue;
  }
  function disposeScene(scene) {
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
  }

  /* ---------- interactive viewer ---------- */
  function createViewer(host, prop, opts = {}) {
    const THREE = T();
    const L = LAYOUTS[prop.layout] || LAYOUTS.apartment;
    const canvas = document.createElement('canvas'); canvas.className = 'tour-canvas'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '360° view. Drag or use arrow keys to look around.');
    const overlay = document.createElement('div'); overlay.className = 'tour-hotspots';
    host.appendChild(canvas); host.appendChild(overlay);
    let W = host.clientWidth || 800, H = host.clientHeight || 600;
    // Phones and small tablets get a lighter render: lower pixel ratio and smaller shadow maps.
    const lite = opts.lite != null ? opts.lite : (Math.min(W, H) < 700 || (window.matchMedia && matchMedia('(pointer: coarse)').matches));
    const renderer = makeRenderer(canvas, W, H, false, lite ? 1.5 : 2);
    const world = buildWorld(prop), scene = makeScene(prop, world, { shadow: lite ? 1024 : 2048, renderer });
    const cam = new THREE.PerspectiveCamera(72, W / H, .05, 800); cam.rotation.order = 'YXZ';
    let room = world.byId[opts.start] || L.rooms.find(r => r.kind === 'living') || L.rooms[0];
    const state = { yaw: room.look, pitch: -.05, fov: 72, vy: 0, vp: 0, walking: null, auto: false, autoT: 0, doll: null };
    const xsA = L.rooms.flatMap(r => [r.x0, r.x1]), zsA = L.rooms.flatMap(r => [r.z0, r.z1]);
    const center = new THREE.Vector3((Math.min(...xsA) + Math.max(...xsA)) / 2, 0, (Math.min(...zsA) + Math.max(...zsA)) / 2), span = Math.max(Math.max(...xsA) - Math.min(...xsA), Math.max(...zsA) - Math.min(...zsA));
    const ceilings = []; world.root.traverse(o => o.userData.ceil && ceilings.push(o));
    const dollPos = d => new THREE.Vector3(center.x + Math.sin(d.yaw) * Math.cos(d.pitch) * d.dist, Math.sin(d.pitch) * d.dist, center.z + Math.cos(d.yaw) * Math.cos(d.pitch) * d.dist);
    // ---- free walking: keyboard / on-screen arrows / joystick, with wall collision ----
    const inRoom = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
    const inDoor = (d, x, z) => d.axis === 'z' ? (x > d.from + .18 && x < d.to - .18 && Math.abs(z - d.c) < .6) : (z > d.from + .18 && z < d.to - .18 && Math.abs(x - d.c) < .6);
    const canStand = (x, z) => L.rooms.some(r => inRoom(r, x, z, .32)) || L.doors.some(d => inDoor(d, x, z));
    const roomAt = (x, z) => L.rooms.find(r => inRoom(r, x, z, 0));
    state.mv = { f: 0, s: 0 }; state.keys = new Set();
    function freeMove(dt) {
      const f = state.mv.f, sd = state.mv.s; if (!f && !sd) return false;
      const sp = 1.7 * dt, fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw), rx = Math.cos(state.yaw), rz = -Math.sin(state.yaw);
      const dx = (fx * f + rx * sd) * sp, dz = (fz * f + rz * sd) * sp, p = cam.position;
      if (canStand(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (canStand(p.x + dx, p.z)) p.x += dx; else if (canStand(p.x, p.z + dz)) p.z += dz; else return false;
      state.bob = (state.bob || 0) + dt * 9; p.y = EYE + Math.sin(state.bob) * .012;
      const r = roomAt(p.x, p.z); if (r && r.id !== room.id) { room = r; buildSpots(); opts.onRoom && opts.onRoom(room.id); }
      return true;
    }
    const syncKeys = () => { const k = state.keys; state.mv.f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0); state.mv.s = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); state.turn = (k.has('arrowleft') || k.has('q') ? 1 : 0) - (k.has('arrowright') || k.has('e') ? 1 : 0); };
    const kd = e => { if (/input|textarea|select/i.test(e.target.tagName) || state.doll) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); state.keys.add(k); syncKeys(); stopAuto(); state.walking = null; opts.onInteract && opts.onInteract(); } };
    const ku = e => { state.keys.delete(e.key.toLowerCase()); syncKeys(); };
    const kb = () => { state.keys.clear(); syncKeys(); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', kb);
    function walkToPoint(x, z) { const all = [[cam.position.x, cam.position.z], [x, z]], l = Math.hypot(x - all[0][0], z - all[0][1]); if (l < .3) return; state.walking = { all, segL: [l], tot: l, t0: performance.now(), dur: Math.min(2200, Math.max(500, l * 420)), dest: { ...room, look: Math.atan2(-(x - all[0][0]), -(z - all[0][1])), stand: [x, z] }, freePoint: true }; }
    function setDoll(on, toRoom) {
      if (on && !state.doll) { stopAuto(); state.walking = null; ceilings.forEach(c => c.visible = false); spots.forEach(s => { s.mesh.visible = s.inner.visible = false; s.el.classList.add('hide'); });
        state.doll = { yaw: state.yaw + PI * .15, pitch: .95, dist: span * 1.05, from: cam.position.clone(), t0: performance.now() }; opts.onDoll && opts.onDoll(true); }
      else if (!on && state.doll) { ceilings.forEach(c => c.visible = true); state.doll = null; spots.forEach(s => { s.mesh.visible = s.inner.visible = true; });
        if (toRoom && world.byId[toRoom]) { room = world.byId[toRoom]; buildSpots(); }
        cam.position.set(room.stand[0], EYE, room.stand[1]); state.yaw = room.look; state.pitch = -.05; opts.onDoll && opts.onDoll(false); opts.onRoom && opts.onRoom(room.id); }
    }
    cam.position.set(room.stand[0], EYE, room.stand[1]);

    // hotspot rings
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false });
    const ringIn = new THREE.MeshBasicMaterial({ color: '#0b7a5a', transparent: true, opacity: .28, depthWrite: false });
    let spots = [];
    function doorTarget(d, fromId) {
      const other = d.a === fromId ? d.b : d.a, o = world.byId[other];
      const mid = (d.from + d.to) / 2; let x, z;
      if (d.axis === 'z') { x = mid; z = d.c + (o.z0 >= d.c - 1e-6 ? .6 : -.6); } else { z = mid; x = d.c + (o.x0 >= d.c - 1e-6 ? .6 : -.6); }
      if (d.open || d.slide) { // wide openings: point toward the target room's stand, clamped to opening
        if (d.axis === 'z') x = Math.max(d.from + .5, Math.min(d.to - .5, o.stand[0])); else z = Math.max(d.from + .5, Math.min(d.to - .5, o.stand[1]));
      }
      return { other, x, z, door: d };
    }
    function buildSpots() {
      spots.forEach(s => { scene.remove(s.mesh); scene.remove(s.inner); s.el.remove(); }); spots = [];
      for (const d of L.doors) {
        if (d.a !== room.id && d.b !== room.id) continue;
        const t = doorTarget(d, room.id), o = world.byId[t.other];
        // Street-View style chevron on the floor, pointing through the doorway
        const sh = new THREE.Shape(); sh.moveTo(0, .34); sh.lineTo(.3, .02); sh.lineTo(.17, .02); sh.lineTo(0, .2); sh.lineTo(-.17, .02); sh.lineTo(-.3, .02); sh.closePath();
        const mesh = new THREE.Mesh(new THREE.ShapeGeometry(sh), ringMat); mesh.rotation.order = 'YXZ'; mesh.rotation.x = -PI / 2;
        mesh.rotation.y = Math.atan2(-(t.x - cam.position.x), -(t.z - cam.position.z)); mesh.position.set(t.x, .025, t.z); mesh.renderOrder = 5;
        const inner = new THREE.Mesh(new THREE.CircleGeometry(.42, 40), ringIn); inner.rotation.x = -PI / 2; inner.position.set(t.x, .021, t.z); inner.renderOrder = 4;
        mesh.userData.to = o.id; inner.userData.to = o.id; scene.add(mesh); scene.add(inner);
        const el = document.createElement('button'); el.className = 'hotspot'; el.type = 'button';
        el.innerHTML = '<span class="hs-arrow"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 5v14M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="hs-label"></span>';
        el.querySelector('.hs-label').textContent = o.name; el.setAttribute('aria-label', 'Walk to ' + o.name);
        el.addEventListener('click', e => { e.stopPropagation(); goTo(o.id); });
        overlay.appendChild(el); spots.push({ mesh, inner, el, x: t.x, z: t.z, to: o.id });
      }
    }
    buildSpots();

    // graph walk path through door centres
    function path(fromId, toId) {
      const prev = { [fromId]: null }, q = [fromId];
      while (q.length) { const c = q.shift(); if (c === toId) break; for (const d of L.doors) { const n = d.a === c ? d.b : d.b === c ? d.a : null; if (n && !(n in prev)) { prev[n] = { c, d }; q.push(n); } } }
      if (!(toId in prev)) return null;
      const pts = []; let c = toId; const seq = [];
      while (prev[c]) { seq.unshift(prev[c]); c = prev[c].c; }
      let cur = fromId;
      for (const s of seq) {
        const d = s.d, mid = (d.from + d.to) / 2; const next = d.a === cur ? d.b : d.a; const o = world.byId[next];
        let dx = mid, dz = mid;
        if (d.open || d.slide) { if (d.axis === 'z') dx = Math.max(d.from + .4, Math.min(d.to - .4, o.stand[0])); else dz = Math.max(d.from + .4, Math.min(d.to - .4, o.stand[1])); }
        if (d.axis === 'z') { pts.push([dx, d.c - .35 * Math.sign(o.z0 - d.c + .001)]); pts.push([dx, d.c + .35 * Math.sign(o.z0 - d.c + .001)]); }
        else { pts.push([d.c - .35 * Math.sign(o.x0 - d.c + .001), dz]); pts.push([d.c + .35 * Math.sign(o.x0 - d.c + .001), dz]); }
        cur = next;
      }
      pts.push(world.byId[toId].stand);
      return pts;
    }
    function goTo(id) {
      if (state.walking || id === room.id || !world.byId[id]) return;
      const pts = path(room.id, id); if (!pts) return;
      const all = [[cam.position.x, cam.position.z], ...pts]; const segL = []; let tot = 0;
      for (let i = 1; i < all.length; i++) { const l = Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]); segL.push(l); tot += l; }
      const dest = world.byId[id];
      state.walking = { all, segL, tot, t0: performance.now(), dur: Math.min(2600, Math.max(900, tot * 380)), y0: state.yaw, dest, p0: state.pitch };
      spots.forEach(s => s.el.classList.add('hide'));
      opts.onWalk && opts.onWalk(dest.id, dest.name);
    }

    // input
    let ptrs = new Map(), downAt = null, pinch0 = null, fov0 = 72;
    const look = (dx, dy) => { if (state.doll) { const D = state.doll; D.yaw -= dx * .006; D.pitch = Math.max(.3, Math.min(1.45, D.pitch + dy * .005)); return; }
      lookInner(dx, dy); };
    const lookInner = (dx, dy) => { const k = state.fov / 72 * .0042; state.yaw += dx * k; state.pitch = Math.max(-1.35, Math.min(1.35, state.pitch + dy * k)); state.vy = dx * k; state.vp = dy * k; };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = [e.clientX, e.clientY, performance.now()]; state.vy = state.vp = 0; state.settle = null; stopAuto(); host.classList.add('dragging'); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); fov0 = state.fov; } opts.onInteract && opts.onInteract(); });
    canvas.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId);
      if (ptrs.size === 2) { ptrs.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); setFov(fov0 * pinch0 / d); return; }
      look(e.clientX - p[0], e.clientY - p[1]); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); host.classList.remove('dragging'); if (ptrs.size < 2) pinch0 = null;
      if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && performance.now() - downAt[2] < 400) click(e);
      downAt = null;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (state.doll) { state.doll.dist = Math.max(span * .55, Math.min(span * 2.2, state.doll.dist * (e.deltaY > 0 ? 1.08 : .93))); return; } setFov(state.fov + e.deltaY * .04); opts.onInteract && opts.onInteract(); }, { passive: false });
    canvas.addEventListener('keydown', e => {
      state.settle = null; const k = e.key; if (state.doll && /^Arrow/.test(k)) { look(k === 'ArrowLeft' ? -40 : k === 'ArrowRight' ? 40 : 0, k === 'ArrowUp' ? -30 : k === 'ArrowDown' ? 30 : 0); e.preventDefault(); return; }
      if (/^Arrow|^[wasdqeWASDQE]$/.test(k)) return;
      if (k === '+' || k === '=') setFov(state.fov - 6); else if (k === '-') setFov(state.fov + 6);
      else if (/^[1-9]$/.test(k) && L.rooms[+k - 1]) goTo(L.rooms[+k - 1].id); else return; e.preventDefault(); stopAuto();
    });
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function click(e) {
      const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam);
      if (state.doll) { const f = ray.intersectObjects(world.root.children.filter(o => o.userData.floor))[0]; if (f) setDoll(false, f.object.userData.floor); return; }
      const hit = ray.intersectObjects(spots.flatMap(s => [s.mesh, s.inner]))[0]; if (hit) return goTo(hit.object.userData.to);
      // clicking a floor in an adjacent room walks there
      const fl = ray.intersectObjects(world.root.children.filter(o => o.userData.floor))[0];
      if (fl && fl.object.userData.floor === room.id && canStand(fl.point.x, fl.point.z)) return walkToPoint(fl.point.x, fl.point.z);
      if (fl && fl.object.userData.floor !== room.id && world.byId[fl.object.userData.floor]) goTo(fl.object.userData.floor);
    }
    function setFov(f) { state.fov = Math.max(30, Math.min(95, f)); opts.onZoom && opts.onZoom(state.fov); }
    function stopAuto() { if (state.auto) { state.auto = false; opts.onAuto && opts.onAuto(false); } }

    const ro = new ResizeObserver(() => { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); });
    ro.observe(host);

    const v = new THREE.Vector3(); let raf = 0, last = performance.now(), alive = true, readySent = false;
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    function frame(now) {
      if (!alive) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (document.hidden) return;
      if (state.doll) {
        const D = state.doll, t = Math.min(1, (now - D.t0) / 900), e = ease(t), to = dollPos(D);
        cam.position.lerpVectors(D.from, to, e); cam.lookAt(center.x, 0, center.z); renderer.render(scene, cam); opts.onPose && opts.onPose(center.x, center.z, D.yaw + PI, room.id); return;
      }
      if (state.walking) {
        const w = state.walking, t = Math.min(1, (now - w.t0) / w.dur), e = ease(t); let dist = e * w.tot, i = 0;
        while (i < w.segL.length - 1 && dist > w.segL[i]) { dist -= w.segL[i]; i++; }
        const a = w.all[i], b = w.all[i + 1], f = w.segL[i] ? Math.min(1, dist / w.segL[i]) : 1;
        cam.position.set(a[0] + (b[0] - a[0]) * f, EYE + Math.sin(e * PI * 6) * .012, a[1] + (b[1] - a[1]) * f);
        // face the direction of travel, then settle on the room's best view
        const dirYaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
        const target = w.freePoint ? dirYaw : t < .7 ? dirYaw : w.dest.look;
        let d = target - state.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); state.yaw += d * Math.min(1, dt * (t < .7 ? 5 : 3.5));
        state.pitch += (-.05 - state.pitch) * Math.min(1, dt * 4);
        if (t >= 1) { if (w.freePoint) { state.walking = null; const r = roomAt(cam.position.x, cam.position.z); if (r && r.id !== room.id) { room = r; buildSpots(); opts.onRoom && opts.onRoom(room.id); } } else { room = w.dest; state.walking = null; state.settle = w.dest.look; buildSpots(); opts.onRoom && opts.onRoom(room.id); } if (state.auto) state.autoT = 0; }
      } else if (state.mv.f || state.mv.s || state.turn) {
        if (state.turn) state.yaw += state.turn * dt * 1.6; freeMove(dt); state.vy = state.vp = 0; state.settle = null;
      } else if (state.auto) {
        state.yaw += dt * .32; state.autoT += dt; state.pitch += (-.05 - state.pitch) * dt * 2;
        if (state.autoT > 7) { const order = L.rooms.map(r => r.id); goTo(order[(order.indexOf(room.id) + 1) % order.length]); }
      } else if (state.settle != null && !ptrs.size) { let d = state.settle - state.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); state.yaw += d * Math.min(1, dt * 3.2); if (Math.abs(d) < .005) state.settle = null;
      } else if (!ptrs.size) { state.yaw += state.vy; state.pitch = Math.max(-1.35, Math.min(1.35, state.pitch + state.vp)); state.vy *= .9; state.vp *= .9; }
      cam.rotation.set(state.pitch, state.yaw, 0);
      if (Math.abs(cam.fov - state.fov) > .01) { cam.fov += (state.fov - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix(); }
      renderer.render(scene, cam);
      // place HTML hotspot labels
      for (const s of spots) {
        v.set(s.x, .55, s.z).project(cam);
        const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !state.walking;
        s.el.style.transform = `translate(${(v.x * .5 + .5) * W}px, ${(-v.y * .5 + .5) * H}px) translate(-50%,-50%)`;
        s.el.classList.toggle('hide', !vis);
        const pulse = 1 + Math.sin(now / 380) * .06; s.mesh.scale.set(pulse, pulse, pulse);
      }
      opts.onPose && opts.onPose(cam.position.x, cam.position.z, state.yaw, room.id);
      if (!readySent) { readySent = true; setTimeout(() => opts.onReady && opts.onReady(), 0); }
    }
    raf = requestAnimationFrame(frame);
    opts.onRoom && opts.onRoom(room.id);

    return {
      layout: L,
      goTo: id => { if (state.doll) return setDoll(false, id); goTo(id); },
      setDollhouse: on => setDoll(on),
      setMove: (f, sd) => { if (state.doll) return; state.mv.f = f; state.mv.s = sd || 0; if (f || sd) { stopAuto(); state.walking = null; opts.onInteract && opts.onInteract(); } },
      setTurn: t => { state.turn = t; },
      isDoll: () => !!state.doll,
      zoomBy: d => setFov(state.fov + d),
      lookBy: d => { state.settle = null; state.yaw += d; stopAuto(); },
      setAuto: on => { state.auto = on; state.autoT = 0; opts.onAuto && opts.onAuto(on); },
      room: () => room.id,
      walking: () => !!state.walking,
      resetView: () => { state.settle = room.look; state.pitch = -.05; setFov(72); stopAuto(); },
      focus: () => canvas.focus(),
      // Exposed for engine add-ons (multiplayer avatars). Floor is at y = 0, units are metres.
      scene, camera: cam, three: THREE, roomAt: (x, z) => { const r = roomAt(x, z); return r ? r.id : null; },
      dispose: () => { alive = false; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', kb); cancelAnimationFrame(raf); ro.disconnect(); disposeScene(scene); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } canvas.remove(); overlay.remove(); },
    };
  }


  /* ---------- 360° photo viewer: real equirectangular photographs, room to room ---------- */
  const PANO_SRC = id => [`/pano/${id}.jpg`, `https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${id}.jpg`];
  const texCache = new Map();
  function loadPano(id) {
    if (texCache.has(id)) return texCache.get(id);
    const THREE = T(), loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
    const srcs = PANO_SRC(id);
    const pr = new Promise((res, rej) => { const tryN = i => { if (i >= srcs.length) return rej(new Error('pano ' + id)); loader.load(srcs[i], t => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => tryN(i + 1)); }; tryN(0); });
    pr.catch(() => texCache.delete(id)); texCache.set(id, pr); return pr;
  }
  function createPanoViewer(host, prop, opts = {}) {
    const THREE = T(), L = LAYOUTS[prop.layout] || LAYOUTS.apartment, panos = prop.panos || {};
    const rooms = L.rooms.filter(r => panos[r.id]); if (!rooms.length) throw new Error('no panoramas');
    const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
    const canvas = document.createElement('canvas'); canvas.className = 'tour-canvas'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '360° photo. Drag or use arrow keys to look around.');
    const overlay = document.createElement('div'); overlay.className = 'tour-hotspots'; host.appendChild(canvas); host.appendChild(overlay);
    let W = host.clientWidth || 800, H = host.clientHeight || 600;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, W / H, .1, 1100); cam.rotation.order = 'YXZ';
    const geo = new THREE.SphereGeometry(500, 72, 48); geo.scale(-1, 1, 1);
    const mk = () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; };
    let front = mk(), back = mk();
    const state = { yaw: 0, pitch: 0, fov: 74, vy: 0, vp: 0, auto: false, autoT: 0, fade: null, busy: false };
    let room = byId[opts.start] || rooms.find(r => r.kind === 'living') || rooms[0], spots = [], alive = true;
    const neighbours = id => { const out = []; for (const d of L.doors) { const o = d.a === id ? d.b : d.b === id ? d.a : null; if (o && byId[o] && !out.includes(o)) out.push(o); } if (out.length < 2) rooms.forEach(r => r.id !== id && !out.includes(r.id) && out.length < 3 && out.push(r.id)); return out; };
    function buildSpots() {
      spots.forEach(s => s.el.remove()); spots = [];
      const ns = neighbours(room.id); ns.forEach((id, j) => {
        const yaw = state.yaw + (j - (ns.length - 1) / 2) * .78, el = document.createElement('button'); el.type = 'button'; el.className = 'pano-spot';
        el.innerHTML = '<span class="ring"><i></i></span><span class="lbl"></span>'; el.querySelector('.lbl').textContent = byId[id].name; el.setAttribute('aria-label', 'Go to ' + byId[id].name);
        el.addEventListener('click', e => { e.stopPropagation(); goTo(id); }); overlay.appendChild(el); spots.push({ el, yaw, pitch: -.42, to: id });
      });
    }
    async function show(r, instant) {
      state.busy = true; opts.onLoading && opts.onLoading(true, r.name);
      let tex; try { tex = await loadPano(panos[r.id]); } catch (e) { state.busy = false; opts.onLoading && opts.onLoading(false); opts.onError && opts.onError(e); return; }
      if (!alive) return; opts.onLoading && opts.onLoading(false);
      back.material.map = tex; back.material.needsUpdate = true; back.material.opacity = 0; back.renderOrder = 2; front.renderOrder = 1;
      room = r; buildSpots(); opts.onRoom && opts.onRoom(r.id);
      state.fade = { t0: performance.now(), dur: instant ? 1 : 650 };
      const nb = neighbours(r.id).map(id => panos[id]); nb.forEach(id => loadPano(id).catch(() => { })); // prefetch next rooms
    }
    function nearestSpot() { let best = null, bd = 9; for (const s of spots) { const d = Math.abs(Math.atan2(Math.sin(s.yaw - state.yaw), Math.cos(s.yaw - state.yaw))); if (d < bd) { bd = d; best = s; } } return best; }
    function goTo(id) { if (state.busy || !byId[id] || id === room.id) return; state.prev = room.id; opts.onWalk && opts.onWalk(id, byId[id].name); state.zoomIn = { t0: performance.now(), f0: state.fov }; setTimeout(() => show(byId[id]), 260); }
    // input
    const ptrs = new Map(); let pinch0 = null, fov0 = 74, downAt = null;
    const setFov = f => { state.fov = Math.max(35, Math.min(95, f)); opts.onZoom && opts.onZoom(state.fov); };
    const stopAuto = () => { if (state.auto) { state.auto = false; opts.onAuto && opts.onAuto(false); } };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = [e.clientX, e.clientY]; state.vy = state.vp = 0; stopAuto(); host.classList.add('dragging'); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); fov0 = state.fov; } opts.onInteract && opts.onInteract(); });
    canvas.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; setFov(fov0 * pinch0 / Math.hypot(a[0] - b[0], a[1] - b[1])); return; }
      const k = state.fov / 74 * .0042, dx = e.clientX - p[0], dy = e.clientY - p[1]; state.yaw += dx * k; state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch + dy * k)); state.vy = dx * k; state.vp = dy * k; });
    const up = e => { ptrs.delete(e.pointerId); host.classList.remove('dragging'); if (ptrs.size < 2) pinch0 = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); setFov(state.fov + e.deltaY * .04); opts.onInteract && opts.onInteract(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a') state.yaw += .15; else if (k === 'ArrowRight' || k === 'd') state.yaw -= .15; else if (k === 'ArrowUp' || k === 'w') { const b = nearestSpot(); if (b) goTo(b.to); } else if ((k === 'ArrowDown' || k === 's') && state.prev) goTo(state.prev); else if (k === '+' || k === '=') setFov(state.fov - 6); else if (k === '-') setFov(state.fov + 6); else if (/^[1-9]$/.test(k) && L.rooms[+k - 1] && byId[L.rooms[+k - 1].id]) goTo(L.rooms[+k - 1].id); else return; e.preventDefault(); stopAuto(); });
    const ro = new ResizeObserver(() => { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }); ro.observe(host);
    const v = new THREE.Vector3(); let raf = 0, last = performance.now(), readySent = false;
    const rc = r => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    function frame(now) {
      if (!alive) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
      if (state.fade) { const t = Math.min(1, (now - state.fade.t0) / state.fade.dur); back.material.opacity = t; if (t >= 1) { front.material.opacity = 0; const x = front; front = back; back = x; front.material.opacity = 1; state.fade = null; state.busy = false; state.zoomIn = null; setFov(74); if (!readySent) { readySent = true; opts.onReady && opts.onReady(); } } }
      let fovT = state.fov; if (state.zoomIn) fovT = Math.max(48, state.fov - 22 * Math.min(1, (now - state.zoomIn.t0) / 260));
      if (state.auto && !state.busy) { state.yaw += dt * .22; state.autoT += dt; if (state.autoT > 9) { state.autoT = 0; const i = rooms.indexOf(room); goTo(rooms[(i + 1) % rooms.length].id); } }
      else if (state.turnV) state.yaw += state.turnV * dt * 1.4;
      else if (!ptrs.size) { state.yaw += state.vy; state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch + state.vp)); state.vy *= .9; state.vp *= .9; }
      cam.rotation.set(state.pitch, state.yaw, 0); if (Math.abs(cam.fov - fovT) > .01) { cam.fov += (fovT - cam.fov) * Math.min(1, dt * 9); cam.updateProjectionMatrix(); }
      renderer.render(scene, cam);
      for (const s of spots) { v.set(-Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(s.yaw) * Math.cos(s.pitch)).multiplyScalar(10).project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !state.busy; s.el.style.transform = `translate(${(v.x * .5 + .5) * W}px, ${(-v.y * .5 + .5) * H}px) translate(-50%,-50%)`; s.el.classList.toggle('hide', !vis); }
      const [cx, cz] = rc(room); opts.onPose && opts.onPose(cx, cz, state.yaw, room.id);
    }
    raf = requestAnimationFrame(frame); show(room, true);
    return {
      layout: L, rooms: rooms.map(r => r.id), goTo, zoomBy: d => setFov(state.fov + d), lookBy: d => { state.yaw += d; stopAuto(); },
      setAuto: on => { state.auto = on; state.autoT = 0; opts.onAuto && opts.onAuto(on); }, resetView: () => { state.pitch = 0; setFov(74); stopAuto(); },
      room: () => room.id, focus: () => canvas.focus(),
      setMove: f => { if (f > 0) { const b = nearestSpot(); if (b) goTo(b.to); } else if (f < 0 && state.prev) goTo(state.prev); },
      setTurn: t => { state.turnV = t; },
      dispose: () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); geo.dispose(); [front, back].forEach(m => m.material.dispose()); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } canvas.remove(); overlay.remove(); },
    };
  }

  export const ATRIUM_TOUR = { LAYOUTS, createViewer, createPanoViewer, renderStills, supported };
export { LAYOUTS, createViewer, createPanoViewer, renderStills, supported };
