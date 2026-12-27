/* theorie.js — comprendre le répertoire.

   Pas un cours de solfège : le strict nécessaire pour qu'un musicien peu
   initié se serve de CE carnet-là. Lire une grille, savoir ce qu'est une
   tonalité, comprendre ce que font les boutons − et +.

   Le quiz obéit à une règle, et c'est la seule qui compte : **les TYPES de
   questions tournent**. Un générateur qui garde l'énoncé et ne change que les
   nombres n'apprend qu'une position dans une liste — on sait répondre à « Am
   + 2 » sans avoir compris ce qu'est un demi-ton. Chaque module propose donc
   plusieurs façons d'interroger la même notion : calculer, reconnaître,
   choisir en situation, juger vrai ou faux. Le tirage épuise tous les types
   avant d'en répéter un, et le bilan dit lesquels sont passés. */
(function () {
  'use strict';

  var C = window.Chords;

  /* ---------------------------------------------------------- petits outils */

  function melanger(l) {
    var a = l.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function piocher(l) { return l[Math.floor(Math.random() * l.length)]; }

  /** Une question à choix : la bonne réponse est mêlée aux leurres. */
  function qcm(enonce, bonne, leurres, pourquoi) {
    var choix = melanger([bonne].concat(leurres));
    return { enonce: enonce, choix: choix, bonne: bonne, pourquoi: pourquoi };
  }

  function vraiFaux(enonce, estVrai, pourquoi) {
    return { enonce: enonce, choix: ['Vrai', 'Faux'], bonne: estVrai ? 'Vrai' : 'Faux', pourquoi: pourquoi };
  }

  var FR = { 'C': 'Do', 'D': 'Ré', 'E': 'Mi', 'F': 'Fa', 'G': 'Sol', 'A': 'La', 'B': 'Si' };
  function fr(note) {
    return FR[note[0]] + (note[1] === '#' ? '♯' : note[1] === 'b' ? '♭' : '');
  }

  var LETTRES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

  /* Les tonalités du répertoire du groupe, quand il est déverrouillé — une
     question posée sur une vraie chanson vaut mieux qu'une posée sur rien.
     Si le répertoire est fermé, on retombe sur des exemples génériques. */
  function tonalitesDuGroupe() {
    var l = (window.Carnet && window.Carnet.groupe) || [];
    return l.map(function (c) { return { titre: c.titre, cle: c.cle, bpm: c.bpm }; })
            .filter(function (c) { return c.cle; });
  }

  /* ---------------------------------------------------------- les modules */

  var MODULES = [

    /* ------------------------------------------------------ 1. les douze notes */
    {
      id: 'notes',
      titre: 'Les douze notes',
      resume: 'Pourquoi douze, et pourquoi Fa♯ et Sol♭ sont la même touche.',
      lecon: function () {
        return '<p class="aide">Pose un doigt sur une touche de piano, puis monte touche par touche — ' +
          'noires comprises. Au bout de <b>douze</b> touches, tu retombes sur la même note, en plus aigu. ' +
          'C’est tout ce qu’il y a : <b>douze notes</b>, puis ça recommence.</p>' +
          '<p class="aide">Le pas d’une touche à la suivante s’appelle un <b>demi-ton</b>. Deux demi-tons ' +
          'font un <b>ton</b>. Sur une guitare, un demi-ton, c’est une case.</p>' +
          '<div class="code">Do  Do♯  Ré  Ré♯  Mi  Fa  Fa♯  Sol  Sol♯  La  La♯  Si</div>' +
          '<p class="aide">Deux endroits n’ont pas de note entre eux : <b>entre Mi et Fa</b>, et ' +
          '<b>entre Si et Do</b>. Ce sont des demi-tons, pas des tons. C’est l’irrégularité qui fait ' +
          'toute la musique occidentale — et la seule chose à retenir par cœur ici.</p>' +
          '<p class="aide">Une même touche porte deux noms selon d’où on vient : <b>Fa♯</b> si on monte ' +
          'depuis Fa, <b>Sol♭</b> si on descend depuis Sol. Même son, même case, deux orthographes. ' +
          'C’est pour ça que l’app écrit parfois B♭m et parfois A♯m : c’est le même accord.</p>';
      },
      questions: [
        { type: 'monter', titre: 'Monter d’un demi-ton',
          faire: function () {
            var base = piocher(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
            var bonne = fr(C.transposeToken(base, 1));
            var leurres = melanger(LETTRES.filter(function (x) { return fr(C.transposeToken(x, 1)) !== bonne; }))
              .slice(0, 3).map(function (x) { return fr(C.transposeToken(x, 1)); });
            return qcm('Quelle note se trouve <b>un demi-ton au-dessus</b> de ' + fr(base) + ' ?',
              bonne, leurres,
              'Un demi-ton, c’est la touche suivante — ou la case suivante sur le manche. ' +
              'Attention aux deux endroits sans note intermédiaire : Mi→Fa et Si→Do.');
          } },
        { type: 'distance', titre: 'Compter un écart',
          faire: function () {
            var paires = [['C', 'E', 4], ['C', 'G', 7], ['A', 'C', 3], ['E', 'F', 1],
                          ['B', 'C', 1], ['D', 'A', 7], ['F', 'A', 4], ['G', 'D', 7]];
            var p = piocher(paires);
            var bonne = p[2] + ' demi-tons';
            var leurres = [p[2] + 1, p[2] - 1, p[2] + 2].filter(function (n) { return n > 0; })
              .map(function (n) { return n + ' demi-ton' + (n > 1 ? 's' : ''); });
            return qcm('Combien de <b>demi-tons</b> entre ' + fr(p[0]) + ' et ' + fr(p[1]) + ', en montant ?',
              bonne, leurres,
              'Compte touche par touche, noires comprises. Et souviens-toi que Mi→Fa et Si→Do ' +
              'ne valent qu’un demi-ton, pas un ton.');
          } },
        { type: 'enharmonie', titre: 'Deux noms, une touche',
          faire: function () {
            var paires = [['Fa♯', 'Sol♭'], ['Do♯', 'Ré♭'], ['La♯', 'Si♭'], ['Sol♯', 'La♭']];
            var p = piocher(paires);
            return qcm(p[0] + ' et ' + p[1] + ' : qu’est-ce qui est vrai ?',
              'Même note, deux façons de l’écrire',
              ['Deux notes différentes, séparées d’un demi-ton',
               'Deux notes différentes, séparées d’un ton',
               p[1] + ' est plus aigu que ' + p[0]],
              'Même touche, même case, même son. Le nom change selon la tonalité du morceau — ' +
              'c’est une question d’orthographe, pas de hauteur.');
          } },
        { type: 'vraifaux', titre: 'Vrai ou faux',
          faire: function () {
            var l = [
              ['Il y a un demi-ton entre Mi et Fa.', true,
               'Oui — c’est l’une des deux exceptions, avec Si→Do.'],
              ['Il y a un ton entre Si et Do.', false,
               'Non : c’est un demi-ton. Si et Do sont voisines, sans touche noire entre elles.'],
              ['Un ton vaut deux demi-tons.', true,
               'Oui. Sur une guitare : deux cases.'],
              ['Il existe quatorze notes différentes avant que ça recommence.', false,
               'Non, douze. Certaines portent deux noms, ce qui fait croire qu’il y en a plus.']
            ];
            var q = piocher(l);
            return vraiFaux(q[0], q[1], q[2]);
          } }
      ]
    },

    /* ------------------------------------------------------ 2. majeur et mineur */
    {
      id: 'accords',
      titre: 'Majeur et mineur',
      resume: 'Trois notes, et une seule qui décide de la couleur.',
      lecon: function () {
        return '<p class="aide">Un accord, c’est <b>plusieurs notes jouées ensemble</b>. Les plus courants ' +
          'en ont trois.</p>' +
          '<p class="aide">Prends <b>La</b>. Ajoute la note située <b>4 demi-tons</b> au-dessus (Do♯), ' +
          'puis celle située <b>7 demi-tons</b> au-dessus (Mi). Ça donne <b>La majeur</b>, écrit <code>A</code>. ' +
          'Il sonne ouvert, franc.</p>' +
          '<p class="aide">Maintenant descends la note du milieu d’un seul demi-ton : Do♯ devient Do. ' +
          'Ça donne <b>La mineur</b>, écrit <code>Am</code>. Il sonne sombre.</p>' +
          '<div class="encart"><p><b>Un demi-ton sépare la joie de la tristesse.</b> C’est la note du ' +
          'milieu, et c’est tout. Le <code>m</code> de <code>Am</code> veut dire <i>mineur</i> — ' +
          'son absence veut dire <i>majeur</i>.</p></div>' +
          '<p class="aide">Le reste de ce que tu verras dans le carnet n’est qu’une variation : ' +
          '<code>A7</code> ajoute une quatrième note, <code>Asus4</code> remplace celle du milieu. ' +
          'Tu peux jouer tout le répertoire sans savoir ce qu’elles font — mais tu ne peux pas ' +
          'ignorer majeur contre mineur.</p>';
      },
      questions: [
        { type: 'couleur', titre: 'Reconnaître la couleur',
          faire: function () {
            var acc = piocher(['Am', 'C', 'F', 'Em', 'G', 'Dm', 'Bbm', 'F#m', 'A', 'Cm']);
            var mineur = /m$/.test(acc);
            return qcm('<code>' + acc + '</code> est un accord…',
              mineur ? 'mineur' : 'majeur',
              mineur ? ['majeur', 'ni l’un ni l’autre'] : ['mineur', 'ni l’un ni l’autre'],
              'La règle tient en une ligne : un <code>m</code> collé à la lettre veut dire mineur. ' +
              'Pas de <code>m</code>, c’est majeur. Le ♯ ou le ♭ ne changent que la note de départ.');
          } },
        { type: 'construire', titre: 'Construire l’accord',
          faire: function () {
            var base = piocher(['C', 'D', 'E', 'F', 'G', 'A']);
            var mineur = Math.random() < 0.5;
            var tierce = C.transposeToken(base, mineur ? 3 : 4);
            var quinte = C.transposeToken(base, 7);
            var bonne = fr(base) + ' · ' + fr(tierce) + ' · ' + fr(quinte);
            var faux1 = fr(base) + ' · ' + fr(C.transposeToken(base, mineur ? 4 : 3)) + ' · ' + fr(quinte);
            var faux2 = fr(base) + ' · ' + fr(tierce) + ' · ' + fr(C.transposeToken(base, 8));
            var faux3 = fr(base) + ' · ' + fr(C.transposeToken(base, 5)) + ' · ' + fr(quinte);
            return qcm('Quelles notes forment <code>' + base + (mineur ? 'm' : '') + '</code> ?',
              bonne, [faux1, faux2, faux3],
              'On part de la note qui donne son nom à l’accord, puis on ajoute ' +
              (mineur ? '3' : '4') + ' demi-tons (la note qui décide de la couleur), puis 7 demi-tons.');
          } },
        { type: 'situation', titre: 'Choisir en situation',
          faire: function () {
            var l = [
              ['Tu veux un refrain qui sonne sombre, presque triste. Tu pars plutôt sur…',
               'un accord mineur', ['un accord majeur', 'un accord à quatre notes', 'une seule note tenue'],
               'Le mineur est la couleur sombre. Ce n’est pas une loi — mais c’est le réflexe qui marche.'],
              ['Le texte dit « tomorrow we both die » et tu cherches la couleur juste. Entre A et Am…',
               'Am', ['A', 'les deux sonnent pareil', 'cela dépend du tempo'],
               'Am est le mineur. Une note du milieu plus basse d’un demi-ton, et toute la phrase bascule.'],
              ['Tu veux ouvrir un morceau sur quelque chose de franc et lumineux. Tu choisis…',
               'un accord majeur', ['un accord mineur', 'un accord diminué', 'un silence'],
               'Le majeur est la couleur ouverte. C’est le réflexe de départ, à casser ensuite si tu veux.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } },
        { type: 'vraifaux', titre: 'Vrai ou faux',
          faire: function () {
            var l = [
              ['Entre un accord majeur et son mineur, une seule note change.', true,
               'Oui, celle du milieu, et d’un seul demi-ton.'],
              ['<code>F</code> est un accord mineur.', false,
               'Non : sans <code>m</code>, c’est majeur. <code>Fm</code> serait le mineur.'],
              ['<code>F#m</code> et <code>Gbm</code> sont le même accord.', true,
               'Oui — Fa♯ et Sol♭ sont la même touche, donc le même accord, écrit autrement.'],
              ['Un accord majeur contient quatre notes.', false,
               'Non, trois : la note de base, celle de la couleur, et la quinte.']
            ];
            var q = piocher(l);
            return vraiFaux(q[0], q[1], q[2]);
          } }
      ]
    },

    /* ------------------------------------------------------ 3. lire une grille */
    {
      id: 'grille',
      titre: 'Lire une chanson du carnet',
      resume: 'Les quatre signes qui composent toutes les pages de ce répertoire.',
      lecon: function () {
        var ex = ['## Refrain',
                  '> doucement, voix seule la première fois',
                  '[Am]Le texte va comme ça, [F]l’accord tombe ici',
                  '',
                  'Am  F  C  G'].join('\n');
        return '<p class="aide">Une page du carnet n’utilise que quatre signes. Les voici tous.</p>' +
          '<div class="regles">' +
          regleT('[Am]', 'Un accord', 'Entre crochets, <b>collé à la syllabe où il tombe</b>. ' +
            'Dans <code>[Am]Le texte</code>, tu plaques l’accord en disant « Le ».') +
          regleT('##', 'Une partie', 'Couplet, refrain, pont, solo. C’est ce qui te permet de ' +
            'retrouver ta place quand le chanteur dit « on reprend au pont ».') +
          regleT('&gt;', 'Une indication', 'Une consigne pour le groupe : nuance, arrangement, ' +
            'qui joue quoi. Ce n’est pas à chanter.') +
          regleT('Am F C G', 'Une grille', 'Une ligne faite <b>uniquement</b> d’accords. On la joue ' +
            'en boucle, souvent pour une intro ou un solo. Il n’y a pas de paroles dessus.') +
          '</div>' +
          '<p class="aide">Ce que ça donne à l’écran :</p>' +
          '<div class="code">' + escT(ex) + '</div>';
      },
      questions: [
        { type: 'syllabe', titre: 'Où tombe l’accord',
          faire: function () {
            var l = [
              ['[Am]Le texte va comme ça', 'Le', ['texte', 'ça', 'nulle part, il est annoncé avant'],
               'L’accord est collé à la syllabe sur laquelle il tombe. Ici il est devant « Le » : ' +
               'tu le plaques en disant « Le ».'],
              ['Just go on and [F]fetch me', 'fetch', ['Just', 'me', 'au début de la ligne'],
               'Le crochet est juste avant « fetch » : le changement d’accord se fait sur cette ' +
               'syllabe-là, pas au début de la ligne.'],
              ['I can’t get [C]away from [G]you', 'away',
               ['get', 'you', 'can’t'],
               'Deux accords sur la ligne : C sur « away », G sur « you ». Chacun tombe sur la ' +
               'syllabe qui le suit immédiatement.']
            ];
            var q = piocher(l);
            return qcm('Dans <code>' + escT(q[0]) + '</code>, sur quelle syllabe change l’accord ?',
              q[1], q[2], q[3]);
          } },
        { type: 'symbole', titre: 'Reconnaître un signe',
          faire: function () {
            var l = [
              ['##', 'Un titre de partie : couplet, refrain, pont…',
               ['Un accord', 'Une indication pour le groupe', 'Un commentaire à ignorer']],
              ['&gt;', 'Une indication pour le groupe, à ne pas chanter',
               ['Un accord', 'Un titre de partie', 'Une répétition']],
              ['[G]', 'Un accord, à plaquer sur la syllabe qui suit',
               ['Un titre de partie', 'Une indication scénique', 'Le numéro de la mesure']]
            ];
            var q = piocher(l);
            return qcm('Dans le carnet, que signifie <code>' + q[0] + '</code> ?', q[1], q[2],
              'Quatre signes seulement, et chacun a un rôle unique : <code>[ ]</code> un accord, ' +
              '<code>##</code> une partie, <code>&gt;</code> une indication, et une ligne d’accords seuls une grille.');
          } },
        { type: 'grille', titre: 'Grille ou paroles',
          faire: function () {
            var l = [
              ['Am  F  C  G', 'Une grille : on la joue en boucle, sans paroles',
               ['Des paroles sans accords', 'Un titre de partie', 'Une erreur de frappe']],
              ['[Am]Le texte va comme ça', 'Une ligne de paroles avec son accord',
               ['Une grille à jouer en boucle', 'Une indication pour le groupe', 'Un titre de partie']],
              ['E7  E7  E7  E7', 'Une grille : quatre mesures du même accord',
               ['Quatre paroles différentes', 'Une erreur, l’accord est répété', 'Un titre de partie']]
            ];
            var q = piocher(l);
            return qcm('Cette ligne — <code>' + escT(q[0]) + '</code> — c’est quoi ?', q[1], q[2],
              'Une ligne faite uniquement d’accords est une grille : pas de texte dessus, on la ' +
              'tourne. Dès qu’il y a des mots, c’est une ligne de paroles.');
          } },
        { type: 'usage', titre: 'Se servir de la page',
          faire: function () {
            var l = [
              ['Le chanteur dit « on reprend au pont ». Qu’est-ce que tu cherches des yeux ?',
               'La ligne qui commence par <code>##</code>',
               ['Le premier crochet', 'La fin de la page', 'La ligne la plus longue'],
               'Les <code>##</code> découpent la chanson. C’est à ça qu’ils servent : retrouver sa ' +
               'place sans réécouter tout le morceau.'],
              ['Tu vois <code>&gt; batterie seule 4 mesures</code>. Tu fais quoi ?',
               'Tu le lis comme une consigne, tu ne le chantes pas',
               ['Tu le chantes', 'Tu plaques un accord', 'Tu passes au couplet suivant'],
               'Une ligne qui commence par <code>&gt;</code> est une indication pour le groupe. ' +
               'Elle ne fait pas partie du texte.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } }
      ]
    },

    /* ------------------------------------------------------ 4. la tonalité */
    {
      id: 'tonalite',
      titre: 'La tonalité',
      resume: 'Ce que « en Am » veut dire, et pourquoi c’est écrit en haut de chaque chanson.',
      lecon: function () {
        return '<p class="aide">En haut de chaque chanson du carnet, tu lis quelque chose comme ' +
          '<b>en Am · 93 bpm</b>. Le premier est la <b>tonalité</b>.</p>' +
          '<p class="aide">La tonalité, c’est la note autour de laquelle le morceau tourne et sur ' +
          'laquelle il a envie de se reposer. Joue la dernière note d’une chanson : neuf fois sur dix, ' +
          'c’est elle.</p>' +
          '<p class="aide">Elle se note comme un accord : <code>Am</code> pour La mineur, ' +
          '<code>G</code> pour Sol majeur. Et elle emporte avec elle une poignée d’accords qui ' +
          '« vont ensemble » — c’est pour ça qu’un morceau en Am utilise si souvent Am, F, C et G.</p>' +
          '<div class="encart"><p><b>À quoi ça te sert concrètement ?</b> À trois choses. ' +
          'Savoir si le morceau sera haut ou bas pour ta voix. Savoir quelles cases du manche vont ' +
          'sonner juste quand tu improvises. Et enchaîner deux morceaux de la même tonalité sans ' +
          'que l’oreille tique.</p></div>';
      },
      questions: [
        { type: 'lire', titre: 'Lire l’en-tête',
          faire: function () {
            var vrai = tonalitesDuGroupe();
            var ch = vrai.length ? piocher(vrai) : { titre: 'un morceau du carnet', cle: 'Am' };
            var min = /m$/.test(ch.cle);
            return qcm('L’en-tête affiche <b>en ' + ch.cle + '</b>. Qu’est-ce que ça dit ?',
              'Le morceau tourne autour de ' + fr(ch.cle.replace(/m$/, '')) + ', en ' + (min ? 'mineur' : 'majeur'),
              ['Le morceau commence forcément par cet accord',
               'Il faut jouer cet accord à chaque mesure',
               'C’est le nombre de mesures du refrain'],
              'La tonalité est le centre de gravité du morceau, pas son premier accord. ' +
              'Beaucoup de chansons commencent ailleurs et y reviennent à la fin.');
          } },
        { type: 'couleur', titre: 'Majeur ou mineur',
          faire: function () {
            var cle = piocher(['Gm', 'A', 'Am', 'Cm', 'F#m', 'B', 'Bbm', 'D', 'Em']);
            var min = /m$/.test(cle);
            return qcm('Une chanson <b>en ' + cle + '</b> est en tonalité…',
              min ? 'mineure' : 'majeure',
              min ? ['majeure', 'sans tonalité'] : ['mineure', 'sans tonalité'],
              'Même règle que pour les accords : un <code>m</code> veut dire mineur. ' +
              'Rien d’autre à regarder.');
          } },
        { type: 'utilite', titre: 'À quoi ça sert',
          faire: function () {
            var l = [
              ['Tu veux enchaîner deux morceaux sans rupture dans une setlist. Tu regardes…',
               'leurs tonalités', ['leur durée', 'leur nombre de couplets', 'leur année de sortie'],
               'Deux morceaux dans la même tonalité, ou dans des tonalités voisines, s’enchaînent ' +
               'sans que l’oreille accroche.'],
              ['Tu improvises un solo et tu veux savoir quelles notes vont sonner juste. Tu pars de…',
               'la tonalité du morceau', ['le tempo', 'le nombre de mesures', 'le titre'],
               'La tonalité te donne la famille de notes qui fonctionne. C’est le premier repère ' +
               'de tout improvisateur.'],
              ['Le chanteur se demande si un morceau sera dans sa voix. Il regarde d’abord…',
               'la tonalité', ['le bpm', 'la longueur du texte', 'le nom du producteur'],
               'La tonalité dit en gros où se situe le morceau en hauteur. C’est ce qui décide ' +
               's’il faudra transposer.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } },
        { type: 'vraifaux', titre: 'Vrai ou faux',
          faire: function () {
            var l = [
              ['La tonalité est toujours le premier accord de la chanson.', false,
               'Non. C’est le centre de gravité, pas le point de départ. Beaucoup de morceaux ' +
               'commencent sur un autre accord et reviennent à la tonalité à la fin.'],
              ['Deux morceaux dans la même tonalité s’enchaînent facilement.', true,
               'Oui — c’est le réflexe de base quand on construit une setlist.'],
              ['Changer de tonalité change la mélodie du morceau.', false,
               'Non : ça la déplace en hauteur, elle garde exactement la même forme. C’est ce que ' +
               'fait la transposition.']
            ];
            var q = piocher(l);
            return vraiFaux(q[0], q[1], q[2]);
          } }
      ]
    },

    /* ------------------------------------------------------ 5. transposer */
    {
      id: 'transposer',
      titre: 'Transposer',
      resume: 'Les boutons − et +, et le seul moment où il faut s’en servir.',
      lecon: function () {
        return '<p class="aide">Transposer, c’est <b>déplacer tout le morceau en hauteur</b>, sans rien ' +
          'changer d’autre. Tous les accords montent ou descendent du même nombre de demi-tons, en ' +
          'même temps. La mélodie garde exactement sa forme : elle est juste plus haute ou plus basse.</p>' +
          '<p class="aide">Dans la barre au-dessus d’une chanson : <b>−</b> descend d’un demi-ton, ' +
          '<b>+</b> monte d’un demi-ton, et le chiffre du milieu remet à zéro.</p>' +
          '<div class="code">Am  F  C  G    →  (+2)  →    Bm  G  D  A</div>' +
          '<div class="encart"><p><b>Le seul moment où ça sert vraiment : la voix.</b> ' +
          'Si le chanteur force dans les aigus, on descend. S’il traîne dans des graves inaudibles, ' +
          'on monte. Deux demi-tons suffisent presque toujours — et ça se teste <i>avant</i> ' +
          'd’apprendre le morceau, pas après.</p></div>' +
          '<p class="aide">Côté guitare, transposer peut rendre un morceau injouable en position ' +
          'ouverte. C’est là qu’intervient le capo, au module suivant.</p>';
      },
      questions: [
        { type: 'calcul', titre: 'Calculer le résultat',
          faire: function () {
            var acc = piocher(['Am', 'C', 'F', 'G', 'Em', 'D', 'Bm', 'A']);
            var pas = piocher([1, 2, 3, -1, -2]);
            var bonne = C.transposeToken(acc, pas);
            var leurres = [C.transposeToken(acc, pas + 1), C.transposeToken(acc, pas - 1),
                           C.transposeToken(acc, -pas)]
              .filter(function (x, i, a) { return x !== bonne && a.indexOf(x) === i; }).slice(0, 3);
            return qcm('<code>' + acc + '</code> transposé de <b>' + (pas > 0 ? '+' : '') + pas +
              '</b>, ça donne…', bonne, leurres,
              'On déplace la note de base de ' + Math.abs(pas) + ' demi-ton' +
              (Math.abs(pas) > 1 ? 's' : '') + ' ' + (pas > 0 ? 'vers le haut' : 'vers le bas') +
              '. Le caractère mineur ou majeur, lui, ne bouge jamais.');
          } },
        { type: 'inverse', titre: 'Retrouver l’écart',
          faire: function () {
            var acc = piocher(['Am', 'C', 'G', 'Em', 'D']);
            var pas = piocher([1, 2, 3, 4, 5]);
            var arrivee = C.transposeToken(acc, pas);
            var bonne = '+' + pas;
            var leurres = ['+' + (pas + 1), '+' + (pas - 1 || pas + 2), '−' + pas];
            return qcm('Le morceau est passé de <code>' + acc + '</code> à <code>' + arrivee +
              '</code>. De combien a-t-on transposé ?', bonne, leurres,
              'Compte les demi-tons entre les deux notes de base. Tous les autres accords du ' +
              'morceau ont bougé d’autant.');
          } },
        { type: 'situation', titre: 'Décider en répète',
          faire: function () {
            var l = [
              ['Le chanteur force et casse sa voix sur le refrain. Tu fais quoi ?',
               'Tu descends : bouton −',
               ['Tu montes : bouton +', 'Tu changes le tempo', 'Tu enlèves le refrain'],
               'Trop haut pour la voix : on descend. Un ou deux demi-tons suffisent le plus souvent.'],
              ['Le chanteur est noyé, ses graves ne passent pas au-dessus du groupe. Tu fais quoi ?',
               'Tu montes : bouton +',
               ['Tu descends : bouton −', 'Tu joues plus fort', 'Tu changes de morceau'],
               'Trop bas pour la voix : on monte. La voix porte mieux et le morceau respire.'],
              ['Quand faut-il tester la transposition ?',
               'Avant d’apprendre le morceau',
               ['Après l’avoir travaillé un mois', 'Le soir du concert', 'Jamais, c’est triché'],
               'Après, tout le monde a mémorisé des positions à refaire. Avant, ça ne coûte rien.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } },
        { type: 'vraifaux', titre: 'Vrai ou faux',
          faire: function () {
            var l = [
              ['Transposer déforme la mélodie du morceau.', false,
               'Non : elle garde exactement la même forme, elle est seulement plus haute ou plus basse.'],
              ['Transposer ne déplace que le premier accord.', false,
               'Non, tous les accords bougent du même écart, en même temps. Sinon le morceau ne ' +
               'tiendrait plus debout.'],
              ['Un accord mineur reste mineur après transposition.', true,
               'Oui. Seule la note de base se déplace ; la couleur ne change jamais.'],
              ['Transposer de +12 redonne exactement les mêmes accords.', true,
               'Oui — douze demi-tons, c’est le tour complet. On retombe sur les mêmes noms, une ' +
               'octave plus haut.']
            ];
            var q = piocher(l);
            return vraiFaux(q[0], q[1], q[2]);
          } }
      ]
    },

    /* ------------------------------------------------------ 6. le capo */
    {
      id: 'capo',
      titre: 'Le capo',
      resume: 'Pourquoi un guitariste pince son manche, et ce que ça change pour les autres.',
      lecon: function () {
        return '<p class="aide">Le capo est une pince qui serre toutes les cordes sur une case. ' +
          'Elle déplace le point de départ du manche : la guitare devient plus aiguë, et les ' +
          'positions ouvertes redeviennent utilisables ailleurs.</p>' +
          '<p class="aide">Capo à la case 2, tu fais la <b>forme</b> de Am — et il sort un <b>Bm</b>. ' +
          'Chaque case monte d’un demi-ton.</p>' +
          '<div class="code">forme Am + capo 2  →  Bm      forme G + capo 3  →  B♭</div>' +
          '<div class="encart"><p><b>À quoi ça sert.</b> Certaines tonalités sont pénibles à la ' +
          'guitare en position ouverte — B♭m, F♯m, C♯. Avec un capo, tu rejoues des formes faciles ' +
          '(Am, Em, G, C) et il sort la bonne tonalité. Tu gardes le son des cordes à vide, que les ' +
          'barrés n’ont pas.</p></div>' +
          '<div class="encart attention"><p><b>Le piège en répète.</b> Le guitariste au capo 2 dit ' +
          '« je fais un Am », mais le groupe entend un Bm. Quand vous vous donnez des accords à voix ' +
          'haute, dites toujours <b>ce qui sonne</b>, pas la forme de vos doigts.</p></div>';
      },
      questions: [
        { type: 'calcul', titre: 'Ce qui sort vraiment',
          faire: function () {
            var forme = piocher(['Am', 'Em', 'G', 'C', 'D', 'E']);
            var case_ = piocher([1, 2, 3, 4, 5]);
            var bonne = C.transposeToken(forme, case_);
            var leurres = [C.transposeToken(forme, case_ + 1), C.transposeToken(forme, case_ - 1),
                           C.transposeToken(forme, -case_)]
              .filter(function (x, i, a) { return x !== bonne && a.indexOf(x) === i; }).slice(0, 3);
            return qcm('Capo case <b>' + case_ + '</b>, tu fais la <b>forme de ' + forme +
              '</b>. Quel accord sonne ?', bonne, leurres,
              'Une case = un demi-ton. Case ' + case_ + ', c’est donc ' + case_ +
              ' demi-ton' + (case_ > 1 ? 's' : '') + ' au-dessus de ' + forme + '.');
          } },
        { type: 'placer', titre: 'Où poser le capo',
          faire: function () {
            var l = [
              ['Le morceau est en <code>Bm</code>, pénible en position ouverte. Tu veux jouer des formes de Am.',
               'Capo 2', ['Capo 1', 'Capo 4', 'Pas de capo, barré obligatoire'],
               'De Am à Bm il y a 2 demi-tons. Capo 2, formes de Am, il sort du Bm.'],
              ['Le morceau est en <code>B♭m</code>. Tu veux jouer des formes de Am.',
               'Capo 1', ['Capo 2', 'Capo 3', 'Capo 5'],
               'De Am à B♭m il y a 1 demi-ton. Capo 1 et tu joues en Am toute la soirée.'],
              ['Le morceau est en <code>C♯m</code>. Tu veux jouer des formes de Am.',
               'Capo 4', ['Capo 2', 'Capo 3', 'Capo 5'],
               'De La à Do♯ il y a 4 demi-tons. Capo 4, formes de Am.']
            ];
            var q = piocher(l);
            return qcm(q[0] + ' Où mets-tu le capo ?', q[1], q[2], q[3]);
          } },
        { type: 'communiquer', titre: 'Se parler sans se tromper',
          faire: function () {
            var l = [
              ['Tu es capo 3 et tu fais une forme de G. Le bassiste te demande quel accord tu joues. Tu réponds…',
               'B♭ — ce qui sonne',
               ['G — la forme que je fais', 'les deux à la fois', 'capo 3'],
               'Le bassiste n’a pas de capo : il doit jouer ce qui sonne. Toujours annoncer le son, ' +
               'jamais la forme.'],
              ['Le chanteur demande la tonalité du morceau. Tu es capo 2, en formes de Em. Tu dis…',
               'F♯m', ['Em', 'capo 2', 'Em ou F♯m, au choix'],
               'La tonalité réelle est ce qui sort des cordes : Em + 2 demi-tons = F♯m.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } },
        { type: 'vraifaux', titre: 'Vrai ou faux',
          faire: function () {
            var l = [
              ['Le capo rend la guitare plus grave.', false,
               'Non, plus aiguë : il raccourcit les cordes.'],
              ['Avec un capo, tu peux jouer une tonalité difficile avec des formes faciles.', true,
               'C’est exactement sa raison d’être.'],
              ['Un capo change la tonalité réelle du morceau.', false,
               'Non — il change la forme de tes doigts. La tonalité, elle, reste celle du morceau : ' +
               'c’est toi qui t’adaptes à elle.'],
              ['Capo 5 monte de cinq demi-tons.', true,
               'Oui, une case par demi-ton.']
            ];
            var q = piocher(l);
            return vraiFaux(q[0], q[1], q[2]);
          } }
      ]
    },

    /* ------------------------------------------------------ 7. tempo et mesures */
    {
      id: 'tempo',
      titre: 'Le tempo et les mesures',
      resume: 'Ce que veut dire 93 bpm, et pourquoi on compte jusqu’à quatre.',
      lecon: function () {
        return '<p class="aide">Le <b>tempo</b> est la vitesse du morceau. Il se mesure en ' +
          '<b>bpm</b> — <i>beats per minute</i>, battements par minute. 60 bpm, c’est un battement ' +
          'par seconde, comme une trotteuse. 120 bpm, c’est deux fois plus rapide.</p>' +
          '<p class="aide">Les battements se regroupent, presque toujours par <b>quatre</b>. ' +
          'Ce paquet de quatre s’appelle une <b>mesure</b>. C’est pour ça qu’un batteur compte ' +
          '« un, deux, trois, quatre » avant de lancer : il donne le tempo <i>et</i> le départ de ' +
          'la mesure en même temps.</p>' +
          '<div class="encart"><p><b>Le repère qui sert en répète :</b> un changement d’accord tombe ' +
          'presque toujours sur le « un ». Si tu es perdu, compte jusqu’à quatre en boucle et ' +
          'rattrape-toi au « un » suivant — pas en cherchant la syllabe exacte.</p></div>' +
          '<p class="aide">Chaque chanson du carnet affiche son tempo. Le bouton <b>♩</b> dans la ' +
          'barre lance un métronome déjà réglé dessus.</p>';
      },
      questions: [
        { type: 'lire', titre: 'Lire un tempo',
          faire: function () {
            var bpm = piocher([60, 90, 120, 93, 68, 130]);
            return qcm('<b>' + bpm + ' bpm</b>, ça veut dire…',
              bpm + ' battements par minute',
              [bpm + ' mesures par minute', bpm + ' notes par mesure', bpm + ' secondes par mesure'],
              '« bpm » = <i>beats per minute</i>, soit des battements par minute. ' +
              'À 60 bpm, un battement par seconde.');
          } },
        { type: 'comparer', titre: 'Comparer deux morceaux',
          faire: function () {
            var paires = [[68, 130], [93, 120], [108, 158], [120, 186], [68, 93]];
            var p = piocher(paires);
            var lent = p[0], vite = p[1];
            var question = Math.random() < 0.5;
            return qcm('Entre un morceau à <b>' + lent + ' bpm</b> et un à <b>' + vite +
              ' bpm</b>, lequel est le plus ' + (question ? 'rapide' : 'lent') + ' ?',
              (question ? vite : lent) + ' bpm',
              [(question ? lent : vite) + ' bpm', 'Les deux vont à la même vitesse',
               'Impossible à dire sans écouter'],
              'Plus le nombre est grand, plus il y a de battements dans la minute, donc plus c’est ' +
              'rapide. Rien d’autre n’entre en jeu.');
          } },
        { type: 'mesure', titre: 'Compter la mesure',
          faire: function () {
            var l = [
              ['Le batteur compte avant de lancer le morceau. Jusqu’à combien, en général ?',
               'Quatre', ['Deux', 'Six', 'Huit'],
               'La mesure à quatre temps est de loin la plus courante. Le décompte donne le tempo ' +
               'et le départ de la mesure d’un seul geste.'],
              ['Tu es perdu au milieu d’un morceau. Le réflexe le plus efficace, c’est…',
               'Compter jusqu’à quatre et repartir sur le « un »',
               ['Chercher la syllabe exacte dans le texte', 'S’arrêter et attendre la fin',
                'Jouer plus fort'],
               'Les changements d’accord tombent sur le « un ». Rattraper la mesure est plus rapide ' +
               'et plus sûr que de retrouver un mot précis.'],
              ['Dans une mesure à quatre temps, le changement d’accord tombe le plus souvent sur…',
               'le premier temps', ['le deuxième temps', 'le quatrième temps', 'entre deux temps'],
               'Le « un » porte l’accord. C’est ce qui rend le comptage utile quand on décroche.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } },
        { type: 'pratique', titre: 'Travailler avec le métronome',
          faire: function () {
            var l = [
              ['Un passage ne passe pas, tes doigts s’emmêlent. Tu fais quoi avec le métronome ?',
               'Tu ralentis jusqu’à ce que ce soit propre, puis tu remontes par paliers',
               ['Tu accélères pour forcer le passage', 'Tu coupes le métronome',
                'Tu joues le passage une fois par jour sans métronome'],
               'Jouer juste lentement, puis monter de quelques bpm à la fois. Répéter vite un geste ' +
               'raté ne fait que l’installer.'],
              ['Le morceau est à 186 bpm mais se ressent deux fois plus lent. Ça s’appelle…',
               'un tempo compté en double',
               ['une erreur du producteur', 'un changement de mesure', 'un morceau sans tempo'],
               'Certains beats sont notés au double de ce qu’on ressent. Tu peux travailler à 93 ' +
               'et tomber juste.']
            ];
            var q = piocher(l);
            return qcm(q[0], q[1], q[2], q[3]);
          } }
      ]
    }
  ];

  /* ------------------------------------------------- aides de rendu locales */

  function escT(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function regleT(sym, titre, texte) {
    return '<div class="regle"><code class="sym">' + sym + '</code><div><b>' + titre +
      '</b><p>' + texte + '</p></div></div>';
  }

  /* ----------------------------------------------------------- le tirage

     Le cœur de la chose. On épuise tous les types avant d'en répéter un :
     impossible de tomber six fois sur « calcule Am + 2 » et de croire qu'on a
     compris la transposition. */

  function tirer(module, n) {
    var types = module.questions;
    var choisis = [];
    while (choisis.length < n) {
      var tour = melanger(types);
      for (var i = 0; i < tour.length && choisis.length < n; i++) choisis.push(tour[i]);
    }
    return choisis.map(function (g) {
      var q = g.faire();
      q.type = g.type;
      q.typeTitre = g.titre;
      return q;
    });
  }

  function module(id) {
    return MODULES.filter(function (m) { return m.id === id; })[0] || null;
  }

  /* ------------------------------------------- ce que le répertoire demande

     Tout ici est CALCULÉ sur les chansons réellement présentes. Rien n'est
     écrit d'avance : le jour où une chanson change de tonalité ou gagne des
     accords, l'écran suit. Et quand une donnée manque — pas encore d'accords
     dans le carnet — on le dit, au lieu d'inventer. */

  /* Les formes ouvertes qu'un guitariste débutant tient vraiment. Au-delà de
     la case 5, le capo étouffe le son et n'a plus d'intérêt. */
  var FORMES_MIN = ['Am', 'Em', 'Dm'];
  var FORMES_MAJ = ['C', 'G', 'D', 'A', 'E'];
  var CAPO_MAX = 5;

  function hauteurDe(nom) {
    var c = C.parse(nom.replace(/m$/, ''));
    return c ? c.root : null;
  }

  /** Les capos qui permettent de jouer `cle` avec une forme ouverte. */
  function capoPour(cle) {
    if (!cle) return [];
    var mineur = /m$/.test(cle) && !/maj/.test(cle);
    var cible = hauteurDe(cle);
    if (cible === null) return [];
    var formes = mineur ? FORMES_MIN : FORMES_MAJ;
    var out = [];
    formes.forEach(function (f) {
      var ecart = ((cible - hauteurDe(f)) % 12 + 12) % 12;
      if (ecart <= CAPO_MAX) out.push({ capo: ecart, forme: f });
    });
    return out.sort(function (x, y) { return x.capo - y.capo; });
  }

  /** Tous les accords écrits dans une chanson, avec leur nombre d'apparitions. */
  function accordsDe(chanson) {
    var compte = {};
    var blocs = (window.Carnet && window.Carnet.analyser)
      ? window.Carnet.analyser(chanson.contenu) : [];
    blocs.forEach(function (b) {
      // Même découpage que `accordsUtilises` dans app.js : une cellule d'accord
      // peut en contenir plusieurs, séparés par des espaces.
      var toks = [];
      if (b.type === 'ligne' && b.paires) {
        b.paires.forEach(function (p) { if (p.accord) toks = toks.concat(p.accord.split(/\s+/)); });
      } else if (b.type === 'accords' && b.mots) {
        toks = b.mots;
      }
      toks.forEach(function (t) {
        if (!C.isChord(t)) return;
        compte[t] = (compte[t] || 0) + 1;
      });
    });
    return compte;
  }

  /** Le portrait chiffré du répertoire : tonalités, tempos, accords. */
  function portrait(chansons) {
    var avecCle = [], avecBpm = [], accords = {}, nbAccords = 0;
    (chansons || []).forEach(function (ch) {
      if (ch.cle) avecCle.push(ch);
      var bpm = parseInt(ch.bpm, 10);
      if (bpm > 0) avecBpm.push({ titre: ch.titre, bpm: bpm });
      var a = accordsDe(ch);
      Object.keys(a).forEach(function (k) {
        accords[k] = (accords[k] || 0) + a[k];
        nbAccords += a[k];
      });
    });
    avecBpm.sort(function (a, b) { return a.bpm - b.bpm; });
    var mineures = avecCle.filter(function (c) { return /m$/.test(c.cle) && !/maj/.test(c.cle); });
    var classes = Object.keys(accords).sort(function (a, b) { return accords[b] - accords[a]; });
    return {
      total: (chansons || []).length,
      avecCle: avecCle, avecBpm: avecBpm,
      mineures: mineures.length, majeures: avecCle.length - mineures.length,
      accords: accords, accordsTries: classes, nbAccords: nbAccords
    };
  }

  window.Theorie = {
    MODULES: MODULES,
    module: module,
    tirer: tirer,
    melanger: melanger,
    PAR_QUIZ: 8,
    portrait: portrait,
    capoPour: capoPour,
    accordsDe: accordsDe,
    CAPO_MAX: CAPO_MAX
  };
})();
