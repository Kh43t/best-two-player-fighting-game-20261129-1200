// Everything the eye sees: the sunset plaza, the two fighters drawn as articulated
// vector figures, the health bars, meters, banners and the title / pause / end
// screens. Pure canvas 2D, no images, so the game loads nothing over the network.
import { GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, STAGE_NAME, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HELP = 'help';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = VIEW_W;
  const H = VIEW_H;

  function fit() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.floor(W * scale);
    canvas.height = Math.floor(H * scale);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  // ---- the stage -----------------------------------------------------------
  function drawSky(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#2b1a4e');
    sky.addColorStop(0.42, '#7a2d5e');
    sky.addColorStop(0.68, '#e2603c');
    sky.addColorStop(0.86, '#f7a94b');
    sky.addColorStop(1, '#ffd98a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y + 2);
    // Low sun with a warm halo.
    const sunX = W / 2;
    const sunY = 348;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255,214,120,0.85)');
    halo.addColorStop(0.5, 'rgba(255,150,70,0.28)');
    halo.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds.
    ctx.fillStyle = 'rgba(255,190,140,0.5)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 370 + time * 6) % (W + 320)) - 160;
      const cy = 96 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 8, 80, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant temple rooftops and a far gate, dark against the sunset.
    ctx.fillStyle = '#3a1c44';
    ctx.fillRect(0, 470, W, 12);
    for (const [x, w, h] of [[60, 180, 96], [300, 150, 70], [980, 170, 84], [1150, 90, 60]]) {
      ctx.beginPath();
      ctx.moveTo(x, 482);
      ctx.lineTo(x + w / 2, 482 - h);
      ctx.lineTo(x + w, 482);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x + w / 2 - 4, 482 - h - 26, 8, 26);
    }
    // Birds, two slow flocks.
    ctx.strokeStyle = 'rgba(40,16,48,0.8)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const bx = ((time * 22 + i * 240) % (W + 120)) - 60;
      const by = 130 + i * 34 + Math.sin(time * 2 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 7, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 7, bx + 12, by);
      ctx.stroke();
    }
  }

  function drawFloor(time) {
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    floor.addColorStop(0, '#5a3a52');
    floor.addColorStop(0.25, '#4a2c44');
    floor.addColorStop(1, '#241426');
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    // Plaza tiles in perspective.
    ctx.strokeStyle = 'rgba(255,200,140,0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 16; i += 1) {
      const x = (i / 16) * W;
      ctx.beginPath();
      ctx.moveTo(W / 2 + (x - W / 2) * 0.35, GROUND_Y);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i += 1) {
      const y = GROUND_Y + 26 + i * 28;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Centre medallion.
    ctx.strokeStyle = 'rgba(242,178,52,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, GROUND_Y + 62, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, GROUND_Y + 62, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Torches at both ends, flames flickering with the fight's own clock.
    for (const tx of [120, 1160]) {
      ctx.fillStyle = '#2c1a20';
      ctx.fillRect(tx - 4, 470, 8, GROUND_Y - 470);
      const flick = Math.sin(time * 9 + tx) * 4 + Math.sin(time * 17 + tx * 2) * 2;
      const flame = ctx.createRadialGradient(tx, 462, 2, tx, 462, 30);
      flame.addColorStop(0, 'rgba(255,220,120,0.95)');
      flame.addColorStop(0.5, 'rgba(255,120,40,0.7)');
      flame.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.ellipse(tx, 462 + flick * 0.4, 16, 26 + flick, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- the fighters --------------------------------------------------------
  // A fighter is drawn from joints: hips, chest, head, two arms, two legs. The
  // pose comes from the fighter's state, so a jab really extends, a block really
  // crosses the arms, and a knockdown really lies flat.
  function pose(f, time) {
    const idle = Math.sin(time * 2.4 + (f.def.id === 'bara' ? 0 : 2.1)) * 3;
    const p = {
      hipY: f.y - 96, chestY: f.y - 148, headY: f.y - 178,
      lean: 0, crouch: 0, armFront: 0, armBack: 0, legSpread: 34, jumpTuck: 0,
    };
    if (f.state === 'idle') { p.hipY += idle * 0.5; p.chestY += idle * 0.7; p.headY += idle; }
    if (f.state === 'walk') {
      const s = Math.sin(f.walkPhase);
      p.legSpread = 34 + Math.abs(s) * 26;
      p.hipY += Math.abs(Math.cos(f.walkPhase)) * -4;
      p.lean = 6 * f.facing;
    }
    if (f.state === 'crouch' || f.state === 'block') { p.crouch = 26; p.hipY += 26; p.chestY += 22; p.headY += 20; p.legSpread = 52; }
    if (f.state === 'jump') { p.jumpTuck = 26; p.legSpread = 22; p.hipY -= 0; }
    if (f.state === 'hit') { p.lean = -16 * f.facing; p.hipY += 4; p.chestY += 6; p.headY += 8; }
    if (f.state === 'down' || f.state === 'ko') { p.crouch = 96; p.hipY = f.y - 14; p.chestY = f.y - 26; p.headY = f.y - 30; p.legSpread = 60; p.lean = 0; }
    if (f.state === 'win') { p.armFront = -1; p.lean = -4 * f.facing; }
    if (f.state === 'attack' && f.move) {
      const move = { jab: 15, cross: 26, kick: 30, sweep: 26, jumpkick: 24, special: 38 }[f.move] ?? 15;
      const total = { jab: 15, cross: 26, kick: 33, sweep: 39, jumpkick: 30, special: 44 }[f.move] ?? 15;
      const t = Math.min(1, f.moveT / total);
      const ext = Math.sin(Math.min(1, t * 1.4) * Math.PI);
      if (f.move === 'kick' || f.move === 'sweep' || f.move === 'jumpkick') {
        p.legSpread = 34 + ext * (f.move === 'kick' ? 66 : 58);
        p.lean = ext * 12 * f.facing;
      } else {
        p.armFront = ext;
        p.lean = ext * 10 * f.facing;
        if (f.move === 'special') p.armBack = ext * 0.7;
      }
      if (f.move === 'sweep') { p.crouch = 30; p.hipY += 26; p.chestY += 22; p.headY += 20; }
      if (f.move === 'special') { p.hipY -= ext * 4; }
      p._moveExt = ext;
      p._move = move;
    }
    return p;
  }

  function drawFighter(f, time) {
    const d = f.def;
    const p = pose(f, time);
    const dir = f.facing;
    const flash = f.flash > 0;
    ctx.save();
    ctx.translate(f.x, 0);
    if (flash) ctx.globalAlpha = 0.55 + (f.flash % 2) * 0.35;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, GROUND_Y + 8, 52 - Math.max(0, (GROUND_Y - f.y)) * 0.12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    const hipX = 0;
    const hipY = p.hipY;
    const chestX = dir * p.lean * 0.4;
    const chestY = p.chestY;
    const headX = chestX + dir * p.lean * 0.5;
    const headY = p.headY;
    const down = f.state === 'down' || f.state === 'ko';
    const groundLine = f.y;

    function limb(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    if (down) {
      // Lying flat, head toward the side that hit them.
      const dirn = -dir;
      limb(0, groundLine - 12, dirn * 58, groundLine - 8, d.clothDark, 22);
      limb(dirn * 58, groundLine - 8, dirn * 96, groundLine - 4, d.skin, 12);
      limb(0, groundLine - 12, dirn * 30, groundLine - 34, d.cloth, 24);
      limb(dirn * 30, groundLine - 34, dirn * 62, groundLine - 40, d.skin, 13);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(dirn * 74, groundLine - 34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.hair;
      ctx.beginPath();
      ctx.arc(dirn * 74, groundLine - 40, 15, Math.PI, Math.PI * 2);
      ctx.fill();
      // Dizzy stars.
      ctx.fillStyle = '#ffd97a';
      for (let i = 0; i < 3; i += 1) {
        const a = time * 2 + i * 2.1;
        ctx.beginPath();
        ctx.arc(dirn * 74 + Math.cos(a) * 26, groundLine - 62 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Legs: back leg plants behind, front leg steps toward the foe.
    const spread = p.legSpread;
    const tuck = p.jumpTuck;
    const crouch = p.crouch;
    limb(hipX, hipY, -dir * spread * 0.7, groundLine - 2, d.clothDark, 17);
    limb(-dir * spread * 0.7, groundLine - 2, -dir * (spread + 6), groundLine, d.skinShade, 13);
    const frontKneeX = dir * spread * 0.55;
    const frontKneeY = hipY + (groundLine - hipY) * 0.55 - tuck * 0.5;
    limb(hipX, hipY, frontKneeX, frontKneeY, d.cloth, 17);
    limb(frontKneeX, frontKneeY, dir * spread, groundLine - crouch * 0.3, d.skin, 13);
    // Sash.
    ctx.fillStyle = d.sash;
    ctx.fillRect(hipX - 16, hipY - 8, 32, 12);
    // Torso.
    ctx.strokeStyle = d.cloth;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(chestX, chestY);
    ctx.stroke();
    // Belt trim.
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hipX - 14, hipY - 4);
    ctx.lineTo(hipX + 14, hipY - 4);
    ctx.stroke();
    // Arms.
    const shoulderX = chestX;
    const shoulderY = chestY + 6;
    const isBlock = f.state === 'block' || f.blocking;
    const isHit = f.state === 'hit';
    if (isBlock) {
      limb(shoulderX, shoulderY, shoulderX + dir * 30, shoulderY + 26, d.skin, 12);
      limb(shoulderX + dir * 30, shoulderY + 26, shoulderX + dir * 10, shoulderY + 52, d.skin, 11);
      limb(shoulderX, shoulderY, shoulderX + dir * 26, shoulderY + 34, d.skinShade, 12);
      limb(shoulderX + dir * 26, shoulderY + 34, shoulderX + dir * 4, shoulderY + 56, d.skinShade, 11);
    } else if (f.state === 'win') {
      limb(shoulderX, shoulderY, shoulderX - dir * 18, shoulderY - 46, d.skin, 12);
      limb(shoulderX - dir * 18, shoulderY - 46, shoulderX - dir * 8, shoulderY - 78, d.skin, 11);
      limb(shoulderX, shoulderY, shoulderX + dir * 34, shoulderY + 18, d.skinShade, 12);
    } else if (isHit) {
      limb(shoulderX, shoulderY, shoulderX - dir * 26, shoulderY - 18, d.skin, 12);
      limb(shoulderX, shoulderY, shoulderX + dir * 20, shoulderY - 26, d.skinShade, 12);
    } else {
      // Guard: front fist up near the chin, back fist at the chest.
      const ext = p.armFront || 0;
      const frontFistX = shoulderX + dir * (30 + ext * 62);
      const frontFistY = shoulderY - 6 + ext * -8 - (f.move === 'jab' ? 4 : 0);
      limb(shoulderX, shoulderY, shoulderX + dir * (16 + ext * 34), shoulderY + 6 + ext * -4, d.skin, 12);
      limb(shoulderX + dir * (16 + ext * 34), shoulderY + 6 + ext * -4, frontFistX, frontFistY, d.skin, 11);
      const backExt = p.armBack || 0;
      const backFistX = shoulderX + dir * (22 + backExt * 52);
      limb(shoulderX, shoulderY, shoulderX + dir * 8, shoulderY + 22, d.skinShade, 12);
      limb(shoulderX + dir * 8, shoulderY + 22, backFistX, shoulderY + 16 - backExt * 10, d.skinShade, 11);
      // Fists.
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(frontFistX, frontFistY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.skinShade;
      ctx.beginPath();
      ctx.arc(backFistX, shoulderY + 16 - backExt * 10, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Head.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(headX, headY, 16, 0, Math.PI * 2);
    ctx.fill();
    // Hair / headband, distinct per fighter.
    ctx.fillStyle = d.hair;
    if (d.id === 'bara') {
      ctx.beginPath();
      ctx.moveTo(headX - 16, headY - 4);
      ctx.quadraticCurveTo(headX - 18, headY - 26, headX, headY - 22);
      ctx.quadraticCurveTo(headX + 18, headY - 26, headX + 16, headY - 4);
      ctx.quadraticCurveTo(headX + 8, headY - 12, headX, headY - 10);
      ctx.quadraticCurveTo(headX - 8, headY - 12, headX - 16, headY - 4);
      ctx.fill();
      // Topknot flame tuft.
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY - 22);
      ctx.quadraticCurveTo(headX, headY - 34, headX + 6, headY - 22);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(headX, headY - 6, 16, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.sash;
      ctx.fillRect(headX - 16, headY - 12, 32, 5);
      ctx.fillRect(headX + dir * 14, headY - 12, 12, 22);
    }
    // Eye, always toward the foe.
    ctx.fillStyle = '#1c1010';
    ctx.beginPath();
    ctx.arc(headX + dir * 7, headY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // The special's slash: a bright crescent that sweeps ahead of the fist while
    // the move is in its active frames.
    if (f.move === 'special' && f.moveT >= MOVES.special.startup && f.moveT <= MOVES.special.startup + MOVES.special.active) {
      const sx = dir * 92;
      ctx.save();
      ctx.translate(sx, f.y - 128);
      ctx.rotate(dir * 0.5);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 52, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }
    // Special ready: a glow around the fighter.
    if (f.meter >= MAX_METER && f.state !== 'ko' && f.state !== 'down') {
      const glow = ctx.createRadialGradient(0, f.y - 100, 10, 0, f.y - 100, 120);
      glow.addColorStop(0, d.id === 'bara' ? 'rgba(255,122,42,0.20)' : 'rgba(55,200,232,0.20)');
      glow.addColorStop(1, 'rgba(255,122,42,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-120, f.y - 220, 240, 240);
    }
    ctx.restore();
  }

  // ---- HUD -----------------------------------------------------------------
  function bar(x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(10,6,16,0.72)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a1522';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * frac);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) {
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#ffd97a');
    } else {
      grad.addColorStop(0, '#ffd97a');
      grad.addColorStop(1, color);
    }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.strokeStyle = 'rgba(255,217,122,0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }

  function drawHUD(fight) {
    const { p1, p2 } = fight;
    const y = 26;
    // Names and round pips.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 26px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(p1.def.name, 40, y + 22);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.name, W - 40, y + 22);
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < p1.wins ? '#f2b234' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(46 + i * 26, y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p2.wins ? '#f2b234' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(W - 46 - i * 26, y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    bar(40, y + 52, 480, 20, p1.health / MAX_HEALTH, '#e5484d', false);
    bar(W - 520, y + 52, 480, 20, p2.health / MAX_HEALTH, '#2ea8c9', true);
    // Timer.
    ctx.fillStyle = 'rgba(10,6,16,0.72)';
    ctx.beginPath();
    ctx.arc(W / 2, y + 42, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2b234';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(fight.timeLeft), W / 2, y + 54);
    // Meter bars.
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = p1.meter >= MAX_METER ? '#ff7a2a' : '#ffe9a8';
    ctx.fillText(p1.meter >= MAX_METER ? 'JURUS READY — tekan J' : 'JURUS', 40, y + 104);
    ctx.textAlign = 'right';
    ctx.fillStyle = p2.meter >= MAX_METER ? '#37c8e8' : '#ffe9a8';
    ctx.fillText(p2.meter >= MAX_METER ? 'JURUS READY — tekan /' : 'JURUS', W - 40, y + 104);
    bar(40, y + 110, 300, 10, p1.meter / MAX_METER, '#ff7a2a', false);
    bar(W - 340, y + 110, 300, 10, p2.meter / MAX_METER, '#37c8e8', true);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,233,168,0.85)';
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText(`${STAGE_NAME}  •  Round ${fight.round}  •  first to 2`, W / 2, y + 122);
  }

  function drawParticles(fight) {
    for (const p of fight.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 2);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of fight.sparks) {
      const a = Math.max(0, s.life / 0.28);
      ctx.globalAlpha = a;
      ctx.fillStyle = s.kind === 'block' ? '#8fd8cf' : s.kind === 'knockdown' ? '#ff7a2a' : '#ffe9a8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4 + a * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - 10 * a, s.y);
      ctx.lineTo(s.x + 10 * a, s.y);
      ctx.moveTo(s.x, s.y - 10 * a);
      ctx.lineTo(s.x, s.y + 10 * a);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.font = '800 26px Georgia, serif';
    ctx.textAlign = 'center';
    for (const f of fight.floats) {
      ctx.globalAlpha = Math.max(0, f.life / 0.7);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(fight) {
    if (!fight.banner) return;
    const show = fight.phase === 'intro' || fight.phase === 'roundEnd' || fight.phase === 'matchEnd'
      || (fight.phase === 'fight' && fight.phaseT < 40);
    if (!show) return;
    const big = fight.phase === 'matchEnd' || fight.banner === 'K.O.!' || fight.banner === 'TIME UP';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `900 ${big ? 92 : 64}px Georgia, serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = fight.banner === 'K.O.!' ? '#ff5340' : '#ffe9a8';
    ctx.fillText(fight.banner, W / 2, 300);
    ctx.shadowBlur = 0;
    if (fight.bannerSub) {
      ctx.font = '600 24px Georgia, serif';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(fight.bannerSub, W / 2, 344);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function button(x, y, w, h, label, active) {
    ctx.fillStyle = active ? '#f2b234' : 'rgba(16,8,24,0.82)';
    ctx.strokeStyle = '#f2b234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#241426' : '#ffe9a8';
    ctx.font = '700 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 8);
    return { x, y, w, h };
  }

  function drawTitle(fight, mode) {
    drawSky(fight.time);
    drawFloor(fight.time);
    // Idle fighters posed on the plaza.
    const ghost1 = { ...fight.p1, state: 'idle', x: 430, y: GROUND_Y, facing: 1, meter: 0, flash: 0 };
    const ghost2 = { ...fight.p2, state: 'idle', x: 850, y: GROUND_Y, facing: -1, meter: 0, flash: 0 };
    drawFighter(ghost1, fight.time);
    drawFighter(ghost2, fight.time);
    ctx.fillStyle = 'rgba(12,6,20,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 96px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 24;
    ctx.fillText('SENJA DUEL', W / 2, 190);
    ctx.shadowBlur = 0;
    ctx.font = '600 26px Georgia, serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText('Dua pendekar. Satu alun-alun. Matahari terbenam jadi saksi.', W / 2, 232);
    ctx.font = '700 22px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BARA  vs  TIRTA', W / 2, 292);
    const buttons = {
      versus: button(W / 2 - 330, 350, 300, 64, '2 PEMAIN', mode === 'versus'),
      cpu: button(W / 2 + 30, 350, 300, 64, 'LAWAN CPU', mode === 'cpu'),
      help: button(W / 2 - 150, 432, 300, 56, 'CARA MAIN', false),
    };
    ctx.font = '600 18px Georgia, serif';
    ctx.fillStyle = 'rgba(255,233,168,0.9)';
    ctx.fillText('P1: A/D gerak · W lompat · S blok · F jab · G cross · H tendang · J jurus', W / 2, 540);
    ctx.fillText('P2: ←/→ gerak · ↑ lompat · ↓ blok · , jab · . cross · / tendang · Shift jurus', W / 2, 568);
    ctx.fillText('Enter mulai · P jeda · M musik · klik tombol di atas juga bisa', W / 2, 596);
    return buttons;
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(12,6,20,0.88)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText('CARA MAIN', W / 2, 110);
    ctx.font = '600 22px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    const lines = [
      'Menang 2 ronde dulu. Tiap ronde 60 detik; kalau waktu habis, yang darahnya lebih banyak menang.',
      '',
      'P1 — BARA (merah):  A/D gerak, W lompat, S blok, F jab, G cross, H tendang, J jurus.',
      'P2 — TIRTA (teal):  ←/→ gerak, ↑ lompat, ↓ blok, , jab, . cross, / tendang, Shift kanan jurus.',
      '',
      'Tahan S / ↓ sambil menunduk + H / / untuk sapuan bawah — lawan jatuh dan tidak bisa blok.',
      'Jurus (meter penuh, berkilau) meluncur jauh dan memberi 20 damage — simpan untuk penutup ronde.',
      'Blok mengurangi damage jadi 1, tapi meter lawan tetap naik. Lompat + tendang = tendangan udara.',
      '',
      'Enter mulai, P jeda, M musik, klik juga bisa. Selamat bertarung di Alun-Alun Senja.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 170 + i * 36));
    const back = button(W / 2 - 150, 560, 300, 56, 'KEMBALI', false);
    return { back };
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(12,6,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 64px Georgia, serif';
    ctx.fillText('JEDA', W / 2, 330);
    ctx.font = '600 24px Georgia, serif';
    ctx.fillText('Tekan P atau Esc untuk lanjut', W / 2, 380);
  }

  function drawOver(fight) {
    drawSky(fight.time);
    drawFloor(fight.time);
    drawFighter(fight.winner ?? fight.p1, fight.time);
    ctx.fillStyle = 'rgba(12,6,20,0.5)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 84px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 20;
    ctx.fillText(fight.banner || 'SELESAI', W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.font = '600 26px Georgia, serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(fight.bannerSub || '', W / 2, 296);
    ctx.font = '600 22px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Ronde dimenangkan ${fight.p1.def.name} ${fight.p1.wins} — ${fight.p2.wins} ${fight.p2.def.name}`, W / 2, 350);
    const again = button(W / 2 - 320, 420, 300, 60, 'MAIN LAGI', false);
    const menu = button(W / 2 + 20, 420, 300, 60, 'MENU UTAMA', false);
    return { again, menu };
  }

  function draw(fight, screen, mode) {
    ctx.save();
    if (fight.shake > 0) {
      ctx.translate((Math.random() - 0.5) * fight.shake, (Math.random() - 0.5) * fight.shake);
    }
    if (screen === SCREEN_TITLE) return drawTitle(fight, mode);
    if (screen === SCREEN_HELP) return drawHelp();
    if (screen === SCREEN_OVER) return drawOver(fight);
    drawSky(fight.time);
    drawFloor(fight.time);
    drawFighter(fight.p2, fight.time);
    drawFighter(fight.p1, fight.time);
    drawParticles(fight);
    drawHUD(fight);
    drawBanner(fight);
    if (screen === SCREEN_PAUSED) drawPaused();
    ctx.restore();
    return {};
  }

  return { draw, fit };
}
