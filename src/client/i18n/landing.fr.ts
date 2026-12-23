import type { landingEn } from './landing.en'
import { plural } from './plural'

export const landingFr: typeof landingEn = {
  eyebrow: 'Architecture · Clean code · Audits IA',
  title: 'Voyez la forme de votre code.',
  titleAccent: 'Et ce qui s’y dégrade.',
  lead: 'code-atlas lit votre projet TypeScript avec son propre compilateur, regroupe les fichiers en features, les range dans vos couches et signale chaque dépendance qui remonte ou tourne en rond. Règles scriptées, commandes du projet et audits IA se résument en un score par famille.',
  leadShort:
    'code-atlas lit votre projet TypeScript avec son propre compilateur, regroupe les fichiers en features, les range dans vos couches et signale chaque dépendance qui remonte ou tourne en rond.',
  cta: 'Ouvrir un projet',
  copyCommand: 'Copier la commande',
  copied: 'Copié',
  art: 'Un graphe de features sur trois couches : une dépendance remonte, en rouge ; deux features sœurs dépendent l’une de l’autre, en orange.',
  scores: { architecture: 'Architecture', cleanCode: 'Code propre', tooling: 'Outillage' },
  featuresTitle: 'Ce qu’il vous montre',
  features: [
    {
      title: 'Le graphe des features',
      text: 'Vos dossiers deviennent des features, rangées dans vos couches. En rouge : ce qui remonte une couche ou fait l’aller-retour.',
    },
    {
      title: 'Des règles qui mesurent',
      text: 'Couches, cycles, complexité, taille, motifs interdits — calculés à chaque analyse, au fichier et à la ligne près.',
    },
    {
      title: 'Vos commandes, et Claude',
      text: 'Lint, types, tests : vos scripts deviennent des règles. Les audits IA lisent le code avec Claude Code, en lecture seule.',
    },
    {
      title: 'Un score, un garde-fou',
      text: 'Un score par famille, une référence que vous commitez, et une vérification CI qui n’échoue que si ça empire.',
    },
  ],
  stepsTitle: 'Trois étapes pour démarrer',
  stepsTitleNew: 'Trois étapes pour démarrer sur un nouveau projet',
  steps: [
    { title: 'Lancez', command: 'npx @vincweb/code-atlas', text: 'dans le dossier du projet.' },
    {
      title: 'Décrivez vos couches',
      command: 'code-atlas.json',
      text: 'ou partez du brouillon généré depuis votre graphe.',
    },
    {
      title: 'Verrouillez',
      command: 'npx @vincweb/code-atlas --check',
      text: 'en CI, contre la référence enregistrée.',
    },
  ],
  trust: [
    '100 % local',
    'Zéro dépendance',
    'Le TypeScript de votre projet',
    'L’IA via votre Claude Code',
  ],
  openFolder: 'Ouvrir un dossier',
  recent: {
    failing: (failing: number, total: number) =>
      failing === 0
        ? `${plural(total, 'règle', 'règles')}, aucune en échec`
        : `${plural(failing, 'règle', 'règles')} en échec sur ${total}`,
    notRun: 'à lancer',
    same: 'identique à la référence',
    moved: (diff: number) =>
      `${diff > 0 ? '+' : ''}${diff} ${Math.abs(diff) === 1 ? 'point' : 'points'} depuis la référence`,
    stale: (n: number) => plural(n, 'résultat périmé', 'résultats périmés'),
    note: (max: number) => `Les ${max} derniers projets ouverts, gardés dans ce navigateur.`,
    remove: (name: string) => `Retirer ${name} des projets récents`,
  },
  mcp: {
    title: 'Donnez la carte à Claude Code',
    text: 'code-atlas est aussi un serveur MCP : Claude Code lit le graphe, les violations et les scores pendant qu’il travaille. Une commande, depuis le dossier du projet :',
  },
}
