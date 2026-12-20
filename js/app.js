/* GYM OS — démarrage, routeur, délégation d'événements, minuteries globales, PWA */
(function (G) {
  'use strict';
  const U = G.U, D = G.D;
  G.VERSION = '1.4.2';

  const routes = {
    '': 'dash', 'smith': 'smith', 'smith/run': 'smithRun', 'tread': 'tread', 'tread/run': 'treadRun',
    'weight': 'weight', 'nutrition': 'nutrition', 'foods': 'foods', 'meals': 'meals', 'recovery': 'recovery',
    'stats': 'stats', 'history': 'history', 'settings': 'settings', 'exercises': 'exercises', 'programs': 'programs'
  };
  let cur = null, curKey = '';

  G.go = h => { if (location.hash === h) G.render(); else location.hash = h; };
  G.render = () => {
    const v = document.getElementById('view');
    const st = v.querySelector('.scroll'), top = st ? st.scrollTop : 0; // conserve le défilement lors d'un rafraîchissement
    v.className = cur.cls || '';
    v.innerHTML = cur.render();
    if (cur.mount) cur.mount(v);
    const st2 = v.querySelector('.scroll'); if (st2 && top) st2.scrollTop = top;
  };
  function route() {
    const key = location.hash.replace(/^#\/?/, '');
    const name = routes[key] != null ? routes[key] : 'dash';
    U.closeAllSheets();
    const changed = key !== curKey;
    curKey = key; cur = G.views[name];
    G.render();
    if (changed) { const s = document.querySelector('#view .scroll'); if (s) s.scrollTop = 0; }
    G.wake.update();
  }
  G.acts = {
    go: el => G.go(el.dataset.to)
  };

  /* Délégation : [data-act] → feuille ouverte, puis vue courante, puis actions globales */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const a = el.dataset.act;
    if (a === 'sheet-close') { U.closeSheet(); return; }
    const top = U.topSheet(), inSheet = !!el.closest('#sheet');
    let fn = inSheet && top && top.acts ? top.acts[a] : null;
    if (!fn && !inSheet && cur.acts) fn = cur.acts[a];
    if (!fn) fn = G.acts[a];
    if (fn) { try { const r = fn(el, e); if (r && r.catch) r.catch(err => { console.error(err); U.toast('Erreur : ' + err.message); }); } catch (err) { console.error(err); U.toast('Erreur : ' + err.message); } }
  });
  document.addEventListener('input', e => { const b = e.target.dataset && e.target.dataset.bind, top = U.topSheet(); if (b && top) top.data[b] = e.target.value; });
  document.addEventListener('touchstart', U.unlockAudio, { passive: true });
  document.addEventListener('pointerdown', U.unlockAudio, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && U.topSheet()) U.closeSheet(); });

  /* ---------- Minuteries : tout est recalculé depuis les horodatages (verrouillage d'écran sans perte) ---------- */
  function globalTick() {
    const A = G.A, now = Date.now();
    const w = A.workout;
    if (w && w.rest && now >= w.rest.end) {
      const late = now - w.rest.end;
      w.rest = null; G.store.saveActive();
      if (late < 5000) U.beep(3);
      if (cur === G.views.smithRun) G.render();
    }
    const wk = A.walk;
    if (wk && wk.goal && !wk.goalHit) {
      const c = D.walkLive();
      if (D.walkGoalPct(wk, c) >= 1) { wk.goalHit = true; G.store.saveActive(); U.beep(2); U.toast('Objectif de marche atteint'); }
    }
    if (cur && cur.tick) cur.tick();
  }

  /* ---------- Maintien de l'écran allumé (Screen Wake Lock, Safari 16.4+) ---------- */
  let lock = null;
  G.wake = {
    update: async () => {
      const mode = G.dev.wake, want = document.visibilityState === 'visible' && (mode === 'always' || (mode === 'session' && (G.A.workout || G.A.walk)));
      try {
        if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
        else if (!want && lock) { await lock.release(); lock = null; }
      } catch (e) { lock = null; }
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { G.store.flush(); G.store.saveActive(); G.welcome.markHidden(); }
    else { G.render(); G.wake.update(); G.sync.schedule(); G.welcome.maybeShow(false); G.integrations.garmin.auto(); }
  });
  window.addEventListener('pagehide', () => { G.store.flush(); G.store.saveActive(); });
  let rz = null;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!U.topSheet()) G.render(); }, 200); });
  window.addEventListener('online', () => G.sync.schedule());
  G.onSynced = () => { if (!U.topSheet() && cur !== G.views.smithRun && cur !== G.views.treadRun) G.render(); };

  /* ---------- Démarrage ---------- */
  G.store.load();
  window.addEventListener('hashchange', route);
  route();
  if (G.setup.needed()) G.setup.show(() => G.welcome.maybeShow(true));
  else G.welcome.maybeShow(true);
  setInterval(globalTick, 250);
  if (G.sync.configured() && G.dev.sync.auto && navigator.onLine) setTimeout(() => G.sync.run().then(G.onSynced).catch(() => {}), 1500);
  setTimeout(() => G.integrations.garmin.auto(), 4000);
  setTimeout(() => G.photos.warm(), 2500);

  /* Mises à jour : on vérifie au lancement et à chaque retour dans l'appli.
     Dès qu'une nouvelle version prend le relais, l'appli se recharge seule (jamais pendant une séance). */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.GYMOS_NO_SW) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false, pending = false;
    const doReload = () => { if (reloading) return; if (G.A.workout || G.A.walk) { pending = true; return; } reloading = true; G.store.flush(); location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) doReload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      G.swReg = reg;
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { reg.update().catch(() => {}); if (pending && !G.A.workout && !G.A.walk) doReload(); } });
    }).catch(() => {});
  }
  G.forceUpdate = async () => {
    G.store.flush(); G.store.saveActive();
    try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } catch (e) { /* */ }
    try { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.indexOf('photos') < 0).map(k => caches.delete(k))); } catch (e) { /* */ }
    location.reload();
  };
})(window.G);
