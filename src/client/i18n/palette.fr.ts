import type { paletteEn } from './palette.en'
import { plural } from './plural'

/** Les mots de la recherche ouverte avec ⌘K, et de la vérification qu’elle sait lancer. */
export const paletteFr: typeof paletteEn = {
  title: 'Recherche',
  placeholder: 'Feature, fichier, règle…',
  projectPlaceholder: 'Projet ou dossier…',
  open: 'Chercher dans le projet',
  groups: {
    features: 'Features',
    files: 'Fichiers',
    rules: 'Règles',
    pages: 'Pages',
    actions: 'Actions',
  },
  nothing: (query: string) => `Rien ne correspond à « ${query} ».`,
  lines: (n: number) => plural(n, 'ligne', 'lignes'),
  failing: (n: number) => plural(n, 'règle en échec', 'règles en échec'),
  passes: 'passe',
  notRun: 'non lancée',
  actions: {
    reanalyseHint: 'Relit le code et recalcule les scores',
    check: 'Vérifier comme la CI',
    checkHint: 'Compare l’analyse à la référence, comme --check',
    projects: 'Ouvrir un autre projet',
    projectsHint: 'Retour à la page d’accueil',
  },
  hints: { move: 'parcourir', open: 'ouvrir', editor: 'ouvrir dans l’éditeur' },
  check: {
    running: 'Comparaison avec la référence…',
    pass: 'Aucune régression',
    fail: (n: number) => plural(n, 'régression', 'régressions'),
    against: (when: string, commit: string | null) =>
      `Par rapport à la référence du ${when}${commit ? ` (${commit})` : ''}.`,
    noBaseline:
      'Aucune référence n’est enregistrée : chaque violation compte comme nouvelle. Enregistrez-en une avec npx @vincweb/code-atlas --update-baseline.',
    change: (before: number, after: number) => `${before} → ${after}`,
    inPackage: (name: string) => `dans ${name}`,
    newRules: (n: number) =>
      `${plural(n, 'règle', 'règles')} que la référence n’a jamais ${n === 1 ? 'comptée : rapportée, pas vérifiée' : 'comptées : rapportées, pas vérifiées'}.`,
    skipped: (n: number) =>
      `${plural(n, 'commande non lancée', 'commandes non lancées')} (lint, tests…) : la page ne les lance que sur un clic. La CI les lance, sauf avec --skip-commands.`,
    back: 'Retour à la recherche',
  },
}
