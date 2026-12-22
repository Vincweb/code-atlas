import type { Strings } from './en'
import { landingFr } from './landing.fr'
import { learnFr } from './learn.fr'
import { configHelpFr } from './configHelp.fr'
import { auditsFr } from './audits.fr'
import { securityFr } from './security.fr'
import { packagesFr } from './packages.fr'
import { databaseFr } from './database.fr'
import { docsFr } from './docs.fr'

export const fr: Strings = {
  locale: 'fr-FR',

  titles: { welcome: 'code-atlas — cartographier et auditer une base TypeScript' },

  common: {
    retry: 'Réessayer',
    cancel: 'Annuler',
    copy: 'Copier',
    copied: 'Copié',
    loading: 'Chargement…',
    notRun: 'non lancé',
    unlayered: 'Hors couche',
    none: 'aucune',
  },

  welcome: {
    madeFor: 'Conçu pour les projets TypeScript et Claude Code · MIT',
    hasConfig: 'configuré',
    localOnly:
      'Lit votre code en local ; n’écrit que sous .code-atlas/ quand vous lancez une règle.',
  },

  prefs: {
    theme: 'Thème',
    themes: { light: 'Clair', system: 'Système', dark: 'Sombre' },
    language: 'Langue',
  },

  recent: {
    title: 'Projets récents',
    empty:
      'Aucun projet ouvert pour l’instant. Parcourez vos dossiers pour en choisir un — il apparaîtra ici.',
    remove: 'Retirer des projets récents',
    score: 'Score global à la dernière analyse',
  },

  explorer: {
    show: 'Parcourir mes dossiers',
    hide: 'Masquer l’explorateur',
    title: 'Explorer vos dossiers',
    places: 'Emplacements',
    home: 'Dossier personnel',
    filter: 'Filtrer ce dossier…',
    editPath: 'Saisir un chemin',
    pathLabel: 'Chemin du dossier',
    go: 'Aller',
    up: 'Dossier parent',
    open: 'Ouvrir',
    thisIsProject: 'Ce dossier est un projet TypeScript.',
    empty: 'Aucun sous-dossier ici.',
    noMatch: 'Aucun dossier ne correspond.',
    project: 'TypeScript',
    git: 'git',
    hint: '↑ ↓ pour se déplacer · Entrée pour entrer · ⌘/Ctrl + Entrée pour ouvrir · ⌫ pour remonter',
  },

  landing: landingFr,

  project: {
    back: 'Projets',
    analysing: 'Analyse du projet…',
    modified: 'modifié',
    branch: (branch: string) => `branche ${branch}`,
    offDefault: (branch: string, defaultBranch: string) =>
      `Pas la branche par défaut (${defaultBranch}) : les scores et l’historique sont ceux de ${branch}`,
    analysedIn: (duration: string) => `analysé en ${duration}`,
    reanalyse: 'Ré-analyser',
  },

  tabs: {
    label: 'Sections du projet',
    overview: 'Vue d’ensemble',
    graph: 'Graphe',
    docs: 'Docs',
    rules: 'Règles',
    audits: 'Audits IA',
    security: 'Sécurité',
    metrics: 'Métriques',
    database: 'Base de données',
    config: 'Config',
  },

  families: {
    architecture: 'Architecture',
    'clean-code': 'Code propre',
    tooling: 'Outillage',
    database: 'Base de données',
    ai: 'Audits IA',
  },

  severity: { critical: 'critique', high: 'haute', medium: 'moyenne', low: 'basse' },

  status: { pass: 'ok', fail: 'échec', 'not-run': 'non lancé', error: 'erreur' },

  ruleTitles: {
    layers: 'Imports remontants',
    mutual: 'Allers-retours entre features',
    siblings: 'Couplage entre features sœurs',
    noCycle: 'Cycles d’imports',
    forbid: (from: string, to: string) => `Imports interdits ${from} → ${to}`,
    maxLines: (max: number) => `Fichiers de plus de ${max} lignes`,
    complexity: (max: number) => `Fonctions de complexité supérieure à ${max}`,
    maxParams: (max: number) => `Fonctions à plus de ${max} paramètres`,
    dependencyUpdates: 'Mises à jour des dépendances automatisées (Dependabot, Renovate)',
    outdated: 'Dépendances en retard d’une version majeure, ou dépréciées',
    pattern: (pattern: string) => `Motif /${pattern}/`,
    aiArch: 'Revue d’architecture par Claude',
    aiClean: 'Revue de clean code par Claude',
  },

  learn: learnFr,

  overview: {
    overall: 'Score global',
    files: 'Fichiers',
    lines: 'Lignes',
    imports: 'Imports',
    typeImports: 'Imports de types',
    features: 'Features',
    functions: 'Fonctions',
    cycles: 'Cycles',
    warnings: (n: number) => `${n} ${n === 1 ? 'avertissement' : 'avertissements'}`,
    incomplete: (n: number) =>
      `⚠ ${n} ${n === 1 ? 'avertissement' : 'avertissements'} : l’analyse peut être incomplète`,
  },

  packages: packagesFr,

  rules: {
    summary: (total: number) => `${total} règles`,
    failingCount: (n: number) => `${n} en échec`,
    passingCount: (n: number) => `${n} OK`,
    pendingCount: (n: number) => `${n} pas lancées`,
    filters: { all: 'Toutes', fail: 'En échec', pass: 'OK', pending: 'Pas lancées' },
    allFamilies: 'Toutes les familles',
    search: 'Chercher une règle…',
    intro:
      'Chaque règle part de 100 et perd des points à chaque violation, plus vite si elle est sévère. Dépliez une règle pour voir ce qu’elle vérifie et chaque cas.',
    noMatch: 'Aucune règle ne correspond à ces filtres.',
    files: (n: number) => `${n} ${n === 1 ? 'fichier' : 'fichiers'}`,
    showAllFiles: (n: number) => `Voir les ${n} fichiers`,
    showLess: 'Réduire',
    never: 'jamais lancée',
    lastRun: (when: string) => `lancée ${when}`,
    seeAudits: 'Audits IA',
    fixTitle: 'Corriger avec Claude',
    fixText:
      'Claude reçoit la règle, la façon de corriger et la liste des cas, puis corrige le code.',
    fixPrompt: (p: {
      root: string
      id: string
      title: string
      what: string
      fix: string
      describe: string
      count: number
      list: string
    }) =>
      [
        `Dans le projet ${p.root}, corrige les violations de la règle code-atlas ${p.id} — ${p.title}.`,
        `Ce qu’elle signale : ${p.what}`,
        `Comment corriger : ${p.fix}`,
        `Pour le contexte (couches, arêtes, règles), lance : ${p.describe}`,
        '',
        `Violations (${p.count}) :`,
        p.list,
        '',
        'Corrige le code, pas code-atlas.json. Garde le comportement identique et vérifie avec le lint et les tests du projet. Relance ensuite la commande pour confirmer que les violations ont disparu, puis résume tes changements.',
      ].join('\n'),
    queued: 'En attente du run précédent…',
    cancelled: 'Annulé.',
    running: 'En cours…',
    cancel: 'Annuler',
    stale: 'périmé',
    staleHint: (commit: string | null, when: string) =>
      `Lancée ${when}${commit ? `, sur le commit ${commit}` : ''}. Le code a changé depuis : relancez-la pour la mettre à jour.`,
    gone: 'n’existe plus',
    goneHint:
      'Ce fichier n’est plus dans le projet : relancez la règle pour mettre le constat à jour.',
    goneCount: (findings: number, files: number) =>
      `dont ${findings} sur ${files === 1 ? 'un fichier qui n’existe plus' : `${files} fichiers qui n’existent plus`}`,
    violations: (n: number) => `${n} ${n === 1 ? 'violation' : 'violations'}`,
    run: 'Lancer',
    showing: (shown: number, total: number) => `${shown} affichées sur ${total}`,
    runAllCommands: 'Lancer toutes les commandes',
    cancelAll: (left: number) => `Annuler l’exécution (${left} restant${left > 1 ? 's' : ''})`,
  },

  metrics: {
    intro:
      'Les chiffres bruts du code : taille, complexité et couplage de chaque partie. Ils ne notent rien par eux-mêmes ; les règles s’appuient dessus.',
    tiles: {
      files: 'Fichiers',
      filesHint: 'source analysés',
      lines: 'Lignes',
      linesHint: (avg: string) => `${avg} par fichier en moyenne`,
      functions: 'Fonctions',
      complexity: 'Complexité moyenne',
      complexityHint: (max: number) => `max ${max}`,
      features: 'Features',
      featuresHint: (n: number) => `${n} ${n === 1 ? 'couche' : 'couches'}`,
      noLayers: 'sans couches',
      instability: 'Instabilité moyenne',
      instabilityHint: '0 stable · 1 instable',
    },
    complexityTitle: 'Complexité des fonctions',
    complexityText:
      'Le nombre de chemins possibles dans une fonction (if, boucles, ?:, &&…). Au-delà de 10 elle se teste mal, au-delà de 15 elle se relit mal.',
    sizeTitle: 'Taille des fichiers',
    sizeText: 'Un fichier long mélange souvent plusieurs responsabilités.',
    aboveLimit: (n: number, max: number, id: string) => `${n} au-dessus de ${max} (règle ${id})`,
    bucket: (min: number, max: number | null) => (max === null ? `${min}+` : `${min}–${max}`),
    countFunctions: (n: number) => `${n} ${n === 1 ? 'fonction' : 'fonctions'}`,
    countFiles: (n: number) => `${n} ${n === 1 ? 'fichier' : 'fichiers'}`,
    features: 'Features',
    featuresText:
      'Chaque feature avec sa taille et son couplage. « Utilisée par » (Ca) : combien de features en dépendent. « Dépend de » (Ce) : de combien elle dépend. Instabilité = Ce / (Ca + Ce) : proche de 0, un socle dont tout dépend ; proche de 1, une feature qui dépend de tout et que rien n’utilise.',
    search: 'Filtrer les features…',
    feature: 'Feature',
    layer: 'Couche',
    files: 'Fichiers',
    lines: 'Lignes',
    ca: 'Utilisée par',
    ce: 'Dépend de',
    instability: 'Instabilité',
    topFunctions: 'Fonctions les plus complexes',
    topFunctionsText: 'Les 30 premières ; le trait marque la limite de la règle de complexité.',
    largestFiles: 'Plus gros fichiers',
    largestFilesText: 'Les 20 premiers ; le trait marque la limite de la règle de taille.',
    limit: (max: number) => `limite ${max}`,
    paramsCount: (n: number) => `${n} param.`,
    linesCount: (n: number) => `${n} lignes`,
  },

  claude: {
    open: 'Ouvrir dans Claude Code',
    opened: 'Ouvert dans l’app Claude',
    failed: (reason: string) =>
      `L’app Claude ne s’est pas ouverte (${reason}). Vérifiez qu’elle est installée, ou copiez le prompt.`,
    copy: 'Copier le prompt',
    copied: 'Prompt copié',
    show: 'Voir le prompt',
    hide: 'Masquer le prompt',
    hint: 'Le bouton ouvre une session dans l’onglet Code de l’app Claude, avec ce prompt prêt à envoyer ; l’app demande de confirmer le dossier. Sinon, copiez-le dans n’importe quelle conversation Claude.',
  },

  audits: auditsFr,

  security: securityFr,
  database: databaseFr,
  docs: docsFr,

  configHelp: configHelpFr,

  config: {
    sources: {
      file: 'Lue depuis le fichier de config du projet',
      cli: 'Lue depuis un fichier donné en ligne de commande',
      default: 'Configuration par défaut (aucun fichier de config trouvé)',
    },
    generate: 'Générer un brouillon',
    draftHint: (file: string) =>
      `Enregistrez-le sous ${file} à la racine du projet, puis corrigez-le.`,
  },

  viewer: {
    close: 'Fermer',
    gone: 'Ce fichier n’est plus dans le projet. Si un constat y mène, relancez sa règle pour le mettre à jour.',
    refused:
      'code-atlas n’affiche pas ce fichier : il montre les fichiers du projet, de moins de 2 Mo, ni cachés ni dans node_modules.',
  },

  edgeClass: {
    down: 'descendante',
    up: 'remontante',
    mutual: 'mutuelle',
    sibling: 'entre voisines',
    lateral: 'latérale',
    allowed: 'autorisée',
    unlayered: 'hors couche',
    junction: 'via une table de jonction',
  },

  graph: {
    unlayered: 'Hors couche',
    depth: (n: number) => `Niveau ${n + 1}`,
    edgeTitle: (from: string, to: string, weight: number) =>
      `${from} → ${to} · ${weight} ${weight === 1 ? 'import' : 'imports'}`,
    files: (n: number) => `${n} ${n === 1 ? 'fichier' : 'fichiers'}`,
    unitLabel: 'Fichiers',
    sizeLabel: 'Lignes',
    instabilityHelp:
      'Instabilité = Ce / (Ca + Ce) : 0 si tout en dépend, 1 si elle dépend de tout.',
    dependsOn: (n: number) => `Dépend de (${n})`,
    usedBy: (n: number) => `Utilisée par (${n})`,
    problemImports: 'Imports derrière les arêtes rouges',
    clickHint: 'Survolez une feature pour voir ses liens ; cliquez pour le détail.',
    close: 'Fermer',
    mostCoupled: 'Features les plus couplées',
    coupling: (ca: number, ce: number) => `${ca} entrantes · ${ce} sortantes`,
    cycles: (n: number) => `Cycles de fichiers (${n})`,
    noCycles: 'Aucun cycle de fichiers.',
    redEdges: (n: number) => `Arêtes rouges (${n})`,
    noRedEdges: 'Aucune dépendance remontante ou mutuelle.',
    noLayersBanner:
      'Pas de couches configurées : chaque bande est un niveau de dépendance, le niveau 1 regroupe ce dont rien ne dépend. Décrivez vos couches pour voir ce qui remonte.',
    openConfig: 'Ouvrir la config',
    packagesBanner:
      'Un nœud par package, une arête par package qui en importe un autre ; en rouge quand deux packages s’importent l’un l’autre. Cliquez un package, puis ouvrez-le pour voir ses propres features et couches.',
    modes: { all: 'Tout', problems: 'Problèmes seuls' },
    minWeight: (n: number) => `Imports min. : ${n}`,
    minWeightHelp:
      'Masque les liens gris qui ont moins d’imports que ce seuil. Rouge et orange restent.',
    search: 'Chercher une feature…',
    showHelp: 'Comment lire ce graphe',
    hideHelp: 'Masquer l’aide',
    panel: 'Détails',
    collapsePanel: 'Replier le panneau',
    expandPanel: 'Ouvrir le panneau',
    empty: 'Aucune feature trouvée.',
    help: [
      [
        'Une boîte, une feature',
        'Un dossier qui regroupe une fonctionnalité, avec son nombre de fichiers.',
      ],
      [
        'Une flèche, un import',
        'De la feature qui importe vers celle qu’elle importe. Plus elle est épaisse, plus il y a d’imports derrière.',
      ],
      [
        'Rouge, orange, gris',
        'Rouge : ça remonte une couche ou ça fait l’aller-retour. Orange : un lien entre features sœurs. Gris : une dépendance normale ; en pointillé, une dépendance autorisée.',
      ],
      [
        'Survoler, cliquer, chercher',
        'Survoler une feature isole ses liens et affiche leur poids. Cliquer ouvre son détail. La recherche estompe tout le reste.',
      ],
    ],
    helpLayers: [
      'Les bandes sont vos couches',
      'Du haut de la pile, en haut, jusqu’au socle, en bas. Une flèche saine descend toujours.',
    ],
    helpDepth: [
      'Les bandes sont des niveaux',
      'Sans couches, une feature se place une bande sous la plus profonde qui l’importe. Les arcs dans une même bande vont dans les deux sens.',
    ],
    legend: {
      red: 'remonte / aller-retour',
      amber: 'entre features sœurs',
      grey: 'normale',
      light: 'autorisée / hors couche',
      flagged: 'feature impliquée dans une arête rouge',
    },
  },
}
