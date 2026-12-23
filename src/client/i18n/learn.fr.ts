import { plural } from './plural'
import type { learnEn } from './learn.en'

/** A move in points, signed: « +6 points », « -1 point ». */
const moved = (diff: number) =>
  `${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff) === 1 ? 'point' : 'points'}`

export const learnFr: typeof learnEn = {
  bands: { good: 'Bon', warn: 'À surveiller', bad: 'À traiter', none: 'Incomplet' },
  verdict: {
    good: 'Le code est en bonne forme.',
    warn: 'Le code tient, mais certains points se dégradent.',
    bad: 'Le code demande de l’attention.',
    none: 'Aucune règle n’a encore de résultat.',
  },
  tally: (failing: number, total: number, pending: number) =>
    `${plural(failing, 'règle en échec', 'règles en échec')} sur ${total}${
      pending ? `, ${plural(pending, 'pas encore lancée', 'pas encore lancées')}` : ''
    }.`,
  sinceBaseline: (diff: number) =>
    diff === 0 ? 'Identique à la référence.' : `${moved(diff)} depuis la référence.`,
  baselineMove: (diff: number, date: string) =>
    diff === 0
      ? `Identique à la référence du ${date}`
      : `${moved(diff)} depuis la référence du ${date}`,
  baselineOn: (families: number) =>
    `Mesuré sur ${families === 1 ? 'la seule famille' : `les ${families} familles`} que la référence note.`,
  notInBaseline: (families: string) => `Hors référence, donc hors comparaison : ${families}.`,
  onlyInBaseline: (families: string) =>
    `Notées dans la référence, sans résultat aujourd’hui : ${families}.`,
  offBaseline: 'Pas dans la référence.',

  stale: {
    title: (n: number) =>
      n === 1
        ? '1 résultat est plus vieux que le code'
        : `${n} résultats sont plus vieux que le code`,
    kinds: {
      command: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'commande lancée', 'commandes lancées')} ${when}`
          : `${n} commandes, la plus ancienne lancée ${when}`,
      ai: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'audit IA lancé', 'audits IA lancés')} ${when}`
          : `${n} audits IA, le plus ancien lancé ${when}`,
      outdated: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'contrôle des dépendances lancé', 'contrôles des dépendances lancés')} ${when}`
          : `${n} contrôles des dépendances, le plus ancien lancé ${when}`,
      duplication: (n: number, when: string, together: boolean) =>
        together
          ? `${plural(n, 'mesure de duplication lancée', 'mesures de duplication lancées')} ${when}`
          : `${n} mesures de duplication, la plus ancienne lancée ${when}`,
    },
    text: 'Ils datent d’un commit précédent, et le score les compte tels quels.',
    gone: (findings: number, files: number) =>
      `${plural(findings, 'constat vise', 'constats visent')} ${
        files === 1 ? 'un fichier qui n’existe plus' : `${files} fichiers qui n’existent plus`
      }.`,
    seeAudits: 'Voir les audits IA',
    seeRules: 'Les voir dans les règles',
  },

  trend: {
    noneYet:
      'L’historique commence ici : la page enregistre un point à chaque analyse, --check à chaque lancement, un par commit. La courbe apparaît au prochain commit.',
    label: (n: number, min: number, max: number) =>
      `Score global sur les ${plural(n, 'dernier commit enregistré', 'derniers commits enregistrés')}, de ${min} à ${max}`,
    title: 'Évolution',
    recorded: (n: number) => plural(n, 'analyse enregistrée', 'analyses enregistrées'),
    constant: (families: string) =>
      `Trait plein : ${families}, les familles que chaque analyse a notées. Pointillé : le score que chacune a enregistré.`,
    onScope: (score: number) => `${score} sur les familles que chaque analyse a notées`,
    point: (entry: { at: string; commit: string | null; dirty: boolean }, score: number) =>
      `${entry.at.slice(0, 10)} · ${entry.commit?.slice(0, 7) ?? 'sans commit'}${
        entry.dirty ? ' (modifications non commitées)' : ''
      } · ${score}`,
    sincePrevious: (diff: number, commit: string | null) =>
      `${diff === 0 ? '±0' : `${diff > 0 ? '+' : ''}${diff}`} depuis ${commit?.slice(0, 7) ?? 'l’analyse précédente'}`,
    sameFamilies: 'à familles égales',
    scope: (common: string, others: string) =>
      `Comparé sur ${common}. Hors comparaison, notées d’un seul côté : ${others}.`,
  },

  howTitle: 'Comment ce score est-il calculé ?',
  how: [
    'Chaque règle part de 100 et perd la moitié de sa note à chaque palier de problèmes : 1 pour une règle critique, 3 pour une haute, 6 pour une moyenne, 12 pour une basse. Une note n’atteint jamais zéro : chaque correction se voit.',
    'Une famille est la moyenne de ses règles, pondérée par leur sévérité (critique ×8, haute ×4, moyenne ×2, basse ×1). Une règle pas encore lancée ne compte pas.',
    'Le score global est la moyenne des familles qui ont un résultat.',
  ],
  tableHead: ['Sévérité', 'Note divisée par deux tous les', 'Poids dans sa famille'] as [
    string,
    string,
    string,
  ],
  problems: (n: number) => plural(n, 'problème', 'problèmes'),
  scale: '80 et plus : bon · de 50 à 79 : à surveiller · moins de 50 : à traiter.',

  familiesTitle: 'Les familles',
  familyText: {
    architecture:
      'Le respect de vos couches : ce qui remonte, ce qui fait l’aller-retour, les cycles.',
    'clean-code':
      'La lisibilité du code : taille des fichiers, complexité et signature des fonctions, motifs proscrits.',
    tooling: 'Les commandes de votre projet — lint, types, tests — lancées comme des règles.',
    database:
      'Si le schéma tient : clés étrangères qui remontent une couche, deux features imbriquées l’une dans l’autre, features sœurs reliées en direct plutôt que par une table de jonction.',
    ai: 'Des relectures par Claude, à la demande, de ce qu’une règle ne sait pas mesurer.',
  },
  familyIdle: {
    tooling: 'Pas encore lancées : les commandes se lancent depuis la page Règles.',
    ai: 'Pas encore lancés : un audit prend quelques minutes à Claude, il se lance à la demande.',
    other: 'Pas encore de résultat.',
  },
  seeRules: 'Voir les règles',
  moreRules: (n: number) => `+ ${n} autre${n > 1 ? 's' : ''}`,
  fewerRules: 'Réduire',
  runCommands: 'Lancer les commandes',
  rerunCommands: (n: number) => `Relancer (${n} périmée${n > 1 ? 's' : ''})`,
  commandsRunning: 'En cours…',

  prioritiesTitle: 'À traiter d’abord',
  prioritiesText: 'Les règles en échec qui pèsent le plus sur le score.',
  noPriorities: 'Aucune règle en échec : rien d’urgent.',
  priorityHead: {
    rule: 'Règle',
    severity: 'Gravité',
    cases: 'Cas',
    gain: 'Gain sur sa famille',
    action: 'Action',
  },
  gain: (points: number) =>
    points < 1 ? 'moins de 1 point' : `+${plural(points, 'point', 'points')}`,
  open: 'Ouvrir',
  what: 'Ce que ça veut dire',
  why: 'Pourquoi c’est important',
  fix: 'Comment corriger',
  kinds: {
    layers: {
      what: 'Un import qui va d’une couche basse vers une couche plus haute.',
      why: 'Le bas de la pile ne devrait rien savoir du haut : sinon, changer un écran casse le socle.',
      fix: 'Descendre le code partagé, ou inverser la dépendance (callback, injection, événement).',
    },
    mutual: {
      what: 'Deux features de la même couche qui s’importent l’une l’autre.',
      why: 'Elles ne peuvent plus évoluer, se tester ni se déplacer séparément.',
      fix: 'Extraire leur partie commune dans une troisième feature, ou ne garder qu’un sens.',
    },
    siblings: {
      what: 'Une feature qui en importe une autre de sa couche, là où elles devraient rester indépendantes.',
      why: 'Chaque lien entre features sœurs rend la suivante plus difficile à isoler.',
      fix: 'Passer par une couche plus basse (UI partagée, état) plutôt que d’aller chercher chez la voisine.',
    },
    'no-cycle': {
      what: 'Une boucle d’imports entre fichiers : A importe B, qui finit par importer A.',
      why: 'L’ordre de chargement devient fragile et le code impossible à découper.',
      fix: 'Sortir le morceau commun dans un fichier que les deux importent.',
    },
    'forbid-import': {
      what: 'Un import que votre config interdit explicitement.',
      why: 'C’est une frontière que vous avez décidé de protéger.',
      fix: 'La franchir par l’interface prévue pour ça.',
    },
    'max-lines': {
      what: 'Un fichier plus long que la limite.',
      why: 'Un long fichier mélange souvent plusieurs responsabilités et se relit mal.',
      fix: 'Le découper par responsabilité : un composant, un hook ou un utilitaire par fichier.',
    },
    complexity: {
      what: 'Une fonction avec trop de chemins possibles (if, boucles, ?:, &&…).',
      why: 'Chaque chemin est un cas à comprendre et à tester ; au-delà de 15, les bugs s’y cachent.',
      fix: 'Extraire des sous-fonctions, sortir tôt, remplacer des conditions par une table.',
    },
    'max-params': {
      what: 'Une fonction qui prend trop de paramètres.',
      why: 'L’appel devient illisible et l’ordre des arguments une source d’erreurs.',
      fix: 'Regrouper les paramètres dans un objet nommé.',
    },
    pattern: {
      what: 'Un motif de code que vous avez choisi d’interdire (any, par exemple).',
      why: 'Il contourne une garantie, souvent celle du typage.',
      fix: 'Remplacer chaque occurrence par la forme sûre.',
    },
    command: {
      what: 'Une commande de votre projet a échoué.',
      why: 'Un lint, un typage ou un test rouge, c’est un problème que vos outils ont déjà trouvé.',
      fix: 'Ouvrir la sortie de la commande dans la page Règles et corriger les erreurs listées.',
    },
    ai: {
      what: 'Un problème relevé par Claude en relisant le code.',
      why: 'Il couvre ce qu’une règle automatique ne sait pas mesurer : nommage, responsabilités, intentions.',
      fix: 'Lire chaque constat : ce sont des pistes à juger, pas des verdicts.',
    },
    docs: {
      what: 'Une feature sans doc : ni README.md, ni AGENTS.md, ni CLAUDE.md dans son dossier, ni là où pointe « docs » dans la config.',
      why: 'Sa raison d’être n’existe que dans la tête de ceux qui l’ont écrite : un nouveau venu, un relecteur ou un agent doit la reconstituer depuis le code.',
      fix: 'Ajoutez un court README.md dans son dossier — à quoi elle sert, ses points d’entrée, ce dont elle dépend. La page Docs le fait rédiger par Claude Code.',
    },
    'dependency-updates': {
      what: 'Rien ne propose de mise à jour des dépendances : ni Dependabot ni Renovate configuré.',
      why: 'Les versions dérivent jusqu’à ce qu’un correctif de sécurité ou une version majeure impose un saut lourd et risqué.',
      fix: 'Ajoutez .github/dependabot.yml ou un renovate.json : chaque mise à jour arrive alors en petite pull request.',
    },
    outdated: {
      what: 'Une dépendance en retard d’une version majeure sur sa dernière sortie, ou dépréciée par ses auteurs.',
      why: 'Plus le retard grandit, plus la mise à jour coûte ; un paquet déprécié ne reçoit plus de correctifs.',
      fix: 'Montez un paquet à la fois en lisant son changelog ; remplacez ceux qui sont dépréciés. Ne bloque jamais --check.',
    },
    duplication: {
      what: 'Un bloc de code écrit deux fois : les mêmes lignes, dans deux fichiers ou deux fois dans le même.',
      why: 'Une correction faite d’un côté s’oublie de l’autre, et les deux copies divergent.',
      fix: 'Gardez une seule copie et appelez-la des deux endroits : une fonction, un composant ou un module partagé, dans la plus basse des deux couches. Ce qui compte comme un bloc se règle dans la configuration de jscpd.',
    },
    'db-layers': {
      what: 'Une clé étrangère d’une table d’une couche basse vers une table d’une couche plus haute.',
      why: 'Les tables de référence ne doivent rien savoir des features bâties dessus, sinon retirer une feature casse le socle.',
      fix: 'Déplacez la clé vers la feature qui dépend de l’autre, ou passez par une table de jonction.',
    },
    'db-mutual': {
      what: 'Deux features dont les tables se référencent en direct, dans les deux sens.',
      why: 'Aucune ne se charge, ne migre ni ne se retire sans l’autre : c’est une seule feature sous deux noms.',
      fix: 'Gardez un seul sens, ou reliez-les par une table de jonction — qui ne compte jamais comme une imbrication.',
    },
    'db-siblings': {
      what: 'Une clé étrangère directe entre deux tables de features sœurs, qui devraient rester indépendantes.',
      why: 'Une clé 1:N imbrique une feature dans l’autre ; la suivante les rend encore plus dures à séparer.',
      fix: 'Remplacez la clé par une table de jonction qui porte les deux clés sous une clé primaire composite.',
    },
  },

  stepsTitle: 'Mise en place',
  stepsDone: (done: number, total: number) => `${done} sur ${total}`,
  steps: {
    layers: {
      title: 'Décrire vos couches',
      done: 'Vos couches sont décrites.',
      todo: 'Sans couches, code-atlas ne sait pas ce qui est en haut ou en bas. Partez du brouillon généré.',
      action: 'Ouvrir la config',
    },
    commands: {
      title: 'Lancer vos commandes',
      done: 'Vos commandes ont tourné.',
      todo: 'Lint, types, tests : lancez-les une fois pour compléter la famille Outillage.',
      action: 'Aller aux règles',
    },
    ai: {
      title: 'Essayer un audit IA',
      done: 'Un audit IA a déjà tourné.',
      todo: 'Claude relit le code sous un angle précis et rapporte ce qu’il a trouvé.',
      action: 'Aller aux règles',
    },
    baseline: {
      title: 'Enregistrer une référence',
      done: 'Une référence existe, dans .code-atlas/baseline.json : commitez-la. Les écarts se mesurent depuis elle ; --update-baseline accepte un nouvel état.',
      todo: 'Figez l’état actuel ; ensuite, seule une dégradation fera échouer la CI.',
    },
    ci: {
      title: 'Brancher la CI',
      done: 'Votre pipeline lance la vérification :',
      todo: 'Ajoutez cette commande à votre pipeline : elle échoue dès qu’une règle a plus de violations que la référence.',
      viaScript: (script: string) => `via le script ${script}`,
    },
  },

  stats: {
    files: (n: number): string => (n === 1 ? 'fichier' : 'fichiers'),
    lines: (n: number): string => (n === 1 ? 'ligne' : 'lignes'),
    imports: (n: number): string => (n === 1 ? 'lien entre fichiers' : 'liens entre fichiers'),
    features: (n: number): string => (n === 1 ? 'feature' : 'features'),
    functions: (n: number): string => (n === 1 ? 'fonction mesurée' : 'fonctions mesurées'),
    cycles: (n: number): string => (n === 1 ? 'boucle d’imports' : 'boucles d’imports'),
  },

  glossaryTitle: 'Lexique',
  glossary: [
    [
      'Feature',
      'Un dossier qui regroupe une fonctionnalité, défini par les motifs « features » de la config.',
    ],
    [
      'Couche',
      'Un niveau de l’architecture. Une feature ne devrait dépendre que des couches sous elle.',
    ],
    ['Dépendance remontante', 'Un import qui va du bas de la pile vers le haut.'],
    ['Aller-retour', 'Deux features qui s’importent mutuellement.'],
    [
      'Features sœurs',
      'Les features d’une même couche marquée « siblings », qui devraient rester indépendantes.',
    ],
    [
      'Instabilité',
      'La part des dépendances sortantes : proche de 0, un socle dont tout dépend ; proche de 1, une feature qui dépend de tout.',
    ],
    ['Complexité', 'Le nombre de chemins d’exécution d’une fonction.'],
    ['Référence', 'Un instantané des violations, commité, auquel --check se compare.'],
    [
      'Table de jonction',
      'Une table dont la clé composite porte des clés étrangères vers les tables de deux features : la voie acceptée pour qu’elles se rencontrent en base.',
    ],
  ],
}
