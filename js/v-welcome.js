/* GYM OS — Écran d'accueil « système » : salutation selon l'heure, état du jour, check-in d'énergie, citation.
   Affiché au lancement, puis au retour après 3 h d'inactivité ou un changement de jour.
   Animation d'entrée unique (≈ 2 s), légère : opacité, clip-path, une ligne de balayage. */
(function (G) {
  'use strict';
  const U = G.U, D = G.D;

  // Citations originales (aucune attribution inventée à des personnalités)
  const Q = {
    'Business': [
      'Les gros résultats viennent de petites décisions répétées tous les jours.',
      'Un leader se mesure à l’équipe qu’il bâtit, pas au nombre de feux qu’il éteint.',
      'Décide vite sur ce qui se renverse. Prends ton temps sur ce qui ne se renverse pas.',
      'Le marché ne récompense pas l’effort. Il récompense la valeur livrée.',
      'Ce qui se mesure s’améliore. Ce qui se mesure et se discute s’améliore plus vite.',
      'Ton agenda dit la vérité sur tes priorités.',
      'La croissance durable, c’est d’abord des clients qui reviennent.',
      'Délègue la tâche, garde la responsabilité.',
      'Une bonne culture, c’est ce que ton monde fait quand t’es pas là.',
      'Les opportunités ressemblent souvent à du travail supplémentaire.',
      'Simplifie avant d’automatiser. Automatise avant d’embaucher.',
      'Négocie dur sur les chiffres, reste humain avec les gens.',
      'Chaque problème qui revient mérite un système, pas un effort de plus.',
      'La vitesse d’exécution est un avantage que personne ne peut copier.',
      'Bâtis l’entreprise que tu voudrais acheter.'
    ],
    'Développement personnel': [
      'La discipline, c’est choisir ce que tu veux le plus plutôt que ce que tu veux maintenant.',
      'Tu n’as pas besoin de motivation. Tu as besoin d’un rendez-vous avec toi-même.',
      'Un pour cent de mieux chaque jour, c’est une autre personne dans un an.',
      'Les habitudes décident du résultat bien avant la ligne d’arrivée.',
      'Le confort d’aujourd’hui se paie avec les regrets de demain.',
      'Fais la chose difficile en premier. Le reste de la journée t’appartient.',
      'Ta constance parle plus fort que ton intensité.',
      'Contrôle ce que tu peux contrôler. Le reste, observe-le.',
      'Personne ne viendra le faire à ta place. C’est une bonne nouvelle.',
      'Des journées ordinaires bien faites bâtissent des années exceptionnelles.',
      'Commence avant de te sentir prêt.',
      'Ce que tu répètes, tu le deviens.',
      'Une promesse tenue envers toi-même vaut plus qu’un objectif ambitieux.',
      'Travaille en silence. Laisse les résultats faire le bruit.',
      'Calme dans la tête, intense dans l’action.'
    ],
    'Santé': [
      'Ton corps est le seul bureau que tu ne quitteras jamais.',
      'Le muscle que tu bâtis aujourd’hui, c’est l’autonomie que tu gardes à 80 ans.',
      'Chaque pas compte. Littéralement.',
      'Le sommeil n’est pas du temps perdu. C’est ton meilleur supplément.',
      'On ne rattrape pas une mauvaise assiette avec l’entraînement.',
      'Trente minutes, quatre fois par semaine : petit investissement, rendement composé.',
      'La tendance compte, pas la pesée d’un matin.',
      'Ton énergie est ton actif le plus rentable. Gère-la comme tel.',
      'La protéine bâtit, la marche brûle, le sommeil répare.',
      'Un cœur en forme fait une tête plus claire.',
      'Bouge chaque jour, même un peu. Surtout les jours où t’as pas envie.',
      'Tu ne t’entraînes pas pour aujourd’hui. Tu t’entraînes pour tes vingt prochaines années.',
      'Hydrate-toi avant d’avoir soif. Repose-toi avant d’être brûlé.',
      'Le meilleur programme est celui que tu fais encore dans six mois.',
      'La force se bâtit lentement et se perd vite : ne lâche pas.'
    ]
  };
  const ALL = []; Object.keys(Q).forEach(c => Q[c].forEach(t => ALL.push({ c, t })));
  const dayIndex = () => Math.floor(U.startOfDay() / 864e5);
  let qi = null, timer = null, hiddenAt = 0, shownDay = null;

  const MOOD = [[2, 'Épuisé'], [4, 'Fatigué'], [6, 'Correct'], [8, 'En forme'], [10, 'Au top']];

  function greet(h) {
    if (h >= 5 && h < 12) return ['Bonjour', 'ce matin'];
    if (h >= 12 && h < 18) return ['Bon après-midi', 'cet après-midi'];
    if (h >= 18 && h < 23) return ['Bonsoir', 'ce soir'];
    return ['Bonsoir', 'cette nuit'];
  }

  function briefing() {
    const p = G.S.cfg.profile, today = U.dayKey(), r = D.recOn(today) || {};
    const tr = D.trendNow(), d7 = D.weightDelta(7), wk = D.weekWorkouts(), st = D.stepsOn(today);
    const items = [];
    if (tr != null) items.push(['Poids · tendance', U.num(tr, 1) + ' lb', U.isNum(d7) ? U.signed(d7, 1) + ' en 7 j' : '']);
    items.push(['Séances semaine', wk + ' / ' + p.sessionsPerWeek, wk >= p.sessionsPerWeek ? 'objectif atteint' : (p.sessionsPerWeek - wk) + ' à faire']);
    items.push(['Pas', U.int(st.v), Math.round(st.v / p.stepsGoal * 100) + ' % de ' + U.int(p.stepsGoal)]);
    if (U.isNum(r.bb)) items.push(['Body Battery', r.bb + ' / 100', 'Garmin']);
    if (U.isNum(r.sleep)) items.push(['Sommeil', U.fmtHM(r.sleep), 'nuit dernière']);
    return items;
  }

  function plan() {
    const r = D.recOn(U.dayKey()) || {}, en = r.energy, bb = r.bb, sug = D.suggestProgram();
    const low = (U.isNum(en) && en <= 4) || (U.isNum(bb) && bb < 30);
    if (low) return { t: 'Journée de récupération', s: 'Marche légère de 30 min au tapis, hydratation et coucher tôt.', act: '#/tread' };
    if (G.A.workout) return { t: 'Séance en cours', s: G.A.workout.name + ' : on reprend où tu étais.', act: '#/smith/run' };
    if (D.weekWorkouts() >= G.S.cfg.profile.sessionsPerWeek) return { t: 'Objectif de la semaine atteint', s: 'Garde le rythme : marche au tapis pour les pas.', act: '#/tread' };
    if (sug) return { t: 'Programme suggéré : ' + sug.p.name, s: sug.last ? 'Dernière fois ' + U.relDay(sug.last).toLowerCase() + '.' : 'Pas encore fait.', act: '#/smith' };
    return { t: 'Prêt quand tu l’es', s: '', act: '#/' };
  }

  function render(first) {
    const el = document.getElementById('welcome'); if (!el) return;
    const now = new Date(), g = greet(now.getHours()), name = (G.S.cfg.profile.name || '').trim();
    const r = D.recOn(U.dayKey()) || {}, q = ALL[qi % ALL.length], pl = plan();
    el.className = 'welcome ph' + (first ? ' intro' : '');
    el.style.setProperty('--ph', G.photos.css('accueil', 2000));
    el.innerHTML = `
<div class="wl-grid"></div><div class="wl-scan"></div>
<header class="wl-top mono"><span><i class="wl-dot"></i>GYM OS · SYSTÈME EN LIGNE</span><span>${navigator.onLine ? 'RÉSEAU ✓' : 'MODE HORS LIGNE'}${G.sync.configured() ? ' · SYNC ' + (G.dev.sync.last ? U.timeHM(G.dev.sync.last) : '—') : ''}</span><span id="wl-clock">${U.timeHM(now)}:${U.pad(now.getSeconds())}</span></header>
<section class="wl-main">
  <div class="wl-left">
    <div class="wl-date mono">${U.esc(U.cap(U.dateLong(now))).toUpperCase()}</div>
    <h1 class="wl-hello"><span>${g[0]}${name ? ', ' + U.esc(name) : ''}.</span></h1>
    <div class="wl-ask">${U.isNum(r.energy) ? 'Énergie notée : <b>' + r.energy + ' / 10</b>. Merci.' : 'Comment ça va ' + g[1] + ' ?'}</div>
    <div class="wl-mood">${MOOD.map(m => '<button class="wl-mbtn ' + (r.energy === m[0] ? 'on' : '') + '" data-wl="mood" data-v="' + m[0] + '"><b>' + m[0] / 2 + '</b><span>' + m[1] + '</span></button>').join('')}</div>
    <div class="wl-plan"><div class="mono lbl-ac">PLAN DU JOUR</div><b>${U.esc(pl.t)}</b><span>${U.esc(pl.s)}</span></div>
  </div>
  <div class="wl-right">
    <div class="wl-quote" data-wl="next">
      <div class="mono lbl-ac">${U.esc(q.c.toUpperCase())}</div>
      <blockquote>${U.esc(q.t)}</blockquote>
      <div class="wl-qnav mono">TOUCHER POUR UNE AUTRE ›</div>
    </div>
    <div class="wl-brief">${briefing().map(b => '<div><span class="mono">' + U.esc(b[0].toUpperCase()) + '</span><b>' + b[1] + '</b><small>' + U.esc(b[2]) + '</small></div>').join('')}</div>
  </div>
</section>
${G.photos.isOwn('accueil') ? '' : '<span class="wl-credit">Photo : Unsplash</span>'}
<footer class="wl-foot"><button class="wl-go" data-wl="enter" data-to="${pl.act}">${pl.act === '#/' ? 'ENTRER' : 'COMMENCER'}<span>›</span></button><button class="wl-skip" data-wl="enter" data-to="#/">Tableau de bord</button></footer>`;
  }

  function onClick(e) {
    const b = e.target.closest('[data-wl]'); if (!b) return;
    const a = b.dataset.wl;
    if (a === 'mood') { const v = +b.dataset.v, r = D.recOn(U.dayKey()); D.setRec(U.dayKey(), 'energy', r && r.energy === v ? null : v); render(false); }
    else if (a === 'next') { qi++; render(false); }
    else if (a === 'enter') { G.welcome.hide(); G.go(b.dataset.to); }
  }

  G.welcome = {
    enabled: () => G.S.cfg.settings.welcome !== false,
    show() {
      let el = document.getElementById('welcome');
      if (!el) { el = document.createElement('div'); el.id = 'welcome'; document.body.appendChild(el); el.addEventListener('click', onClick); }
      if (qi == null) qi = dayIndex() * 7 % ALL.length; // citation du jour, puis « autre » au toucher
      shownDay = U.dayKey();
      el.hidden = false; render(true);
      clearInterval(timer);
      timer = setInterval(() => { const c = document.getElementById('wl-clock'); if (c) { const n = new Date(); c.textContent = U.timeHM(n) + ':' + U.pad(n.getSeconds()); } }, 1000);
    },
    hide() { const el = document.getElementById('welcome'); if (el) { el.hidden = true; el.innerHTML = ''; } clearInterval(timer); },
    visible: () => { const el = document.getElementById('welcome'); return !!(el && !el.hidden); },
    // Au lancement ; puis au retour après 3 h ou un nouveau jour, sauf pendant une séance
    maybeShow(boot) {
      if (!G.welcome.enabled() || G.A.workout || G.A.walk || document.getElementById('setup')) return;
      if (boot || (hiddenAt && Date.now() - hiddenAt > 3 * 3600e3) || shownDay !== U.dayKey()) G.welcome.show();
    },
    markHidden() { hiddenAt = Date.now(); }
  };
})(window.G);
