// Procedural fish: each species gets its own silhouette, pattern and
// palette, drawn with canvas paths and a swimming tail wiggle.

export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const [body, belly, fin] = sp.colors;
  const wiggle = Math.sin(t * 7 + (opts.phase || 0)) * 0.16;
  const hRatio = sp.shape === 'deep' ? 0.52 : sp.shape === 'round' ? 0.46 : sp.shape === 'eel' ? 0.16 : 0.3;
  const L = size, H = size * hRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) + wiggle * 0.25);
  if (opts.shadow) ctx.globalAlpha = 0.35;
  if (sp.pattern === 'glow' && !opts.shadow) {
    ctx.shadowColor = fin; ctx.shadowBlur = 18;
  }

  // Tail fin, swept by the wiggle.
  ctx.fillStyle = opts.shadow ? '#0a1c2e' : fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -H * 0.9 + wiggle * L * 0.3, -L * 0.78, -H * 0.75 + wiggle * L * 0.35);
  ctx.quadraticCurveTo(-L * 0.62, wiggle * L * 0.2, -L * 0.78, H * 0.75 + wiggle * L * 0.35);
  ctx.quadraticCurveTo(-L * 0.72, H * 0.9 + wiggle * L * 0.3, -L * 0.42, 0);
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, opts.shadow ? '#0a1c2e' : body);
  grad.addColorStop(0.55, opts.shadow ? '#0d2438' : body);
  grad.addColorStop(1, opts.shadow ? '#0a1c2e' : belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.28, -H, -L * 0.1, -H * 0.92);
  ctx.quadraticCurveTo(-L * 0.45, -H * 0.55, -L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.45, H * 0.55, -L * 0.1, H * 0.92);
  ctx.quadraticCurveTo(L * 0.28, H, L * 0.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (!opts.shadow) {
    ctx.save();
    ctx.clip();
    if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
      ctx.fillStyle = fin; ctx.globalAlpha = 0.55;
      const n = sp.pattern === 'bands' ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const bx = L * 0.32 - i * L * 0.18;
        ctx.beginPath();
        ctx.moveTo(bx, -H); ctx.lineTo(bx - L * 0.07, -H); ctx.lineTo(bx - L * 0.13, H); ctx.lineTo(bx - L * 0.05, H);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = fin; ctx.globalAlpha = 0.7;
      const spots = [[0.25, -0.35], [0.05, 0.1], [-0.15, -0.3], [-0.3, 0.25], [0.35, 0.3], [-0.05, -0.55]];
      for (const [sx, sy] of spots) {
        ctx.beginPath(); ctx.arc(L * sx, H * sy, L * 0.045, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = fin; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5;
      for (let r = -2; r <= 2; r++) for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - c * 0.16), H * r * 0.38, L * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
        ctx.beginPath(); ctx.arc(L * (0.35 - i * 0.14), Math.sin(i * 2.3) * H * 0.4, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Dorsal and pectoral fins.
  ctx.fillStyle = opts.shadow ? '#0a1c2e' : fin;
  ctx.globalAlpha = opts.shadow ? 0.35 : 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.12, -H * 0.82);
  ctx.quadraticCurveTo(-L * 0.05, -H * 1.45, -L * 0.3, -H * 0.7);
  ctx.quadraticCurveTo(-L * 0.08, -H * 0.95, L * 0.12, -H * 0.82);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.18, H * 0.35);
  ctx.quadraticCurveTo(L * 0.02, H * 1.05, -L * 0.12, H * 0.95);
  ctx.quadraticCurveTo(L * 0.02, H * 0.5, L * 0.18, H * 0.35);
  ctx.fill();
  ctx.globalAlpha = opts.shadow ? 0.35 : 1;

  // Gill curve, eye, mouth; whiskers for the catfish, jaw for the pike.
  if (!opts.shadow) {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1.5, L * 0.02);
    ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.62, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#12222e';
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.28, Math.max(2.2, L * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.33, Math.max(0.9, L * 0.013), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = Math.max(1.5, L * 0.018);
    ctx.beginPath(); ctx.moveTo(L * 0.5, H * 0.08); ctx.quadraticCurveTo(L * 0.42, H * 0.16, L * 0.36, H * 0.1); ctx.stroke();
    if (sp.id === 'dusk-catfish') {
      ctx.strokeStyle = belly; ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(L * 0.48, H * 0.12);
        ctx.quadraticCurveTo(L * 0.66, H * (0.12 + 0.35 * s), L * 0.8, H * (0.05 + 0.5 * s)); ctx.stroke();
      }
    }
    if (sp.id === 'reed-pike') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        const tx = L * (0.5 - i * 0.045);
        ctx.beginPath(); ctx.moveTo(tx, H * 0.1); ctx.lineTo(tx - L * 0.02, H * 0.1); ctx.lineTo(tx - L * 0.01, H * 0.24); ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();
}
