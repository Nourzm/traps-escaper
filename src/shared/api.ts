import type { Hero, MoveEvent, RunView, Twist } from './game';

export type Trapper = { name: string; caught: number };

/** One tile of the death map: how many fell there and the first few names. */
export type Death = { tile: number; count: number; names: string[] };

export type DailyState = {
  /** The room this post plays: its own day's, or today's. */
  room: number;
  /** Today's room. When it differs from room, this is an archive room. */
  today: number;
  /** Today's post, for "Go to today's room" from an archive room. */
  todayUrl: string | null;
  /** The last few days' rooms that are still playable, newest first. */
  archive: { room: number; twist: Twist; url: string | null }[];
  twist: Twist;
  loggedIn: boolean;
  username: string | null;
  /** The character the player picked; null until they pick one. */
  hero: Hero | null;
  run: RunView | null;
  /** Where people died today, deadliest first. Empty until you're out of the room. */
  deaths: Death[];
  /** Snoovatar URLs for trap owners shown on the board, plus the player. */
  avatars: Record<string, string>;
  stats: { players: number; escaped: number; died: number };
  streak: number;
  /** How many explorers the player's own traps have caught, all time. */
  totalCaught: number;
  /** Catches since the player was last told, reported once when they come back. */
  caughtSince: number;
  trappers: Trapper[];
  /** Most gold carried out today. */
  richest: { name: string; gold: number }[];
  shared: boolean;
  shareText: string | null;
};

export type MoveResponse = { event: MoveEvent; state: DailyState };

export type ErrorResponse = { status: 'error'; message: string };
