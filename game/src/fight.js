// The fight itself: two fighters, their states, the hit rules and the rounds.
// One fixed step (1/60 s) advances everything; the renderer only paints what this
// module reports, and main.js only feeds it inputs and plays its events.
//
// Events (a bit mask, one step's worth): EVENT_HIT, EVENT_BLOCK, EVENT_KO,
// EVENT_ROUND_END, EVENT_MATCH_END, EVENT_SPECIAL.
import { FIGHTERS, GRAVITY, GROUND_Y, JUMP_VELOCITY, MAX_HEALTH, MAX_METER, MOVES, ROUND_TIME, STAGE_LEFT, STAGE_RIGHT, STEP } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND_END = 8;
export const EVENT_MATCH_END = 16;
export const EVENT_SPECIAL = 32;
export const EVENT_WHIFF = 64;

const HITSTOP_FRAMES = { jab: 3, cross: 4, kick: 5, sweep: 6, jumpkick: 5, special: 9 };
const CHIP = 1; // damage a blocked hit still deals

function makeFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    health: MAX_HEALTH, meter: 0, wins: 0,
    state: 'idle', // idle | walk | jump | crouch | attack | block | hit | down | ko | win
    stateT: 0, move: null, moveT: 0, hasHit: false,
    blocking: false, crouching: false, onGround: true,
    flash: 0, walkPhase: 0,
  };
}

export function createFight(random, mode = 'versus') {
  const state = {
    random, mode,
    p1: makeFighter(FIGHTERS.bara, 420, 1),
    p2: makeFighter(FIGHTERS.tirta, 860, -1),
    round: 1, phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0, timeLeft: ROUND_TIME, timerAcc: 0,
    hitstop: 0, shake: 0, slowmo: 0,
    particles: [], sparks: [], floats: [],
    banner: '', bannerSub: '',
    winner: null, loser: null, koByTime: false,
    time: 0, seed: 0,
  };
  resetRound(state);
  return state;
}

function resetRound(state) {
  const { p1, p2 } = state;
  for (const [f, x, facing] of [[p1, 420, 1], [p2, 860, -1]]) {
    f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0; f.facing = facing;
    f.health = MAX_HEALTH; f.meter = f.meter >= MAX_METER ? MAX_METER : f.meter;
    f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0; f.hasHit = false;
    f.blocking = false; f.crouching = false; f.onGround = true; f.flash = 0;
  }
  state.phase = 'intro';
  state.phaseT = 0;
  state.timeLeft = ROUND_TIME;
  state.timerAcc = 0;
  state.hitstop = 0; state.shake = 0; state.slowmo = 0;
  state.particles = []; state.sparks = []; state.floats = [];
  state.banner = `ROUND ${state.round}`;
  state.bannerSub = 'Bara vs Tirta — first to 2 rounds';
  state.winner = null; state.loser = null; state.koByTime = false;
}

function startAttack(f, name) {
  const move = MOVES[name];
  if (name === 'special' && f.meter < MAX_METER) return false;
  if (name === 'special') f.meter = 0;
  f.state = 'attack';
  f.move = name;
  f.moveT = 0;
  f.hasHit = false;
  f.vx = move.lunge * f.facing * (name === 'special' ? 2.2 : 1);
  if (name === 'jumpkick') f.vx = 140 * f.facing;
  return true;
}

