/* GYM OS — configuration initiale (premier lancement sur un appareil).
   Aucune donnée personnelle n'est codée dans l'application : le profil est saisi ici une fois,
   ou arrive par la restauration d'une sauvegarde ou la synchronisation. */
(function (G) {
  'use strict';
  const U = G.U;
  const F = [
    ['startWeight', 'Poids actuel', 'lb', 1, 80, 600, true],
    ['goal1', 'Premier objectif', 'lb', 1, 80, 600, true],
    ['goalFinal', 'Objectif final', 'lb', 1, 80, 600, true],
    ['heightIn', 'Taille', 'po', 0, 48, 96, false, 'En pouces : 6 pi 2 po = 74'],
    ['age', 'Âge', 'ans', 0, 14, 100, false]
  ];
  const p = () => G.S.cfg.profile;
  const fmt = f => { const v = p()[f[0]]; if (!U.isNum(v)) return '—'; return f[0] === 'heightIn' ? Math.floor(v / 12) + ' pi ' + (v % 12) + ' po' : U.num(v, f[3] && v % 1 ? 1 : 0) + ' ' + f[2]; };
  const ready = () => F.filter(f => f[6]).every(f => U.isNum(p()[f[0]]));
  let done = null;

  function render() {
    const el = document.getElementById('setup');
    el.innerHTML = `<div class="wl-grid"></div>
<div class="su-box">
  <div class="mono lbl-ac">GYM OS · CONFIGURATION INITIALE</div>
  <h1 class="su-h">Bienvenue.</h1>
  <p class="muted">Quelques valeurs pour calibrer vos objectifs. Tout reste modifiable dans Paramètres.</p>
  <button class="srow" data-su="name"><span>Prénom</span><b>${U.esc(p().name || '—')}</b></button>
  ${F.map(f => '<button class="srow" data-su="num" data-k="' + f[0] + '"><span>' + f[1] + (f[6] ? '' : ' <small class="muted">(facultatif)</small>') + '</span><b class="' + (U.isNum(p()[f[0]]) ? '' : 'muted') + '">' + fmt(f) + '</b></button>').join('')}
  <button class="btn pri xl" data-su="go" ${ready() ? '' : 'disabled'}>COMMENCER ›</button>
  <button class="btn" data-su="restore">${U.icon('upload')}Restaurer une sauvegarde (JSON)</button>
</div>`;
  }
  async function onClick(e) {
    const b = e.target.closest('[data-su]'); if (!b || b.disabled) return;
    const a = b.dataset.su;
    if (a === 'name') { const v = await U.prompt('Votre prénom', p().name || ''); if (v) { p().name = v; G.store.touchCfg(); } }
    else if (a === 'num') {
      const f = F.find(x => x[0] === b.dataset.k);
      const v = await U.numpad({ title: f[1], unit: f[2], value: p()[f[0]], decimals: f[3], min: f[4], max: f[5], hint: f[7] });
      if (U.isNum(v)) {
        p()[f[0]] = f[3] ? v : Math.round(v);
        if (f[0] === 'heightIn') p().strideCm = Math.round(v * 2.54 * 0.415); // estimation, ajustable
        if (f[0] === 'startWeight' && !G.S.weights.length) G.D.setWeight(U.dayKey(), v);
        G.store.touchCfg();
      }
    }
    else if (a === 'restore') {
      const txt = await U.pickFile('application/json,.json'); if (!txt) return;
      let data = null; try { data = G.store.parseImport(txt); } catch (err) { data = null; }
      if (!data) { U.toast('Fichier non reconnu'); return; }
      G.store.replaceAll(data); U.toast('Sauvegarde restaurée');
      if (ready()) { finish(); return; }
    }
    else if (a === 'go') { finish(); return; }
    render();
  }
  function finish() {
    const el = document.getElementById('setup'); if (el) el.remove();
    G.render(); if (done) done();
  }
  G.setup = {
    needed: () => !ready(),
    show(cb) {
      done = cb;
      const el = document.createElement('div'); el.id = 'setup'; el.className = 'welcome setup ph'; el.style.setProperty('--ph', G.photos.css('accueil', 2000));
      document.body.appendChild(el); el.addEventListener('click', onClick); render();
    }
  };
})(window.G);
