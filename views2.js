/* views2.js — éditeur, setlists, réglages, aide, import. */
(function () {
  'use strict';
  var K = window.Carnet, C = window.Chords, V = window.VuesInternes;
  var Vues = window.Vues = window.Vues || {};
  var state = K.state, esc = K.esc, toast = K.toast, clamp = K.clamp;
  var app = document.getElementById('app');
  var go = V.go, vide = V.vide;

  /* ------------------------------------------------------------- éditeur */

  Vues.editeur = function () {
    var p = V.route().params;
    var creation = p.id === 'new';
    var s = creation ? K.nouvelleChanson() : K.trouver(p.id);
    if (!s) { app.innerHTML = vide('Chanson introuvable.', '<a href="#/">Retour au carnet</a>'); return; }
    if (K.estGroupe(s)) {
      app.innerHTML = vide('Chanson du répertoire du groupe.',
        'Elle est en lecture seule ici. Ouvre-la et fais « Copier » pour en garder ta version.');
      return;
    }
    var brouillon = Object.assign({}, s, { tags: (s.tags || []).slice() });

    var h = '<form class="editeur" id="form-ed" autocomplete="off">' +
      '<input class="champ-titre" name="titre" placeholder="Titre de la chanson" value="' + esc(brouillon.titre) + '">' +
      '<div class="champs">' +
      champ('auteur', 'Auteur · paroles', brouillon.auteur, 'text', 'Qui l’a écrite ?') +
      champ('cle', 'Tonalité', brouillon.cle, 'text', 'Am, C, F#m…') +
      champ('bpm', 'Tempo', brouillon.bpm, 'number', 'bpm') +
      champ('capo', 'Capo', brouillon.capo || '', 'number', '0') +
      champ('duree', 'Durée', K.ecrireDuree(brouillon.duree), 'text', '3:45') +
      champ('tags', 'Tags', (brouillon.tags || []).join(', '), 'text', 'concert, nouvelle, à finir') +
      '</div>' +
      '<label class="champ"><span>Qui fait quoi</span>' +
      '<input name="roles" type="text" value="' + esc(brouillon.roles || '') + '" ' +
      'placeholder="chant : … · solo : … · chœurs : …"></label>' +
      '<label class="champ"><span>Lien de l’instru</span>' +
      '<input name="instru" type="text" inputmode="url" spellcheck="false" ' +
      'value="' + esc(brouillon.instru || '') + '" ' +
      'placeholder="https://www.youtube.com/watch?v=…"></label>' +
      '<div class="outils-ed">' +
      '<button type="button" class="b" data-ed="accord">[ accord ]</button>' +
      '<button type="button" class="b" data-ed="partie">## partie</button>' +
      '<button type="button" class="b" data-ed="indic">&gt; indication</button>' +
      '<button type="button" class="b" data-ed="feuille">Coller une feuille</button>' +
      '<button type="button" class="b" data-ed="tap">♩ taper le tempo</button>' +
      '<button type="button" class="b" data-ed="cle">Tonalité ?</button>' +
      '<div class="grow"></div>' +
      '<button type="button" class="b" data-ed="apercu">Aperçu</button>' +
      '<a class="b" href="#/aide/ecrire" target="_self">Syntaxe ?</a>' +
      '</div>' +
      '<div class="palette" id="palette"></div>' +
      '<div class="prop" id="prop" hidden></div>' +
      '<div class="zone-ed">' +
      '<textarea id="ta" spellcheck="true" placeholder="## Couplet 1&#10;[Am]Écris ta première ligne [F]ici&#10;[C]et les accords entre [G]crochets">' + esc(brouillon.contenu) + '</textarea>' +
      '<div class="apercu" id="apercu" hidden></div>' +
      '</div>' +
      '<div class="actions-ed">' +
      '<button type="submit" class="btn primaire">Enregistrer</button>' +
      '<button type="button" class="btn" data-ed="annuler">Annuler</button>' +
      '<div class="grow"></div>' +
      (creation ? '' : '<button type="button" class="btn danger" data-ed="suppr">Supprimer</button>') +
      '</div></form>';

    app.innerHTML = h;
    var ta = document.getElementById('ta');
    var form = document.getElementById('form-ed');

    function lire() {
      var fd = new FormData(form);
      brouillon.titre = (fd.get('titre') || '').trim();
      brouillon.auteur = (fd.get('auteur') || '').trim();
      brouillon.cle = (fd.get('cle') || '').trim();
      brouillon.bpm = (fd.get('bpm') || '').toString().trim();
      brouillon.capo = parseInt(fd.get('capo'), 10) || 0;
      brouillon.duree = K.lireDuree(fd.get('duree'));
      brouillon.roles = (fd.get('roles') || '').trim();
      brouillon.instru = K.lienSur(fd.get('instru'));
      brouillon.tags = (fd.get('tags') || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      brouillon.contenu = ta.value;
    }

    function majPalette() {
      lire();
      var pal = document.getElementById('palette');
      var accords = diatoniques(brouillon.cle);
      pal.innerHTML = accords.length
        ? '<span class="pl">Accords de ' + esc(brouillon.cle) + ' :</span>' + accords.map(function (a) {
            return '<button type="button" class="pa" data-ins="' + esc(a) + '">' + esc(a) + '</button>';
          }).join('')
        : '<span class="pl">Indique une tonalité pour avoir les accords sous la main.</span>';
      pal.querySelectorAll('[data-ins]').forEach(function (b) {
        b.onclick = function () { inserer('[' + b.dataset.ins + ']'); };
      });
    }

    function inserer(txt, dedans) {
      var d = ta.selectionStart, f = ta.selectionEnd;
      var sel = ta.value.slice(d, f);
      var ins = txt.replace('§', sel);
      ta.value = ta.value.slice(0, d) + ins + ta.value.slice(f);
      var pos = d + (dedans !== undefined ? dedans : ins.length);
      ta.focus(); ta.setSelectionRange(pos, pos);
      majApercu();
    }

    function majApercu() {
      var ap = document.getElementById('apercu');
      if (ap.hidden) return;
      lire();
      ap.innerHTML = '<div class="chanson">' + K.rendu(brouillon, 0) + '</div>';
    }

    app.querySelectorAll('[data-ed]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.ed;
        if (a === 'accord') inserer('[§]', 1);
        else if (a === 'partie') inserer('\n## §\n', 4);
        else if (a === 'indic') inserer('\n> §\n', 3);
        else if (a === 'feuille') collerFeuille(ta, form, majApercu);
        else if (a === 'tap') taperTempo(b, form);
        else if (a === 'cle') {
          lire();
          var devine = window.Conversion && Conversion.devinerTonalite(brouillon.contenu);
          if (!devine) { toast('Pas assez d’accords pour trancher.'); return; }
          form.cle.value = devine;
          form.cle.dispatchEvent(new Event('input', { bubbles: true }));
          toast('Tonalité : ' + devine + '. Corrige si je me trompe.');
        }
        else if (a === 'apercu') {
          var ap = document.getElementById('apercu');
          ap.hidden = !ap.hidden;
          b.classList.toggle('actif', !ap.hidden);
          document.querySelector('.zone-ed').classList.toggle('double', !ap.hidden);
          majApercu();
        } else if (a === 'annuler') {
          history.length > 1 ? history.back() : go('#/');
        } else if (a === 'suppr') {
          if (!confirm('Supprimer « ' + (s.titre || 'Sans titre') + ' » ? C’est définitif sur cet appareil.')) return;
          state.chansons = state.chansons.filter(function (x) { return x.id !== s.id; });
          state.setlists.forEach(function (l) { l.chansons = l.chansons.filter(function (x) { return x !== s.id; }); });
          K.save(); toast('Supprimée.'); go('#/');
        }
      };
    });

    ta.addEventListener('input', majApercu);

    // Une feuille collée depuis ailleurs : on propose, on n'impose pas.
    ta.addEventListener('paste', function () {
      setTimeout(function () {
        majApercu();
        var prop = document.getElementById('prop');
        if (!window.Conversion || !Conversion.ressembleAUneFeuille(ta.value)) { prop.hidden = true; return; }
        prop.hidden = false;
        prop.innerHTML = '<span>On dirait une feuille d’accords à l’ancienne. La convertir ?</span>' +
          '<button type="button" class="b" id="prop-oui">Convertir</button>' +
          '<button type="button" class="b" id="prop-non">Laisser</button>';
        document.getElementById('prop-non').onclick = function () { prop.hidden = true; };
        document.getElementById('prop-oui').onclick = function () {
          appliquerConversion(Conversion.convertirFeuille(ta.value), ta, form);
          prop.hidden = true;
          majApercu();
        };
      }, 0);
    });
    form.addEventListener('input', function (e) {
      if (e.target.name === 'cle') majPalette();
    });

    // Tab insère une tabulation plutôt que de sortir du champ.
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { e.preventDefault(); inserer('    '); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      lire();
      if (!brouillon.titre && !brouillon.contenu.trim()) { toast('Rien à enregistrer.'); return; }
      // Un lien refusé ne doit pas disparaître en silence.
      var saisi = (new FormData(form).get('instru') || '').toString().trim();
      if (saisi && !brouillon.instru) { toast('Ce lien d’instru n’est pas une adresse web — rien n’a été gardé.'); return; }
      brouillon.maj = Date.now();
      if (creation) state.chansons.push(brouillon);
      else Object.assign(s, brouillon);
      K.save();
      toast('Enregistré.');
      go('#/s/' + encodeURIComponent(brouillon.id));
    });

    majPalette();
  };


  /* ------------------------------------------------------------- coller une feuille */

  /** Applique une conversion au brouillon, en ne remplissant que les cases vides. */
  function appliquerConversion(res, ta, form) {
    ta.value = res.texte;
    if (res.meta.capo && !form.capo.value) form.capo.value = res.meta.capo;
    if (res.meta.bpm && !form.bpm.value) form.bpm.value = res.meta.bpm;
    if (res.meta.cle && !form.cle.value) form.cle.value = res.meta.cle;
    if (!form.cle.value) {
      var devine = Conversion.devinerTonalite(res.texte);
      if (devine) form.cle.value = devine;
    }
    form.cle.dispatchEvent(new Event('input', { bubbles: true }));
    var dit = [];
    if (res.converties) dit.push(res.converties + ' ligne' + (res.converties > 1 ? 's' : '') + ' d’accords replacée' + (res.converties > 1 ? 's' : ''));
    if (res.parties) dit.push(res.parties + ' partie' + (res.parties > 1 ? 's' : ''));
    toast(dit.length ? dit.join(', ') + '. Relis quand même.' : 'Rien à convertir ici.');
  }

  function collerFeuille(ta, form, majApercu) {
    var f = document.createElement('div');
    f.className = 'feuille';
    f.innerHTML = '<div class="voile"></div><div class="menu fiche large" style="text-align:left">' +
      '<p class="mt">Coller une feuille d’accords</p>' +
      '<p class="enr-txt">Le format courant : les accords sur une ligne, les paroles ' +
      'juste en dessous. Colle tel quel — les accords retombent sur la bonne syllabe.</p>' +
      '<textarea id="fe-brut" class="notes-set" placeholder="Am          F\nLa première ligne de la chanson"></textarea>' +
      '<div id="fe-apercu"></div>' +
      '<button class="btn primaire large" id="fe-ok" disabled>Convertir et insérer</button>' +
      '<button class="annuler" id="fe-non">Annuler</button></div>';
    document.body.appendChild(f);

    var brut = document.getElementById('fe-brut');
    var zone = document.getElementById('fe-apercu');
    var ok = document.getElementById('fe-ok');
    var fermer = function () { f.remove(); };
    f.querySelector('.voile').onclick = fermer;
    document.getElementById('fe-non').onclick = fermer;

    function rafraichir() {
      var t = brut.value;
      if (!t.trim()) { zone.innerHTML = ''; ok.disabled = true; return; }
      var res = Conversion.convertirFeuille(t);
      ok.disabled = false;
      zone.innerHTML = '<p class="fe-bilan">' +
        (res.converties ? res.converties + ' ligne(s) d’accords replacée(s)' : 'aucune ligne d’accords repérée') +
        (res.parties ? ' · ' + res.parties + ' partie(s)' : '') +
        (res.meta.capo ? ' · capo ' + res.meta.capo : '') +
        (res.meta.cle ? ' · en ' + esc(res.meta.cle) : '') + '</p>' +
        '<div class="chanson apercu-fe">' + K.rendu({ contenu: res.texte, cle: res.meta.cle || '' }, 0) + '</div>';
    }
    brut.addEventListener('input', rafraichir);
    brut.addEventListener('paste', function () { setTimeout(rafraichir, 0); });

    ok.onclick = function () {
      var res = Conversion.convertirFeuille(brut.value);
      if (ta.value.trim()) res.texte = ta.value.replace(/\s+$/, '') + '\n\n' + res.texte;
      appliquerConversion(res, ta, form);
      fermer();
      majApercu();
    };
    setTimeout(function () { brut.focus(); }, 50);
  }

  /** Quatre frappes en rythme valent mieux qu'un chiffre deviné. */
  var frappes = [];
  function taperTempo(bouton, form) {
    var t = Date.now();
    if (frappes.length && t - frappes[frappes.length - 1] > 2500) frappes = [];
    frappes.push(t);
    if (frappes.length < 2) { bouton.textContent = '♩ encore…'; return; }

    var ecarts = [];
    for (var i = 1; i < frappes.length; i++) ecarts.push(frappes[i] - frappes[i - 1]);
    ecarts = ecarts.slice(-6).sort(function (a, b) { return a - b; });
    var median = ecarts[Math.floor(ecarts.length / 2)];
    var bpm = Math.round(60000 / median);
    if (bpm < 30 || bpm > 260) { bouton.textContent = '♩ taper le tempo'; frappes = []; return; }
    form.bpm.value = bpm;
    bouton.textContent = '♩ ' + bpm + ' bpm';
  }

  function champ(nom, label, val, type, ph) {
    return '<label class="champ"><span>' + esc(label) + '</span>' +
      '<input name="' + nom + '" type="' + type + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"' +
      (type === 'number' ? ' inputmode="numeric"' : '') + '></label>';
  }

  // Les accords de la tonalité, pour les avoir à portée de clic.
  function diatoniques(cle) {
    var c = C.parse((cle || '').replace(/m$/, ''));
    if (!c) return [];
    var mineur = /m$/.test(cle || '');
    var degres = mineur
      ? [[0, 'm'], [2, 'dim'], [3, ''], [5, 'm'], [7, 'm'], [8, ''], [10, '']]
      : [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm'], [11, 'dim']];
    var flats = C.prefersFlats(cle, 0);
    return degres.map(function (d) { return C.spell(c.root + d[0], flats) + d[1]; });
  }

  /* ------------------------------------------------------------- setlists */

  Vues.setlists = function () {
    var h = '<div class="rechbar"><h1 class="h1">Setlists</h1><button class="btn primaire" id="new-set">+ Setlist</button></div>';
    if (!state.setlists.length) {
      h += vide('Pas encore de setlist.', 'Une setlist, c’est l’ordre des morceaux pour une répétition ou un concert.');
    } else {
      h += '<ul class="liste">' + state.setlists.map(function (l) {
        return '<li><a href="#/l/' + l.id + '"><span class="t">' + esc(l.nom) + '</span>' +
          '<span class="m">' + l.chansons.length + ' titre' + (l.chansons.length > 1 ? 's' : '') +
          (l.date ? ' · ' + esc(l.date) : '') + '</span></a></li>';
      }).join('') + '</ul>';
    }
    app.innerHTML = h;
    document.getElementById('new-set').onclick = function () {
      var nom = prompt('Nom de la setlist ?', 'Répétition du ' + new Date().toLocaleDateString('fr-FR'));
      if (!nom) return;
      var l = { id: K.uid(), nom: nom.trim(), date: '', chansons: [], notes: '' };
      state.setlists.push(l); K.save(); go('#/l/' + l.id);
    };
  };

  Vues.setlist = function () {
    var l = state.setlists.filter(function (x) { return x.id === V.route().params.id; })[0];
    if (!l) { app.innerHTML = vide('Setlist introuvable.', '<a href="#/sets">Toutes les setlists</a>'); return; }

    var mesure = minuter(l);
    var h = '<div class="titre-ch"><h1 contenteditable="true" id="nom-set">' + esc(l.nom) + '</h1>' +
      '<p class="meta"><input id="date-set" type="text" class="inline" placeholder="date ou lieu" value="' + esc(l.date || '') + '"></p>' +
      (l.chansons.length ? '<p class="meta">' + l.chansons.length + ' titre' + (l.chansons.length > 1 ? 's' : '') +
        (mesure.total ? ' · <b>' + (mesure.manquantes ? 'au moins ' : '') + K.dureeLongue(mesure.total) + '</b>' : '') +
        (mesure.manquantes ? ' · <span class="alerte">' + mesure.manquantes + ' sans durée</span>' : '') +
        '</p>' : '') +
      '</div>';

    if (!l.chansons.length) {
      h += vide('Setlist vide.', 'Ajoute des morceaux ci-dessous.');
    } else {
      h += '<ol class="setliste">' + l.chansons.map(function (id, i) {
        var s = K.trouver(id);
        var titre = s ? (s.titre || 'Sans titre') : 'Chanson supprimée';
        var d = s ? dureeDe(s) : null;
        var meta = s ? [
          s.cle ? 'en ' + s.cle : '', s.bpm ? s.bpm + ' bpm' : '', s.capo ? 'capo ' + s.capo : '',
          d ? (d.estimee ? '~' : '') + K.ecrireDuree(d.sec) : ''
        ].filter(Boolean).join(' · ') : '';
        return '<li><a class="t" href="#/s/' + encodeURIComponent(id) + '?set=' + l.id + '">' + esc(titre) +
          (meta ? ' <span class="m">' + esc(meta) + '</span>' : '') + '</a>' +
          '<span class="ord">' +
          '<button data-up="' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="Monter">▲</button>' +
          '<button data-down="' + i + '"' + (i === l.chansons.length - 1 ? ' disabled' : '') + ' title="Descendre">▼</button>' +
          '<button data-del="' + i + '" title="Retirer">×</button></span></li>';
      }).join('') + '</ol>';
      h += '<p class="centre"><a class="btn primaire" href="#/s/' + encodeURIComponent(l.chansons[0]) + '?set=' + l.id + '">▶ Lancer la setlist</a></p>';
    }

    var dispo = K.toutes().filter(function (s) { return l.chansons.indexOf(s.id) === -1; })
      .sort(function (a, b) { return (a.titre || '').localeCompare(b.titre || '', 'fr'); });
    h += '<h2 class="sect">Ajouter</h2>';
    h += dispo.length
      ? '<ul class="liste compacte ajout">' + dispo.map(function (s) {
          return '<li><button data-add="' + esc(s.id) + '"><span class="t">' + esc(s.titre || 'Sans titre') +
            (K.estGroupe(s) ? ' <span class="badge">groupe</span>' : '') + '</span><span class="plus">+</span></button></li>';
        }).join('') + '</ul>'
      : '<p class="indic">Toutes tes chansons sont déjà dedans.</p>';

    h += '<h2 class="sect">Notes de la soirée</h2>' +
      '<textarea id="notes-set" class="notes-set" placeholder="qui annonce quoi, changements de guitare, à qui on dédie la dernière…">' +
      esc(l.notes || '') + '</textarea>';

    h += '<p class="centre"><button class="btn" id="impr-set">Imprimer la setlist</button> ' +
      '<button class="btn" id="part-set">Partager la setlist</button> ' +
      '<button class="btn danger" id="suppr-set">Supprimer la setlist</button></p>';
    app.innerHTML = h;

    var nom = document.getElementById('nom-set');
    nom.onblur = function () { l.nom = nom.textContent.trim() || 'Sans nom'; K.save(); };
    nom.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); nom.blur(); } };
    var dt = document.getElementById('date-set');
    dt.onchange = function () { l.date = dt.value.trim(); K.save(); };

    app.querySelectorAll('[data-up]').forEach(function (b) {
      b.onclick = function () { var i = +b.dataset.up; echanger(l, i, i - 1); };
    });
    app.querySelectorAll('[data-down]').forEach(function (b) {
      b.onclick = function () { var i = +b.dataset.down; echanger(l, i, i + 1); };
    });
    app.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { l.chansons.splice(+b.dataset.del, 1); K.save(); Vues.setlist(); };
    });
    app.querySelectorAll('[data-add]').forEach(function (b) {
      b.onclick = function () { l.chansons.push(b.dataset.add); K.save(); Vues.setlist(); };
    });
    var notes = document.getElementById('notes-set');
    notes.onchange = function () { l.notes = notes.value; K.save(); };

    document.getElementById('impr-set').onclick = function () { imprimer(l); };

    document.getElementById('part-set').onclick = async function () {
      if (!l.chansons.length) { toast('Setlist vide.'); return; }
      // La setlist voyage avec ses chansons : sinon elle arrive vide chez l'autre.
      var dedans = l.chansons.map(K.trouver).filter(Boolean).map(K.nettoyer);
      var url = await K.lienPartage({ v: 1, setlist: { nom: l.nom, date: l.date }, chansons: dedans });
      if (url.length > 30000) { toast('Trop de morceaux pour un lien : passe par l’export .json.'); return; }
      var r = await K.partager(l.nom, 'Setlist : ' + l.nom, url);
      if (r === 'copie') toast('Lien copié — colle-le dans la conversation du groupe.');
      if (r === 'echec') prompt('Copie ce lien :', url);
    };

    document.getElementById('suppr-set').onclick = function () {
      if (!confirm('Supprimer la setlist « ' + l.nom + ' » ? Les chansons, elles, restent.')) return;
      state.setlists = state.setlists.filter(function (x) { return x.id !== l.id; });
      K.state.setlists = state.setlists;
      K.save(); go('#/sets');
    };
  };


  /** La durée d'un morceau : celle qu'on a saisie, sinon la plus longue prise. */
  function dureeDe(s) {
    if (s.duree) return { sec: s.duree, estimee: false };
    var audio = window.PistesUI && PistesUI.durees[s.id];
    if (audio) return { sec: Math.round(audio), estimee: true };
    return null;
  }

  function minuter(l) {
    var total = 0, manquantes = 0;
    l.chansons.forEach(function (id) {
      var s = K.trouver(id);
      var d = s && dureeDe(s);
      if (d) total += d.sec; else manquantes++;
    });
    return { total: total, manquantes: manquantes };
  }

  /** Le classeur du concert : la liste, puis chaque morceau sur sa page. */
  function imprimer(l) {
    var ancien = document.getElementById('impression');
    if (ancien) ancien.remove();
    var mesure = minuter(l);

    var h = '<div class="page garde">' +
      '<h1>' + esc(l.nom) + '</h1>' +
      '<p class="sous">' + [l.date, l.chansons.length + ' titre' + (l.chansons.length > 1 ? 's' : ''),
        mesure.total ? K.dureeLongue(mesure.total) : ''].filter(Boolean).map(esc).join(' · ') + '</p>' +
      '<ol class="sommaire">' + l.chansons.map(function (id) {
        var s = K.trouver(id);
        if (!s) return '<li>—</li>';
        var d = dureeDe(s);
        return '<li><span>' + esc(s.titre || 'Sans titre') + '</span><span class="pt">' +
          [s.cle ? 'en ' + s.cle : '', s.capo ? 'capo ' + s.capo : '', d ? K.ecrireDuree(d.sec) : '']
            .filter(Boolean).map(esc).join(' · ') + '</span></li>';
      }).join('') + '</ol>' +
      (l.notes ? '<div class="notes-impr"><h3>Notes</h3><p>' + esc(l.notes).replace(/\n/g, '<br>') + '</p></div>' : '') +
      '</div>';

    l.chansons.forEach(function (id) {
      var s = K.trouver(id);
      if (!s) return;
      var meta = [s.auteur, s.cle ? 'en ' + s.cle : '', s.capo ? 'capo ' + s.capo : '',
        s.bpm ? s.bpm + ' bpm' : ''].filter(Boolean).join(' · ');
      h += '<div class="page"><h2>' + esc(s.titre || 'Sans titre') + '</h2>' +
        (meta ? '<p class="sous">' + esc(meta) + '</p>' : '') +
        (s.roles ? '<p class="sous">' + esc(s.roles) + '</p>' : '') +
        '<div class="chanson">' + K.rendu(s, s.transpose || 0) + '</div></div>';
    });

    var zone = document.createElement('div');
    zone.id = 'impression';
    zone.innerHTML = h;
    document.body.appendChild(zone);
    document.body.classList.add('mode-impression');

    var nettoyer = function () {
      document.body.classList.remove('mode-impression');
      var z = document.getElementById('impression');
      if (z) z.remove();
      window.removeEventListener('afterprint', nettoyer);
    };
    window.addEventListener('afterprint', nettoyer);
    setTimeout(function () { window.print(); }, 60);
    setTimeout(nettoyer, 60000);   // filet, si afterprint ne vient jamais
  }

  function echanger(l, a, b) {
    if (b < 0 || b >= l.chansons.length) return;
    var t = l.chansons[a]; l.chansons[a] = l.chansons[b]; l.chansons[b] = t;
    K.save(); Vues.setlist();
  }

  /* ------------------------------------------------------------- réglages */

  Vues.reglages = function () {
    var r = state.reglages;
    var h = '<h1 class="h1">Réglages</h1>';
    h += '<div class="bloc-reglage"><h2>Affichage</h2>' +
      '<label class="ligne-reg">Thème ' +
      '<select id="theme">' + [['auto', 'Automatique'], ['sombre', 'Sombre'], ['clair', 'Clair']].map(function (t) {
        return '<option value="' + t[0] + '"' + (r.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="ligne-reg">Taille du texte <input type="range" id="taille" min="12" max="34" value="' + r.taille + '"><span id="taille-val">' + r.taille + '</span></label>' +
      '<label class="ligne-reg"><input type="checkbox" id="dia"' + (r.diagrammes ? ' checked' : '') + '> Diagrammes d’accords</label>' +
      '</div>';

    h += '<div class="bloc-reglage"><h2>Sauvegarde</h2>' +
      '<p class="aide">Tes chansons vivent dans ce navigateur. Exporte de temps en temps — et partage le fichier au groupe.</p>' +
      '<div class="rangee">' +
      '<button class="btn" id="exp">Exporter tout (.json)</button>' +
      '<button class="btn" id="imp">Importer un fichier</button>' +
      '<button class="btn" id="lien-tout">Lien de partage du carnet</button>' +
      '<input type="file" id="fichier" accept=".json,application/json" hidden>' +
      '</div></div>';

    h += '<div class="bloc-reglage"><h2>Répertoire du groupe</h2>' +
      '<p class="aide">Le dépôt qui sert l’app est <b>public</b> : ce qu’on y dépose en clair ' +
      'est lisible par n’importe qui. Ce bouton fabrique un <code>repertoire.json</code> ' +
      '<b>chiffré</b> — à pousser dans le dépôt. Seul qui a la phrase le lit, dans l’app.</p>' +
      '<div class="rangee">' +
      '<button class="btn" id="chiffrer">Exporter le répertoire chiffré</button>' +
      (localStorage.getItem('carnet.repertoire.cle')
        ? '<button class="btn" id="oublier">Oublier la phrase sur cet appareil</button>' : '') +
      '</div>' +
      '<p class="aide"><b>Choisis une vraie phrase</b> : cinq ou six mots sans rapport entre eux. ' +
      'Qui télécharge le fichier peut essayer des mots de passe chez lui, sans limite — ' +
      'c’est la phrase qui tient, pas le code.</p></div>';

    h += '<div class="bloc-reglage" id="bloc-audio"><h2>Pistes audio</h2>' +
      '<p class="aide" id="poids-audio">Calcul de la place occupée…</p>' +
      '<p class="aide"><b>Les pistes ne sont pas dans l’export .json.</b> Ce sont des fichiers, ' +
      'pas du texte : pour en sauvegarder une, ouvre la chanson, menu ⋯ de la piste → ' +
      '<i>Exporter le fichier</i>.</p></div>';

    h += '<div class="bloc-reglage"><h2>À propos</h2>' +
      '<p class="aide">Carnet ' + K.VERSION + ' · ' + state.chansons.length + ' chanson(s) à toi, ' +
      K.groupe.length + ' dans le répertoire du groupe.</p>' +
      '<p class="aide"><a href="#/aide/ecrire">Comment écrire une chanson →</a></p>' +
      (K.depot ? '<p class="aide"><a href="https://github.com/' + esc(K.depot.owner) + '/' + esc(K.depot.repo) + '" target="_blank" rel="noopener">Le dépôt du groupe sur GitHub →</a></p>' : '') +
      '<p class="aide">Installation : sur téléphone, « Ajouter à l’écran d’accueil ». L’app marche ensuite sans réseau, en répète comme en concert.</p>' +
      '</div>';

    h += '<div class="bloc-reglage danger-zone"><h2>Zone rouge</h2>' +
      '<button class="btn danger" id="vider">Tout effacer sur cet appareil</button></div>';

    app.innerHTML = h;

    if (window.Pistes) {
      Promise.all([Pistes.toutes(), Pistes.poidsTotal()]).then(function (r) {
        var el = document.getElementById('poids-audio');
        if (!el) return;
        el.innerHTML = r[0].length
          ? r[0].length + ' piste(s), ' + Pistes.poids(r[1]) + ' sur cet appareil.'
          : 'Aucune piste enregistrée pour l’instant.';
      }).catch(function () {
        var el = document.getElementById('poids-audio');
        if (el) el.textContent = 'Stockage audio indisponible sur ce navigateur.';
      });
    }

    document.getElementById('theme').onchange = function () {
      r.theme = this.value; K.save(); V.appliquerReglages();
    };
    var tr = document.getElementById('taille');
    tr.oninput = function () {
      r.taille = +tr.value; document.getElementById('taille-val').textContent = tr.value;
      K.save(); V.appliquerReglages();
    };
    document.getElementById('dia').onchange = function () { r.diagrammes = this.checked; K.save(); };

    document.getElementById('exp').onclick = function () {
      K.telecharger('carnet-' + new Date().toISOString().slice(0, 10) + '.json',
        JSON.stringify({ v: 1, exporte: new Date().toISOString(), chansons: state.chansons, setlists: state.setlists }, null, 2));
    };
    var fichier = document.getElementById('fichier');
    document.getElementById('imp').onclick = function () { fichier.click(); };
    fichier.onchange = function () {
      var f = fichier.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var d = JSON.parse(fr.result);
          toast(resumeImport(fusionner(d)));
          go('#/');
        } catch (e) { toast('Fichier illisible.'); }
      };
      fr.readAsText(f);
    };
    document.getElementById('lien-tout').onclick = async function () {
      var url = await K.lienPartage({ v: 1, chansons: state.chansons.map(K.nettoyer) });
      if (url.length > 30000) { toast('Carnet trop gros pour un lien : passe par le fichier .json.'); return; }
      var res = await K.partager('Mon carnet', 'Mes chansons', url);
      if (res === 'copie') toast('Lien copié.');
      if (res === 'echec') prompt('Copie ce lien :', url);
    };
    var bchif = document.getElementById('chiffrer');
    if (bchif) bchif.onclick = function () {
      if (!state.chansons.length) { toast('Aucune chanson à mettre au répertoire.'); return; }
      if (!window.crypto || !crypto.subtle) { toast('Ce navigateur ne sait pas chiffrer.'); return; }
      var p1 = prompt('Phrase du groupe — cinq ou six mots sans rapport entre eux :', '');
      if (!p1) return;
      if (p1.trim().split(/\s+/).length < 4) {
        if (!confirm('Cette phrase est courte, donc cassable hors ligne. Continuer quand même ?')) return;
      }
      if (prompt('Retape-la pour être sûr :', '') !== p1) { toast('Les deux phrases diffèrent.'); return; }
      toast('Chiffrement…');
      var d = { chansons: state.chansons.map(function (c) {
        return Object.assign({ id: K.slugTitre(c.titre) }, K.nettoyer(c));
      }) };
      K.chiffrer(d, p1).then(function (env) {
        K.telecharger('repertoire.json', JSON.stringify(env, null, 2));
        toast(d.chansons.length + ' chanson(s) chiffrées. Pousse ce fichier dans le dépôt.');
      }).catch(function () { toast('Chiffrement impossible.'); });
    };
    var boub = document.getElementById('oublier');
    if (boub) boub.onclick = function () {
      K.oublierCle();
      toast('Phrase oubliée. Le répertoire se reverrouille à la prochaine ouverture.');
      Vues.reglages();
    };

    document.getElementById('vider').onclick = function () {
      if (!confirm('Effacer toutes tes chansons et setlists de cet appareil ? Irréversible.')) return;
      if (!confirm('Vraiment ? Pense à exporter avant.')) return;
      state.chansons.length = 0; state.setlists.length = 0;
      K.save(); toast('Carnet vidé.'); go('#/');
    };
  };

  /* ----------------------------------------------- recevoir une chanson

     Trois cas, et un seul demande une décision. Même titre et même texte :
     elle est déjà là, on ne fait rien. Titre inconnu : on l'ajoute. Même
     titre mais texte différent : c'est une version corrigée, et c'est là
     qu'il faut choisir — remplacer celle du carnet, ou garder les deux. */

  function etatImport(c) {
    var t = (c.titre || '').trim().toLowerCase();
    var memeTexte = null, memeTitre = null;
    state.chansons.forEach(function (x) {
      if ((x.titre || '').trim().toLowerCase() !== t) return;
      if ((x.contenu || '') === (c.contenu || '')) { if (!memeTexte) memeTexte = x; }
      else if (!memeTitre) memeTitre = x;
    });
    if (memeTexte) return { quoi: 'identique', sur: memeTexte };
    if (memeTitre) return { quoi: 'modifiee', sur: memeTitre };
    return { quoi: 'nouvelle', sur: null };
  }

  // Un champ laissé vide dans le lien n'efface jamais ce que tu as rempli
  // ici : la tonalité trouvée à l'oreille survit à une correction du texte.
  var CHAMPS_MAJ = ['auteur', 'cle', 'bpm', 'roles', 'instru'];

  function mettreAJour(x, c) {
    x.contenu = c.contenu || '';
    if (c.titre) x.titre = c.titre;
    CHAMPS_MAJ.forEach(function (k) { if (c[k]) x[k] = c[k]; });
    if (c.capo) x.capo = c.capo;
    if (c.duree) x.duree = c.duree;
    if (c.tags && c.tags.length) x.tags = c.tags.slice();
    x.maj = Date.now();
    // L'id ne bouge pas, et c'est tout l'intérêt : c'est lui que portent tes
    // prises (chansonId) et ton projet de studio. Ton favori et ta
    // transposition ne viennent pas du lien non plus, ils restent.
  }

  /** `choix[i] === 'maj'` remplace la chanson déjà là ; sinon on en ajoute
      une deuxième. Sans `choix` — l'import d'un fichier .json — on n'écrase
      jamais rien : la décision n'a pas été demandée, donc on ne la prend pas. */
  function fusionner(d, choix) {
    var liste = (d && d.chansons) || [];
    var ajout = 0, maj = 0;
    liste.forEach(function (c, i) {
      if (!c || (!c.titre && !c.contenu)) return;
      var e = etatImport(c);
      if (e.quoi === 'identique') return;
      if (e.quoi === 'modifiee' && choix && choix[i] === 'maj') {
        mettreAJour(e.sur, c); maj++; return;
      }
      state.chansons.push(K.nouvelleChanson(Object.assign(K.nettoyer(c), { titre: c.titre || 'Sans titre' })));
      ajout++;
    });
    (d && d.setlists || []).forEach(function (l) {
      if (!l || !l.nom) return;
      if (state.setlists.some(function (x) { return x.nom === l.nom; })) return;
      state.setlists.push({ id: K.uid(), nom: l.nom, date: l.date || '', chansons: [], notes: l.notes || '' });
    });
    K.save();
    return { ajout: ajout, maj: maj };
  }

  function resumeImport(r) {
    var p = [];
    if (r.ajout) p.push(r.ajout + ' chanson' + (r.ajout > 1 ? 's' : '') + ' ajoutée' + (r.ajout > 1 ? 's' : ''));
    if (r.maj) p.push(r.maj + ' mise' + (r.maj > 1 ? 's' : '') + ' à jour');
    return p.length ? p.join(', ') + '.' : 'Déjà dans ton carnet.';
  }

  /* ------------------------------------------------------------- import par lien */

  Vues.import = function () {
    var code = V.route().params.id;
    app.innerHTML = '<p class="indic">Lecture du lien…</p>';
    K.depaqueter(code).then(function (d) {
      var liste = (d && d.chansons) || [];
      if (!liste.length) throw new Error('vide');
      var setl = d && d.setlist;
      var h = '<h1 class="h1">' + (setl
        ? 'On t’a partagé une setlist'
        : 'On t’a partagé ' + (liste.length > 1 ? liste.length + ' chansons' : 'une chanson')) + '</h1>';
      if (setl) {
        h += '<p class="aide"><b>' + esc(setl.nom || 'Sans nom') + '</b>' +
          (setl.date ? ' · ' + esc(setl.date) : '') + ' — ' + liste.length + ' titre' +
          (liste.length > 1 ? 's' : '') + ', dans l’ordre.</p>';
      }
      var etats = liste.map(etatImport);
      var nbMaj = etats.filter(function (e) { return e.quoi === 'modifiee'; }).length;
      var nbNeuf = etats.filter(function (e) { return e.quoi === 'nouvelle'; }).length;
      h += '<ul class="liste imp">' + liste.map(function (s, i) {
        var l = '<li><span class="t">' + esc(s.titre || 'Sans titre') + '</span>' +
          '<span class="m">' + [s.auteur, s.cle ? 'en ' + s.cle : '', s.bpm ? s.bpm + ' bpm' : ''].filter(Boolean).map(esc).join(' · ') + '</span>';
        if (etats[i].quoi === 'identique') {
          l += '<span class="etat">Déjà dans ton carnet, mot pour mot — rien à faire.</span>';
        } else if (etats[i].quoi === 'modifiee') {
          l += '<span class="etat maj">Tu l’as déjà, avec un texte différent.</span>' +
            '<span class="choix">' +
            '<label><input type="radio" name="imp' + i + '" value="maj" checked> Mettre à jour celle du carnet</label>' +
            '<label><input type="radio" name="imp' + i + '" value="deux"> Garder les deux</label>' +
            '</span>';
        }
        return l + '</li>';
      }).join('') + '</ul>';
      if (nbMaj) {
        h += '<p class="aide">Mettre à jour ne crée pas une deuxième chanson : c’est la même qui change de texte. ' +
          '<b>Tes prises, ton projet de studio, ton favori et ta transposition restent attachés.</b> ' +
          'Les champs vides du lien ne touchent pas à ce que tu as rempli ici.</p>';
      }
      h += '<p class="centre"><button class="btn primaire" id="ok-imp">' +
        (setl ? 'Ajouter la setlist'
              : nbMaj ? (nbNeuf ? 'Appliquer à mon carnet' : 'Mettre à jour mon carnet')
                      : 'Ajouter à mon carnet') + '</button> ' +
        '<a class="btn" href="#/">Non merci</a></p>';
      h += '<details class="apercu-import"><summary>Voir avant d’ajouter</summary>' +
        liste.map(function (s) {
          return '<h3>' + esc(s.titre || 'Sans titre') + '</h3><div class="chanson">' + K.rendu(s, 0) + '</div>';
        }).join('') + '</details>';
      app.innerHTML = h;
      document.getElementById('ok-imp').onclick = function () {
        var choix = {};
        etats.forEach(function (e, i) {
          if (e.quoi !== 'modifiee') return;
          var r = app.querySelector('input[name="imp' + i + '"]:checked');
          choix[i] = r ? r.value : 'maj';
        });
        var bilan = fusionner({ chansons: liste }, choix);
        var n = bilan.ajout;
        if (setl) {
          var ids = liste.map(function (c) {
            var m = state.chansons.filter(function (x) {
              return (x.titre || '') === (c.titre || '') && (x.contenu || '') === (c.contenu || '');
            })[0];
            return m ? m.id : null;
          }).filter(Boolean);
          var nouvelle = {
            id: K.uid(), nom: setl.nom || 'Setlist partagée',
            date: setl.date || '', chansons: ids, notes: ''
          };
          state.setlists.push(nouvelle);
          K.save();
          toast('Setlist ajoutée' + (n ? ' avec ' + n + ' nouvelle(s) chanson(s).' : '.'));
          go('#/l/' + nouvelle.id);
          return;
        }
        toast(resumeImport(bilan));
        go('#/');
      };
    }).catch(function () {
      app.innerHTML = vide('Lien illisible.', 'Il a peut-être été coupé en route. Demande qu’on te le renvoie en entier.');
    });
  };

  /* ------------------------------------------------- comprendre le répertoire

     Les leçons et les questions vivent dans theorie.js ; ici, seulement
     l'écran. La progression est rangée dans les réglages, donc elle suit
     l'export du carnet et bénéficie du garde-fou de quota de K.save(). */

  function progTheorie() {
    var r = state.reglages;
    if (!r.theorie || typeof r.theorie !== 'object') r.theorie = {};
    return r.theorie;
  }

  Vues.theorie = function () {
    var p = V.route().params;
    var m = p.mod && Theorie.module(p.mod);
    if (!m) return listeTheorie();
    if (p.quiz) return quizTheorie(m);
    return leconTheorie(m);
  };

  function listeTheorie() {
    var prog = progTheorie();
    var faits = Theorie.MODULES.filter(function (m) {
      var e = prog[m.id]; return e && e.score >= 0.8;
    }).length;

    var h = '<h1 class="h1">Comprendre le répertoire</h1>' +
      '<div class="encart"><p><b>Ce n’est pas un cours de solfège.</b> C’est le strict nécessaire ' +
      'pour se servir de <i>ce</i> carnet : lire une grille, savoir ce qu’est une tonalité, ' +
      'comprendre ce que font les boutons <b>−</b> et <b>+</b>. Sept modules courts, chacun ' +
      'suivi de questions.</p></div>' +
      '<p class="aide"><b>' + faits + ' module' + (faits > 1 ? 's' : '') + ' sur ' +
      Theorie.MODULES.length + '</b> validé' + (faits > 1 ? 's' : '') +
      '. Un module est validé à partir de 80 % de bonnes réponses.</p>';

    h += '<ul class="liste">' + Theorie.MODULES.map(function (m, i) {
      var e = prog[m.id];
      var etat = !e ? '' :
        (e.score >= 0.8 ? '✓ ' + Math.round(e.score * 100) + ' %'
                        : '· ' + Math.round(e.score * 100) + ' %, à refaire');
      return '<li><a href="#/theorie/' + m.id + '">' +
        '<span class="t">' + (i + 1) + '. ' + esc(m.titre) + '</span>' +
        '<span class="m">' + esc(m.resume) + (etat ? ' — ' + etat : '') + '</span></a></li>';
    }).join('') + '</ul>';

    h += '<p class="centre"><a class="btn" href="#/instruments">Ce que ce répertoire demande →</a></p>';

    h += '<div class="encart"><p><b>Pourquoi les questions ne se ressemblent pas.</b> ' +
      'Chaque module interroge la même notion de plusieurs façons : calculer, reconnaître, ' +
      'choisir en situation, juger vrai ou faux. Le tirage épuise tous les types avant d’en ' +
      'répéter un — sinon on apprendrait une position dans une liste, pas une notion. ' +
      'Le bilan de fin dit lesquels sont passés.</p></div>';
    app.innerHTML = h;
  }

  function leconTheorie(m) {
    var i = Theorie.MODULES.indexOf(m);
    var suivant = Theorie.MODULES[i + 1];
    var e = progTheorie()[m.id];
    var h = '<p class="indic"><a href="#/theorie">← Comprendre le répertoire</a></p>' +
      '<h1 class="h1">' + esc(m.titre) + '</h1>' +
      (e ? '<p class="aide">Dernier essai : <b>' + Math.round(e.score * 100) + ' %</b>' +
           (e.score >= 0.8 ? ' — validé.' : ' — il en faut 80 %.') + '</p>' : '') +
      m.lecon() +
      '<p class="centre"><a class="btn primaire" href="#/theorie/' + m.id + '/quiz">' +
      (e ? 'Refaire les questions' : 'Passer aux questions') + '</a>' +
      (suivant ? ' <a class="btn" href="#/theorie/' + suivant.id + '">Module suivant →</a>' : '') +
      '</p>';
    app.innerHTML = h;
  }

  function quizTheorie(m) {
    var questions = Theorie.tirer(m, Theorie.PAR_QUIZ);
    var n = 0, bonnes = 0;
    var parType = {};

    function rendre() {
      if (n >= questions.length) return bilan();
      var q = questions[n];
      app.innerHTML = '<p class="indic"><a href="#/theorie/' + m.id + '">← ' + esc(m.titre) + '</a></p>' +
        '<h1 class="h1">Question ' + (n + 1) + ' sur ' + questions.length + '</h1>' +
        '<p class="aide">Type : <b>' + esc(q.typeTitre) + '</b></p>' +
        '<div class="encart"><p>' + q.enonce + '</p></div>' +
        '<ul class="liste ajout" id="q-choix">' + q.choix.map(function (c, i) {
          return '<li><button data-c="' + i + '">' + c + '</button></li>';
        }).join('') + '</ul>';
      var zone = document.getElementById('q-choix');
      zone.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () { repondre(q, q.choix[+b.dataset.c]); };
      });
    }

    function repondre(q, choisi) {
      var juste = choisi === q.bonne;
      if (juste) bonnes++;
      if (!parType[q.type]) parType[q.type] = { titre: q.typeTitre, bon: 0, total: 0 };
      parType[q.type].total++;
      if (juste) parType[q.type].bon++;

      app.innerHTML = '<p class="indic"><a href="#/theorie/' + m.id + '">← ' + esc(m.titre) + '</a></p>' +
        '<h1 class="h1">' + (juste ? '✓ Juste' : '✗ Raté') + '</h1>' +
        '<div class="encart' + (juste ? '' : ' attention') + '"><p>' + q.enonce + '</p></div>' +
        (juste ? '' : '<p class="aide">Tu as répondu <b>' + esc(choisi) + '</b>. ' +
          'La réponse est <b>' + q.bonne + '</b>.</p>') +
        '<p class="aide">' + q.pourquoi + '</p>' +
        '<p class="centre"><button class="btn primaire" id="suite">' +
        (n + 1 >= questions.length ? 'Voir le bilan' : 'Question suivante') + '</button></p>';
      document.getElementById('suite').onclick = function () { n++; rendre(); };
    }

    function bilan() {
      var score = bonnes / questions.length;
      var prog = progTheorie();
      var avant = prog[m.id];
      // On ne garde que le meilleur essai : refaire un quiz ne doit pas punir.
      if (!avant || score > avant.score) {
        prog[m.id] = { score: score, total: questions.length, date: Date.now() };
        K.save();
      }
      var types = Object.keys(parType);
      app.innerHTML = '<p class="indic"><a href="#/theorie">← Comprendre le répertoire</a></p>' +
        '<h1 class="h1">' + bonnes + ' sur ' + questions.length + '</h1>' +
        '<div class="encart' + (score >= 0.8 ? '' : ' attention') + '"><p>' +
        (score >= 0.8 ? '<b>Module validé.</b> ' : '<b>Pas encore.</b> Il faut 80 %. ') +
        'Tu as vu <b>' + types.length + ' type' + (types.length > 1 ? 's' : '') +
        ' de questions sur ' + m.questions.length + '</b> — ' +
        'c’est ce qui distingue une notion comprise d’un réflexe appris par cœur.</p></div>' +
        '<h2 class="sect">Par type de question</h2>' +
        '<div class="regles">' + types.map(function (t) {
          var x = parType[t];
          var ok = x.bon === x.total;
          return '<div class="regle"><code class="sym">' + (ok ? '✓' : x.bon + '/' + x.total) +
            '</code><div><b>' + esc(x.titre) + '</b><p>' +
            (ok ? 'Passé.' : 'À revoir : ' + (x.total - x.bon) + ' erreur' +
              (x.total - x.bon > 1 ? 's' : '') + ' sur ' + x.total + '.') +
            '</p></div></div>';
        }).join('') + '</div>' +
        '<p class="centre"><a class="btn primaire" href="#/theorie/' + m.id + '/quiz">Recommencer</a> ' +
        '<a class="btn" href="#/theorie">Tous les modules</a></p>';
    }

    rendre();
  }

  /* ------------------------------------------- ce que le répertoire demande

     Un écran par instrument, entièrement calculé sur les chansons réellement
     présentes. Si le répertoire du groupe est verrouillé, il ne voit que les
     chansons perso — et le dit. Si aucun accord n'est encore écrit, il le dit
     aussi, au lieu d'afficher un tableau vide. */

  var INSTRUMENTS = [
    { id: 'guitare', nom: 'Guitare', emoji: '🎸' },
    { id: 'clavier', nom: 'Piano / clavier', emoji: '🎹' },
    { id: 'voix', nom: 'Voix', emoji: '🎤' },
    { id: 'batterie', nom: 'Batterie', emoji: '🥁' }
  ];

  Vues.instruments = function () {
    var p = V.route().params;
    var inst = INSTRUMENTS.filter(function (i) { return i.id === p.inst; })[0];
    var chansons = K.toutes();
    var po = Theorie.portrait(chansons);
    app.innerHTML = inst ? ecranInstrument(inst, po, chansons) : accueilInstruments(po);
  };

  function barreChiffres(po) {
    if (!po.avecBpm.length && !po.avecCle.length) return '';
    var lent = po.avecBpm[0], vite = po.avecBpm[po.avecBpm.length - 1];
    return '<div class="regles">' +
      regle(String(po.total), 'morceaux au répertoire',
        po.avecCle.length + ' avec une tonalité renseignée, dont <b>' + po.mineures +
        ' en mineur</b> et ' + po.majeures + ' en majeur.') +
      (po.avecBpm.length ? regle(lent.bpm + '–' + vite.bpm, 'battements par minute',
        'Du plus lent — <b>' + esc(lent.titre) + '</b> à ' + lent.bpm + ' — au plus rapide — <b>' +
        esc(vite.titre) + '</b> à ' + vite.bpm + '.') : '') +
      regle(String(po.accordsTries.length), 'accords différents',
        po.accordsTries.length
          ? 'Sur ' + po.nbAccords + ' accords écrits en tout dans le répertoire.'
          : 'Aucun accord n’est encore écrit dans les paroles. Tant qu’il n’y en a pas, ' +
            'cet écran ne peut rien dire sur les positions à travailler.') +
      '</div>';
  }

  function accueilInstruments(po) {
    var h = '<h1 class="h1">Ce que ce répertoire demande</h1>' +
      '<div class="encart"><p>Tout ce qui suit est <b>calculé sur vos chansons</b>, pas écrit ' +
      'd’avance. Si une tonalité change ou si des accords s’ajoutent, cet écran suit.</p></div>' +
      barreChiffres(po);

    if (!po.total) {
      h += vide('Rien à analyser.', 'Le carnet est vide, ou le répertoire du groupe est encore ' +
        'verrouillé — dans ce cas, entre la phrase depuis l’accueil.');
      app.innerHTML = h; return h;
    }

    h += '<h2 class="sect">Par instrument</h2>' +
      '<ul class="liste">' + INSTRUMENTS.map(function (i) {
        return '<li><a href="#/instruments/' + i.id + '">' +
          '<span class="t">' + i.emoji + ' ' + i.nom + '</span>' +
          '<span class="m">' + esc(resumeInstrument(i.id, po)) + '</span></a></li>';
      }).join('') + '</ul>';
    return h;
  }

  function resumeInstrument(id, po) {
    if (id === 'guitare') return po.accordsTries.length
      ? po.accordsTries.length + ' accords à tenir, et où poser le capo'
      : 'Où poser le capo pour chaque tonalité';
    if (id === 'clavier') return 'Les mêmes accords, en notes';
    if (id === 'voix') return po.avecCle.length + ' tonalités à essayer avant d’apprendre';
    return po.avecBpm.length ? 'Les tempos, du plus lent au plus rapide' : 'Les tempos';
  }

  function ecranInstrument(inst, po, chansons) {
    var h = '<p class="indic"><a href="#/instruments">← Ce que ce répertoire demande</a></p>' +
      '<h1 class="h1">' + inst.emoji + ' ' + inst.nom + '</h1>';

    if (inst.id === 'guitare' || inst.id === 'clavier') {
      if (!po.accordsTries.length) {
        h += '<div class="encart attention"><p><b>Aucun accord n’est écrit dans le répertoire ' +
          'pour l’instant.</b> Les paroles sont là, les accords non. Dès qu’ils seront posés entre ' +
          'crochets — <code>[Am]comme ça</code> — cet écran listera ceux qui reviennent le plus, ' +
          'et c’est par ceux-là qu’il faudra commencer.</p></div>';
      } else {
        h += '<h2 class="sect">Les accords à tenir, du plus fréquent au plus rare</h2>' +
          '<p class="aide">Travaille-les dans cet ordre : les premiers ouvrent le plus de morceaux.</p>' +
          '<div class="accords-bar">' + po.accordsTries.map(function (a) {
            return '<span class="acc-chip"><b>' + esc(a) + '</b> <i>×' + po.accords[a] + '</i></span>';
          }).join('') + '</div>';
        if (inst.id === 'guitare' && state.reglages.diagrammes !== false) {
          h += '<div class="dia-rang">' + po.accordsTries.slice(0, 8).map(function (a) {
            var d = C.diagram ? C.diagram(a) : '';
            return d ? '<div class="dia-case">' + d + '</div>' : '';
          }).join('') + '</div>';
        }
      }
    }

    if (inst.id === 'guitare') {
      var avecCapo = po.avecCle.filter(function (c) { return Theorie.capoPour(c.cle).length; });
      h += '<h2 class="sect">Où poser le capo</h2>' +
        '<p class="aide">Certaines tonalités sont pénibles en position ouverte. Voici, pour chaque ' +
        'morceau, les capos qui te laissent jouer des formes faciles.</p>';
      h += avecCapo.length
        ? '<div class="tableau"><table><thead><tr><th>Morceau</th><th>Tonalité</th>' +
          '<th>Capo, et la forme à faire</th></tr></thead><tbody>' +
          avecCapo.map(function (c) {
            var l = Theorie.capoPour(c.cle).map(function (x) {
              return '<b>capo ' + x.capo + '</b> → formes de ' + x.forme;
            }).join('<br>');
            return '<tr><td data-l="Morceau">' + esc(c.titre) + '</td>' +
              '<td data-l="Tonalité">' + esc(c.cle) + '</td>' +
              '<td data-l="Capo">' + l + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="aide">Aucune tonalité renseignée pour l’instant.</p>';
      h += '<div class="encart attention"><p><b>Annonce toujours ce qui sonne, pas ta forme.</b> ' +
        'Capo 2 avec une forme de Am, le groupe entend un Bm. Le bassiste n’a pas de capo.</p></div>';
      h += accordagesAlternatifs();
    }

    if (inst.id === 'clavier') {
      h += '<h2 class="sect">Les tonalités du répertoire</h2>' +
        listeTonalites(po) +
        '<div class="encart"><p>Au clavier, pas de capo ni de position difficile : toutes les ' +
        'tonalités se valent en difficulté de doigts. Ce qui change, c’est le nombre de touches ' +
        'noires — et ça, c’est une affaire d’habitude, pas de technique.</p></div>';
    }

    if (inst.id === 'voix') {
      h += '<h2 class="sect">Les tonalités à essayer</h2>' +
        '<p class="aide">La tonalité dit en gros où se situe le morceau en hauteur. Avant ' +
        'd’apprendre un texte, chante le refrain et vois s’il passe.</p>' +
        listeTonalites(po) +
        '<div class="encart"><p><b>La règle qui évite de tout réapprendre :</b> teste la ' +
        'transposition <i>avant</i> de travailler le morceau. Les boutons <b>−</b> et <b>+</b> de ' +
        'la barre déplacent tous les accords d’un coup. Un ou deux demi-tons suffisent presque ' +
        'toujours — après coup, tout le monde a déjà mémorisé des positions à refaire.</p></div>';
    }

    if (inst.id === 'batterie') {
      h += '<h2 class="sect">Les tempos, du plus lent au plus rapide</h2>';
      h += po.avecBpm.length
        ? '<div class="tableau"><table><thead><tr><th>Morceau</th><th>Tempo</th>' +
          '<th>Ce que ça donne</th></tr></thead><tbody>' + po.avecBpm.map(function (c) {
            var moitie = c.bpm >= 140 ? Math.round(c.bpm / 2) : 0;
            return '<tr><td data-l="Morceau">' + esc(c.titre) + '</td>' +
              '<td data-l="Tempo"><b>' + c.bpm + '</b> bpm</td>' +
              '<td data-l="Ressenti">' + (moitie
                ? 'souvent ressenti en <b>' + moitie + '</b> — tempo compté en double'
                : '—') + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="aide">Aucun tempo renseigné pour l’instant.</p>';
      h += '<div class="encart"><p>Le bouton <b>♩</b> dans la barre d’une chanson lance un ' +
        'métronome déjà réglé sur son tempo. C’est toi qui donnes le départ au groupe : le ' +
        'décompte donne la vitesse <i>et</i> le début de la mesure d’un seul geste.</p></div>';
      h += '<div class="encart attention"><p><b>Un tempo noté 186 ne se joue pas à 186.</b> ' +
        'Beaucoup de beats sont notés au double de ce qu’on ressent. Si le morceau paraît deux ' +
        'fois trop rapide, travaille-le à la moitié : tu tomberas juste.</p></div>';
    }

    return h;
  }

  /* Ce que chaque accordage change POUR LES ACCORDS — la seule question qui
     intéresse un guitariste qui hésite à desserrer ses mécaniques. Les noms
     de cordes sont lus dans la table de l'accordeur, pas recopiés : si un
     accordage s'ajoute là-bas, il apparaît ici. */
  var INFO_ACCORDAGE = {
    standard: {
      quoi: 'La référence. Toutes les formes ouvertes que tout le monde apprend — Am, E, G, C, D — ' +
            'sont dessinées pour lui, et les diagrammes de cette app aussi.',
      sert: 'Tout. Commence et reste ici tant que tu n’as pas une raison précise d’en partir.'
    },
    dropd: {
      quoi: 'Seule la 6e corde descend d’un ton. Les trois cordes graves deviennent Ré–La–Ré, ' +
            'donc <b>une power chord se barre d’un seul doigt</b> à n’importe quelle case. ' +
            'Ré majeur et Ré mineur gagnent une basse beaucoup plus profonde. ' +
            '<b>Les cordes 1 à 5 ne bougent pas</b> : toutes tes autres formes restent valables. ' +
            'En revanche, les formes qui utilisent la 6e corde à vide — E, G — sont à refaire.',
      sert: 'Les riffs lourds, et le fingerstyle en Ré. C’est l’accordage le moins cher à adopter : ' +
            'tu ne perds presque rien.'
    },
    dropc: {
      quoi: 'C’est le Drop D descendu d’un ton de plus. <b>Les formes sont exactement les mêmes ' +
            'qu’en Drop D</b> — seuls les noms changent : ce que tu doigtes comme un Ré sonne un Do. ' +
            'Apprends le Drop D et celui-ci est gratuit, il suffit de retrancher deux demi-tons.',
      sert: 'Un son plus sombre et plus lourd, et une tessiture qui va mieux à une voix grave. ' +
            'Prévois des cordes plus épaisses : détendues, elles frisent et sonnent faux.'
    },
    dadgad: {
      quoi: 'Le seul vraiment différent. À vide, les six cordes donnent Ré–La–Ré–Sol–La–Ré, ' +
            'soit un <b>Ré sus4</b> : ni majeur, ni mineur. C’est volontairement ambigu, et c’est ' +
            'tout son charme. <b>Tes formes standard ne marchent plus</b> ; tu les échanges contre ' +
            'des barrés d’un doigt et des cordes à vide qui bourdonnent sous tout ce que tu joues.',
      sert: 'Le folk celtique, le fingerstyle planant, tout ce qui vit sur un bourdon. ' +
            'À essayer quand tu cherches une couleur, pas quand tu cherches à jouer plus vite.'
    }
  };

  function accordagesAlternatifs() {
    var l = (window.Accordeur && Accordeur.ACCORDAGES) || [];
    if (!l.length) return '';
    var h = '<h2 class="sect">Les accordages, et ce qu’ils changent aux accords</h2>' +
      '<p class="aide">Du plus général au plus particulier. L’accordeur de l’app sait régler ' +
      'les quatre.</p>' +
      '<div class="tableau"><table><thead><tr><th>Accordage</th>' +
      '<th>Ce que ça change aux accords</th><th>À quoi ça sert</th></tr></thead><tbody>' +
      l.map(function (a) {
        var i = INFO_ACCORDAGE[a.id] || { quoi: '', sert: '' };
        return '<tr><td data-l="Accordage"><b>' + esc(a.nom) + '</b><br>' +
          '<span class="pt">' + esc(a.suite) + '</span></td>' +
          '<td data-l="Aux accords">' + i.quoi + '</td>' +
          '<td data-l="À quoi ça sert">' + i.sert + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += '<div class="encart attention"><p><b>Les diagrammes de cette app sont en accordage ' +
      'standard, et seulement là.</b> Dès que tu desserres une mécanique, les positions affichées ' +
      'deviennent fausses — les notes écrites dans les chansons, elles, restent justes, puisqu’elles ' +
      'disent ce qui doit sonner, pas où poser les doigts.</p></div>';
    h += '<p class="centre"><a class="btn" href="#/accordeur">Ouvrir l’accordeur →</a></p>';
    return h;
  }

  function listeTonalites(po) {
    if (!po.avecCle.length) return '<p class="aide">Aucune tonalité renseignée pour l’instant.</p>';
    return '<div class="tableau"><table><thead><tr><th>Morceau</th><th>Tonalité</th>' +
      '<th>Couleur</th></tr></thead><tbody>' + po.avecCle.map(function (c) {
        var min = /m$/.test(c.cle) && !/maj/.test(c.cle);
        return '<tr><td data-l="Morceau">' + esc(c.titre) + '</td>' +
          '<td data-l="Tonalité"><b>' + esc(c.cle) + '</b></td>' +
          '<td data-l="Couleur">' + (min ? 'mineur' : 'majeur') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ------------------------------------------------------------- aide */

  Vues.aide = function () {
    // « Pour commencer » est l'onglet par défaut : celui qui ouvre le mode
    // d'emploi sans savoir ce qu'il cherche est presque toujours un nouveau
    // du groupe. Les liens « comment écrire » visent /aide/ecrire en clair.
    var onglets = [
      ['demarrer', 'Pour commencer', aideDemarrer],
      ['ecrire', 'Écrire une chanson', aideEcrire],
      ['partager', 'Partager au groupe', aidePartager],
      ['groupe', 'Monter un groupe', aideGroupe]
    ];
    var demande = V.route().params.onglet;
    var choisi = onglets.filter(function (o) { return o[0] === demande; })[0] || onglets[0];
    var h = '<h1 class="h1">Mode d’emploi</h1>' +
      '<div class="onglets">' + onglets.map(function (o) {
        return '<a class="onglet' + (o === choisi ? ' actif' : '') + '" href="#/aide/' + o[0] + '">' +
          esc(o[1]) + '</a>';
      }).join('') + '</div>';
    app.innerHTML = h + choisi[2]();
  };

  /** L'onglet qu'un musicien lit le jour où on lui donne l'adresse. */
  function aideDemarrer() {
    var h = '<div class="encart"><p><b>C’est le carnet du groupe.</b> Les paroles, les accords ' +
      'au-dessus de la bonne syllabe, la tonalité et le tempo de chaque morceau. ' +
      '<b>Ça marche sans réseau</b> — c’est fait pour les caves de répète. ' +
      'Pas de compte, pas d’inscription, rien à installer depuis un store.</p></div>';

    h += '<h2 class="sect">La seule chose à faire maintenant</h2>' +
      '<p class="aide">Menu de ton navigateur → <b>Ajouter à l’écran d’accueil</b>. ' +
      'Ça transforme la page en vraie app, et <b>c’est ce qui la rend utilisable hors réseau</b>.</p>' +
      '<div class="encart attention"><p>L’app installée a sa <b>propre mémoire</b>, séparée de celle ' +
      'du navigateur. Si le répertoire du groupe te redemande la phrase une fois installée, ' +
      'c’est normal : tape-la une dernière fois, elle y restera.</p></div>';

    h += '<h2 class="sect">Lire une chanson</h2>' +
      '<p class="aide">Ouvre un titre. La barre au-dessus du texte fait tout le travail.</p>' +
      '<div class="regles">' +
      regle('−0+', 'Transposer', 'Monte ou descend <b>tous</b> les accords d’un demi-ton. ' +
        'Si le morceau est trop haut ou trop bas pour ta voix, c’est là. Le chiffre du milieu remet à zéro.') +
      regle('⌗', 'Diagrammes d’accords', 'Affiche les positions sur le manche — pratique quand tombe ' +
        'un accord que tu ne connais pas.') +
      regle('A±', 'Taille du texte', 'À régler une fois : c’est retenu pour toutes les chansons.') +
      regle('▶', 'Défilement automatique', 'Le texte descend tout seul pendant que tu joues, à la ' +
        'vitesse que tu choisis. Les mains restent sur l’instrument.') +
      regle('♩', 'Métronome', 'Au tempo de la chanson, déjà réglé.') +
      regle('♫', 'L’instru', 'Ouvre l’instrumental du morceau chez son producteur. C’est là que tu ' +
        'le télécharges si tu veux travailler dessus chez toi.') +
      regle('⋯', 'Le reste', '<b>Mode scène</b> (voir plus bas), copier le texte pour l’envoyer, ' +
        'télécharger la chanson, ou l’imprimer en PDF.') +
      '</div>';

    h += '<h2 class="sect">En répète et sur scène</h2>' +
      '<ul class="puces">' +
      '<li><b>Mode scène</b> — menu <b>⋯</b> → <i>Mode scène</i>. Plein écran, gros texte, et ' +
      '<b>l’écran ne s’éteint plus</b>. C’est le mode à utiliser quand tu joues.</li>' +
      '<li><b>L’accordeur</b> — le <b>♪</b> en haut de l’accueil. Un vrai accordeur par le micro, ' +
      'avec les accordages courants (standard, drop D, drop C…). Plus besoin d’une appli à part.</li>' +
      '<li><b>Les setlists</b> — l’ordre de passage d’une répète ou d’un concert, et on enchaîne ' +
      'd’une chanson à l’autre sans revenir à la liste. Tes setlists sont à toi, personne ne les voit.</li>' +
      '</ul>';

    h += '<h2 class="sect">Deux choses à savoir</h2>' +
      '<div class="encart attention"><p><b>N’importe rien.</b> Si on t’envoie un fichier ou un lien ' +
      'de partage d’une chanson, ne l’importe pas : tu te ferais une <b>copie figée</b> qui ne ' +
      'recevra jamais les corrections. Le répertoire du groupe, lui, se relit à chaque ouverture — ' +
      'tu ouvres l’app, c’est à jour.</p></div>' +
      '<p class="aide"><b>Les chansons du groupe sont en lecture seule</b>, pour qu’un seul ' +
      'exemplaire fasse foi. Si tu vois une faute, dis-le à celui qui tient le répertoire.</p>' +
      '<p class="aide">Mais si tu veux <b>une version annotée pour toi</b> — ta transposition, tes ' +
      'repères — le bouton <b>Copier</b> t’en fait un exemplaire modifiable dans <i>Mes chansons</i>. ' +
      'Et tu peux y écrire tes propres morceaux : ils restent sur ton téléphone, personne ne les voit.</p>';

    h += '<h2 class="sect">Si la théorie te manque</h2>' +
      '<p class="aide">Tu n’as pas besoin de savoir lire la musique pour te servir de ce carnet. ' +
      'Mais si « en Am », « transposer » ou « capo » ne te disent rien, sept modules courts sont ' +
      'faits pour ça, chacun suivi de questions.</p>' +
      '<p class="centre"><a class="btn primaire" href="#/theorie">Comprendre le répertoire →</a> ' +
      '<a class="btn" href="#/aide/ecrire">Écrire une chanson →</a></p>';
    return h;
  }

  /* Ce qui fait qu'un groupe tient ou se défait, et qui ne s'apprend pas en
     jouant. Rien ici n'est une loi : c'est de l'artisanat, et les avis sont
     signalés comme tels. */
  function aideGroupe() {
    var h = '<div class="encart"><p><b>Rien de musical ici.</b> Un groupe se défait rarement ' +
      'pour une raison musicale. Il se défait sur un agenda jamais fixé, une partie jamais ' +
      'apprise, ou de l’argent dont personne n’a parlé. Ça se joue en dehors des répètes.</p></div>';

    h += '<h2 class="sect">Les trois questions du premier mois</h2>' +
      '<p class="aide">Tant qu’elles ne sont pas tranchées, chacun suppose sa propre réponse — ' +
      'et le désaccord se découvre six mois plus tard, en pleine tension.</p>' +
      '<div class="regles">' +
      regle('1', 'Où on va', 'Jouer entre nous le samedi, ou viser la scène ? <b>Les deux réponses ' +
        'sont bonnes.</b> C’est l’absence de réponse qui ne l’est pas : elle laisse le batteur ' +
        'croire qu’on monte un projet pendant que le bassiste croit qu’on se détend.') +
      regle('2', 'Combien on donne', 'Une répète par semaine ou une par mois ? Deux heures ou quatre ? ' +
        'Un jour fixe ou au feeling ? <b>Écrivez-le.</b> Le jour fixe est ce qui sépare un groupe ' +
        'd’un projet qui n’a jamais commencé.') +
      regle('3', 'Qui paie quoi', 'Local, cordes, câbles, essence. Tant que les sommes sont petites, ' +
        'personne n’en parle. Quand elles grossissent, il est trop tard pour en parler calmement.') +
      '</div>';

    h += '<h2 class="sect">Le répertoire de départ</h2>' +
      '<ul class="puces">' +
      '<li><b>Choisir dans la tessiture du chanteur</b>, pas dans ce que les guitaristes aiment. ' +
      'Un morceau trop haut s’entend tout de suite et ne se rattrape pas. ' +
      'Testez la transposition <b>avant</b> de travailler le morceau : les boutons <b>−</b> et <b>+</b> ' +
      'de la barre déplacent tous les accords d’un coup.</li>' +
      '<li><b>Huit à dix morceaux</b> pour tenir quarante minutes. C’est le format d’une première scène.</li>' +
      '<li><b>Mélangez les niveaux.</b> Des morceaux faciles qui sonnent, et un ou deux qui vous font ' +
      'progresser. Un répertoire entièrement au-dessus de votre niveau ne se termine jamais.</li>' +
      '<li><b>Reprises ou compos ?</b> Les reprises apprennent vite à jouer ensemble, parce que tout ' +
      'le monde entend déjà le résultat visé. Les compos donnent au groupe une raison d’exister. ' +
      '<i>Mon avis :</i> commencer largement par des reprises, et inverser à mesure que les vôtres tiennent debout.</li>' +
      '</ul>';

    h += '<h2 class="sect">Ce qui fait une répète utile</h2>' +
      '<div class="encart"><p><b>La règle qui change tout : on arrive en sachant sa partie.</b> ' +
      'Une répète sert à jouer <i>ensemble</i>, pas à apprendre seul devant les autres. ' +
      'C’est exactement la raison d’être de ce répertoire : chacun l’a dans sa poche, ' +
      'et personne ne peut dire qu’il ne savait pas quoi travailler.</p></div>' +
      '<ul class="puces">' +
      '<li><b>Fixez l’ordre avant d’arriver</b>, même pour une simple répète. Une setlist évite ' +
      'le quart d’heure de « on joue quoi ? », qui revient à chaque fois.</li>' +
      '<li><b>Enregistrez chaque répète.</b> Un téléphone posé au milieu de la pièce suffit. C’est ' +
      'l’outil de progrès le moins cher qui existe, parce que ce qu’on croit avoir joué et ce qu’on ' +
      'a joué sont deux choses différentes. Le bouton <b>🎙 Enregistrer</b> de chaque chanson range ' +
      'la prise avec le morceau.</li>' +
      '<li><b>Ne passez pas la répète à jammer.</b> C’est agréable et ça n’avance rien. Vingt minutes ' +
      'à la fin, pas deux heures au milieu.</li>' +
      '<li><b>Terminez sur un morceau qui marche.</b> On repart avec l’envie de revenir, pas sur ' +
      'l’impression d’avoir échoué.</li>' +
      '</ul>';

    h += '<h2 class="sect">Les rôles : pas une hiérarchie, des propriétaires</h2>' +
      '<p class="aide">Toute tâche sans responsable nommé n’est faite par personne. Au début, ce peut ' +
      'être la même personne pour tout — ce qui compte est que ce soit dit à voix haute.</p>' +
      '<ul class="puces">' +
      '<li>Qui <b>compte le départ</b> et tient le tempo (le plus souvent la batterie).</li>' +
      '<li>Qui <b>tient le répertoire et les setlists</b> — dans cette app, celui qui pousse le fichier.</li>' +
      '<li>Qui <b>parle aux salles</b>, répond aux messages, négocie les dates.</li>' +
      '<li>Qui <b>s’occupe du matériel commun</b> et sait ce qui manque.</li>' +
      '</ul>';

    h += '<h2 class="sect">Ce qui tue les groupes</h2>' +
      '<div class="encart attention"><p><b>L’agenda jamais fixé.</b> La cause la plus banale, et de ' +
      'loin la plus fréquente. Sans jour fixe, la répète devient facultative, puis rare, puis ' +
      'personne n’annonce rien et c’est fini sans que ce soit décidé.</p></div>' +
      '<div class="encart attention"><p><b>Celui qui n’apprend jamais sa partie.</b> Toléré trois mois, ' +
      'il devient le sujet de toutes les conversations <i>hors</i> répète. Il faut le dire tôt, une ' +
      'fois, calmement et en face — pas après, et pas aux autres.</p></div>' +
      '<div class="encart attention"><p><b>Critiquer la personne au lieu de la partie.</b> ' +
      '« Ta basse couvre le chant sur le refrain » se répare en cinq minutes. ' +
      '« Tu joues toujours trop fort » ne se répare pas, parce que ce n’est plus une remarque ' +
      'sur la musique.</p></div>' +
      '<div class="encart attention"><p><b>Attendre d’être prêt pour jouer en public.</b> ' +
      'On n’est jamais prêt. Le premier concert apprend davantage que trois mois de cave — ' +
      'et un groupe sans date au calendrier perd sa raison de répéter.</p></div>';

    h += '<h2 class="sect">L’argent, et les droits</h2>' +
      '<ul class="puces">' +
      '<li><b>Par défaut, partage égal des cachets.</b> C’est simple, et la simplicité évite les ' +
      'disputes. Si vous choisissez autre chose, écrivez-le <b>avant</b> le premier concert payé.</li>' +
      '<li><b>Les frais communs</b> : un pot commun, ou quelqu’un qui avance et se fait rembourser. ' +
      'Peu importe lequel — décidez-en un.</li>' +
      '<li><b>Les droits d’auteur ne sont pas le cachet.</b> Ils récompensent qui a écrit, pas qui a ' +
      'joué ce soir-là. En France ils se gèrent via la SACEM, qui demande de déclarer la part de ' +
      'chacun sur les paroles et sur la musique. Ce n’est pas nécessaire pour jouer ; ça le devient ' +
      'le jour où vous êtes diffusés.</li>' +
      '</ul>' +
      '<div class="encart attention"><p><b>Et celui-là vous concerne déjà.</b> Les instrumentales de ' +
      'ce répertoire <b>ne sont pas libres de droits</b> : elles sont gratuites pour un usage non ' +
      'commercial et exigent de créditer le producteur. Sortir sur les plateformes demande d’acheter ' +
      'une licence, beat par beat. Le producteur et les conditions sont écrits en tête de chaque ' +
      'chanson.</p></div>';

    h += '<h2 class="sect">Jouer en public, tôt</h2>' +
      '<ul class="puces">' +
      '<li><b>Trois morceaux suffisent</b> pour une scène ouverte, un bar, l’anniversaire de ' +
      'quelqu’un. N’attendez pas d’avoir un set complet.</li>' +
      '<li><b>Ce qu’aucune répète n’apprend</b> : jouer avec un son qu’on n’a pas choisi, continuer ' +
      'quand quelqu’un se trompe, se compter sans se regarder, et tenir un tempo que la salle ' +
      'déforme.</li>' +
      '<li><b>Enregistrez ce premier concert</b>, même mal, même au téléphone. Vous apprendrez plus ' +
      'en le réécoutant qu’en le jouant.</li>' +
      '</ul>';

    h += '<p class="centre"><a class="btn" href="#/aide/demarrer">Se servir de l’app →</a></p>';
    return h;
  }

  function aideEcrire() {
    var exemple = [
      '## Couplet 1',
      '[Am]Le texte va comme ça, [F]l’accord tombe sur la syllabe',
      '[C]où tu le places dans la [G]ligne',
      '',
      '## Refrain',
      '> doucement, voix seule la première fois',
      '[F]Refrain [C]refrain [G]refrain',
      '',
      '## Pont',
      'Am  F  C  G'
    ].join('\n');

    return '<p class="aide">Quatre règles, et c’est tout.</p>' +
      '<div class="regles">' +
      regle('[Am]', 'Un accord', 'Entre crochets, collé à la syllabe où il tombe. <code>[Am]Le texte</code>.') +
      regle('##', 'Une partie', 'Une ligne qui commence par <code>##</code> : couplet, refrain, pont, solo.') +
      regle('&gt;', 'Une indication', 'Une ligne qui commence par <code>&gt;</code> : nuance, arrangement, note pour le groupe.') +
      regle('Am F C G', 'Une grille', 'Une ligne faite uniquement d’accords est reconnue toute seule — pratique pour les intros.') +
      '</div>' +
      '<div class="encart"><p><b>Tu as déjà la chanson écrite ailleurs ?</b> ' +
      'Ne retape rien. Dans l’éditeur, <b>Coller une feuille</b> prend le format courant — ' +
      'les accords sur une ligne, les paroles en dessous — et replace chaque accord ' +
      'sur sa syllabe. Il récupère au passage le capo, le tempo et les titres de parties. ' +
      'Un simple collage dans la zone de texte te le propose aussi.</p></div>' +
      '<h2 class="sect">Ce que ça donne</h2>' +
      '<div class="deux-col"><pre class="code">' + esc(exemple) + '</pre>' +
      '<div class="chanson">' + K.rendu({ contenu: exemple, cle: 'Am' }, 0) + '</div></div>' +
      '<h2 class="sect">Composer un morceau</h2>' +
      '<p class="aide"><b>Commence par une contrainte, pas par l’inspiration.</b> Une tonalité, un ' +
      'tempo, quatre accords, et la décision d’écrire trente secondes — pas un morceau. La page ' +
      'blanche n’est presque jamais un manque d’idées : c’est un manque de cadre. Plus le cadre est ' +
      'étroit, plus les idées arrivent vite. C’est exactement ce que te donne une instru toute ' +
      'faite — le tempo et la tonalité sont décidés avant que tu commences.</p>' +
      '<p class="aide"><b>Trouve la boucle avant la chanson.</b> Presque tout tient sur quatre ' +
      'accords répétés. Joue-les dix minutes sans rien chercher, puis chante n’importe quoi ' +
      'par-dessus — des syllabes, pas des mots. La mélodie qui revient d’elle-même au troisième ' +
      'tour est la bonne : ton oreille l’a choisie avant ta tête. Enregistre-la tout de suite avec ' +
      'le bouton <b>🎙</b>, parce que tu l’auras oubliée dans dix minutes.</p>' +
      '<p class="aide"><b>Écris le refrain en premier.</b> C’est la partie que les gens retiennent, ' +
      'et la seule qui doive être évidente. Un bon refrain dit <i>une</i> chose, et la dit avec les ' +
      'mots les plus simples disponibles. Les couplets ont le droit d’être longs et détaillés : ils ' +
      'racontent, le refrain conclut. Si tu commences par les couplets, tu arrives au refrain ' +
      'fatigué — et ça s’entend.</p>' +
      '<p class="aide"><b>Fais varier l’intensité, pas les accords.</b> Le réflexe du débutant est ' +
      'd’ajouter des accords pour ne pas s’ennuyer. Les morceaux qui marchent font l’inverse : ' +
      'mêmes accords, mais le couplet est nu et le refrain est plein. Enlève la batterie d’un ' +
      'couplet, double la voix sur un refrain, laisse un silence avant le dernier. Un morceau se ' +
      'construit par le contraste entre ses parties, pas par le nombre de ses accords.</p>' +
      '<p class="aide"><b>Finis-le, même moyen.</b> Un morceau terminé t’apprend plus que dix ' +
      'débuts géniaux, parce qu’il t’oblige à résoudre les problèmes de fin : comment sortir, ' +
      'comment ne pas répéter trois fois de trop. Donne-toi une date, pose la dernière note, ' +
      'enregistre-le, passe au suivant. Tu corrigeras sur le suivant — pas sur celui-là.</p>' +
      '<h2 class="sect">Et ensuite</h2>' +
      '<ul class="puces">' +
      '<li><b>Transposer</b> : les boutons − et + en haut de la chanson. Ça ne touche pas au texte, c’est juste l’affichage. « Figer » dans le menu ⋯ réécrit pour de bon.</li>' +
      '<li><b>Le tempo à l’oreille</b> : le bouton <i>♩ taper le tempo</i> — tu tapes quatre fois ' +
      'en rythme, il remplit le bpm.</li>' +
      '<li><b>La tonalité</b> : le bouton <i>Tonalité ?</i> la devine d’après les accords employés. ' +
      'Elle sert à la palette d’accords et au choix dièses ou bémols.</li>' +
      '<li><b>Un accord qui t’échappe ?</b> Clique dessus, dans les paroles comme dans le ' +
      'bandeau du haut : la position s’affiche, jusqu’à trois façons de le plaquer, ' +
      'et les notes qu’on entend.</li>' +
      '<li><b>Capo</b> : indique la case dans la fiche. Le bouton <i>capo</i> bascule entre les accords qui sonnent et ceux que tu plaques réellement.</li>' +
      '<li><b>Défiler</b> : le défilement automatique, avec sa vitesse réglable, pour jouer sans lâcher l’instrument.</li>' +
      '<li><b>Setlists</b> : l’ordre des morceaux d’une répète ou d’un concert, avec précédent / suivant pendant qu’on joue. ' +
      'Le bouton <i>Partager la setlist</i> l’envoie entière, chansons comprises.</li>' +
      '<li><b>Mode scène</b> (menu ⋯) : plus que les paroles, en grand, et l’écran qui ne s’éteint pas.</li>' +
      '<li><b>Durée et rôles</b> : renseigne-les dans la fiche. La durée additionne le concert, ' +
      'et « qui fait quoi » s’affiche sous le titre — et sur le papier.</li>' +
      '<li><b>Imprimer la setlist</b> : une page de garde avec l’ordre, les tonalités et le minutage, ' +
      'puis un morceau par page. Le classeur du concert.</li>' +
      '<li><b>Accordeur</b> : en haut de la bibliothèque, ou depuis le menu ⋯ d’une chanson. ' +
      'Il écoute la corde et dit de combien tu es à côté, en standard, drop D, ' +
      'drop C ou DADGAD. Touche une pastille de corde pour n’accorder que ' +
      'celle-là. Rien n’est enregistré.</li>' +
      '<li><b>Pistes</b> : sous les paroles, enregistre une idée au micro ou dépose un fichier. ' +
      'Voir <a href="#/aide/partager">Partager au groupe</a> pour ce qui circule et ce qui reste ici.</li>' +
      '<li><b>L’instru</b> : colle son lien dans la fiche de la chanson (champ <i>Lien de l’instru</i>), ' +
      'le bouton ♫ l’ouvrira. Le fichier, lui, se dépose sur le panneau des pistes : ' +
      'l’app ne télécharge rien depuis YouTube, elle travaille ce que tu lui donnes.</li>' +
      '<li><b>Studio</b> (menu ⋯ d’une piste, ou 🎛 sur le lecteur) : l’onde, le zoom, ' +
      'un passage choisi au doigt, la lecture en boucle. Puis <i>Couper</i> pour enlever ' +
      'le passage, <i>Garder</i> pour ne garder que lui, les <i>fondus</i> pour entrer ou ' +
      'sortir du silence — et ↶ pour tout défaire. <i>Extraire</i> sort le passage choisi, ' +
      '<i>Enregistrer</i> sort le montage entier. L’originale n’est jamais touchée.</li>' +
      '<li><b>Ton refrain en boucle</b> : les parties de ta chanson (les <i>## Refrain</i> des ' +
      'paroles) se posent sur la ligne de temps du studio — tête de lecture au bon endroit, ' +
      '<i>+ Poser une partie</i>. Ensuite un clic sur son nom la met en boucle et lance la ' +
      'lecture. Aucun autre logiciel de studio ne sait faire ça : aucun ne lit tes paroles.</li>' +
      '<li><b>Pour que ça sonne</b> : le bouton <i>≋</i> d’une voie ouvre grave, médium, aigu, ' +
      '<b>compression</b> et <b>réverbe</b>. La compression est une simple dose : c’est elle qui ' +
      'fait tenir une voix en place, et c’est le plus grand écart entre un enregistrement et une ' +
      'maquette. Tout part tel quel dans le mixage.</li>' +
      '<li><b>Mauvaise tonalité ?</b> Menu d’une voie → <i>Transposer…</i>, puis − ou + par ' +
      'demi-ton. La hauteur bouge, <b>la durée ne bouge pas</b> : tes coupes et tes décalages ' +
      'restent valables. Compte une dizaine de secondes par minute de son, et reste sous ' +
      'cinq demi-tons si tu veux que ça ne s’entende pas.</li>' +
      '<li><b>Pas le bon tempo ?</b> Menu d’une voie → <i>Caler le tempo…</i>. Choisis un ' +
      'passage sur l’onde et dis combien de mesures il devrait faire : la durée se cale sur ' +
      'ta grille, la hauteur ne bouge pas, et tes coupes suivent.</li>' +
      '<li><b>Le poids</b> : ce qui sort du studio est compressé — environ 1 Mo la minute au ' +
      'lieu de 10. En échange l’encodeur tourne <b>en temps réel</b> : trois minutes de ' +
      'maquette demandent trois minutes, page ouverte. ⚙ permet de revenir au WAV, immédiat ' +
      'et lisible partout — c’est le bon choix pour un fichier à envoyer au groupe depuis un ' +
      'ordinateur.</li>' +
      '<li><b>Sortir une maquette</b> : menu ⋯ du studio → <i>Mixer toutes les voies en une ' +
      'piste</i>. Tout y passe — volumes, panoramiques, muets, solos, décalages, montages — et ' +
      'si tu as choisi un passage, il ne mixe que lui. Si ça sature, il te dit de combien et ' +
      'te demande avant de toucher au niveau.</li>' +
      '<li><b>Ton travail reste</b> : l’arrangement du studio — les voies, les montages, ' +
      'les décalages, la console, la grille — est gardé tout seul. Tu fermes, tu reviens, ' +
      'tout est là. Le bouton <i>🎛 Studio</i> sous les paroles le rouvre directement. ' +
      'Une piste reste un fichier, un projet reste un arrangement, et <i>Enregistrer</i> ' +
      'fait passer de l’un à l’autre.</li>' +
      '<li><b>Enregistrer par-dessus</b> : dans le studio, <i>⏺</i> lance une prise pendant ' +
      'que les voies jouent, avec un décompte d’une mesure. <b>Mets un casque</b> — sinon le ' +
      'micro reprend l’instru et tu l’auras deux fois. ⚙ règle la latence à rattraper, et ' +
      '<i>Mesurer la latence</i> la trouve toute seule.</li>' +
      '<li><b>Plusieurs fois, puis on choisit</b> : avec 🔁 et un passage choisi, <i>⏺</i> ' +
      'tourne en boucle — chaque tour devient un passage. <i>◀ ▶</i> pour les parcourir, ' +
      '<i>Tout</i> pour en garder un entier, <i>Prendre ici</i> pour n’en prendre qu’un bout. ' +
      'Les numéros sur l’onde disent d’où vient chaque morceau.</li>' +
      '<li><b>La grille</b> : dans le studio, <i>⊞ Grille</i> trace les mesures au tempo de la ' +
      'chanson. Commence par <i>Caler la mesure 1</i> — elle pose le premier temps sous la tête ' +
      'de lecture, parce qu’un morceau ne démarre jamais pile à 0:00. Ensuite 🧲 aimante tes ' +
      'gestes sur le temps : tu choisis « 2 mesures », plus « 5,1 s ». <i>♩ clic</i> donne le ' +
      'métronome pendant la lecture.</li>' +
      '<li><b>Plusieurs voies</b> : dans le studio, <i>+ Ajouter une voie</i> empile les ' +
      'autres pistes de la chanson sur la même ligne de temps — l’instru dessous, la voix ' +
      'dessus. <b>M</b> coupe une voie, <b>S</b> n’écoute qu’elle, <b>◀ ▶</b> la calent au ' +
      'centième de seconde pour qu’elle tombe juste. La voie que tu touches est celle que ' +
      'les coupes travaillent.</li>' +
      '</ul>' +
      '<p class="centre"><a class="btn primaire" href="#/nouveau">Écrire une chanson</a> ' +
      '<a class="btn" href="#/aide/partager">Comment on partage →</a></p>';
  }

  function aidePartager() {
    var h = '';

    h += '<div class="encart"><p><b>Tes chansons ne quittent pas ton téléphone.</b> ' +
      'Il n’y a pas de serveur et pas de compte : tout ce que tu écris reste dans le navigateur ' +
      'de cet appareil. Personne ne le voit tant que tu n’as rien fait pour. ' +
      'Et donc : rien ne se synchronise tout seul — c’est à toi d’envoyer.</p></div>';

    h += '<h2 class="sect">Trois façons de partager</h2>';
    h += '<div class="tableau"><table>' +
      '<thead><tr><th>Ce que tu envoies</th><th>Ce qu’ils voient</th><th>Tes corrections ensuite</th></tr></thead><tbody>' +
      ligneTab('Le lien de l’app', 'Le répertoire du groupe, rien de personnel', 'Elles arrivent toutes seules') +
      ligneTab('Un lien de chanson<br><span class="pt">menu ⋯ → Partager un lien</span>', 'Cette chanson-là, recopiée chez eux', 'Renvoie le lien : il met à jour') +
      ligneTab('Le répertoire du groupe<br><span class="pt">le fichier repertoire.json</span>', 'Tout ce que tu y mets', 'Elles arrivent toutes seules') +
      ligneTab('Une piste audio<br><span class="pt">⋯ → Exporter le fichier</span>', 'Le fichier, envoyé à la main', 'Non — c’est une copie') +
      ligneTab('Une version de référence<br><span class="pt">déposée dans audio/</span>', 'Tout le groupe l’entend dans l’app', 'Elles arrivent toutes seules') +
      '</tbody></table></div>';

    h += '<h2 class="sect">Envoyer une chanson à quelqu’un</h2>' +
      '<p class="aide">Ouvre la chanson, menu <b>⋯</b> → <b>Partager un lien</b>. La chanson entière ' +
      'tient dans l’adresse : celui qui clique l’ajoute à son carnet d’un bouton, sans rien installer. ' +
      'Pratique pour « tiens, écoute celle-là ».</p>' +
      '<p class="aide">Si tu corriges un accord après coup, <b>renvoie-lui simplement le lien</b>. ' +
      'Son app reconnaît la chanson au titre, voit que le texte a changé, et lui demande : ' +
      '<b>mettre à jour</b> celle qu’il a, ou <b>garder les deux</b>. Mettre à jour ne casse rien — ' +
      'ses prises, son projet de studio, son favori et sa transposition restent accrochés à la ' +
      'chanson, et les champs que le lien laisse vides ne touchent pas à ce qu’il a rempli ' +
      'lui-même. Un lien identique au texte qu’il a déjà ne fait rien du tout.</p>';

    h += '<h2 class="sect">Mettre une chanson dans le répertoire du groupe</h2>' +
      '<p class="aide">C’est le vrai répertoire commun : tout le monde l’a en ouvrant l’app, ' +
      'et vos corrections suivent.</p>' +
      '<ol class="puces">' +
      '<li>Ouvre la chanson, menu <b>⋯</b> → <b>Proposer au répertoire du groupe</b>.</li>' +
      '<li>Ça ouvre une page GitHub déjà remplie — il n’y a plus qu’à envoyer.</li>' +
      '<li>Celui qui tient le dépôt valide, et la chanson apparaît chez tout le monde ' +
      'à la prochaine ouverture avec du réseau.</li>' +
      '</ol>';

    h += '<div class="encart attention"><p><b>Attention à ce que veut dire « partagé ».</b> ' +
      'Le dépôt est public : ce qui entre dans le répertoire du groupe est lisible ' +
      '<i>par n’importe qui sur internet</i>, pas seulement par nous. ' +
      'Pour un morceau pas fini ou qu’on garde pour soi, reste sur le lien de chanson à chanson.</p></div>';

    h += '<h2 class="sect">Les pistes audio</h2>' +
      '<p class="aide">Sous les paroles, chaque chanson a ses <b>pistes</b> : une idée fredonnée, ' +
      'une maquette, un bout de répète. Deux façons d’en ajouter — <b>🎙 Enregistrer</b> ' +
      '(décompte de quatre temps, clic du métronome en option, vumètre pendant la prise) ' +
      'ou <b>Importer</b> un fichier déjà sur l’appareil.</p>' +
      '<ul class="puces">' +
      '<li>À la lecture, le bouton <b>×1</b> descend à ×0,75 puis ×0,5 <b>sans changer la hauteur</b> : ' +
      'de quoi repiquer un passage à l’oreille.</li>' +
      '<li>Le bouton <b>⚑</b> pose un repère à l’endroit où tu es — « Refrain », « le solo » — ' +
      'et un clic dessus y retourne. Clic droit (ou appui long) sur un repère pour l’enlever.</li>' +
      '<li>Étiquette chaque prise : <i>idée · maquette · répète · live · référence</i>.</li>' +
      '</ul>' +
      '<div class="encart attention"><p><b>Une piste ne voyage pas toute seule.</b> ' +
      'Un fichier audio ne rentre pas dans un lien, et il <b>n’est pas dans l’export .json</b>. ' +
      'Pour en faire écouter une : menu <b>⋯</b> de la piste → <i>Exporter le fichier</i>, ' +
      'puis envoie-le comme n’importe quel fichier. Compte à peu près <b>1 Mo la minute</b>.</p></div>' +

      '<h2 class="sect">La version de référence</h2>' +
      '<p class="aide">Une chanson du répertoire peut porter <b>une version qui fait foi</b> : ' +
      'celle qu’on écoute avant la répète pour se remettre le morceau en tête. Elle s’affiche ' +
      'en tête des pistes, se lit en ligne, et le bouton <b>⤓</b> la garde sur l’appareil ' +
      'pour la cave.</p>' +
      '<p class="aide">Pour en proposer une : menu <b>⋯</b> de ta piste → ' +
      '<i>Proposer comme référence du groupe</i>. Il te donne le fichier à déposer et ' +
      'le bloc à coller — un audio ne peut pas s’ajouter tout seul, il faut le poser ' +
      'dans le dépôt.</p>' +

      '<h2 class="sect">L’installer, et jouer sans réseau</h2>' +
      '<ul class="puces">' +
      '<li>Ouvre le lien, puis dans le menu du navigateur : <b>« Ajouter à l’écran d’accueil »</b>. ' +
      'Ça devient une app, avec son icône.</li>' +
      '<li>Une fois ouverte une première fois, elle <b>marche sans réseau</b> — en cave de répète ' +
      'comme en coulisses. Le répertoire du groupe se remet à jour dès qu’il y a du réseau.</li>' +
      '</ul>';

    h += '<h2 class="sect">Ne pas perdre ses chansons</h2>' +
      '<p class="aide">Elles vivent dans le navigateur : si tu en vides les données, ou si tu changes ' +
      'de téléphone, elles partent avec. Prends l’habitude d’aller dans ' +
      '<a href="#/reglages">Réglages → <b>Exporter tout (.json)</b></a> de temps en temps, ' +
      'et garde le fichier quelque part. Le même écran sait le relire.</p>';

    h += '<p class="centre"><a class="btn primaire" href="#/">Retour au carnet</a> ' +
      '<a class="btn" href="#/aide/ecrire">Comment écrire une chanson →</a></p>';
    return h;
  }

  function ligneTab(a, b, c) {
    // Les libellés servent d'intitulés quand la table s'empile sur téléphone.
    return '<tr><td data-l="Ce que tu envoies"><b>' + a + '</b></td>' +
      '<td data-l="Ce qu’ils voient">' + b + '</td>' +
      '<td data-l="Tes corrections ensuite">' + c + '</td></tr>';
  }

  function regle(sym, titre, texte) {
    return '<div class="regle"><code class="sym">' + sym + '</code><div><b>' + titre + '</b><p>' + texte + '</p></div></div>';
  }
})();
