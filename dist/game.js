(() => {
  'use strict';
  const { mark, normalize } = Marine;
  const lang = window.DiveLanguage;
  const tr = (fr, en) => (lang.active === 'en' ? en : fr);
  let game, storage, data, levels, words, critters, decors, totals;
  const sessions = new Map();
  const $ = (id) => document.getElementById(id);
  const panel = $('panel'),
    board = $('game'),
    keys = $('keys'),
    word = $('word'),
    scene = board.querySelector('.scene');
  const categories = {
    'Sea creature': 0,
    'Marine life': 2,
    Anatomy: 2,
    Sailing: 1,
    Seafaring: 1,
    Ships: 1,
    'Ocean lore': 2,
    Treasure: 2,
    Coast: 4,
    Ocean: 3,
    Weather: 3,
    Diving: 6,
    'Water sports': 6,
    Plants: 4,
    'At the beach': 4,
    Seabirds: 5,
    Fishing: 8,
    Ports: 1,
    Science: 7,
    Exploration: 7,
    Navigation: 1,
    'Animal marin': 0,
    'Vie marine': 2,
    Anatomie: 2,
    Navigation: 1,
    'Aventure en mer': 1,
    'Voyage en mer': 1,
    'Légendes de la mer': 2,
    'Trésor marin': 2,
    Littoral: 4,
    Océan: 3,
    Météo: 3,
    Plongée: 6,
    'Sport nautique': 6,
    'Plante du littoral': 4,
    'À la plage': 4,
    'Oiseau du littoral': 5,
    'Oiseau de mer': 5,
    Pêche: 8,
  };
  const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"></use></svg>';
  const image = (name) => '<img alt="" src="assets/' + name + '.webp">';
  const tag = (kind, cls, text = '') => {
    const el = document.createElement(kind);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  const count = (n) => n.toLocaleString(tr('fr-CA', 'en'));
  const say = (t) => ($('announce').textContent = t);
  function loadLanguage() {
    const lib = (window.Marine = Marine.create(lang.active));
    ({ words, levels } = lib);
    const title = tr('Pendu Marin', 'Ocean Hangman');
    document.documentElement.lang = tr('fr-CA', 'en');
    document.title = title;
    document.querySelector('meta[name=description]').content = tr(
      'Devine les mots de l’océan avant que les requins n’attrapent le plongeur. Joue au pendu ou au Mot mystère.',
      'Guess ocean words before the sharks catch the diver. Play Hangman or solve a five-letter Mystery Word.',
    );
    board.setAttribute('aria-label', title);
    $('brand').alt = title;
    $('brand').src = tr('assets/logo.webp', 'assets/logo-en.webp');
    $('language').textContent = lang.active.toUpperCase();
    $('language').setAttribute('aria-label', tr('FR · Langue du jeu', 'EN · Game language'));
    $('streakLabel').textContent = tr('Série', 'Streak');
    $('menu').setAttribute('aria-label', tr('Menu du jeu', 'Game menu'));
    $('dismiss').setAttribute('aria-label', tr('Fermer', 'Close'));
    $('tank').setAttribute('aria-label', tr('Réserve d’air', 'Air supply'));
    $('puzzle').setAttribute('aria-label', tr('Mot à trouver', 'Word to guess'));
    $('controls').setAttribute('aria-label', tr('Commandes', 'Controls'));
    $('hint').querySelector('span').textContent = tr('Indice', 'Hint');
    $('submit').querySelector('span').textContent = tr('Valider', 'Submit');
    $('next').textContent = tr('Mot suivant', 'Next word');
    critters = [
      [3, 'tortue', tr('Tortue de mer', 'Sea turtle')],
      [5, 'manta', tr('Raie manta', 'Manta ray')],
      [10, 'baleine', tr('Baleine à bosse', 'Humpback whale')],
    ];
    decors = {
      auto: tr('Automatique', 'Automatic'),
      ocean: tr('Récif', 'Reef'),
      epave: tr('Épave', 'Shipwreck'),
      abysses: tr('Grotte lumineuse', 'Glowing cave'),
    };
    totals = [
      words.filter((e) => e[0].length === 5).length,
      ...[1, 2, 3].map((n) => words.filter((e) => e[3] === n).length),
    ];
    // Preserve the original French key. No translation can safely reuse a half-guessed answer.
    storage = tr('pendu-marin.v1', 'pendu-marin.en.v1');
    const previous = data;
    game = sessions.get(storage);
    if (!game) {
      try {
        const stored = JSON.parse(localStorage.getItem(storage));
        if (stored) game = new lib.Dive(stored);
      } catch {}
      game ??= new lib.Dive({ motion: !matchMedia('(prefers-reduced-motion: reduce)').matches });
      sessions.set(storage, game);
    }
    data = game.data;
    if (previous) {
      const { motion, sound, decor, mode, level } = previous;
      Object.assign(data, { motion, sound, decor });
      game.switchTo(mode, level);
    }
  }
  loadLanguage();
  const save = () => {
    try {
      localStorage.setItem(storage, JSON.stringify(data));
    } catch {}
  };
  let keyEls = {},
    blockUntil = 0,
    noticeTimer,
    roundTimer,
    poseTimer,
    scoreFrame;
  const poseFiles = ['plongeur', 'pose-0', 'pose-1'].map((name) => 'assets/' + name + '.webp');
  for (const src of poseFiles) {
    const pre = new Image();
    pre.src = src;
  }
  const autoDecor = () => (game.mystery ? 'epave' : ['', 'ocean', 'epave', 'abysses'][data.level]);
  function applyDecor() {
    board.dataset.decor = data.decor === 'auto' ? autoDecor() : data.decor;
  }
  function pose(surprised = false) {
    clearTimeout(poseTimer);
    const index = game.round.status === 'win' ? 2 : surprised || game.air <= 2 ? 1 : 0;
    if ($('diver').getAttribute('src') !== poseFiles[index]) $('diver').src = poseFiles[index];
    if (surprised && game.air > 2 && data.motion) poseTimer = setTimeout(() => pose(), 1050);
  }
  function tally(earned) {
    cancelAnimationFrame(scoreFrame);
    if (!data.motion) return;
    const start = performance.now(),
      total = data.score;
    function frame(now) {
      const fraction = Math.min(1, (now - start) / 680);
      $('score').textContent = count(total - Math.round(earned * (1 - fraction) ** 3));
      if (fraction < 1) scoreFrame = requestAnimationFrame(frame);
    }
    frame(start);
  }
  function updateOptions() {
    Sea.options(data);
    $('audio').innerHTML = icon(data.sound ? 'volume' : 'silent');
    $('audio').setAttribute(
      'aria-label',
      data.sound ? tr('Couper le son', 'Mute sound') : tr('Activer le son', 'Enable sound'),
    );
    $('audio').setAttribute('aria-pressed', String(data.sound));
    save();
  }
  function pop(el, values) {
    if (!data.motion || !el.animate) return;
    el.animate(values, { duration: 440, easing: 'ease-out' });
  }
  function alertPlayer(message) {
    $('notice').textContent = message;
    $('notice').hidden = false;
    say(message);
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => ($('notice').hidden = true), 1800);
  }
  function makeKeys() {
    const fragment = document.createDocumentFragment();
    keyEls = {};
    for (const letters of ['ABCDEFGHI', 'JKLMNOPQR', 'STUVWXYZ' + (game.mystery ? '<' : '')]) {
      const row = tag('div', 'row');
      fragment.append(row);
      for (const c of letters) {
        const el = tag('button', 'key', c);
        if (c === '<') {
          el.classList.add('erase');
          el.innerHTML = icon('erase');
          el.setAttribute('aria-label', tr('Effacer la dernière lettre', 'Delete last letter'));
        }
        el.dataset.key = c;
        keyEls[c] = el;
        row.append(el);
      }
    }
    keys.replaceChildren(fragment);
  }
  function drawStatus() {
    const r = game.round;
    cancelAnimationFrame(scoreFrame);
    $('score').textContent = count(data.score);
    $('series').textContent = count(data.streak);
    $('records').setAttribute(
      'aria-label',
      tr(
        'Score de ' +
          count(data.score) +
          ' points. Série de ' +
          data.streak +
          '. Voir les résultats et les animaux.',
        'Score ' + count(data.score) + ' points. Streak ' + data.streak + '. View results and animals.',
      ),
    );
    board.dataset.air = game.air;
    const tank = $('tank');
    $('air').textContent = game.air + '/' + game.max;
    tank.setAttribute('aria-valuemax', game.max);
    tank.setAttribute('aria-valuenow', game.air);
    tank.setAttribute('aria-valuetext', game.air + tr(' sur ', ' out of ') + game.max);
    tank.classList.toggle('low', game.air <= 2);
    tank.classList.toggle('last', game.air === 1);
    $('cells').innerHTML = '<i></i>'.repeat(game.air) + '<i class="empty"></i>'.repeat(r.misses);
    scene.style.setProperty('--risk', Math.min(1, r.misses / (game.max - 1)));
    $('level').querySelector('span').textContent = levels[data.level];
    $('level').setAttribute('aria-label', tr('Niveau de difficulté, ', 'Difficulty, ') + levels[data.level]);
  }
  function category() {
    const r = game.round,
      show = r.status === 'play' && r.hint && !r.hideClue;
    const cat = game.entry[1];
    const description = show
      ? game.entry[2]
      : (game.mystery && r.status === 'play' ? tr('Mot mystère · ', 'Mystery Word · ') : '') + cat;
    const label = $('category');
    if (label.textContent !== description || !label.firstElementChild) {
      label.replaceChildren(tag('span', 'topic', description));
      if (!show) {
        const emblem = new Image();
        emblem.src = 'assets/cat-' + (categories[cat] ?? 7) + '.webp';
        emblem.alt = '';
        label.firstElementChild.prepend(emblem);
      }
    }
    $('category').classList.toggle('clue', show);
    $('hint').setAttribute('aria-pressed', String(show));
    $('hint').setAttribute('aria-label', show ? tr('Masquer l’indice', 'Hide hint') : tr('Indice', 'Hint'));
  }
  function drawWord(hit) {
    const r = game.round,
      desc = [];
    word.style.setProperty('--count', r.word.length);
    word.replaceChildren();
    [...r.word].forEach((letter, i) => {
      const plain = game.answer[i],
        known = r.guesses.includes(plain);
      const show = known || r.status !== 'play';
      const slot = tag('span', 'slot');
      if (show) {
        slot.classList.add('known');
        slot.append(tag('b', '', letter));
        if (hit === plain || game.mystery) slot.classList.add('found');
        if (!known && !game.mystery && r.status === 'lose') slot.classList.add('missing');
      }
      desc.push(show ? letter : tr('vide', 'blank'));
      word.append(slot);
    });
    word.setAttribute('aria-label', r.word.length + tr(' lettres. ', ' letters. ') + desc.join(', '));
    return desc;
  }
  function drawAttempts(reveal = false) {
    const r = game.round,
      all = $('attempts'),
      codes = {};
    all.replaceChildren();
    const info = tr(['absente', 'à déplacer', 'bien placée'], ['absent', 'wrong position', 'correct position']);
    for (let n = 0; n < game.max; n++) {
      const guess = r.guesses[n],
        active = n === r.guesses.length;
      const row = tag(
        'div',
        'attempt' + (active ? ' active' : '') + (reveal && n === r.guesses.length - 1 ? ' reveal' : ''),
      );
      const result = guess ? mark(game.answer, guess) : null;
      const labels = [];
      const value = guess || (active ? r.input : '');
      for (let i = 0; i < 5; i++) {
        const c = value[i] || '';
        const tile = tag('span', 'bubbleTile', c);
        if (result) {
          tile.classList.add('is' + result[i]);
          tile.style.setProperty('--i', i);
          codes[c] = Math.max(codes[c] ?? -1, result[i]);
          labels.push(c + ' ' + info[result[i]]);
        } else if (!c) {
          tile.classList.add('blank');
          if (active && i === r.input.length) tile.classList.add('current');
        }
        row.append(tile);
      }
      row.setAttribute('role', 'img');
      row.setAttribute(
        'aria-label',
        tr('Essai ', 'Guess ') + (n + 1) + '. ' + (result ? labels.join(', ') : value || tr('vide', 'blank')),
      );
      all.append(row);
    }
    return codes;
  }
  function drawPuzzle(hit, reveal = false) {
    const r = game.round;
    category();
    if (r.status !== 'play' || !game.mystery) drawWord(hit);
    if (r.status !== 'play') return;
    let codes = {};
    if (game.mystery) codes = drawAttempts(reveal);
    else for (const c of r.guesses) codes[c] = game.answer.includes(c) ? 2 : 0;
    Object.entries(keyEls).forEach(([letter, el]) => {
      if (letter === '<') return;
      const status = codes[letter];
      el.className = 'key' + (status != null ? ' is' + status : '');
      el.disabled = !game.mystery && status != null;
      const label = game.mystery
        ? tr(['absente', 'à déplacer', 'bien placée'], ['absent', 'wrong position', 'correct position'])
        : tr(['absente', '', 'trouvée'], ['absent', '', 'found']);
      el.setAttribute('aria-label', letter + (status == null ? '' : ', ' + label[status]));
    });
  }
  function roundEnd(animate = false) {
    const r = game.round,
      won = r.status === 'win';
    pose();
    $('result').hidden = false;
    $('pad').hidden = true;
    $('outcome').textContent = won ? tr('Mot trouvé !', 'You got it!') : tr('Plus d’air !', 'Out of air!');
    $('definition').textContent = game.entry[2];
    let bonus = won
      ? '+' + r.gain + ' points'
      : tr('Le plongeur est remonté à temps.', 'The diver surfaced just in time.');
    const guest = critters.find((g) => g[0] === r.streak);
    if (won && r.misses === 0) bonus += tr(' · Sans erreur', ' · Perfect round');
    $('reward').innerHTML = (won ? image('item-0') : '') + bonus;
    const target = critters.find((g) => g[0] > r.streak);
    const journey = $('journey');
    journey.hidden = !(won && (guest || target));
    if (!journey.hidden) {
      const [n, name, label] = guest || target;
      const remaining = n - r.streak;
      const tip =
        lang.active === 'en'
          ? remaining
            ? remaining + ' more win' + (remaining > 1 ? 's' : '') + ' to see the ' + label.toLowerCase() + '.'
            : label + ' in sight!'
          : remaining
            ? 'Encore ' +
              remaining +
              ' victoire' +
              (remaining > 1 ? 's' : '') +
              ' pour voir la ' +
              label.toLowerCase() +
              '.'
            : label + ' en vue !';
      journey.innerHTML = image(name) + '<span>' + tip + '</span>';
    }
    $('next').disabled = animate;
    if (animate) {
      pop($('outcome'), [{ transform: 'scale(.8)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }]);
      if (won) {
        Sea.burst($('diver'), 15);
        Sea.treasure();
        tally(r.gain);
        if (guest) Sea.visitor(guest[1]);
        pop($('records'), [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }]);
      } else {
        Sea.burst($('diver'), 40);
        if (data.motion)
          setTimeout(() => {
            if (game.round === r) Sea.burst(scene, 42);
          }, 710);
      }
      const delay = data.motion ? (won ? 550 : 1040) : 200;
      blockUntil = performance.now() + delay;
      clearTimeout(roundTimer);
      roundTimer = setTimeout(() => ($('next').disabled = false), delay);
      say(
        (won ? tr('Bravo ! ', 'Well done! ') : tr('La réponse était ', 'The answer was ')) +
          r.word +
          '. ' +
          bonus +
          (journey.hidden ? '' : ' ' + journey.textContent),
      );
    }
  }
  function render() {
    clearTimeout(roundTimer);
    blockUntil = 0;
    $('notice').hidden = true;
    $('guest').replaceChildren();
    $('splash').replaceChildren();
    const r = game.round,
      finished = r.status !== 'play';
    board.className = (game.mystery ? 'mystery ' : '') + (finished ? 'ended ' + r.status : '');
    $('pad').hidden = finished;
    $('result').hidden = !finished;
    applyDecor();
    pose();
    makeKeys();
    drawStatus();
    drawPuzzle();
    if (finished) roundEnd();
    save();
  }
  function input(value) {
    if (panel.open || performance.now() < blockUntil) return;
    if (game.round.status !== 'play') {
      if (value === 'Enter') nextRound();
      return;
    }
    const action = value === 'Enter' ? game.submit() : value === '<' ? game.remove() : game.guess(value);
    if (!action) return;
    $('notice').hidden = true;
    Sea.fx(action);
    if (action === 'repeat' || action === 'short') {
      alertPlayer(
        action === 'repeat'
          ? tr('Tu as déjà essayé ce mot.', 'You’ve already tried that word.')
          : tr('Entre cinq lettres avant de valider.', 'Enter five letters before submitting.'),
      );
      pop($('attempts'), [{ translate: '-6px' }, { translate: '6px' }, { translate: '0' }]);
      return;
    }
    if (value === '<' || action === 'type') {
      drawAttempts();
      save();
      return;
    }
    const r = game.round;
    save();
    drawStatus();
    if (action === 'miss' || action === 'lose') {
      pose(data.motion);
      pop($('tank'), [
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(6px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(0)' },
      ]);
      if (action === 'miss')
        pop($('hero'), [
          { transform: 'rotate(0)' },
          { transform: 'translateY(-7%) rotate(-6deg)' },
          { transform: 'none' },
        ]);
      Sea.burst($('tank'), 8);
    } else if (action === 'hit') {
      pose();
      Sea.burst(keyEls[value], 5);
      pop($('hero'), [{ scale: 1 }, { scale: 1.05 }, { scale: 1 }]);
    }
    const finished = r.status !== 'play';
    const display = () => {
      if (r !== game.round) return;
      if (finished) board.classList.add('ended', r.status);
      drawPuzzle(value, game.mystery);
      if (finished) roundEnd(true);
      else if (game.mystery)
        say(
          $('attempts').children[r.guesses.length - 1].getAttribute('aria-label') +
            tr('. Air restant ', '. Air left ') +
            game.air,
        );
      else
        say(
          value +
            (action === 'hit'
              ? tr(' est dans le mot. ', ' is in the word. ')
              : tr(' est absente. ', ' is absent. ')) +
            word.getAttribute('aria-label') +
            tr('. Air restant ', '. Air left ') +
            game.air,
        );
    };
    if (game.mystery && finished && data.motion) {
      drawAttempts(true);
      blockUntil = performance.now() + 680;
      roundTimer = setTimeout(display, 660);
    } else display();
  }
  function nextRound() {
    if (performance.now() < blockUntil || game.round.status === 'play') return;
    game.next();
    Sea.fx('tap');
    render();
    say(
      tr('Nouveau mot. ', 'New word. ') +
        $('category').textContent +
        '. ' +
        game.round.word.length +
        tr(' lettres.', ' letters.'),
    );
  }
  $('next').onclick = nextRound;
  keys.onclick = (e) => {
    const btn = e.target.closest('button');
    if (btn && !btn.disabled) input(btn.dataset.key);
  };
  $('submit').onclick = () => input('Enter');
  $('hint').onclick = () => {
    if (game.round.status !== 'play') return;
    const r = game.round;
    r.hideClue = r.hint && !r.hideClue;
    r.hint = true;
    Sea.fx(r.hideClue ? 'tap' : 'hit');
    save();
    category();
    pop($('category'), [{ scale: 0.93 }, { scale: 1 }]);
    say($('category').textContent);
  };
  document.addEventListener('keydown', (e) => {
    if (panel.open || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    const key = normalize(e.key);
    if (/^[A-Z]$/.test(key)) {
      e.preventDefault();
      if (!e.repeat) input(key);
    } else if (e.key === 'Backspace' && game.mystery) {
      e.preventDefault();
      input('<');
    } else if (e.key === 'Enter') {
      if (
        e.target.closest('button:focus-visible') &&
        !e.target.closest('#keys') &&
        !(game.mystery && game.round.input.length)
      )
        return;
      e.preventDefault();
      if (!e.repeat) input('Enter');
    }
  });
  function option(id, label, caption, active, pic = '') {
    return (
      '<button class="option" data-act="' +
      id +
      '" aria-pressed="' +
      active +
      '">' +
      pic +
      '<span><b>' +
      label +
      '</b><small>' +
      caption +
      '</small></span>' +
      (active ? icon('check') : '') +
      '</button>'
    );
  }
  function toggle(id, label, state) {
    return (
      '<button class="switch" role="switch" data-act="' +
      id +
      '" aria-checked="' +
      state +
      '">' +
      label +
      '<i></i></button>'
    );
  }
  const link = (id, label) => '<button class="link" data-act="' + id + '">' + label + icon('down') + '</button>';
  function menu(page = 'main') {
    const title = $('panelTitle'),
      body = $('panelBody');
    if (page === 'language') {
      title.textContent = tr('Langue du jeu', 'Game language');
      const current = lang.detected === 'fr' ? 'Français' : 'English';
      body.innerHTML =
        option(
          'lang-auto',
          tr('Automatique', 'Automatic'),
          tr('Langue du navigateur · ', 'Browser language · ') + current,
          lang.choice === 'auto',
        ) +
        option('lang-fr', '<span lang="fr">Français</span>', 'Pendu Marin', lang.choice === 'fr') +
        option('lang-en', '<span lang="en">English</span>', 'Ocean Hangman', lang.choice === 'en') +
        '<p>' +
        tr(
          'Tes mots en cours et tes scores sont conservés séparément pour chaque langue.',
          'Your unfinished words and scores are saved separately for each language.',
        ) +
        '</p>' +
        link('main', tr('Menu du jeu', 'Game menu'));
    } else if (page === 'main') {
      title.textContent = tr('Menu du jeu', 'Game menu');
      body.innerHTML =
        tr('<h3>Mode de jeu</h3>', '<h3>Game mode</h3>') +
        option(
          'pendu',
          tr('Pendu', 'Hangman'),
          tr('Devine le mot lettre par lettre.', 'Guess the word one letter at a time.'),
          !game.mystery,
          image('plongeur'),
        ) +
        option(
          'mystere',
          tr('Mot mystère', 'Mystery Word'),
          tr('Trouve le mot de cinq lettres en six essais.', 'Find the five-letter word in six tries.'),
          game.mystery,
          image('requin-1'),
        ) +
        (game.mystery ? '' : link('level', tr('Difficulté · ', 'Difficulty · ') + levels[data.level])) +
        link('language', tr('Langue · Français', 'Language · English')) +
        link('decor', tr('Décor · ', 'Scenery · ') + decors[board.dataset.decor]) +
        link('rules', tr('Comment jouer', 'How to play')) +
        link('records', tr('Résultats et animaux', 'Results and animals')) +
        toggle('sound', tr('Son', 'Sound'), data.sound) +
        toggle('motion', 'Animations', data.motion);
    } else if (page === 'decor') {
      title.textContent = tr('Décor sous-marin', 'Underwater scenery');
      body.innerHTML =
        option(
          'auto',
          tr('Automatique', 'Automatic'),
          tr(
            'Le décor change selon le niveau et le mode de jeu.',
            'The scene changes with the level and game mode.',
          ),
          data.decor === 'auto',
        ) +
        Object.entries(decors)
          .slice(1)
          .map(
            ([id, name]) =>
              '<button class="backdropOption" data-act="' +
              id +
              '" aria-pressed="' +
              (data.decor === id) +
              '">' +
              image('mini-' + id) +
              '<b>' +
              name +
              '</b>' +
              (data.decor === id ? icon('check') : '') +
              '</button>',
          )
          .join('') +
        link('main', tr('Menu du jeu', 'Game menu'));
    } else if (page === 'level') {
      title.textContent = tr('Difficulté', 'Difficulty');
      body.innerHTML =
        option(
          '1',
          tr('Facile · ', 'Easy · ') + totals[1] + tr(' mots', ' words'),
          tr(
            'La première lettre est donnée. Tu as six unités d’air.',
            'Start with the first letter and six units of air.',
          ),
          data.level === 1,
          image('cat-4'),
        ) +
        option(
          '2',
          tr('Moyen · ', 'Medium · ') + totals[2] + tr(' mots', ' words'),
          tr(
            'Tu as six unités d’air. Toutes les lettres sont à trouver.',
            'Find all the letters with six units of air.',
          ),
          data.level === 2,
          image('cat-1'),
        ) +
        option(
          '3',
          tr('Difficile · ', 'Hard · ') + totals[3] + tr(' mots', ' words'),
          tr(
            'Tu as cinq unités d’air. Les mots sont moins courants.',
            'Tackle trickier words with five units of air.',
          ),
          data.level === 3,
          image('cat-7'),
        ) +
        tr(
          '<p>Tu peux reprendre le mot en cours de chaque niveau en tout temps.</p>',
          '<p>You can return to your unfinished word in each level at any time.</p>',
        ) +
        link('main', tr('Menu du jeu', 'Game menu'));
    } else if (page === 'rules') {
      title.textContent = tr('Comment jouer', 'How to play');
      body.innerHTML =
        tr('<h3>Pendu · ', '<h3>Hangman · ') +
        words.length +
        tr(
          ' mots</h3><p>Choisis une lettre. Si elle figure dans le mot, elle apparaît partout où elle se trouve. Sinon, tu perds une unité d’air et les requins se rapprochent.</p>',
          ' words</h3><p>Choose a letter. A correct guess reveals every matching letter in the word. A wrong guess costs one unit of air and brings the sharks closer.</p>',
        ) +
        tr('<h3>Mot mystère · ', '<h3>Mystery Word · ') +
        totals[0] +
        tr(
          ' mots</h3><p>Entre cinq lettres et appuie sur « Valider ». Tu as six essais. Pour tester des lettres, tu peux aussi proposer une combinaison qui ne forme pas un mot.</p>',
          ' words</h3><p>Type five letters and tap Submit. You have six guesses. You can try any combination of letters, even if it isn’t a word.</p>',
        ) +
        tr(
          '<div class="legend"><span></span>Lettre bien placée<span class="yellow"></span>Lettre à déplacer<span class="night"></span>Lettre absente ou en trop</div>',
          '<div class="legend"><span></span>Correct position<span class="yellow"></span>Wrong position<span class="night"></span>Missing or extra letter</div>',
        ) +
        tr(
          '<p>Si le mot contient un seul E et que tu en proposes deux, un seul sera en couleur. La bonne position a priorité.</p>',
          '<p>If you guess two Es and the answer contains only one, just one E lights up. A correctly placed letter takes priority.</p>',
        ) +
        tr(
          '<h3>Accents et clavier</h3><p>La touche E couvre aussi É, È, Ê et Ë. Utilise le clavier à l’écran ou le clavier physique. Dans Mot mystère, la touche Entrée valide ton essai et Retour arrière efface une lettre.</p>',
          '<h3>Keyboard</h3><p>Use the on-screen letters or your keyboard. In Mystery Word, Enter submits your guess and Backspace removes the last letter.</p>',
        ) +
        tr(
          '<h3>Points et séries</h3><p>Chaque victoire rapporte 50 points, plus 10 par unité d’air restante et 30 si tu joues sans indice. Tu peux masquer et réafficher un indice sans perdre d’autres points. Chaque victoire précédente de la série ajoute 10 points, jusqu’à un bonus de 50. Une défaite remet la série à zéro.</p>',
          '<h3>Points and streaks</h3><p>Earn 50 points for each win, plus 10 per unit of air left and 30 if you skipped the hint. You can hide and reopen a hint without another penalty. Each previous win in a streak adds 10 points, up to 50. A loss resets your streak.</p>',
        ) +
        link('main', tr('Menu du jeu', 'Game menu'));
    } else {
      title.textContent = tr('Résultats', 'Results');
      body.innerHTML =
        '<div class="recaps"><span><b>' +
        count(data.wins) +
        ' / ' +
        count(data.games) +
        tr('</b>Mots trouvés</span><span><b>', '</b>Words solved</span><span><b>') +
        count(data.best) +
        tr(
          '</b>Meilleure série</span></div><h3>Animaux à découvrir</h3>',
          '</b>Best streak</span></div><h3>Animals to discover</h3>',
        ) +
        tr(
          '<p>Gagne plusieurs manches de suite pour voir ces animaux nager près du plongeur.</p>',
          '<p>Win several rounds in a row to see these creatures swim with the diver.</p>',
        ) +
        critters
          .map(
            ([n, name, label]) =>
              '<button class="option visitor" data-act="' +
              name +
              '" ' +
              (data.best < n ? 'disabled' : '') +
              '>' +
              image(name) +
              '<span><b>' +
              label +
              '</b><small>' +
              (data.best < n
                ? n + tr(' victoires de suite', ' wins in a row')
                : tr('Revoir cet animal', 'Watch again')) +
              '</small></span></button>',
          )
          .join('') +
        link('main', tr('Menu du jeu', 'Game menu'));
    }
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    $('dismiss').focus({ preventScroll: true });
  }
  const toggleSound = () => {
    data.sound = !data.sound;
    updateOptions();
    if (data.sound) {
      Sea.unlock();
      Sea.fx('tap');
    }
  };
  $('audio').onclick = toggleSound;
  $('dismiss').onclick = () => panel.close();
  window.addEventListener('languagechange', () => {
    if (lang.choice !== 'auto' || document.documentElement.lang.startsWith(lang.active)) return;
    save();
    panel.close();
    loadLanguage();
    updateOptions();
    render();
  });
  $('language').onclick = () => menu('language');
  $('menu').onclick = () => menu();
  $('level').onclick = () => menu('level');
  $('records').onclick = () => menu('records');
  panel.onclick = (e) => {
    if (e.target === panel) {
      const box = panel.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
        panel.close();
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const id = btn.dataset.act;
    if (id === 'motion' || id === 'sound') {
      if (id === 'sound') toggleSound();
      else {
        data.motion = !data.motion;
        updateOptions();
      }
      btn.setAttribute('aria-checked', String(data[id]));
      return;
    }
    Sea.fx('tap');
    if (id.startsWith('lang-')) {
      save();
      lang.set(id.slice(5));
      panel.close();
      loadLanguage();
      updateOptions();
      render();
      say(document.title + '. ' + $('category').textContent);
      return;
    }
    if (['main', 'level', 'records', 'rules', 'decor', 'language'].includes(id)) return menu(id);
    panel.close();
    if (Object.hasOwn(decors, id)) {
      data.decor = id;
      applyDecor();
      save();
      return;
    }
    if (critters.some((g) => g[1] === id)) {
      Sea.visitor(id);
      return;
    }
    if (['pendu', 'mystere'].includes(id)) game.switchTo(id);
    else game.switchTo('pendu', Number(id));
    render();
  };
  updateOptions();
  render();
})();
