/* GYM OS — logique métier (calculs purs, aucune interface) */
(function (G) {
  'use strict';
  const U = G.U;
  const D = G.D = {};
  const S = () => G.S;

  /* ---------- Poids corporel ---------- */
  D.weightsAsc = () => S().weights.slice().sort((a, b) => a.id < b.id ? -1 : 1);
  D.weightNow = () => { const a = D.weightsAsc(); return a.length ? a[a.length - 1].lb : null; };
  D.weightLast = () => { const a = D.weightsAsc(); return a.length ? a[a.length - 1] : null; };
  D.avgAt = (day, n) => {
    const from = U.shiftDay(day, -(n - 1));
    return U.avg(S().weights.filter(w => w.id >= from && w.id <= day).map(w => w.lb));
  };
  D.trendNow = () => { const a = D.avgAt(U.dayKey(), 7); return a != null ? a : D.weightNow(); };
  // Variation de tendance : moyenne 7 j aujourd'hui vs moyenne 7 j il y a n jours
  D.weightDelta = n => { const t = U.dayKey(); const a = D.avgAt(t, 7), b = D.avgAt(U.shiftDay(t, -n), 7); return a != null && b != null ? a - b : null; };
  D.weightStart = () => { const a = D.weightsAsc(); return a.length ? a[0].lb : S().cfg.profile.startWeight; };
  D.goalProgress = () => {
    const p = S().cfg.profile, start = p.startWeight, cur = D.trendNow();
    if (cur == null || !U.isNum(start) || !U.isNum(p.goalFinal) || start === p.goalFinal) return { pct: 0, cur: null, left: null, left1: null };
    return { pct: U.clamp((start - cur) / (start - p.goalFinal), 0, 1), cur, left: cur - p.goalFinal, left1: cur - p.goal1, m1: U.clamp((start - p.goal1) / (start - p.goalFinal), 0, 1) };
  };
  D.setWeight = (day, lb) => G.store.put('weights', { id: day, lb: U.fix(lb, 1) });

  /* ---------- Musculation ---------- */
  D.exById = id => S().exercises.find(e => e.id === id);
  D.exSorted = () => S().exercises.slice().sort((a, b) => (G.GROUPS.indexOf(a.group) - G.GROUPS.indexOf(b.group)) || (a.o - b.o));
  D.barFor = e => (e && U.isNum(e.bar)) ? e.bar : S().cfg.smith.bar;
  D.workoutsDesc = () => S().workouts.slice().sort((a, b) => b.start - a.start);
  D.durMin = w => Math.max(0, (w.end - w.start) / 60000);
  D.vol = w => U.sum(w.ex.map(x => U.sum(x.sets.map(s => s.w * s.r))));
  D.setsCount = w => U.sum(w.ex.map(x => x.sets.length));
  D.e1rm = (w, r) => r <= 1 ? w : w * (1 + r / 30); // formule d'Epley
  D.weekWorkouts = d => { const s = +U.startOfWeek(d), e = s + 7 * 864e5; return S().workouts.filter(w => w.start >= s && w.start < e).length; };
  D.weekTrainingMin = () => {
    const s = +U.startOfWeek();
    const a = U.sum(S().workouts.filter(w => w.start >= s).map(D.durMin));
    const b = U.sum(S().walks.filter(w => w.start >= s).map(w => w.dur / 60));
    return { smith: a, walk: b, total: a + b };
  };
  D.lastSetsFor = (exId, beforeTs) => {
    for (const w of D.workoutsDesc()) {
      if (beforeTs && w.start >= beforeTs) continue;
      const x = w.ex.find(x => x.exId === exId);
      if (x && x.sets.length) return { date: w.start, sets: x.sets.map(s => ({ w: s.w, r: s.r })) };
    }
    return null;
  };
  D.bestFor = (exId, beforeTs) => {
    let best = null;
    S().workouts.forEach(w => {
      if (beforeTs && w.start >= beforeTs) return;
      w.ex.forEach(x => {
        if (x.exId !== exId) return;
        x.sets.forEach(s => { const e = D.e1rm(s.w, s.r); if (!best || e > best.e) best = { e, w: s.w, r: s.r, date: w.start }; });
      });
    });
    return best;
  };
  D.maxWeightFor = exId => { let m = null; S().workouts.forEach(w => w.ex.forEach(x => { if (x.exId === exId) x.sets.forEach(s => { if (m == null || s.w > m) m = s.w; }); })); return m; };
  // Records : une entrée par exercice et par séance où le 1RM estimé dépasse le meilleur antérieur
  D.allPRs = () => {
    const best = {}, out = [];
    S().workouts.slice().sort((a, b) => a.start - b.start).forEach(w => w.ex.forEach(x => {
      let top = null;
      x.sets.forEach(s => {
        const e = D.e1rm(s.w, s.r), b = best[x.exId];
        if (b != null && e > b + 0.01 && (!top || e > top.e)) top = { exId: x.exId, name: x.name, w: s.w, r: s.r, e, date: w.start, prev: b };
      });
      if (top) out.push(top);
      x.sets.forEach(s => { const e = D.e1rm(s.w, s.r); if (best[x.exId] == null || e > best[x.exId]) best[x.exId] = e; });
    }));
    return out.reverse();
  };
  D.recentPRs = n => D.allPRs().slice(0, n);
  // Programme suggéré : celui effectué il y a le plus longtemps (ou jamais)
  D.suggestProgram = () => {
    const last = {}; S().workouts.forEach(w => { if (w.programId && (!last[w.programId] || w.start > last[w.programId])) last[w.programId] = w.start; });
    const ps = S().programs.filter(p => p.ex.length).sort((a, b) => ((last[a.id] || 0) - (last[b.id] || 0)) || (a.o - b.o));
    return ps.length ? { p: ps[0], last: last[ps[0].id] || null } : null;
  };
  D.groupsLast7 = () => {
    const from = Date.now() - 7 * 864e5, m = {};
    const add = x => { m[x.group] = (m[x.group] || 0) + x.sets.length; };
    S().workouts.forEach(w => { if (w.start >= from) w.ex.forEach(add); });
    if (G.A.workout) G.A.workout.ex.forEach(add);
    return m;
  };
  D.groupLastDate = () => {
    const m = {};
    S().workouts.forEach(w => w.ex.forEach(x => { if (x.sets.length && (!m[x.group] || w.start > m[x.group])) m[x.group] = w.start; }));
    return m;
  };
  // Décomposition des plaques (méthode gloutonne avec les plaques disponibles)
  D.plates = (total, bar) => {
    const per = (total - bar) / 2;
    if (per < 0.01) return { per: Math.max(0, per), list: [], rem: 0 };
    let r = per; const list = [];
    S().cfg.smith.plates.slice().sort((a, b) => b - a).forEach(p => { while (r >= p - 1e-6) { list.push(p); r -= p; } });
    return { per, list, rem: U.fix(r, 2) };
  };
  D.platesTxt = (total, bar) => {
    const p = D.plates(total, bar);
    if (total < bar - 0.01) return 'Sous le poids de la barre (' + U.num(bar) + ' lb)';
    if (!p.list.length) return 'Barre seule · ' + U.num(bar) + ' lb';
    return 'Barre ' + U.num(bar) + ' + 2 × (' + p.list.map(x => U.num(x)).join(' + ') + ')' + (p.rem > 0.01 ? ' · reste ' + U.num(p.rem, 2) + '/côté' : '');
  };

  /* Séance en cours */
  D.makeSessEx = id => {
    const e = D.exById(id); if (!e) return null;
    const last = D.lastSetsFor(id), bar = D.barFor(e), f = last && last.sets[0];
    return { exId: id, name: e.name, group: e.group, bar, tSets: e.sets, tReps: e.reps, rest: e.rest, sets: [], note: '', last,
      cur: f ? { w: f.w, r: f.r } : { w: bar + 2 * (e.perSide || 0), r: e.reps } };
  };
  D.startWorkout = programId => {
    const prog = programId ? S().programs.find(p => p.id === programId) : null;
    G.A.workout = { id: U.uid(), start: Date.now(), programId: prog ? prog.id : null, name: prog ? prog.name : 'Séance libre',
      ex: (prog ? prog.ex : []).map(D.makeSessEx).filter(Boolean), idx: 0, rest: null, rpe: null, lastVal: 0 };
    G.store.saveActive();
  };
  D.curEx = () => { const w = G.A.workout; return w ? w.ex[w.idx] : null; };
  D.validateSet = () => {
    const w = G.A.workout, x = D.curEx(); if (!x) return null;
    const now = Date.now();
    if (now - (w.lastVal || 0) < 900) return null; // anti double-toucher
    w.lastVal = now;
    const set = { w: U.fix(x.cur.w, 2), r: x.cur.r, b: x.bar, ts: now };
    if (w.rpe) set.rpe = w.rpe;
    w.rpe = null;
    // Record ? (historique + séries précédentes de cette séance)
    const hist = D.bestFor(x.exId, w.start);
    let prior = hist ? hist.e : null;
    x.sets.forEach(s => { const e = D.e1rm(s.w, s.r); if (prior == null || e > prior) prior = e; });
    if (hist && D.e1rm(set.w, set.r) > prior + 0.01) set.pr = true;
    x.sets.push(set);
    // Préremplissage de la série suivante à partir de la dernière séance, si l'on suit le même plan
    const i = x.sets.length, L = x.last && x.last.sets;
    if (L && L[i] && L[i - 1] && L[i - 1].w === set.w && L[i - 1].r === set.r) x.cur = { w: L[i].w, r: L[i].r };
    const dur = x.rest || S().cfg.smith.restDefault;
    w.rest = { start: now, end: now + dur * 1000, beeped: false };
    G.store.saveActive();
    return set;
  };
  D.finishWorkout = () => {
    const w = G.A.workout; if (!w) return null;
    const ex = w.ex.filter(x => x.sets.length).map(x => {
      const o = { exId: x.exId, name: x.name, group: x.group, sets: x.sets };
      if (x.note) o.note = x.note;
      return o;
    });
    G.A.workout = null; G.store.saveActive();
    if (!ex.length) return null;
    const lastTs = Math.max.apply(null, ex.map(x => Math.max.apply(null, x.sets.map(s => s.ts))));
    // Fin = maintenant, mais au plus 10 min après la dernière série (séance oubliée ouverte)
    const rec = { id: w.id, start: w.start, end: Math.min(Date.now(), lastTs + 10 * 60000), name: w.name, programId: w.programId, ex };
    rec.vol = D.vol(rec);
    G.store.put('workouts', rec);
    return rec;
  };

  /* ---------- Tapis roulant (calculs à partir des horodatages) ---------- */
  D.kg = () => (D.weightNow() || S().cfg.profile.startWeight || 180) * 0.45359237;
  D.stepsFromKm = km => km * 100000 / (S().cfg.profile.strideCm || 78);
  // segs : [{t, v (km/h), i (%), p (pause)}] ; chaque segment dure jusqu'au suivant (ou maintenant)
  D.walkCalc = (segs, now) => {
    let dur = 0, dist = 0, inc = 0, kcal = 0;
    const kg = D.kg();
    for (let k = 0; k < segs.length; k++) {
      const s = segs[k]; if (s.p) continue;
      const t1 = k + 1 < segs.length ? segs[k + 1].t : now, dt = Math.max(0, (t1 - s.t) / 1000);
      dur += dt; dist += s.v * dt / 3600; inc += s.i * dt;
      const vm = s.v * 1000 / 60; // m/min
      const vo2 = 0.1 * vm + 1.8 * vm * (s.i / 100) + 3.5; // équation ACSM de la marche (mL/kg/min)
      kcal += vo2 * kg / 1000 * 5 * dt / 60;
    }
    return { dur, dist, avgV: dur ? dist / (dur / 3600) : 0, avgI: dur ? inc / dur : 0, kcal, steps: D.stepsFromKm(dist) };
  };
  D.startWalk = (v, i, goal) => { const t = Date.now(); G.A.walk = { id: U.uid(), start: t, v, i, segs: [{ t, v, i }], goal, goalHit: false }; G.store.saveActive(); };
  D.walkPaused = () => { const w = G.A.walk; return !!(w && w.segs[w.segs.length - 1].p); };
  D.walkSet = (v, i) => {
    const w = G.A.walk; if (!w) return;
    w.v = U.fix(U.clamp(v, 0.5, 20), 1); w.i = U.fix(U.clamp(i, 0, 15), 1);
    if (!D.walkPaused()) {
      const now = Date.now(), last = w.segs[w.segs.length - 1];
      if (now - last.t < 2500) { last.v = w.v; last.i = w.i; } else w.segs.push({ t: now, v: w.v, i: w.i });
    }
    G.store.saveActive();
  };
  D.walkToggle = () => {
    const w = G.A.walk; if (!w) return;
    const t = Date.now();
    w.segs.push(D.walkPaused() ? { t, v: w.v, i: w.i } : { t, v: 0, i: 0, p: true });
    G.store.saveActive();
  };
  D.walkLive = () => { const w = G.A.walk; return w ? D.walkCalc(w.segs, Date.now()) : null; };
  D.walkGoalPct = (w, c) => !w.goal ? null : w.goal.t === 'min' ? c.dur / 60 / w.goal.v : c.dist / w.goal.v;
  D.finishWalk = extra => {
    const w = G.A.walk; if (!w) return null;
    const now = Date.now(), c = D.walkCalc(w.segs, now);
    G.A.walk = null; G.store.saveActive();
    if (c.dur < 30) return null;
    const rec = { id: w.id, start: w.start, end: now, dur: Math.round(c.dur), dist: U.fix(c.dist, 3), avgV: U.fix(c.avgV, 2), avgI: U.fix(c.avgI, 1),
      steps: Math.round(c.steps), kcalEst: Math.round(c.kcal), kcal: null, hr: null, goal: w.goal || null };
    Object.assign(rec, extra || {});
    G.store.put('walks', rec);
    return rec;
  };
  D.walksDesc = () => S().walks.slice().sort((a, b) => b.start - a.start);
  D.walkTotalsOn = day => {
    const a = S().walks.filter(w => U.dayKey(w.start) === day);
    return { n: a.length, dist: U.sum(a.map(w => w.dist)), dur: U.sum(a.map(w => w.dur)), steps: U.sum(a.map(w => w.steps)) };
  };
  D.lastSession = () => {
    const a = D.workoutsDesc()[0], b = D.walksDesc()[0];
    if (!a && !b) return null;
    if (!b || (a && a.start > b.start)) return { type: 'smith', s: a };
    return { type: 'walk', s: b };
  };

  /* ---------- Pas (sans double comptage) ----------
     Si le total de la montre Garmin est saisi pour la journée, il fait foi (la montre compte déjà les pas du tapis).
     Sinon, on affiche l'estimation des séances de tapis de la journée. */
  D.stepsOn = day => {
    const r = S().recovery.find(r => r.id === day);
    if (r && U.isNum(r.steps)) return { v: r.steps, src: 'garmin' };
    let t = D.walkTotalsOn(day).steps;
    if (day === U.dayKey() && G.A.walk) t += D.walkLive().steps;
    return { v: t, src: t ? 'tapis' : 'aucune' };
  };

  /* ---------- Nutrition ---------- */
  D.foodById = id => S().foods.find(f => f.id === id);
  D.foodLabel = f => f.name + (f.state ? ' (' + f.state + ')' : '');
  D.macro = (f, g) => ({ kcal: f.kcal * g / 100, p: f.p * g / 100, c: f.c * g / 100, f: f.f * g / 100 });
  D.dayLog = day => S().foodLog.filter(f => f.day === day).sort((a, b) => a.ts - b.ts);
  D.dayTotals = day => {
    const l = D.dayLog(day), w = S().water.find(x => x.id === day);
    return { kcal: U.sum(l.map(x => x.kcal)), p: U.sum(l.map(x => x.p)), c: U.sum(l.map(x => x.c)), f: U.sum(l.map(x => x.f)), water: w ? w.ml : 0, n: l.length };
  };
  D.logFood = (day, food, g) => {
    const m = D.macro(food, g);
    return G.store.put('foodLog', { id: U.uid(), day, foodId: food.id, name: D.foodLabel(food), g, kcal: U.fix(m.kcal, 1), p: U.fix(m.p, 1), c: U.fix(m.c, 1), f: U.fix(m.f, 1), ts: Date.now() });
  };
  D.addWater = (day, ml) => {
    const w = S().water.find(x => x.id === day) || { id: day, ml: 0 };
    w.ml = Math.max(0, (w.ml || 0) + ml);
    G.store.put('water', w);
  };

  /* ---------- Récupération ---------- */
  D.recOn = day => S().recovery.find(r => r.id === day) || null;
  D.setRec = (day, field, val) => {
    const r = Object.assign({ id: day }, D.recOn(day) || {});
    if (val === null || val === undefined) delete r[field]; else r[field] = val;
    G.store.put('recovery', r);
  };

  /* ---------- Agrégats statistiques ---------- */
  D.weekStarts = n => { const s = U.startOfWeek(), a = []; for (let i = n - 1; i >= 0; i--) a.push(U.addDays(s, -7 * i)); return a; };
  D.inRange = (ts, a, b) => ts >= +a && ts < +b;
  D.periodStats = (from, to) => {
    const ws = S().workouts.filter(w => D.inRange(w.start, from, to)), wk = S().walks.filter(w => D.inRange(w.start, from, to));
    const days = []; for (let d = new Date(from); d < to && d <= new Date(); d = U.addDays(d, 1)) days.push(U.dayKey(d));
    const steps = days.map(k => D.stepsOn(k)).filter(s => s.src !== 'aucune').map(s => s.v);
    const kc = days.map(k => D.dayTotals(k)).filter(t => t.n).map(t => t.kcal);
    const wStart = D.avgAt(U.dayKey(from), 7), wEnd = D.avgAt(U.dayKey(U.addDays(Math.min(+to, Date.now()), -1)), 7);
    const wdur = U.sum(wk.map(w => w.dur)), wdist = U.sum(wk.map(w => w.dist));
    return { sessions: ws.length, vol: U.sum(ws.map(w => w.vol || D.vol(w))), smithMin: U.sum(ws.map(D.durMin)), walks: wk.length, km: wdist, walkMin: wdur / 60,
      avgV: wdur ? wdist / (wdur / 3600) : null, steps: U.avg(steps), kcal: U.avg(kc), wDelta: wStart != null && wEnd != null ? wEnd - wStart : null };
  };
  D.e1rmSeries = exId => S().workouts.slice().sort((a, b) => a.start - b.start).map(w => {
    const x = w.ex.find(x => x.exId === exId); if (!x || !x.sets.length) return null;
    return [w.start, Math.max.apply(null, x.sets.map(s => D.e1rm(s.w, s.r)))];
  }).filter(Boolean);
  D.activityByDay = () => {
    const m = {};
    S().workouts.forEach(w => { const k = U.dayKey(w.start); m[k] = (m[k] || 0) | 2; });
    S().walks.forEach(w => { const k = U.dayKey(w.start); m[k] = (m[k] || 0) | 1; });
    return m;
  };
})(window.G);
