/* GYM OS — photos d'ambiance (urbain, tech, sport)
   Par défaut : photos Unsplash (licence Unsplash, usage libre), mises en cache par le service worker pour le hors ligne.
   Chaque emplacement peut être remplacé par une photo de l'appareil (redimensionnée, gardée sur cet appareil seulement).
   Si une photo ne charge pas, l'interface garde son dégradé : rien ne casse. */
(function (G) {
  'use strict';
  const U = G.U;
  const UNS = id => 'https://images.unsplash.com/photo-' + id;
  const DEF = {
    accueil: [UNS('1758404196311-70c62a445e9c'), UNS('1757445060456-c2194994d381'), UNS('1610631210464-d3df3b970de4')], // villes la nuit
    smith: [UNS('1778828494354-9b717d36dc99'), UNS('1689514226984-15f849652eaa')],   // gym sombre, barre
    tapis: [UNS('1705468616275-616b7c01d317')]                                          // course de nuit en ville
  };
  const SLOTS = [['accueil', 'Écran d’accueil'], ['smith', 'Carte Smith Machine'], ['tapis', 'Carte tapis roulant']];
  const KEY = s => 'gymos.photo.' + s;
  const day = () => Math.floor(U.startOfDay() / 864e5);

  function own(slot) { try { return localStorage.getItem(KEY(slot)); } catch (e) { return null; } }

  G.photos = {
    SLOTS,
    // URL CSS prête à l'emploi : photo perso, sinon photo par défaut du jour
    url(slot, w) {
      const o = own(slot); if (o) return o;
      const a = DEF[slot] || []; if (!a.length) return '';
      return a[day() % a.length] + '?w=' + (w || 1600) + '&q=70&auto=format&fit=crop';
    },
    css(slot, w) { const u = G.photos.url(slot, w); return u ? "url('" + u + "')" : 'none'; },
    isOwn: slot => !!own(slot),
    // Préchargement : le service worker garde les photos pour le mode hors ligne
    warm() { SLOTS.forEach(s => (DEF[s[0]] || []).forEach(u => { const i = new Image(); i.src = u + '?w=1600&q=70&auto=format&fit=crop'; })); },
    async pick(slot) {
      const f = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files && i.files[0]); i.click(); });
      if (!f) return false;
      const url = URL.createObjectURL(f);
      try {
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const max = 1600, r = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', 0.72);
        localStorage.setItem(KEY(slot), data);
        return true;
      } catch (e) { U.toast('Photo trop lourde ou illisible'); return false; }
      finally { URL.revokeObjectURL(url); }
    },
    reset(slot) { try { localStorage.removeItem(KEY(slot)); } catch (e) { /* */ } }
  };
})(window.G);
