import { plural } from './plural'

/** The words of the project's menu, its top bar and the project switcher. */
export const navEn = {
  groups: { understand: 'Understand', fix: 'Fix' },
  /** What the project holds, under its name. */
  size: (files: number, features: number) =>
    `${plural(files, 'file', 'files')} · ${plural(features, 'feature', 'features')}`,
  switchProject: 'Switch project',
  thisProject: 'This project',
  otherProjects: 'Recent projects',
  allProjects: 'All projects',
  collapse: 'Collapse the menu',
  expand: 'Expand the menu',
  openMenu: 'Open the menu',
  closeMenu: 'Close the menu',
}
