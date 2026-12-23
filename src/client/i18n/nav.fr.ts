import type { navEn } from './nav.en'
import { plural } from './plural'

export const navFr: typeof navEn = {
  groups: { understand: 'Comprendre', fix: 'Corriger' },
  size: (files: number, features: number) =>
    `${plural(files, 'fichier', 'fichiers')} · ${plural(features, 'feature', 'features')}`,
  switchProject: 'Changer de projet',
  thisProject: 'Ce projet',
  otherProjects: 'Projets récents',
  allProjects: 'Tous les projets',
  collapse: 'Réduire le menu',
  expand: 'Déplier le menu',
  openMenu: 'Ouvrir le menu',
  closeMenu: 'Fermer le menu',
}
