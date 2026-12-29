import { AppState, type ViewInstance } from 'react-native';

/**
 * Keeps the feature icons alive: one after another, the icons on the screen play their little story. Only one moves
 * at a time, none starts while a finger is on the screen or the page is scrolling, and each rests after its turn
 * (a touch plays it again), so a page that is left alone draws nothing.
 */
type Player = { view: () => ViewInstance | null; play: () => void; left?: number };

/** Longer than one story, so two icons never move together. */
const EVERY_MS = 3600;
const TURNS = 1;
/** How many icons are looked at to find one on the screen. */
const TRIES = 12;
/** Let the page finish sliding in first. */
const FIRST_MS = 900;

const players: Player[] = [];
const clock = { id: null as ReturnType<typeof setTimeout> | null, at: 0, awake: true, height: 0, quietUntil: 0 };

/** The person is touching or scrolling: no icon starts for a moment. */
export function restIcons(ms = 900) {
  clock.quietUntil = Math.max(clock.quietUntil, Date.now() + ms);
}

function schedule(ms: number) {
  if (clock.id || !clock.awake || !players.some((p) => p.left)) return;
  clock.id = setTimeout(() => {
    clock.id = null;
    const wait = clock.quietUntil - Date.now();
    if (wait > 0) return schedule(wait + 60);
    next(Math.min(TRIES, players.length));
    schedule(EVERY_MS);
  }, ms);
}

/** The next icon that is really on the screen takes its turn. */
function next(tries: number) {
  if (tries <= 0 || !players.length) return;
  clock.at = (clock.at + 1) % players.length;
  const player = players[clock.at];
  const view = player.left ? player.view() : null;
  if (!view) return next(tries - 1);
  view.measureInWindow((_x, y, _w, h) => {
    if (h > 0 && y > 0 && y + h < clock.height) {
      player.left = (player.left ?? 1) - 1;
      player.play();
    } else next(tries - 1);
  });
}

AppState.addEventListener('change', (state) => {
  clock.awake = state === 'active';
  if (clock.awake) schedule(FIRST_MS);
  else if (clock.id) {
    clearTimeout(clock.id);
    clock.id = null;
  }
});

/** Joins the round; call the result to leave it. */
export function takeTurns(player: Player, windowHeight: number) {
  clock.height = windowHeight;
  player.left = TURNS;
  players.push(player);
  schedule(FIRST_MS);
  return () => {
    const i = players.indexOf(player);
    if (i >= 0) players.splice(i, 1);
  };
}
