// The 4 one-click demo examples. Their expected results are locked in the
// spec ("Demo cases") and asserted in rules.test.ts: do not edit the texts
// without rechecking the arithmetic.
import type { DemoExample } from '@app/shared';

export const DEMOS: DemoExample[] = [
  {
    id: 'fiable',
    label: 'Un souvenir sourcé',
    text:
      'Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone lors de la ' +
      'Macworld à San Francisco. Sources : ' +
      'https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/ ' +
      'et https://fr.wikipedia.org/wiki/IPhone',
  },
  {
    id: 'trompeur',
    label: 'Un souvenir trompeur',
    text:
      'INCROYABLE !!! Des scientifiques ont prouvé que 100 % des gens qui ' +
      'regardent leur téléphone le soir perdent la mémoire. Ils ne veulent pas ' +
      'que vous le sachiez. Partagez avant que ce soit supprimé !',
  },
  {
    id: 'incertain',
    label: 'Un souvenir incertain',
    text:
      "Selon une étude publiée en 2023 par l'Université de Lyon, 40 % des " +
      'étudiants utilisent une IA pour réviser.',
  },
  {
    id: 'futur',
    label: 'Un souvenir du futur',
    text:
      "D'ici 2041, des chercheurs vont mettre au point une interface " +
      'cerveau-machine qui permettra à des personnes paralysées d\'écrire 60 ' +
      'mots par minute, grâce aux premiers implants testés sur l\'humain en 2024.',
  },
];

export function getDemo(id: string): DemoExample | undefined {
  return DEMOS.find((demo) => demo.id === id);
}
