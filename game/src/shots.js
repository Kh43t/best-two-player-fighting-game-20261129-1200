// The screenshot scenes behind ?shot=title|fight|clash|ko. Each one plays the real
// rules forward from a fresh fight for a fixed number of steps, steered by the same
// CPU brain a solo player meets, so the frame is what a real match looks like and
// the same seed always stages the same frame.
import { STEP } from './config.js';
import { cpuInput, stepFight } from './fight.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, cross: false, kick: false, special: false };

function autopilotBoth(fight, frame) {
  return {
    p1: cpuInput(fight, fight.p1, fight.p2, frame),
    p2: cpuInput(fight, fight.p2, fight.p1, frame),
  };
}

function runFrames(fight, count, inputsFn) {
  for (let frame = 0; frame < count; frame += 1) {
    stepFight(fight, inputsFn(fight, frame), STEP);
  }
}

/**
 * Set `fight` to the named scene and return the screen to draw over it.
 * title: the menu, both fighters posed. fight: ten seconds of trading blows.
 * clash: a full-meter special lunging in. ko: the round's end, K.O. on screen.
 */
export function stageShot(name, fight) {
  if (name === 'title') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'ko') {
    // P2 never fights back; P1's brain finishes the round. Every two seconds the
    // pair is pulled back toward the centre if the beating has pushed it to a
    // corner, so the K.O. frame stays centred on the plaza.
    runFrames(fight, 600, (f, frame) => ({ p1: cpuInput(f, f.p1, f.p2, frame), p2: IDLE }));
    let guard = 0;
    while (fight.phase !== 'roundEnd' && guard < 900) {
      if (guard % 120 === 0 && fight.p2.x > 950) {
        fight.p1.x -= 260;
        fight.p2.x -= 260;
      }
      stepFight(fight, { p1: cpuInput(fight, fight.p1, fight.p2, guard), p2: IDLE }, STEP);
      guard += 1;
    }
    runFrames(fight, 8, () => ({ p1: IDLE, p2: IDLE }));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'clash') {
    runFrames(fight, 300, autopilotBoth);
    // Make sure Tirta is on his feet before the special: a sweep may have put
    // him down, and a prone target makes a dull frame.
    let guard = 0;
    while ((fight.p2.state === 'down' || fight.p2.state === 'ko') && guard < 120) {
      stepFight(fight, autopilotBoth(fight, guard), STEP);
      guard += 1;
    }
    // Centre the pair, charge the meter, then fire the special into a hit.
    fight.p1.x = 560;
    fight.p2.x = 720;
    fight.p1.y = 606;
    fight.p2.y = 606;
    fight.p1.meter = 100;
    fight.p2.meter = 40;
    // 15 steps: the special's startup (14) has just finished, the slash arc is
    // drawn, and the hit has not landed yet — Tirta still stands in guard.
    runFrames(fight, 15, (f, frame) => ({
      p1: frame === 0 ? { ...IDLE, special: true } : IDLE,
      p2: IDLE,
    }));
    return { screen: SCREEN_PLAY };
  }
  // fight: a busy mid-match frame, health already dented, sparks in the air.
  // Play forward, then keep stepping until the fighters are close and a blow is
  // landing (or a spark is flying) — a real moment of the match, not a pose.
  runFrames(fight, 420, autopilotBoth);
  let guard = 0;
  while (guard < 1200) {
    const gap = Math.abs(fight.p1.x - fight.p2.x);
    const midSwing = [fight.p1, fight.p2].some((f) => f.state === 'attack' && f.moveT > 8);
    if (gap < 150 && (midSwing || fight.sparks.length > 0)) break;
    stepFight(fight, autopilotBoth(fight, guard), STEP);
    guard += 1;
    if (fight.phase !== 'fight') break;
  }
  return { screen: SCREEN_PLAY };
}

export { SCREEN_OVER };
