import type { Hero, MoveEvent, RunView, Twist } from './game';

export type Trapper = { name: string; caught: number };

export type DailyState = {
  room: number;
  twist: Twist;
  loggedIn: boolean;
  username: string | null;
  /** The character the player picked; null until they pick one. */
  hero: Hero | null;
  run: RunView | null;
  /** Who last fell on each trapped tile today. */
  fallen: Record<number, string>;
  /** Snoovatar URLs for names that appear on graves, plus the player. */
  avatars: Record<string, string>;
  stats: { players: number; escaped: number; died: number };
  streak: number;
  /** How many explorers the player's own traps have caught, all time. */
  totalCaught: number;
  trappers: Trapper[];
  /** Most gold carried out today. */
  richest: { name: string; gold: number }[];
  shared: boolean;
  shareText: string | null;
};

export type MoveResponse = { event: MoveEvent; state: DailyState };

export type ErrorResponse = { status: 'error'; message: string };
