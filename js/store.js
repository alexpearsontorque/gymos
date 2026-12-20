/* GYM OS — persistance, sauvegarde, fusion, export, synchronisation
   - Données synchronisées : G.S (localStorage « gymos.data.v1 »)
   - Séance en cours (propre à l'appareil) : G.A (« gymos.active.v1 »), écrite immédiatement
   - Réglages de l'appareil (sync, écran) : G.dev (« gymos.device.v1 »)
   Chaque enregistrement porte un id stable et un horodatage u (dernière modification).
   Les suppressions laissent une « pierre tombale » (S.deleted) pour que la fusion entre appareils soit fiable. */
(function (G) {
  'use strict';
  const U = G.U;
  const KEY = 'gymos.data.v1', BK = 'gymos.backup.v1', ACT = 'gymos.active.v1', DEV = 'gymos.device.v1';
  const COLL = ['exercises', 'programs', 'workouts', 'walks', 'weights', 'foods', 'meals', 'foodLog', 'water', 'recovery'];
  G.GROUPS = ['Pectoraux', 'Dos', 'Épaules', 'Trapèzes', 'Bras', 'Jambes', 'Ischios et fessiers', 'Mollets', 'Tronc'];

  function defaults() {
    const t = 1; // u très ancien : toute modification réelle l'emporte lors d'une fusion
    const ex = [
      ['ex-bench', 'Développé couché', 'Pectoraux', 3, 10, 90],
      ['ex-incline', 'Développé incliné', 'Pectoraux', 3, 10, 90],
      ['ex-close', 'Développé couché prise serrée', 'Bras', 3, 10, 90],
      ['ex-ohp', 'Développé militaire', 'Épaules', 3, 10, 90],
      ['ex-squat', 'Squat', 'Jambes', 3, 10, 120],
      ['ex-lunge', 'Fentes', 'Jambes', 3, 10, 90],
      ['ex-rdl', 'Soulevé de terre roumain', 'Ischios et fessiers', 3, 10, 120],
      ['ex-row', 'Rowing', 'Dos', 3, 10, 90],
      ['ex-curl', 'Curl à la barre (drag curl)', 'Bras', 3, 12, 60],
      ['ex-shrug', "Haussements d'épaules", 'Trapèzes', 3, 12, 60],
      ['ex-calf', 'Élévations des mollets', 'Mollets', 3, 15, 60]
    ].map((e, i) => ({ id: e[0], name: e[1], group: e[2], sets: e[3], reps: e[4], rest: e[5], bar: null, perSide: 0, notes: '', o: i, u: t }));
    const pg = [
      ['pg-push', 'Pectoraux et triceps', ['ex-bench', 'ex-incline', 'ex-close']],
      ['pg-pull', 'Dos et biceps', ['ex-row', 'ex-curl', 'ex-shrug']],
      ['pg-legs', 'Jambes', ['ex-squat', 'ex-lunge', 'ex-rdl', 'ex-calf']],
      ['pg-shoulders', 'Épaules', ['ex-ohp', 'ex-shrug']],
      ['pg-full', 'Full body', ['ex-squat', 'ex-bench', 'ex-row', 'ex-ohp', 'ex-rdl']]
    ].map((p, i) => ({ id: p[0], name: p[1], ex: p[2], o: i, u: t }));
    // Valeurs nutritionnelles de référence par 100 g (approximatives, type USDA) — modifiables
    const fd = [
      ['fd-chicken-raw', 'Poitrine de poulet', 'cru', 120, 22.5, 0, 2.6],
      ['fd-chicken-ckd', 'Poitrine de poulet', 'cuit', 165, 31, 0, 3.6],
      ['fd-rice-raw', 'Riz brun', 'cru', 370, 7.9, 77, 2.9],
      ['fd-rice-ckd', 'Riz brun', 'cuit', 123, 2.7, 25.6, 1],
      ['fd-veg', 'Légumes vapeur (mélange)', 'cuit', 65, 2.9, 13, 0.2],
      ['fd-broc', 'Brocoli vapeur', 'cuit', 35, 2.4, 7.2, 0.4],
      ['fd-egg', 'Œufs entiers', 'cru', 143, 12.6, 0.7, 9.5],
      ['fd-yog', 'Yogourt grec 0 %', '', 59, 10.3, 3.6, 0.4],
      ['fd-apple', 'Pomme', '', 52, 0.3, 13.8, 0.2],
      ['fd-banana', 'Banane', '', 89, 1.1, 22.8, 0.3],
      ['fd-berries', 'Bleuets', '', 57, 0.7, 14.5, 0.3],
      ['fd-beef-raw', 'Bœuf haché extra-maigre', 'cru', 137, 21.4, 0, 5],
      ['fd-beef-ckd', 'Bœuf haché extra-maigre', 'cuit', 164, 25.4, 0, 6.4],
      ['fd-salmon-raw', 'Saumon', 'cru', 208, 20.4, 0, 13.4],
      ['fd-cod-ckd', 'Morue / aiglefin', 'cuit', 105, 22.8, 0, 0.9]
    ].map((f, i) => ({ id: f[0], name: f[1], state: f[2], kcal: f[3], p: f[4], c: f[5], f: f[6], fav: true, o: i, u: t }));
    return {
      v: 1,
      cfg: {
        u: t,
        profile: { name: '', age: null, heightIn: null, startWeight: null, goal1: null, goalFinal: null, sessionsPerWeek: 4, sessionMin: 30, stepsGoal: 12500, strideCm: 75 }, // profil saisi au premier lancement
        smith: { bar: 15, plates: [45, 35, 25, 10, 5, 2.5], restDefault: 90 },
        settings: { sound: true, welcome: true },
        nut: { kcal: 2200, p: 190, c: 200, f: 70, water: 3000 }
      },
      deleted: {},
      exercises: ex, programs: pg, workouts: [], walks: [], weights: [],
      foods: fd, meals: [], foodLog: [], water: [], recovery: []
    };
  }

  function fill(target, def) { // complète les clés manquantes (migration douce)
    Object.keys(def).forEach(k => {
      if (target[k] === undefined) target[k] = JSON.parse(JSON.stringify(def[k]));
      else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && typeof target[k] === 'object' && !Array.isArray(target[k])) fill(target[k], def[k]);
    });
  }
  function migrate(S) {
    const d = defaults();
    if (!S.cfg) S.cfg = d.cfg; else fill(S.cfg, d.cfg);
    if (!S.deleted || Array.isArray(S.deleted)) S.deleted = {};
    COLL.forEach(c => { if (!Array.isArray(S[c])) S[c] = d[c] || []; });
    S.v = 1;
    return S;
  }

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) {
    try { localStorage.setItem(k, v); return true; }
    catch (e) { U.toast('Espace de stockage plein : exportez vos données (Paramètres)'); return false; }
  }

  const store = G.store = { COLL };
  let timer = null;

  store.load = () => {
    let S = null;
    const raw = read(KEY);
    if (raw) { try { S = JSON.parse(raw); } catch (e) { S = null; } }
    if (!S) { // tentative depuis la sauvegarde automatique
      const b = read(BK);
      if (b) { try { S = JSON.parse(b).data; } catch (e) { S = null; } }
    }
    G.S = migrate(S || defaults());
    try { G.A = JSON.parse(read(ACT)) || {}; } catch (e) { G.A = {}; }
    try { G.dev = JSON.parse(read(DEV)) || {}; } catch (e) { G.dev = {}; }
    fill(G.dev, { sync: { url: '', token: '', last: 0, auto: true }, wake: 'session' });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  };

  store.flush = () => {
    clearTimeout(timer); timer = null;
    const today = U.dayKey();
    let bk = null; try { bk = JSON.parse(read(BK)); } catch (e) { bk = null; }
    if (!bk || bk.day !== today) { // instantané quotidien (état d'avant la première modification du jour)
      const prev = read(KEY);
      if (prev) write(BK, '{"day":"' + today + '","ts":' + Date.now() + ',"data":' + prev + '}');
    }
    write(KEY, JSON.stringify(G.S));
  };
  store.save = () => { clearTimeout(timer); timer = setTimeout(store.flush, 250); if (G.sync) G.sync.schedule(); };
  store.saveActive = () => write(ACT, JSON.stringify(G.A || {}));
  store.saveDev = () => write(DEV, JSON.stringify(G.dev));

  store.get = (c, id) => G.S[c].find(r => r.id === id);
  store.put = (c, rec) => {
    rec.u = Date.now();
    const a = G.S[c], i = a.findIndex(r => r.id === rec.id);
    if (i >= 0) a[i] = rec; else a.push(rec);
    if (G.S.deleted[rec.id]) delete G.S.deleted[rec.id];
    store.save();
    return rec;
  };
  store.del = (c, id) => {
    G.S[c] = G.S[c].filter(r => r.id !== id);
    G.S.deleted[id] = Date.now();
    store.save();
  };
  store.touchCfg = () => { G.S.cfg.u = Date.now(); store.save(); };

  /* Fusion par enregistrement : le plus récent gagne, les suppressions sont respectées. */
  store.merge = R => {
    if (!R || !R.cfg) throw new Error('Fichier invalide');
    R = migrate(JSON.parse(JSON.stringify(R)));
    const S = G.S, del = Object.assign({}, R.deleted);
    Object.keys(S.deleted).forEach(k => { if (!del[k] || del[k] < S.deleted[k]) del[k] = S.deleted[k]; });
    COLL.forEach(c => {
      const m = new Map();
      R[c].forEach(r => m.set(r.id, r));
      S[c].forEach(r => { const o = m.get(r.id); if (!o || (r.u || 0) >= (o.u || 0)) m.set(r.id, r); });
      S[c] = Array.from(m.values()).filter(r => !(del[r.id] && del[r.id] >= (r.u || 0)));
    });
    S.deleted = del;
    if ((R.cfg.u || 0) > (S.cfg.u || 0)) S.cfg = R.cfg;
    store.flush();
  };
  store.replaceAll = R => { if (!R || !R.cfg) throw new Error('Fichier invalide'); G.S = migrate(R); store.flush(); };
  store.reset = () => { G.S = defaults(); G.A = {}; store.saveActive(); store.flush(); };
  store.backupInfo = () => { try { const b = JSON.parse(read(BK)); return b ? { ts: b.ts, day: b.day } : null; } catch (e) { return null; } };
  store.restoreBackup = () => { const b = JSON.parse(read(BK)); G.S = migrate(b.data); write(KEY, JSON.stringify(G.S)); };

  /* ---------- Exports ---------- */
  store.exportJSON = () => JSON.stringify({ app: 'GYM OS', format: 1, exported: new Date().toISOString(), data: G.S }, null, 1);
  store.parseImport = txt => { const j = JSON.parse(txt); return j && j.data && j.data.cfg ? j.data : (j && j.cfg ? j : null); };
  const iso = ts => { const d = new Date(ts); return U.dayKey(d) + ' ' + U.timeHM(d); };
  store.csv = {
    musculation: () => {
      const rows = [];
      G.S.workouts.slice().sort((a, b) => a.start - b.start).forEach(w => w.ex.forEach(x => x.sets.forEach((s, i) =>
        rows.push([iso(w.start), w.name, x.name, x.group, i + 1, s.w, s.r, s.b, s.rpe || '', U.fix(s.w * s.r, 1)]))));
      return U.toCSV(['date', 'seance', 'exercice', 'groupe', 'serie', 'poids_total_lb', 'reps', 'barre_lb', 'rpe', 'volume_lb'], rows);
    },
    marche: () => U.toCSV(['date', 'duree_min', 'distance_km_est', 'vitesse_moy_kmh', 'inclinaison_moy_pct', 'pas_est', 'fc_moy', 'calories', 'calories_source'],
      G.S.walks.slice().sort((a, b) => a.start - b.start).map(w => [iso(w.start), U.fix(w.dur / 60, 1), U.fix(w.dist, 3), U.fix(w.avgV, 2), U.fix(w.avgI, 1), Math.round(w.steps || 0), w.hr || '', Math.round(U.isNum(w.kcal) ? w.kcal : w.kcalEst || 0), U.isNum(w.kcal) ? 'saisie' : 'estimation'])),
    poids: () => U.toCSV(['date', 'poids_lb'], G.S.weights.slice().sort((a, b) => a.id < b.id ? -1 : 1).map(w => [w.id, w.lb])),
    nutrition: () => U.toCSV(['date', 'aliment', 'grammes', 'kcal', 'proteines_g', 'glucides_g', 'lipides_g'],
      G.S.foodLog.slice().sort((a, b) => a.ts - b.ts).map(f => [f.day, f.name, f.g, U.fix(f.kcal, 0), U.fix(f.p, 1), U.fix(f.c, 1), U.fix(f.f, 1)])),
    recuperation: () => U.toCSV(['date', 'sommeil_h', 'body_battery', 'fc_repos', 'vfc_ms', 'stress', 'energie', 'pas_totaux'],
      G.S.recovery.slice().sort((a, b) => a.id < b.id ? -1 : 1).map(r => [r.id, U.isNum(r.sleep) ? U.fix(r.sleep / 60, 2) : '', r.bb, r.rhr, r.hrv, r.stress, r.energy, r.steps]))
  };

  /* ---------- Synchronisation (serveur PHP fourni dans /api) ---------- */
  let syncing = false, syncTimer = null;
  G.sync = {
    configured: () => !!(G.dev.sync.url && G.dev.sync.token),
    run: async () => {
      const s = G.dev.sync;
      if (!s.url || !s.token) throw new Error('Synchronisation non configurée');
      if (syncing) return;
      syncing = true;
      try {
        const h = { 'X-Gym-Token': s.token, 'Content-Type': 'application/json' };
        const r = await fetch(s.url, { headers: h, cache: 'no-store' });
        if (!r.ok) throw new Error('Serveur : erreur ' + r.status);
        const j = await r.json();
        if (j && j.data) store.merge(j.data);
        const p = await fetch(s.url, { method: 'POST', headers: h, body: JSON.stringify({ data: G.S }) });
        if (!p.ok) throw new Error('Serveur : erreur ' + p.status);
        s.last = Date.now(); store.saveDev();
      } finally { syncing = false; }
    },
    schedule: () => { // synchro automatique discrète, 20 s après la dernière modification
      if (!G.sync.configured() || !G.dev.sync.auto) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => { if (navigator.onLine) G.sync.run().then(() => { if (G.onSynced) G.onSynced(); }).catch(() => {}); }, 20000);
    }
  };
})(window.G);
