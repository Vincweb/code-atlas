import type { rulesEn } from './rules.en'

/** The words of the Rules page, and of the code it shows. */
export const rulesFr: typeof rulesEn = {
  filters: { fail: 'En échec', pass: 'Réussies', pending: 'À lancer', all: 'Toutes' },
  back: 'Toutes les règles',
  none: 'Aucune règle ici.',
  cases: (n: number) => `${n} cas`,
  tally: (count: number, files: number) =>
    files === 0
      ? `${count} ${count === 1 ? 'violation' : 'violations'}`
      : `${count} ${count === 1 ? 'violation' : 'violations'} dans ${files} ${files === 1 ? 'fichier' : 'fichiers'}`,
  sameAsBaseline: 'comme la référence',
  sinceBaseline: (diff: number) => `${diff > 0 ? '+' : ''}${diff} depuis la référence`,
  offBaseline: 'pas dans la référence',
  passing: 'Aucune violation : la règle passe.',
  notRunYet:
    'Cette règle n’a pas encore été lancée : elle se lance sur un clic, jamais toute seule.',
  casesTitle: 'Violations',
  keys: 'J et K passent d’une violation à l’autre',
  caseOf: (index: number, total: number) => `${index} sur ${total}`,
  previous: 'Violation précédente',
  next: 'Violation suivante',
  notExported: 'Une page exportée ne contient pas le code du projet.',
  noFile: 'Ce constat ne vise aucun fichier.',
  seeGraph: 'Voir dans le graphe',
  editor: {
    open: (name: string) => `Ouvrir dans ${name}`,
    choose: 'Choisir l’éditeur',
  },
  never: 'jamais lancée',
  lastRun: (when: string) => `lancée ${when}`,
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
}
