// Minden toborzó próba menete közös: 20 másodpercig tart, a felénél a lény
// feláll és segít, a végén jön az utolsó roham.
const DURATION = 20;
const STAND_AT = 10;
const FINAL_AT = 15;

// A próbák állapotának közös része.
export function createTrialState(life) {
  return {
    phase: 'alone', // alone -> together -> final -> won vagy lost
    life,
    failed: false, // más okból is véget érhet a próba, nem csak ha elfogy az életerő
    time: 0,
    trust: 0, // 0-100, az idővel telik
    shadows: [],
  };
}

export function isOver(state) {
  return state.phase === 'won' || state.phase === 'lost';
}

export function advanceTime(state, dt) {
  state.time = Math.min(DURATION, state.time + dt);
  state.trust = (state.time / DURATION) * 100;
}

// A két érték között halad, ahogy telik az idő (from az elején, to a végén).
export function ramp(state, from, to) {
  return from + (to - from) * (state.time / DURATION);
}

// Ha új szakasz kezdődik, eseményként jelzi.
export function updatePhase(state, events) {
  const next = nextPhase(state);
  if (next === state.phase) return;
  state.phase = next;
  events.push({ type: next });
}

function nextPhase({ life, failed, time }) {
  if (life === 0 || failed) return 'lost';
  if (time >= DURATION) return 'won';
  if (time >= FINAL_AT) return 'final';
  if (time >= STAND_AT) return 'together';
  return 'alone';
}
