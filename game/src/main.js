// Boot and the one loop: input is read every frame and each queued key is one turn, so
// the game advances one keyboard turn at a time. The game moves between three screens:
// title, play and run over. ?seed=N fixes the mountain. ?shot=start|encounter|return|end
// (with &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      const s = world.state;
      window.__shotReady = true;
      announce(`Shot ${name}. Seed ${s.seed}. Turn ${s.turn}.`);
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. Seed ${world.state.seed}. Quest: ${world.state.quest.verb}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(`${world.state.over.outcome}. Turns ${world.state.turn}. Foes beaten ${world.state.kills}. Regions seen ${world.state.regionsVisited.length} of 9.`);
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      renderer.draw(world.state, screen);
      return;
    }
    if (screen !== SCREEN_PLAY) {
      renderer.draw(world.state, screen);
      return;
    }
    const choice = input.takeChoice();
    if (choice > 0 && world.state.encounter) {
      world.chooseEncounter(choice);
    } else {
      const move = input.takeMove();
      if (move) world.move(move[0], move[1]);
      else if (input.takeWait()) world.wait();
      else if (input.takeRest()) world.rest();
    }
    if (world.state.over) endGame();
    renderer.draw(world.state, screen);
  }

  announce('When the Mountain Calls. Press Space or click to climb.');
  canvas.addEventListener('pointerdown', () => {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