function hurtDefender(att, def, move, events) {
  const blocked = def.blocking && def.onGround && def.state !== 'hit' && def.state !== 'down' && def.state !== 'ko'
    && Math.sign(def.facing) === -Math.sign(att.facing);
  const dmg = Math.max(1, Math.round(move.damage * att.def.damageScale));
  if (blocked) {
    def.health = Math.max(1, def.health - CHIP);
    def.state = 'hit';
    def.stateT = 0;
    def.move = null;
    def.blocking = true;
    def.meter = Math.min(MAX_METER, def.meter + 6);
    att.meter = Math.min(MAX_METER, att.meter + 4);
    spawnSparks(def, att, 'block');
    return EVENT_BLOCK;
  }
  def.health = Math.max(0, def.health - dmg);
  def.state = move.knockdown ? 'down' : 'hit';
  def.stateT = 0;
  def.move = null;
  def.flash = 6;
  def.vx = 190 * att.facing;
  def.meter = Math.min(MAX_METER, def.meter + 6);
  att.meter = Math.min(MAX_METER, att.meter + move.meter);
  spawnSparks(def, att, move.knockdown ? 'knockdown' : 'hit');
  addFloat(def, `-${dmg}`);
  if (def.health <= 0) return EVENT_HIT | EVENT_KO;
  return EVENT_HIT;
}

function spawnSparks(def, att, kind) {
  const fx = def.x - att.facing * 34;
  const fy = def.y - 118;
  const count = kind === 'knockdown' ? 16 : kind === 'block' ? 8 : 12;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + def.x * 0.001;
    const speed = 120 + ((i * 53) % 220);
    def._sparks = def._sparks ?? [];
    def._sparks.push({ x: fx, y: fy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, life: 0.28, kind });
  }
  // The fight stores sparks on the fighters' owner via a shared list (see step()).
  def._pendingSparks = def._sparks;
  def._sparks = [];
}

function addFloat(def, text) {
  def._float = { x: def.x, y: def.y - 190, text, life: 0.7 };
}

function overlap(att, def, move) {
  const reach = move.range + (att.state === 'attack' && att.move === 'jumpkick' ? 10 : 0);
  const gap = Math.abs(att.x - def.x);
  if (gap > reach + 30) return false;
  const attTop = att.y - (att.crouching ? 110 : 165);
  const defTop = def.y - (def.state === 'down' ? 40 : 165);
  const attBottom = att.y;
  const defBottom = def.y;
  return attTop < defBottom && attBottom > defTop;
}

function stepFighter(f, foe, input, dt) {
  f.stateT += 1;
  f.flash = Math.max(0, f.flash - 1);
  const dir = Math.sign(foe.x - f.x) || 1;
  f.facing = dir;

  if (f.state === 'down' || f.state === 'ko' || f.state === 'win') {
    if (f.state === 'down' && f.stateT > 46) {
      f.state = 'idle'; f.stateT = 0;
    }
    f.vx *= 0.86;
    f.x += f.vx * dt;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    return;
  }
  if (f.state === 'hit') {
    const stun = f._stun ?? 14;
    f.x += f.vx * dt;
    f.vx *= 0.88;
    if (f.stateT >= stun) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    return;
  }
  if (f.state === 'attack') {
    const move = MOVES[f.move];
    f.moveT += 1;
    const total = move.startup + move.active + move.recovery;
    if (f.moveT >= total) {
      f.state = f.onGround ? 'idle' : 'jump';
      f.stateT = 0; f.move = null; f.vx = 0;
    } else if (f.moveT > move.startup && f.moveT <= move.startup + move.active && !f.hasHit) {
      f.hasHit = true; // resolved by step() once per swing
      f._swung = true;
    }
    f.x += f.vx * dt;
    f.vx *= 0.9;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    // An air attack still falls: gravity and the landing run here too.
    if (!f.onGround) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y; f.vy = 0; f.onGround = true;
        if (f.move === 'jumpkick') { f.state = 'idle'; f.stateT = 0; f.move = null; }
      }
    }
    return;
  }

  // Grounded control.
  f.crouching = input.block && f.onGround;
  f.blocking = input.block && f.onGround;
  if (!f.onGround) {
    f.state = 'jump';
    if (input.kick && f.move === null) startAttack(f, 'jumpkick');
  } else if (input.jump) {
    f.vy = JUMP_VELOCITY;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
  } else if (input.jab) startAttack(f, 'jab');
  else if (input.cross) startAttack(f, 'cross');
  else if (input.kick) startAttack(f, f.crouching ? 'sweep' : 'kick');
  else if (input.special) {
    if (!startAttack(f, 'special')) {
      // No meter: a hopeful jab instead of nothing.
      startAttack(f, 'jab');
    }
  } else if (input.block) {
    f.state = 'block';
  } else if (input.left || input.right) {
    const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    f.vx = want * f.def.walk;
    f.x += f.vx * dt;
    f.state = 'walk';
    f.walkPhase += dt * 11;
  } else {
    f.state = f.crouching ? 'crouch' : 'idle';
    f.vx = 0;
  }
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));

  // Vertical motion.
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y; f.vy = 0; f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
      if (f.move === 'jumpkick') { f.state = 'idle'; f.stateT = 0; f.move = null; }
    }
  }
  // Keep the fighters from standing inside each other.
  const gap = f.x - foe.x;
  const minGap = 58;
  if (Math.abs(gap) < minGap && f.onGround && foe.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    f.x += Math.sign(gap || 1) * push;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  }
}

