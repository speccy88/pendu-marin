const assert = require('node:assert/strict');
global.window = {};
require('./dist/lexique.js');
require('./dist/extra.js');
require('./dist/ocean.js');
require('./dist/cinq.js');
require('./dist/vivants.js');
require('./dist/engine.js');
const { Dive, words, mark, normalize } = window.Marine;
assert.equal(new Set(words.map((row) => normalize(row[0]))).size, words.length);
assert.equal(words.length, 568);
assert.equal(words.filter((r) => r[0].length === 5).length, 160);
assert.deepEqual(mark('CANNE', 'ANCRE'), [1, 1, 1, 0, 2]);
assert.deepEqual(mark('MARÉE', 'ELLES'), [1, 0, 0, 2, 0]);
assert.deepEqual(mark('PLAGE', 'GALET'), [1, 1, 1, 1, 0]);
assert.deepEqual(mark('BULLE', 'LLLLU'), [0, 0, 2, 2, 1]);
assert.deepEqual(mark('ÉCUME', 'ECUME'), [2, 2, 2, 2, 2]);
assert.equal(normalize('pêche, àçîôû'), 'PECHE, ACIOU');
const game = new Dive();
game.guess(game.answer[0]);
assert.equal(game.air, 6);
game.guess('Z');
game.guess('Z');
assert.equal(game.air, 5);
game.switchTo('mystere');
game.guess('M');
assert.equal(game.submit(), 'short');
const attempt = game.answer === 'MAREE' ? 'VOILÉ' : 'MARÉE';
game.remove();
for (const c of attempt) game.guess(c);
assert.equal(game.submit(), 'miss');
for (const c of normalize(attempt)) game.guess(c);
assert.equal(game.submit(), 'repeat');
assert.equal(game.air, 5);
game.switchTo('pendu');
assert.equal(game.air, 5);
let replay = new Dive(JSON.parse(JSON.stringify(game.data)));
replay.switchTo('mystere');
assert.equal(replay.round.input, normalize(attempt));
for (const mode of [1, 2, 3, 0]) {
  const trial = new Dive();
  trial.switchTo(mode ? 'pendu' : 'mystere', mode || 1);
  const expected = words.filter((row) => (mode ? row[3] === mode : row[0].length === 5)).length;
  const seen = new Set();
  for (let i = 0; i < expected; i++) {
    const answer = trial.round.word;
    assert.match(trial.answer, /^[A-Z]{4,11}$/);
    assert(!seen.has(answer));
    seen.add(answer);
    const fail = new Dive(JSON.parse(JSON.stringify(trial.data)));
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      if (mode) {
        if (!fail.answer.includes(letter)) fail.guess(letter);
      } else {
        for (let j = 0; j < 5; j++) fail.guess(letter);
        fail.submit();
      }
      if (!fail.air) break;
    }
    assert.equal(fail.round.status, 'lose');
    assert.equal(fail.data.streak, 0);
    for (const letter of answer) trial.guess(letter);
    if (!mode) trial.submit();
    assert.equal(trial.round.status, 'win');
    assert.equal(trial.air, trial.max);
    assert.equal(trial.data.streak, i + 1);
    const score = trial.data.score;
    trial.guess('Z');
    assert.equal(trial.data.score, score);
    trial.next();
    assert.notEqual(trial.round.word, answer);
  }
  console.log(mode || 'Mystère', seen.size, 'victoires et défaites validées');
}

const oldSave = {
  score: 987,
  streak: 4,
  wins: 12,
  best: 7,
  games: 16,
  mode: 'pendu',
  level: 1,
  rounds: {
    pendu1: {
      word: 'DAUPHIN',
      guesses: ['D', 'A', 'B'],
      misses: 1,
      hint: true,
      input: '',
      status: 'play',
      gain: 0,
    },
    mystere: { word: 'VAGUE', guesses: ['MARIN'], misses: 1, hint: false, input: 'VA', status: 'play', gain: 0 },
  },
  bags: { pendu1: ['OURSIN', 'CRABE', 'PIEUVRE'], mystere: ['PLAGE', 'MARIN'] },
};
const upgraded = new Dive(oldSave),
  d = upgraded.data;
assert.equal(d.score, 987);
assert.equal(d.streak, 4);
assert.equal(d.best, 7);
assert.equal(upgraded.air, 5);
assert.equal(upgraded.round.word, 'DAUPHIN');
assert.deepEqual(upgraded.round.guesses, ['D', 'A', 'B']);
assert(d.bags.pendu1.includes('PIEUVRE'));
assert(!d.bags.pendu1.includes('OURSIN'));
assert(d.bags.pendu1.length > 100);
assert.equal(d.bags.mystere.length, 74);
assert.deepEqual(new Dive(JSON.parse(JSON.stringify(d))).data, d);
for (const l of 'UPHIN') upgraded.guess(l);
assert.equal(upgraded.round.gain, 140);
assert.equal(upgraded.round.streak, 5);
upgraded.next();
assert(!['CRABE', 'PIEUVRE', 'DAUPHIN'].includes(upgraded.round.word));
upgraded.switchTo('mystere');
assert.equal(upgraded.round.input, 'VA');
for (const l of 'GUE') upgraded.guess(l);
assert.equal(upgraded.submit(), 'win');
upgraded.next();
assert(!['PLAGE', 'MARIN', 'VAGUE'].includes(upgraded.round.word));
assert.equal(upgraded.data.streak, 6);
for (const [w, c, h, n] of words) {
  assert(c.length <= 22 && h.length <= 86 && [1, 2, 3].includes(n));
  assert(!normalize(h).includes(normalize(w)));
}
console.log('Sauvegarde v1 migrée et indices validés.');

require('./dist/english.js');
const en = window.Marine.create('en');
assert.deepEqual(en.levels, ['', 'Easy', 'Medium', 'Hard']);
assert.equal(en.words.length, 568);
assert.equal(new Set(en.words.map((row) => normalize(row[0]))).size, en.words.length);
for (const [answer, topic, hint, difficulty] of en.words) {
  assert.match(answer, /^[A-Z]{4,11}$/);
  assert(topic.length <= 22 && hint.length <= 86 && [1, 2, 3].includes(difficulty), answer);
  assert(!hint.toUpperCase().includes(answer), answer);
}
for (const [level, count] of [
  [1, 200],
  [2, 198],
  [3, 170],
  [0, 160],
]) {
  const dive = new en.Dive();
  dive.switchTo(level ? 'pendu' : 'mystere', level || 1);
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    const answer = dive.answer;
    assert(!seen.has(answer), answer);
    seen.add(answer);
    if (level) assert.equal(dive.entry[3], level);
    else assert.equal(answer.length, 5);
    const miss = new en.Dive(structuredClone(dive.data));
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      if (level) {
        if (!answer.includes(ch)) miss.guess(ch);
      } else if (ch.repeat(5) !== answer) {
        for (let n = 0; n < 5; n++) miss.guess(ch);
        miss.submit();
      }
      if (miss.air === 0) break;
    }
    assert.equal(miss.round.status, 'lose');
    assert.equal(miss.data.streak, 0);
    assert.equal(miss.air, 0);
    for (const ch of answer) dive.guess(ch);
    if (!level) dive.submit();
    assert.equal(dive.round.status, 'win');
    assert.equal(dive.air, dive.max);
    assert.equal(dive.data.streak, i + 1);
    dive.next();
    assert.notEqual(dive.answer, answer);
  }
  assert.equal(dive.data.bags[dive.key].length, count - 1);
  console.log(en.levels[level] || 'Mystery Word', count, 'wins and losses verified');
}
