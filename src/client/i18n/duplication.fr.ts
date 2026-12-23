import type { duplicationEn } from './duplication.en'
import { plural } from './plural'

export const duplicationFr: typeof duplicationEn = {
  title: 'Code dupliqué',
  suggestion: 'Suggestion',
  missing: 'jscpd, pas encore installé',
  unruled: 'jscpd, pas encore de règle',
  lines: (n: number) => plural(n, 'ligne', 'lignes'),
  tally: (blocks: number, lines: number | null) =>
    lines === null
      ? plural(blocks, 'bloc', 'blocs')
      : `${plural(blocks, 'bloc', 'blocs')}, ${plural(lines, 'ligne écrite deux fois', 'lignes écrites deux fois')}`,
  sides: 'Les deux endroits du bloc',
  also: (lines: number, where: string) =>
    `${plural(lines, 'ligne écrite', 'lignes écrites')} une seconde fois dans ${where}`,
  sameFiles: (blocks: number, lines: number) =>
    `${blocks} blocs relient ces deux fichiers, ${lines} lignes en commun.`,
  setup: {
    title: 'Mesurer le code dupliqué',
    lead: 'jscpd compte les blocs de code écrits deux fois : les mêmes blocs, aux mêmes lignes, à chaque lancement. Code Atlas lance celui de votre projet et montre les deux endroits de chaque bloc.',
    dismiss: 'Ignorer',
    steps: 'Trois étapes',
    install: {
      title: 'Installer jscpd dans le projet',
      text: 'Licence MIT. Code Atlas n’installe rien lui-même et ne le télécharge jamais.',
      declared: 'package.json demande déjà jscpd : installez les dépendances.',
      done: 'jscpd est installé dans ce projet.',
    },
    rule: {
      title: 'Ajouter la règle',
      auto: 'Rien à ajouter : code-atlas.json ne liste aucune règle, celle-ci vient donc d’elle-même à la prochaine analyse.',
      maybe:
        'Si code-atlas.json liste ses règles, ajoutez celle-ci à « rules ». Sinon elle vient d’elle-même à la prochaine analyse.',
      needed: 'code-atlas.json liste ses règles : ajoutez celle-ci à « rules », puis ré-analysez.',
    },
    baseline: {
      title: 'Enregistrer la référence',
      text: 'Le projet contient très probablement déjà du code dupliqué. Tant que la référence n’a pas compté la règle, la vérification la rapporte sans rien bloquer : votre CI reste comme elle est. Lancez la règle, puis enregistrez la référence : la CI ne bloque alors que les nouveaux blocs.',
    },
  },
}
