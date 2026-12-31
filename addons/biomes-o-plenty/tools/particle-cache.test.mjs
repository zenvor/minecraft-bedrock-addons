import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(
  new URL('../source/behavior-pack/scripts/bop/ks/main.js', import.meta.url),
  'utf8',
);
function fixture() {
  const timers = [];
  const system = {
    currentTick: 1,
    runInterval(fn, period) {
      timers.push({ fn, period });
    },
    runJob() {
      throw Error('unexpected particle');
    },
  };
  const context = vm.createContext({
    TextDecoder,
    Uint8Array,
    Esobby: system,
    uj12XvZ: 20,
    YkR_4XA: () => true,
  });
  const start = source.indexOf('kUQNgv=class');
  const end = source.indexOf(');function*H2GSn0', start);
  assert.ok(start > 0 && end > start);
  vm.runInContext(
    source.slice(0, source.indexOf('import{')) +
      ';function rUcsaG2(){};' +
      source.slice(start, end) +
      ';',
    context,
    { timeout: 2000 },
  );
  return {
    cache: context.bVxEen,
    component: context.C5DSP8e,
    advance(tick) {
      system.currentTick = tick;
      for (const { fn, period } of timers) if (tick % period === 0) fn();
    },
  };
}

test('particle random ticks without breaks retain at most 256 locations', (t) => {
  const { cache, component, advance } = fixture();
  const block = {
    get location() {
      return { x: this.x, y: 64, z: 2 };
    },
    below: () => ({ isAir: true }),
  };
  for (let i = 1; i <= 250000; i++) {
    block.x = i;
    advance(i);
    component.onRandomTick({ block }, { params: { chance: 0 } });
  }
  const retained = cache.keys?.length ?? cache.map.size;
  t.diagnostic(JSON.stringify({ ticks: 250000, entries: cache.size(), retained }));
  assert.equal(cache.size(), 256);
  assert.ok(retained <= 256);
  assert.equal(cache.map.values().next().value, 250000 - 255);
});
test('updates preserve FIFO order and delayed cleanup cannot erase a reinsertion', () => {
  const { cache, advance } = fixture();
  const keys = Array.from({ length: 257 }, (_, x) => ({ x, y: 64, z: 2 }));
  keys.slice(0, 256).forEach((k, i) => cache.set(k, i));
  cache.set(keys[0], 999);
  cache.set(keys[256], 256);
  assert.equal(cache.has(keys[0]), false);
  assert.equal(cache.delete(keys[1]), true);
  assert.equal(cache.delete(keys[1]), false);
  cache.set(keys[1], 777);
  advance(60);
  assert.equal(cache.get(keys[1]), 777);
  assert.equal(cache.size(), 256);
});
