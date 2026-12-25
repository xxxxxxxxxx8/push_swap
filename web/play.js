const find = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const pen = canvas.getContext('2d');
const program = WebAssembly.compileStreaming(fetch('push_swap.wasm'));
const BOTH = { ss: ['sa', 'sb'], rr: ['ra', 'rb'], rrr: ['rra', 'rrb'] };
const SECONDS = 14;

let start = [];
let moves = [];
let piles = { a: [], b: [] };
let at = 0;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

class Exit extends Error {}

// Runs the C program once, the way a terminal would, and returns what it printed.
async function pushSwap(args) {
  const words = ['push_swap', ...args].map(word => new TextEncoder().encode(`${word}\0`));
  const printed = { 1: '', 2: '' };
  let memory;
  const view = () => new DataView(memory.buffer);
  const system = {
    args_sizes_get(count, size) {
      view().setUint32(count, words.length, true);
      view().setUint32(size, words.reduce((sum, word) => sum + word.length, 0), true);
      return 0;
    },
    args_get(pointers, place) {
      words.forEach((word, i) => {
        view().setUint32(pointers + 4 * i, place, true);
        new Uint8Array(memory.buffer, place).set(word);
        place += word.length;
      });
      return 0;
    },
    fd_write(file, parts, count, written) {
      let total = 0;
      for (let i = 0; i < count; i++) {
        const from = view().getUint32(parts + 8 * i, true);
        const size = view().getUint32(parts + 8 * i + 4, true);
        printed[file] += new TextDecoder().decode(new Uint8Array(memory.buffer, from, size));
        total += size;
      }
      view().setUint32(written, total, true);
      return 0;
    },
    proc_exit() { throw new Exit(); },
  };
  const ready = await program;
  const wanted = WebAssembly.Module.imports(ready).map(({ name }) => [name, system[name] ?? (() => 0)]);
  const { exports } = await WebAssembly.instantiate(ready, { wasi_snapshot_preview1: Object.fromEntries(wanted) });
  memory = exports.memory;
  try {
    exports._start();
  } catch (error) {
    if (!(error instanceof Exit)) throw error;
  }
  return { moves: printed[1].split('\n').filter(Boolean), error: printed[2].trim() };
}

function step(move) {
  if (BOTH[move]) return BOTH[move].forEach(step);
  const [here, there] = move.endsWith('a') ? [piles.a, piles.b] : [piles.b, piles.a];
  if (move[0] === 'p') here.unshift(there.shift());
  else if (here.length < 2) return;
  else if (move[0] === 's') here.unshift(here.splice(1, 1)[0]);
  else if (move.length === 2) here.push(here.shift());
  else here.unshift(here.pop());
}

function goTo(target) {
  if (target < at) {
    piles = { a: [...start], b: [] };
    at = 0;
  }
  while (at < target) step(moves[at++]);
  find('at').value = at;
  find('now').innerHTML = at
    ? `<b>${moves[at - 1]}</b> move ${at} of ${moves.length}`
    : moves.length ? `${moves.length} ${moves.length === 1 ? 'move' : 'moves'} to go` : 'Already sorted, no move needed';
  find('play').textContent = at && at === moves.length ? 'Again' : playing && moves.length ? 'Pause' : 'Play';
  find('play').disabled = find('at').disabled = !moves.length;
  draw();
}

function draw() {
  const { width, height } = canvas;
  const count = start.length;
  const letter = Math.max(18, height * .045);
  const floor = height - letter * 1.5;
  const row = Math.min(floor * .98 / count, height * .09);
  const thick = Math.max(1, row * (count > 160 ? 1 : .78));
  const most = width * .46;
  pen.clearRect(0, 0, width, height);
  pen.lineCap = thick > 5 ? 'round' : 'butt';
  pen.lineWidth = thick;
  for (const [name, middle] of [['a', width * .25], ['b', width * .75]]) {
    const pile = piles[name];
    pile.forEach((rank, i) => {
      const share = count > 1 ? rank / (count - 1) : 1;
      const half = most * (.06 + .94 * share) / 2 - (thick > 5 ? thick / 2 : 0);
      const y = floor - (pile.length - i - .5) * row;
      pen.strokeStyle = `oklch(${.66 + .12 * share} .17 ${310 - 265 * share})`;
      pen.beginPath();
      pen.moveTo(middle - Math.max(half, .1), y);
      pen.lineTo(middle + Math.max(half, .1), y);
      pen.stroke();
    });
    pen.fillStyle = '#8d86a0';
    pen.fillRect(middle - most / 2, floor + letter * .2, most, Math.max(1, letter * .08));
    pen.font = `600 ${letter}px ${getComputedStyle(canvas).fontFamily}`;
    pen.textAlign = 'center';
    pen.fillText(name, middle, height - letter * .25);
  }
}

// The program only says Error. This tells which of its rules the list breaks.
function explain(list) {
  const words = list.trim().split(/\s+/);
  const short = word => word.length > 24 ? `${word.slice(0, 23)}…` : word;
  const odd = words.find(word => !/^[+-]?\d+$/.test(word));
  if (odd) return `“${short(odd)}” is not a whole number. Put only spaces between the numbers.`;
  const far = words.find(word => Number(word) > 2147483647 || Number(word) < -2147483648);
  if (far) return `${short(far)} is out of range. The program takes -2147483648 to 2147483647.`;
  const twice = words.find((word, i) => words.findIndex(other => Number(other) === Number(word)) < i);
  return `${short(twice)} is there twice. The program takes every number only once.`;
}

// The line next to the player changes with every move, so errors have a line of their own.
function complain(text) {
  find('wrong').textContent = text;
  find('list').setAttribute('aria-invalid', text !== '');
}

async function sort(args) {
  const { moves: found, error } = await pushSwap(args);
  if (error) return complain(explain(args.join(' ')));
  complain('');
  const values = args.join(' ').trim().split(/\s+/).map(Number);
  const order = [...values].sort((x, y) => x - y);
  start = values.map(value => order.indexOf(value));
  moves = found;
  at = Infinity;
  find('at').max = moves.length;
  goTo(0);
}

function randomNumbers(count) {
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }
  return numbers;
}

let last = 0;
let owed = 0;
function tick(now) {
  const passed = Math.min(.1, (now - last) / 1000);
  last = now;
  if (playing && at < moves.length) {
    owed += passed * Math.max(2, moves.length / SECONDS);
    goTo(Math.min(moves.length, at + Math.floor(owed)));
    owed %= 1;
  }
  requestAnimationFrame(tick);
}

find('play').addEventListener('click', () => {
  playing = at === moves.length || !playing;
  goTo(at === moves.length ? 0 : at);
});
find('at').addEventListener('input', event => {
  playing = false;
  goTo(event.target.valueAsNumber);
});
find('count').addEventListener('input', event => {
  document.querySelector('#random output').textContent = event.target.value;
});
find('count').addEventListener('change', () => sort(randomNumbers(find('count').valueAsNumber)));
find('random').addEventListener('submit', event => {
  event.preventDefault();
  sort(randomNumbers(find('count').valueAsNumber));
});
find('own').addEventListener('submit', event => {
  event.preventDefault();
  if (find('list').value.trim()) sort([find('list').value]);
  else complain('Type a few whole numbers first, with spaces between them.');
});
find('player').addEventListener('submit', event => event.preventDefault());

new ResizeObserver(([entry]) => {
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(entry.contentRect.width * scale);
  canvas.height = Math.round(entry.contentRect.height * scale);
  draw();
}).observe(canvas);

await sort(randomNumbers(100));
requestAnimationFrame(tick);
