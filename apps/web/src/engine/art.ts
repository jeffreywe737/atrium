// @ts-nocheck -- procedural fallback imagery (canvas/SVG)
/* Procedural architectural "photography": each listing gets generated exterior views (no remote images can load). */
  const cache = new Map();
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, t = Math.abs(amt);
    r = Math.round((f - r) * t + r); g = Math.round((f - g) * t + g); b = Math.round((f - b) * t + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const R2 = n => Math.round(n * 10) / 10;

  function olive(x, y, s, dusk, R) {
    const c1 = dusk ? '#3f4542' : '#8a9878', c2 = dusk ? '#323835' : '#6f7e60';
    let o = `<path d="M${x} ${y} q${-3 * s} ${-18 * s} ${2 * s} ${-34 * s}" stroke="${dusk ? '#2a2522' : '#6b5a48'}" stroke-width="${4 * s}" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) o += `<ellipse cx="${R2(x + (R() - .5) * 40 * s)}" cy="${R2(y - 40 * s - R() * 18 * s)}" rx="${R2(14 * s + R() * 8 * s)}" ry="${R2(9 * s + R() * 5 * s)}" fill="${i % 2 ? c1 : c2}" opacity=".95"/>`;
    return o;
  }
  function pine(x, y, s, dusk) {
    const c = dusk ? '#2c3430' : '#4d5f47';
    return `<path d="M${x} ${y} l${2 * s} ${-90 * s}" stroke="${dusk ? '#262120' : '#5e4b3b'}" stroke-width="${4 * s}"/>` +
      `<ellipse cx="${x + 2 * s}" cy="${y - 92 * s}" rx="${42 * s}" ry="${13 * s}" fill="${c}"/><ellipse cx="${x - 14 * s}" cy="${y - 100 * s}" rx="${26 * s}" ry="${10 * s}" fill="${shade(c, .08)}"/><ellipse cx="${x + 18 * s}" cy="${y - 99 * s}" rx="${24 * s}" ry="${9 * s}" fill="${shade(c, -.1)}"/>`;
  }
  function cypress(x, y, s, dusk) {
    const c = dusk ? '#283029' : '#495b43';
    return `<ellipse cx="${x}" cy="${y - 48 * s}" rx="${11 * s}" ry="${50 * s}" fill="${c}"/><ellipse cx="${x - 3 * s}" cy="${y - 52 * s}" rx="${5 * s}" ry="${40 * s}" fill="${shade(c, .1)}" opacity=".6"/>`;
  }
  function win(x, y, w, h, P, dusk, R, cols) {
    const lit = dusk && R() < .7;
    let o = `<rect x="${R2(x)}" y="${R2(y)}" width="${R2(w)}" height="${R2(h)}" fill="url(#${dusk ? (lit ? 'gLit' : 'gDark') : 'gGlass'})"/>`;
    if (!dusk) o += `<path d="M${R2(x + w * .15)} ${R2(y + h)} L${R2(x + w * .55)} ${R2(y)} L${R2(x + w * .7)} ${R2(y)} L${R2(x + w * .3)} ${R2(y + h)}Z" fill="#fff" opacity=".18"/>`;
    const n = cols || Math.max(1, Math.round(w / 46));
    for (let i = 1; i < n; i++) o += `<rect x="${R2(x + w * i / n - 1)}" y="${R2(y)}" width="2" height="${R2(h)}" fill="${P.trim}" opacity=".85"/>`;
    o += `<rect x="${R2(x)}" y="${R2(y)}" width="${R2(w)}" height="${R2(h)}" fill="none" stroke="${P.trim}" stroke-width="2.5"/>`;
    return o;
  }

  function tower(P, dusk, R, pent, style) {
    const w = 230 + Math.round(R() * 70), x0 = 400 - w / 2 - 20, base = 476, n = (pent ? 6 : 7) + Math.floor(R() * 3), top = pent ? 128 : 84 + Math.round(R() * 40), fh = (base - top) / n, sd = 50 + Math.round(R() * 26);
    let o = '';
    // neighbours
    const hz = dusk ? '#4b4760' : '#b9c3cc';
    o += `<rect x="70" y="250" width="140" height="230" fill="${hz}"/><rect x="600" y="210" width="150" height="270" fill="${shade(hz, .06)}"/>`;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) o += `<rect x="${82 + c * 25}" y="${264 + r * 23}" width="14" height="11" fill="${dusk && R() < .45 ? '#f2c27e' : shade(hz, -.12)}" opacity=".8"/>`;
    for (let r = 0; r < 11; r++) for (let c = 0; c < 5; c++) o += `<rect x="${614 + c * 27}" y="${224 + r * 23}" width="15" height="11" fill="${dusk && R() < .4 ? '#f2c27e' : shade(hz, -.1)}" opacity=".8"/>`;
    o += `<ellipse cx="410" cy="${base + 6}" rx="230" ry="14" fill="#000" opacity="${dusk ? .3 : .12}"/>`;
    // side face
    o += `<path d="M${x0 + w} ${top} L${x0 + w + sd} ${top + 22} L${x0 + w + sd} ${base - 4} L${x0 + w} ${base}Z" fill="${dusk ? shade(P.side, -.45) : P.side}"/>`;
    o += `<rect x="${x0}" y="${top}" width="${w}" height="${base - top}" fill="${dusk ? shade(P.facade, -.38) : P.facade}"/>`;
    for (let f = 0; f < n; f++) {
      const y = top + f * fh;
      if (style === 2) { const k = Math.max(3, Math.round(w / 58)), ww = (w - 28) / k; for (let c = 0; c < k; c++) o += win(x0 + 14 + c * ww + 6, y + 10, ww - 12, fh - 22, P, dusk, R, 1); }
      else o += win(x0 + 14, y + 10, w - 28, fh - 22, P, dusk, R);
      if (style === 1) for (let x = x0 + 22; x < x0 + w - 10; x += 22) o += `<rect x="${R2(x)}" y="${R2(y + 4)}" width="4" height="${R2(fh - 10)}" fill="${dusk ? shade(P.facade, -.3) : shade(P.facade, .2)}"/>`;
      o += `<rect x="${x0 - 10}" y="${R2(y + fh - 9)}" width="${w + 20}" height="7" fill="${dusk ? shade(P.facade, -.25) : shade(P.facade, .35)}"/>`;
      if (style !== 1) o += `<rect x="${x0 - 8}" y="${R2(y + fh - 30)}" width="${w + 16}" height="21" fill="#e8f1f6" opacity="${dusk ? .1 : .28}" stroke="${shade(P.trim, .3)}" stroke-width="1"/>`;
      for (let k = 0; k < 3; k++) o += `<rect x="${x0 + w + 10 + k * 17}" y="${R2(y + 14 + k * 5.5)}" width="9" height="${R2(fh - 30)}" fill="${dusk && R() < .5 ? '#e9b874' : shade(P.side, -.25)}" opacity=".9"/>`;
    }
    if (pent) {
      const py = top - 66;
      o += `<rect x="${x0 + 26}" y="${py}" width="${w - 52}" height="66" fill="${dusk ? shade(P.facade, -.3) : P.facade}"/>`;
      o += win(x0 + 36, py + 8, w - 72, 52, P, dusk, () => .1, 5);
      o += `<rect x="${x0 + 12}" y="${py - 8}" width="${w - 24}" height="7" fill="${P.trim}"/>`;
      for (let i = 0; i < 9; i++) o += `<rect x="${x0 + 18 + i * 29}" y="${py - 20}" width="4" height="12" fill="${P.trim}" opacity=".8"/>`;
      o += `<rect x="${x0 + 14}" y="${py - 22}" width="${w - 28}" height="3" fill="${P.trim}"/>`;
      o += `<ellipse cx="${x0 + 30}" cy="${top - 6}" rx="18" ry="11" fill="${dusk ? '#2f3a33' : '#6f8364'}"/><ellipse cx="${x0 + w - 30}" cy="${top - 6}" rx="16" ry="10" fill="${dusk ? '#2f3a33' : '#6f8364'}"/>`;
    }
    o += `<rect x="${x0 - 4}" y="${top - 6}" width="${w + 8}" height="7" fill="${P.trim}"/>`;
    // street-level
    o += `<rect x="${x0}" y="${base - 34}" width="${w}" height="34" fill="${dusk ? '#2b2a33' : shade(P.trim, .15)}"/>`;
    o += `<rect x="${x0 + 100}" y="${base - 30}" width="70" height="30" fill="${dusk ? '#ffd59a' : '#9fb2bf'}" opacity=".9"/>`;
    o += cypress(232, 486, 1.1, dusk) + cypress(578, 488, 1, dusk);
    return o;
  }

  function house(P, dusk, R, mountain) {
    let o = `<ellipse cx="410" cy="476" rx="260" ry="14" fill="#000" opacity="${dusk ? .3 : .12}"/>`;
    const fac = dusk ? shade(P.facade, -.4) : P.facade, wood = dusk ? shade(P.wood, -.45) : P.wood;
    // lower volume
    o += `<path d="M520 340 L560 352 L560 466 L520 472Z" fill="${dusk ? shade(P.side, -.45) : P.side}"/>`;
    o += `<rect x="170" y="340" width="350" height="132" fill="${fac}"/>`;
    o += win(196, 362, 270, 104, P, dusk, R, 5);
    o += `<rect x="478" y="362" width="30" height="104" fill="${dusk ? '#3b3436' : shade(P.trim, .25)}"/>`;
    // upper cantilever, timber clad
    o += `<path d="M610 236 L642 246 L642 338 L610 346Z" fill="${shade(wood, -.25)}"/>`;
    o += `<rect x="290" y="236" width="320" height="110" fill="${wood}"/>`;
    for (let x = 296; x < 610; x += 9) o += `<rect x="${x}" y="236" width="1.5" height="110" fill="#000" opacity=".16"/>`;
    o += win(330, 260, 236, 62, P, dusk, R, 4);
    o += `<rect x="290" y="346" width="230" height="10" fill="#000" opacity=".18"/>`;
    o += `<rect x="280" y="228" width="372" height="9" fill="${P.trim}"/><rect x="160" y="332" width="134" height="9" fill="${P.trim}"/>`;
    if (mountain) o += `<rect x="208" y="296" width="30" height="40" fill="${dusk ? '#57524e' : '#9c948a'}"/><rect x="204" y="292" width="38" height="6" fill="${P.trim}"/>`;
    // path + garden
    o += `<path d="M300 600 L330 476 L380 476 L420 600Z" fill="${dusk ? '#4a4651' : '#d8d3c8'}"/>`;
    for (let i = 0; i < 5; i++) o += `<rect x="${336 + i * 4}" y="${490 + i * 22}" width="${44 + i * 10}" height="3" fill="#000" opacity=".08"/>`;
    o += mountain ? pine(120, 500, 1.2, dusk) + pine(690, 505, 1.05, dusk) + pine(760, 520, .9, dusk)
      : olive(110, 505, 1.3, dusk, R) + olive(700, 512, 1.15, dusk, R) + cypress(650, 480, .9, dusk);
    return o;
  }

  function villa(P, dusk, R, mountain) {
    const fac = dusk ? shade(P.facade, -.4) : P.facade;
    let o = `<ellipse cx="400" cy="446" rx="320" ry="12" fill="#000" opacity="${dusk ? .3 : .12}"/>`;
    // upper volume
    o += `<rect x="388" y="226" width="250" height="70" fill="${fac}"/>`;
    o += win(404, 238, 218, 52, P, dusk, R, 4);
    o += `<rect x="372" y="216" width="282" height="10" fill="${P.trim}"/>`;
    // main
    o += `<rect x="112" y="302" width="580" height="142" fill="${fac}"/>`;
    o += `<rect x="112" y="302" width="130" height="142" fill="${dusk ? '#5a534c' : '#b7ab98'}"/>`;
    for (let y = 310; y < 440; y += 12) o += `<rect x="112" y="${y}" width="130" height="1.5" fill="#000" opacity=".14"/>`;
    o += win(256, 322, 420, 118, P, dusk, R, 7);
    o += `<rect x="88" y="290" width="636" height="12" fill="${P.trim}"/><rect x="112" y="302" width="580" height="10" fill="#000" opacity=".14"/>`;
    // pool + deck
    o += `<path d="M60 462 L740 462 L790 600 L10 600Z" fill="${dusk ? '#3e3a44' : '#d9d2c4'}"/>`;
    o += `<path d="M150 478 L650 478 L690 548 L110 548Z" fill="url(#gPool)"/>`;
    for (let i = 0; i < 7; i++) o += `<path d="M${180 + R() * 400} ${492 + R() * 48} q 20 -4 40 0" stroke="#fff" stroke-width="1.5" fill="none" opacity="${dusk ? .25 : .5}"/>`;
    o += `<path d="M150 478 L650 478" stroke="#fff" stroke-width="3" opacity=".6"/>`;
    for (let i = 0; i < 3; i++) o += `<path d="M${220 + i * 70} 572 l50 -8 l6 6 l-50 8z" fill="${dusk ? '#c9c0b4' : '#f6f2ea'}"/><rect x="${222 + i * 70}" y="576" width="2" height="10" fill="${P.trim}"/>`;
    o += mountain ? pine(60, 470, 1.25, dusk) + pine(745, 466, 1.1, dusk)
      : olive(52, 470, 1.35, dusk, R) + cypress(760, 455, 1.1, dusk) + olive(720, 470, 1, dusk, R);
    return o;
  }

  // Low-rise commercial block: glazed ground-floor frontage with awnings, office floors above.
  function commercial(P, dusk, R, office) {
    const fac = dusk ? shade(P.facade, -.4) : P.facade, x0 = 150, w = 500, base = 470, floors = office ? 4 : 2, fh = 70, top = base - 96 - floors * fh;
    let o = `<ellipse cx="400" cy="${base + 6}" rx="300" ry="12" fill="#000" opacity="${dusk ? .3 : .12}"/>`;
    const hz = dusk ? '#4b4760' : '#c3cbd2';
    o += `<rect x="40" y="${top + 40}" width="120" height="${base - top - 40}" fill="${hz}"/><rect x="640" y="${top + 20}" width="130" height="${base - top - 20}" fill="${shade(hz, .05)}"/>`;
    o += `<path d="M${x0 + w} ${top} L${x0 + w + 40} ${top + 16} L${x0 + w + 40} ${base - 4} L${x0 + w} ${base}Z" fill="${dusk ? shade(P.side, -.45) : P.side}"/>`;
    o += `<rect x="${x0}" y="${top}" width="${w}" height="${base - top}" fill="${fac}"/>`;
    for (let f = 0; f < floors; f++) { const y = top + 14 + f * fh; for (let c = 0; c < 6; c++) o += win(x0 + 18 + c * 80, y, 64, fh - 24, P, dusk, R, 1); o += `<rect x="${x0}" y="${y + fh - 14}" width="${w}" height="4" fill="#000" opacity=".1"/>`; }
    const gy = base - 96;
    o += `<rect x="${x0 - 6}" y="${gy - 14}" width="${w + 12}" height="16" fill="${P.trim}"/>`;
    o += win(x0 + 16, gy + 8, w - 120, 86, P, dusk, R, 4);
    o += `<rect x="${x0 + w - 92}" y="${gy + 8}" width="74" height="88" fill="${dusk ? '#ffd59a' : '#8ea2b0'}" opacity=".9"/><rect x="${x0 + w - 92}" y="${gy + 8}" width="74" height="88" fill="none" stroke="${P.trim}" stroke-width="3"/>`;
    const aw = dusk ? '#6b3a32' : ['#a8553d', '#2f4a5f', '#3c6b4a'][Math.floor(R() * 3)];
    for (let i = 0; i < 4; i++) o += `<path d="M${x0 + 16 + i * 95} ${gy + 2} l95 0 l-8 22 l-79 0z" fill="${aw}" opacity="${.92 - (i % 2) * .08}"/>`;
    o += cypress(110, base + 14, .9, dusk) + `<rect x="0" y="${base}" width="800" height="12" fill="#000" opacity=".06"/>`;
    return o;
  }

  function land(P, dusk, R, coast) {
    let o = '';
    const g1 = dusk ? '#5b5249' : '#c8b98f', g2 = dusk ? '#4b453f' : '#ada27b', g3 = dusk ? '#3d3935' : '#978e6c';
    o += `<path d="M0 450 Q200 410 400 440 T800 430 L800 600 L0 600Z" fill="${g1}"/>`;
    o += `<path d="M0 500 Q260 460 520 500 T800 490 L800 600 L0 600Z" fill="${g2}"/>`;
    o += `<path d="M0 560 Q300 530 800 560 L800 600 L0 600Z" fill="${g3}"/>`;
    o += `<path d="M380 600 C420 540 340 500 470 452" stroke="${dusk ? '#6d655c' : '#e2d6b6'}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { const s = .45 + r * .25; o += olive(60 + c * 115 + r * 30 + (R() - .5) * 20, 460 + r * 46, s, dusk, R); }
    // survey stake
    o += `<rect x="560" y="470" width="4" height="56" fill="${dusk ? '#ccc' : '#5a4a3a'}"/><path d="M564 472 l34 9 l-34 9z" fill="#3346ff"/>`;
    o += `<path d="M180 520 L620 512" stroke="#fff" stroke-dasharray="6 8" stroke-width="2" opacity=".55"/>`;
    return o;
  }

  function photo(p, v) {
    const key = p.id + ':' + v;
    if (cache.has(key)) return cache.get(key);
    const R = rng(p.seed || 1), P = p.palette || { facade: '#ece9e3', side: '#cfcac1', trim: '#2b2b2e', wood: '#a7774f' }, dusk = v === 1;
    const mountain = p.region === 'Mount Lebanon' && !/Dbayeh|Hazmieh/.test(p.city) || p.city === 'Kfardebian';
    const sky = dusk ? ['#202640', '#5e4f72', '#dd9572', '#f4c995'] : v === 2 ? ['#9fbedb', '#c5d8e6', '#ece4d6', '#f3ece2'] : ['#86acd2', '#a9c4de', '#d8e3ea', '#e9eef0'];
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v === 2 ? '150 150 520 390' : '0 0 800 600'}" preserveAspectRatio="xMidYMid slice"><defs>` +
      `<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".45" stop-color="${sky[1]}"/><stop offset=".78" stop-color="${sky[2]}"/><stop offset="1" stop-color="${sky[3]}"/></linearGradient>` +
      `<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5e7f99"/><stop offset=".55" stop-color="#9fb8c9"/><stop offset="1" stop-color="#d6e2ea"/></linearGradient>` +
      `<linearGradient id="gLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a8"/><stop offset="1" stop-color="#f0a75c"/></linearGradient>` +
      `<linearGradient id="gDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3044"/><stop offset="1" stop-color="#4a4258"/></linearGradient>` +
      `<linearGradient id="gPool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dusk ? '#3a6f86' : '#8fd0dc'}"/><stop offset="1" stop-color="${dusk ? '#1d3e52' : '#2f8aa5'}"/></linearGradient>` +
      `<linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dusk ? '#4c4766' : '#6b93b3'}"/><stop offset="1" stop-color="${dusk ? '#c98c78' : '#9dbccf'}"/></linearGradient>` +
      `<radialGradient id="gSun"><stop offset="0" stop-color="${dusk ? '#ffd8a0' : '#fffbea'}" stop-opacity=".95"/><stop offset="1" stop-color="${dusk ? '#ffb070' : '#fff'}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="gVig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${dusk ? .35 : .18}"/></radialGradient>` +
      `</defs><rect width="800" height="600" fill="url(#gSky)"/>`;
    s += dusk ? `<circle cx="170" cy="392" r="120" fill="url(#gSun)"/>` : `<circle cx="640" cy="96" r="110" fill="url(#gSun)"/>`;
    if (!dusk) for (let i = 0; i < 4; i++) { const x = R() * 700, y = 50 + R() * 120; s += `<ellipse cx="${R2(x)}" cy="${R2(y)}" rx="${R2(50 + R() * 60)}" ry="${R2(8 + R() * 8)}" fill="#fff" opacity=".45"/>`; }
    // backdrop
    if (p.coast) s += `<rect x="0" y="386" width="800" height="70" fill="url(#gSea)"/><rect x="0" y="386" width="800" height="1.5" fill="#fff" opacity=".5"/>` + `<path d="M560 388 Q640 340 720 360 T800 350 L800 388Z" fill="${dusk ? '#5a4f6a' : '#a6b4bf'}"/>`;
    const ridges = mountain || !p.coast ? 3 : 1;
    for (let k = 0; k < ridges; k++) {
      const yb = 300 + k * 40 + (p.coast ? 50 : 0); let d = `M0 ${yb + 40}`;
      for (let x = 0; x <= 800; x += 80) d += ` L${x} ${R2(yb + R() * 50 - k * 6)}`;
      d += ` L800 ${yb + 120} L0 ${yb + 120}Z`;
      const col = dusk ? ['#6d5e80', '#54496a', '#3f3954'][k] : ['#b8c4cf', '#9eaeb3', '#8b9c94'][k];
      if (!p.coast || k > 0 || mountain) s += `<path d="${d}" fill="${col}"/>`;
    }
    const ground = p.type === 'Land' ? '' : `<rect x="0" y="440" width="800" height="160" fill="${dusk ? '#35323d' : mountain ? '#a3a88a' : '#cfcabd'}"/><rect x="0" y="440" width="800" height="3" fill="#000" opacity=".06"/>`;
    s += ground;
    if (p.type === 'Apartment') s += tower(P, dusk, R, false, p.seed % 3);
    else if (p.type === 'Penthouse') s += tower(P, dusk, R, true, (p.seed >> 2) % 3);
    else if (p.type === 'House') s += house(P, dusk, R, mountain);
    else if (p.type === 'Villa') s += villa(P, dusk, R, mountain);
    else if (p.type === 'Commercial') s += commercial(P, dusk, R, p.size > 200);
    else s += land(P, dusk, R, p.coast);
    s += `<rect width="800" height="600" fill="url(#gVig)"/></svg>`;
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    cache.set(key, uri);
    return uri;
  }

  export const ART = { photo, shade, rng };
export { photo, shade, rng };