function resolveHits(state) {
  let events = 0;
  for (const [att, def] of [[state.p1, state.p2], [state.p2, state.p1]]) {
    if (att.state !== 'attack' || !att._swung || att.hasHitResolved) continue;
    att.hasHitResolved = true;
    const move = MOVES[att.move];
    if (overlap(att, def, move)) {
      const result = hurtDefender(att, def, move, events);
      events |= result;
      state.hitstop = Math.max(state.hitstop, HITSTOP_FRAMES[att.move] ?? 4);
      state.shake = Math.max(state.shake, att.move === 'special' ? 12 : 6);
      if (att.move === 'special') events |= EVENT_SPECIAL;
      def._stun = move.hitstun;
      if (result & EVENT_KO) {
        state.slowmo = 50;
      }
    } else {
      events |= EVENT_WHIFF;
    }
  }
  // Move pending sparks/floats onto the shared lists.
  for (const f of [state.p1, state.p2]) {
    if (f._pendingSparks) {
      state.sparks.push(...f._pendingSparks);
      f._pendingSparks = null;
    }
    if (f._float) {
      state.floats.push(f._float);
      f._float = null;
    }
    f._swung = false;
    f.hasHitResolved = false;
  }
  return events;
}

function stepParticles(state, dt) {
  for (const s of state.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
    s.life -= dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);
  for (const f of state.floats) {
    f.y -= 46 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  // Drifting embers from the torches, seeded so a staged shot repeats them.
  if (state.particles.length < 26 && state.random.next() < 0.35) {
    const torch = state.random.pick([180, 1100]);
    state.particles.push({ x: torch + state.random.range(-8, 8), y: 470, vy: -state.random.range(24, 60), vx: state.random.range(-12, 12), life: state.random.range(1.2, 2.4), size: state.random.range(2, 4.5) });
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function endRound(state, winner, loser, byTime) {
  state.phase = 'roundEnd';
  state.phaseT = 0;
  state.winner = winner;
  state.loser = loser;
  state.koByTime = byTime;
  winner.wins += 1;
  winner.state = 'win';
  winner.stateT = 0;
  winner.move = null;
  loser.state = loser.health <= 0 ? 'ko' : 'idle';
  loser.stateT = 0;
  loser.move = null;
  state.banner = byTime ? 'TIME UP' : 'K.O.!';
  state.bannerSub = byTime ? 'The judges call it on health' : `${winner.def.name} takes the round`;
  return EVENT_ROUND_END | (byTime ? 0 : EVENT_KO);
}

export function stepFight(state, inputs, dt = STEP) {
  let events = 0;
  state.time += dt;
  if (state.hitstop > 0) {
    state.hitstop -= 1;
    stepParticles(state, dt);
    return events;
  }
  const scale = state.slowmo > 0 ? 0.35 : 1;
  if (state.slowmo > 0) state.slowmo -= 1;
  const sdt = dt * scale;

  if (state.phase === 'intro') {
    state.phaseT += 1;
    if (state.phaseT === 1) state.banner = `ROUND ${state.round}`;
    if (state.phaseT > 70) {
      state.phase = 'fight';
      state.phaseT = 0;
      state.banner = 'FIGHT!';
      state.bannerSub = '';
    }
    stepParticles(state, sdt);
    return events;
  }
  if (state.phase === 'roundEnd') {
    state.phaseT += 1;
    stepParticles(state, sdt);
    if (state.phaseT > 150) {
      if (state.winner.wins >= 2) {
        state.phase = 'matchEnd';
        state.phaseT = 0;
        state.banner = `${state.winner.def.name} WINS!`;
        state.bannerSub = `${state.winner.def.epithet} — champion of ${'Alun-Alun Senja'}`;
        events |= EVENT_MATCH_END;
      } else {
        state.round += 1;
        resetRound(state);
      }
    }
    return events;
  }
  if (state.phase === 'matchEnd') {
    state.phaseT += 1;
    stepParticles(state, sdt);
    return events;
  }

  // Fight phase.
  state.phaseT += 1;
  state.timerAcc += sdt;
  if (state.timerAcc >= 1) {
    state.timerAcc -= 1;
    state.timeLeft = Math.max(0, state.timeLeft - 1);
  }
  stepFighter(state.p1, state.p2, inputs.p1, sdt);
  stepFighter(state.p2, state.p1, inputs.p2, sdt);
  events |= resolveHits(state);
  state.shake = Math.max(0, state.shake - 0.6);

  if (state.p1.health <= 0 || state.p2.health <= 0) {
    const winner = state.p1.health > 0 ? state.p1 : state.p2;
    const loser = winner === state.p1 ? state.p2 : state.p1;
    events |= endRound(state, winner, loser, false);
  } else if (state.timeLeft <= 0) {
    const winner = state.p1.health === state.p2.health ? null : state.p1.health > state.p2.health ? state.p1 : state.p2;
    if (winner === null) {
      // A drawn round: replay it.
      state.round += 1;
      resetRound(state);
      state.banner = 'DRAW';
      state.bannerSub = 'The round is fought again';
    } else {
      const loser = winner === state.p1 ? state.p2 : state.p1;
      events |= endRound(state, winner, loser, true);
    }
  }
  stepParticles(state, sdt);
  return events;
}

/** A simple CPU brain: approach, strike in range, block sometimes, jump rarely. */
export function cpuInput(state, me, foe, frame) {
  const input = { left: false, right: false, jump: false, block: false, jab: false, cross: false, kick: false, special: false };
  if (state.phase !== 'fight' || me.state === 'hit' || me.state === 'down' || me.state === 'ko' || me.state === 'attack') return input;
  const gap = Math.abs(me.x - foe.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const r = state.random;
  if (foe.state === 'attack' && gap < 150 && r.next() < 0.4) {
    input.block = true;
    return input;
  }
  if (gap > 110) {
    input[toward] = true;
    if (r.next() < 0.02) input.jump = true;
    return input;
  }
  // Attacks are throttled: a fighter commits to one strike about every half
  // second, so a round lasts 20–40 s of real fighting instead of a 7 s blur.
  if (me._cpuPhase === undefined) me._cpuPhase = Math.floor(r.next() * 28);
  if ((frame + me._cpuPhase) % 28 !== 0) {
    if (r.next() < 0.25) input.block = true;
    else if (r.next() < 0.3) input[toward === 'right' ? 'left' : 'right'] = true;
    return input;
  }
  const pick = r.next();
  if (me.meter >= MAX_METER && pick < 0.14) input.special = true;
  else if (pick < 0.3) input.jab = true;
  else if (pick < 0.52) input.cross = true;
  else if (pick < 0.72) input.kick = true;
  else if (pick < 0.8) { input.block = true; }
  else if (pick < 0.86) input.jump = true;
  else input[toward] = true;
  return input;
}
