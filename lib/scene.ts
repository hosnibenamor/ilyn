/** Draws a dusk scene for a series without artwork yet (desert, sea, mountain, city, night). */
type S = { slug: string; scene: string; palette: string[] };

function rnd(seed: string) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  s = s || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function sceneSvg(x: S, W: number, H: number, uid: string) {
  const pal = x.palette.filter((v) => /^#[0-9a-f]{3,8}$/i.test(v));
  const [a, b, c] = pal.length === 3 ? pal : ["#ffb36b", "#b8452f", "#3a1414"];
  const r = rnd(x.slug), m = rnd(x.slug + "~"), g = "g" + uid, hz = H * 0.62;
  const dl = (max: number) => `animation-delay:-${(m() * max).toFixed(2)}s`;
  let o = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${g})"/>`;
  const sx = W * (0.25 + r() * 0.5), sr = Math.min(W, H) * (0.09 + r() * 0.05);
  if (x.scene === "night") {
    for (let i = 0; i < 40; i++) o += `<circle class="tw" style="${dl(4)};animation-duration:${(2 + m() * 3).toFixed(1)}s" cx="${r() * W}" cy="${r() * hz}" r="${r() * 1.6 + 0.4}" fill="#fff" opacity="${0.3 + r() * 0.6}"/>`;
    o += `<path class="shoot" d="M${W * 0.8} ${H * 0.08}l${-W * 0.12} ${H * 0.06}" stroke="#fff" stroke-width="${Math.max(1, W * 0.002)}" stroke-linecap="round" style="${dl(9)}"/>`;
    o += `<circle cx="${sx}" cy="${H * 0.22}" r="${sr * 0.8}" fill="#fbeed0"/><circle cx="${sx + sr * 0.35}" cy="${H * 0.2}" r="${sr * 0.7}" fill="${c}"/>`;
  } else {
    const so = `transform-origin:${sx}px ${hz - sr * 0.3}px`;
    o += `<circle class="halo" style="${so}" cx="${sx}" cy="${hz - sr * 0.3}" r="${sr * 1.6}" fill="${a}" opacity=".35"/><circle class="sun" style="${so}" cx="${sx}" cy="${hz - sr * 0.3}" r="${sr}" fill="#fff3d6" opacity=".9"/>`;
    for (let i = 0; i < 3; i++) {
      const cy = H * (0.08 + m() * 0.3), cw = W * (0.12 + m() * 0.1);
      o += `<g class="cloud" style="--d:${W * 1.5}px;${dl(80)};animation-duration:${(70 + m() * 40).toFixed(0)}s" opacity=".12" fill="#fff3d6"><ellipse cx="${-cw}" cy="${cy}" rx="${cw * 0.5}" ry="${cw * 0.12}"/><ellipse cx="${-cw * 0.8}" cy="${cy - cw * 0.07}" rx="${cw * 0.25}" ry="${cw * 0.12}"/></g>`;
    }
  }
  const dk = `color-mix(in srgb,${c} 80%,#000)`;
  if (x.scene === "desert") {
    for (let l = 0; l < 3; l++) {
      const y = hz + l * H * 0.1, col = l ? `color-mix(in srgb,${a} ${70 - l * 25}%,${c})` : `color-mix(in srgb,${a} 60%,${b})`;
      let d = `M0 ${H}L0 ${y}`;
      for (let i = 0; i <= 6; i++) d += ` Q${((i + 0.5) * W) / 6} ${y - H * (0.04 + r() * 0.08)} ${((i + 1) * W) / 6} ${y + r() * H * 0.02}`;
      o += `<path d="${d}L${W} ${H}z" fill="${col}"/>`;
    }
    for (let i = 0; i < 3; i++) {
      const px = W * (0.1 + r() * 0.8), py = hz + H * 0.12, h = H * (0.18 + r() * 0.1);
      o += `<g class="sway" style="transform-origin:${px}px ${py}px;${dl(6)}"><path d="M${px} ${py}q${-W * 0.01} ${-h * 0.5} ${W * 0.004} ${-h}" stroke="${dk}" stroke-width="${W * 0.008}" fill="none"/>`;
      for (let f = 0; f < 6; f++) {
        const an = (f / 6) * Math.PI * 2;
        o += `<path d="M${px} ${py - h}q${Math.cos(an) * W * 0.04} ${-H * 0.03} ${Math.cos(an) * W * 0.07} ${Math.abs(Math.sin(an)) * H * 0.04}" stroke="${dk}" stroke-width="${W * 0.006}" fill="none" stroke-linecap="round"/>`;
      }
      o += `</g>`;
    }
    for (let i = 0; i < 14; i++)
      o += `<circle class="dust" style="--d:${W * 0.6}px;${dl(12)};animation-duration:${(8 + m() * 8).toFixed(1)}s" cx="${m() * W}" cy="${hz + m() * H * 0.3}" r="${Math.max(0.8, W * 0.0018)}" fill="#ffe7c2"/>`;
  } else if (x.scene === "sea") {
    o += `<rect y="${hz}" width="${W}" height="${H - hz}" fill="color-mix(in srgb,${c} 70%,${a})"/>`;
    for (let i = 0; i < 14; i++) {
      const y = hz + ((i + 1) * (H - hz)) / 15, w = W * (0.05 + r() * 0.15);
      o += `<rect class="wv" style="--d:${W * 0.03}px;${dl(5)}" x="${r() * W}" y="${y}" width="${w}" height="${H * 0.004 + 1}" rx="1" fill="#fff3d6" opacity="${0.15 + r() * 0.3}"/>`;
    }
    const bx = W * (0.15 + r() * 0.5), by = hz + H * 0.1, bw = W * 0.2;
    o += `<g class="bob" style="transform-origin:${bx + bw / 2}px ${by}px"><path d="M${bx} ${by}h${bw}l${-bw * 0.12} ${H * 0.05}h${-bw * 0.76}z" fill="${dk}"/><path d="M${bx + bw * 0.45} ${by}v${-H * 0.22}l${bw * 0.4} ${H * 0.2}z" fill="#fff3d6" opacity=".85"/></g>`;
    o += `<path d="M${W * 0.7} ${hz}h${W * 0.3}v${-H * 0.08}h${-W * 0.05}v${-H * 0.06}h${-W * 0.08}v${H * 0.04}h${-W * 0.1}v${-H * 0.02}h${-W * 0.07}z" fill="${dk}" opacity=".8"/>`;
  } else if (x.scene === "mountain") {
    for (let l = 0; l < 3; l++) {
      const y = hz - H * 0.15 + l * H * 0.12, col = `color-mix(in srgb,${b} ${80 - l * 20}%,${l ? c : a})`;
      let d = `M0 ${H}L0 ${y}`;
      for (let i = 0; i < 5; i++) d += `L${((i + 0.5) * W) / 5} ${y - H * (0.08 + r() * 0.14)}L${((i + 1) * W) / 5} ${y + r() * H * 0.03}`;
      o += `<path d="${d}L${W} ${H}z" fill="${col}"/>`;
    }
    for (let i = 0; i < 9; i++) {
      const tx = r() * W, ty = hz + H * (0.1 + r() * 0.2), th = H * (0.06 + r() * 0.05);
      o += `<path d="M${tx} ${ty - th}l${th * 0.35} ${th}h${-th * 0.7}z" fill="${dk}"/>`;
    }
    for (let i = 0; i < 4; i++) {
      const by = H * (0.15 + m() * 0.2), bs = W * (0.012 + m() * 0.008);
      o += `<path class="bird" style="--d:${W * 1.3}px;${dl(40)};animation-duration:${(30 + m() * 20).toFixed(0)}s" d="M${-bs * 3} ${by}q${bs / 2} ${-bs / 2} ${bs} 0q${bs / 2} ${-bs / 2} ${bs} 0" stroke="${dk}" stroke-width="${Math.max(1, W * 0.002)}" fill="none"/>`;
    }
  } else {
    const col = x.scene === "night" ? `color-mix(in srgb,${b} 40%,#000)` : `color-mix(in srgb,${a} 45%,#f6ead6)`;
    const sh = `color-mix(in srgb,${col} 75%,${c})`;
    let cx = -W * 0.02;
    while (cx < W) {
      const w = W * (0.08 + r() * 0.12), h = H * (0.12 + r() * 0.2), y = hz + H * 0.1 - h;
      o += `<rect x="${cx}" y="${y}" width="${w}" height="${H - y}" fill="${col}"/><rect x="${cx + w * 0.7}" y="${y}" width="${w * 0.3}" height="${H - y}" fill="${sh}"/>`;
      if (r() < 0.45) o += `<path d="M${cx + w * 0.15} ${y}a${w * 0.35} ${w * 0.35} 0 0 1 ${w * 0.7} 0z" fill="${col}"/>`;
      if (r() < 0.12) o += `<rect x="${cx + w * 0.4}" y="${y - H * 0.18}" width="${w * 0.2}" height="${H * 0.18}" fill="${col}"/><path d="M${cx + w * 0.36} ${y - H * 0.18}l${w * 0.14} ${-H * 0.05}l${w * 0.14} ${H * 0.05}z" fill="${col}"/>`;
      for (let k = 0; k < 2; k++) {
        const wx = cx + w * (0.2 + k * 0.35), wy = y + h * 0.3;
        const lit = x.scene === "night" || r() < 0.5;
        o += `<path${lit && m() < 0.35 ? ` class="fl" style="${dl(7)}"` : ""} d="M${wx} ${wy + h * 0.25}v${-h * 0.15}a${w * 0.1} ${w * 0.1} 0 0 1 ${w * 0.2} 0v${h * 0.15}z" fill="${lit ? "#ffcf7a" : dk}" opacity=".9"/>`;
      }
      cx += w;
    }
    o += `<rect y="${hz + H * 0.1}" width="${W}" height="${H}" fill="${sh}"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${o}</svg>`;
}
