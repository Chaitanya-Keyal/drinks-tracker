import { createContext } from 'svelte';
import type { Drink, Entry } from './drinks';

/** What the pages share with the frame around them, which holds the sheets and the undo message. */
export interface Shell {
  readonly today: Date;
  open(sheet: string): void;
  details(drink: Drink, entry?: Entry): void;
  info(drink: Drink): void;
  quick(drink: Drink, source: HTMLElement): void;
}
export const [useShell, setShell] = createContext<Shell>();

export const dateLabel = (date: Date) =>
  date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
