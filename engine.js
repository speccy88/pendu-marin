(function (root) {
  'use strict';
  function create(language = 'fr') {
    const english = language === 'en';
    const additions = english ? [] : [...root.CINQ, ...root.VIVANTS, ...root.OCEAN];
    const words = english ? root.MARINE_EN : root.LEXIQUE.concat(root.EXTRA, additions);
    const belongs = (key, entry) => (key === 'mystere' ? entry[0].length === 5 : key === 'pendu' + entry[3]);
    function shuffle(pool) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool;
    }
    const normalize = (text) =>
      text
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const levels = english ? ['', 'Easy', 'Medium', 'Hard'] : ['', 'Facile', 'Moyen', 'Difficile'];
    const library = new Map(words.map((entry) => [entry[0], entry]));
    // A correctly placed letter has priority over a misplaced copy of it.
    function mark(answer, guess) {
      const a = normalize(answer).split(''),
        g = normalize(guess).split('');
      const colors = g.map((c, i) => {
        if (a[i] !== c) return 0;
        a[i] = null;
        return 2;
      });
      g.forEach((c, i) => {
        if (colors[i]) return;
        const index = a.indexOf(c);
        if (index !== -1) {
          a[index] = null;
          colors[i] = 1;
        }
      });
      return colors;
    }
    class Dive {
      constructor(saved) {
        this.data = {
          mode: 'pendu',
          level: 1,
          score: 0,
          streak: 0,
          best: 0,
          wins: 0,
          games: 0,
          sound: true,
          motion: true,
          decor: 'auto',
          rounds: {},
          bags: {},
          ...saved,
        };
        if (!['pendu', 'mystere'].includes(this.data.mode) || ![1, 2, 3].includes(this.data.level))
          throw Error('mode');
        for (const [k, r] of Object.entries(this.data.rounds)) {
          if (!library.has(r.word) || (k === 'mystere' && r.word.length !== 5)) delete this.data.rounds[k];
        }
        // Add the new entries to each unfinished deck once, preserving progress.
        const d = this.data;
        if (!['auto', 'ocean', 'epave', 'abysses'].includes(d.decor)) d.decor = 'auto';
        if (d.edition !== 2) {
          for (const key of Object.keys(d.bags)) {
            const ongoing = d.rounds[key]?.word;
            const rest = d.bags[key].filter(
              (word) => word !== ongoing && library.has(word) && belongs(key, library.get(word)),
            );
            const added = shuffle(additions.filter((e) => belongs(key, e) && e[0] !== ongoing).map((e) => e[0]));
            const first = added.pop();
            d.bags[key] = shuffle([...new Set(rest.concat(added))].filter((w) => w !== first));
            if (first) d.bags[key].push(first);
          }
          d.edition = 2;
        }
        this.ensureRound();
      }
      get mystery() {
        return this.data.mode === 'mystere';
      }
      get key() {
        return this.mystery ? 'mystere' : 'pendu' + this.data.level;
      }
      get round() {
        return this.data.rounds[this.key];
      }
      get max() {
        return !this.mystery && this.data.level === 3 ? 5 : 6;
      }
      get air() {
        return this.max - this.round.misses;
      }
      get entry() {
        return library.get(this.round.word);
      }
      get answer() {
        return normalize(this.round.word);
      }
      ensureRound() {
        if (this.round) return;
        const bag = this.data.bags,
          key = this.key;
        if (!bag[key]?.length) {
          const first = !bag[key];
          const pool = shuffle(words.filter((entry) => belongs(key, entry)).map((row) => row[0]));
          const openers = english
            ? this.mystery
              ? ['WHALE', 'SHARK', 'BEACH', 'CORAL', 'SHELL', 'SQUID']
              : ['DOLPHIN', 'TURTLE', 'OCTOPUS', 'LOBSTER', 'PENGUIN', 'STARFISH']
            : this.mystery
              ? ['VAGUE', 'MARÉE', 'CRABE', 'VOILE', 'SABLE', 'PHARE']
              : ['DAUPHIN', 'PIEUVRE', 'BALEINE', 'CREVETTE', 'MOUETTE', 'HOMARD'];
          const start = openers[Math.floor(Math.random() * openers.length)];
          if (first && pool.includes(start)) {
            pool.splice(pool.indexOf(start), 1);
            pool.push(start);
          } else if (pool.at(-1) === this.data.lastWord) pool.unshift(pool.pop());
          bag[key] = pool;
        }
        // Avoid exposing the solution of an unfinished puzzle in another mode.
        const other = new Set(Object.values(this.data.rounds).map((r) => r.word));
        const deck = bag[key];
        for (
          let i = 0;
          i < deck.length - 1 && (other.has(deck.at(-1)) || deck.at(-1) === this.data.lastWord);
          i++
        ) {
          deck.unshift(deck.pop());
        }
        const word = deck.pop();
        const guesses = !this.mystery && this.data.level === 1 ? [normalize(word[0])] : [];
        this.data.rounds[key] = { word, guesses, misses: 0, hint: false, input: '', status: 'play', gain: 0 };
      }
      switchTo(mode, level = this.data.level) {
        this.data.mode = mode;
        this.data.level = level;
        this.ensureRound();
      }
      next() {
        if (this.round.status === 'play') return;
        this.data.lastWord = this.round.word;
        delete this.data.rounds[this.key];
        this.ensureRound();
      }
      guess(value) {
        const r = this.round;
        if (r.status !== 'play') return;
        const letter = normalize(value);
        if (!/^[A-Z]$/.test(letter)) return;
        if (this.mystery) {
          if (r.input.length >= 5) return;
          r.input += letter;
          return 'type';
        }
        if (r.guesses.includes(letter)) return;
        r.guesses.push(letter);
        const correct = this.answer.includes(letter);
        if (!correct) r.misses++;
        return this.verdict(
          [...this.answer].every((c) => r.guesses.includes(c)),
          correct,
        );
      }
      remove() {
        if (!this.mystery || this.round.status !== 'play' || !this.round.input) return;
        this.round.input = this.round.input.slice(0, -1);
        return 'type';
      }
      submit() {
        const r = this.round;
        if (!this.mystery || r.status !== 'play') return;
        if (r.input.length !== 5) return 'short';
        if (r.guesses.includes(r.input)) return 'repeat';
        const won = r.input === this.answer;
        r.guesses.push(r.input);
        r.input = '';
        if (!won) r.misses++;
        return this.verdict(won, won);
      }
      verdict(won, correct) {
        if (!won && this.air > 0) return correct ? 'hit' : 'miss';
        const s = this.data,
          r = this.round;
        s.games++;
        if (won) {
          r.status = 'win';
          s.streak++;
          r.streak = s.streak;
          s.wins++;
          s.best = Math.max(s.best, s.streak);
          r.gain = 50 + 10 * this.air + (r.hint ? 0 : 30) + 10 * Math.min(5, s.streak - 1);
          s.score += r.gain;
        } else {
          r.status = 'lose';
          s.streak = 0;
        }
        return r.status;
      }
    }
    return { Dive, mark, normalize, levels, words, belongs, create };
  }
  root.Marine = create(root.DiveLanguage?.active);
})(window);
