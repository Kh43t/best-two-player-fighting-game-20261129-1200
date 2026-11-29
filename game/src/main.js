// Boot and the one loop: input is read every frame, the fight advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between title, help, play, paused and match-over.
//
// ?seed=N fixes the ember and CPU patterns. ?shot=title|fight|clash|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH_END, EVENT_SPECIAL, cpuInput, createFight, stepFight } from './fight.js';
import { createRenderer, SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

function makeFight(mode) {
  return createFight(createRandom(seed), mode);
}

function runShot(name) {
  const fight = makeFight('versus');
  const scene = stageShot(name, fight);
  let painted = 0;
  function paint() {
    renderer.draw(fight, scene.screen, 'versus');
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let mode = 'versus';
  let fight = makeFight(mode);
  let accumulator = 0;
  let last = performance.now();
  let frameNo = 0;
  let buttons = {};

  function announce(message) {
    status.textContent = message;
  }

  function hitArea(point, rect) {
    return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function startMatch(nextMode) {
    mode = nextMode;
    fight = makeFight(mode);
    frameNo = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.round();
    announce(`Round 1. ${mode === 'cpu' ? 'You are Bara, against the CPU as Tirta.' : 'Two players. Bara versus Tirta.'}`);
  }

  function backToTitle() {
    fight = makeFight(mode);
    screen = SCREEN_TITLE;
    announce('Senja Duel. Choose a mode to start.');
  }

  function handleClick(point) {
    if (!point) return;
    if (screen === SCREEN_TITLE) {
      if (hitArea(point, buttons.versus)) { audio.select(); startMatch('versus'); }
      else if (hitArea(point, buttons.cpu)) { audio.select(); startMatch('cpu'); }
      else if (hitArea(point, buttons.help)) { audio.select(); screen = SCREEN_HELP; }
    } else if (screen === SCREEN_HELP) {
      if (hitArea(point, buttons.back)) { audio.select(); screen = SCREEN_TITLE; }
    } else if (screen === SCREEN_OVER) {
      if (hitArea(point, buttons.again)) { audio.select(); startMatch(mode); }
      else if (hitArea(point, buttons.menu)) { audio.select(); backToTitle(); }
    }
  }

  function handleActions(frame) {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMusic(!audio.isMusicOn());
      announce(audio.isMusicOn() ? 'Music on.' : 'Music off.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) { audio.select(); startMatch(mode); }
      else if (screen === SCREEN_OVER) { audio.select(); startMatch(mode); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (frame.click) handleClick(frame.click);
  }

  function playEvents(events) {
    if (events & EVENT_SPECIAL) audio.whoosh();
    if (events & EVENT_HIT) audio.hit(1);
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_KO) audio.gong();
    if (events & EVENT_MATCH_END) {
      screen = SCREEN_OVER;
      announce(`${fight.banner} ${fight.bannerSub}`);
    } else if (events & EVENT_KO) {
      announce(`${fight.banner} ${fight.bannerSub}`);
    }
  }

  function step() {
    const frame = input.poll();
    frameNo += 1;
    handleActions(frame);
    if (screen !== SCREEN_PLAY) return;
    const inputs = {
      p1: frame.p1,
      p2: mode === 'cpu' ? cpuInput(fight, fight.p2, fight.p1, frameNo) : frame.p2,
    };
    if (fight.phase === 'intro' && fight.phaseT === 1) audio.round();
    const events = stepFight(fight, inputs, STEP);
    playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
    } else {
      // Title, help, paused and match-over: no fight steps, but keys and clicks
      // still answer every frame (resume from pause, menu buttons, rematch).
      accumulator = 0;
      const menuFrame = input.poll();
      handleActions(menuFrame);
      if (screen === SCREEN_TITLE) fight.time += STEP;
    }
    buttons = renderer.draw(fight, screen, mode) ?? {};
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Senja Duel. Two-player fighting game. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Kept for the dossier's outline: the best result this browser remembers.
export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
