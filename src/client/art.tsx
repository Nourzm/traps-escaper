import type { Hero as HeroType, TrapKind } from '../shared/game';
import { heroName } from '../shared/game';
import coin from './art/coin.webp';
import crack from './art/crack.webp';
import door from './art/door.webp';
import happyHydora from './art/happy-hydora.webp';
import happyHydoros from './art/happy-hydoros.webp';
import happyPyra from './art/happy-pyra.webp';
import happyPyros from './art/happy-pyros.webp';
import grave from './art/grave.webp';
import heart from './art/heart.webp';
import hydora from './art/hero-hydora.webp';
import hydoros from './art/hero-hydoros.webp';
import pyra from './art/hero-pyra.webp';
import pyros from './art/hero-pyros.webp';
import logo from './art/logo.webp';
import lava from './art/pool-lava.webp';
import poison from './art/pool-poison.webp';
import sadHydora from './art/sad-hydora.webp';
import sadHydoros from './art/sad-hydoros.webp';
import sadPyra from './art/sad-pyra.webp';
import sadPyros from './art/sad-pyros.webp';
import tar from './art/pool-tar.webp';
import water from './art/pool-water.webp';
import skull from './art/skull.webp';
import torch from './art/torch.webp';
import wall from './art/wall.webp';

// The art was painted with an image model (see art/PROMPTS.md) and shrunk by tools/art.py.

const Art = ({ src, className = '' }: { src: string; className?: string }) => (
  <img className={`art ${className}`} src={src} alt="" draggable={false} aria-hidden="true" />
);

export const Door = () => <Art src={door} />;
export const Grave = () => <Art src={grave} />;
export const Coin = () => <Art src={coin} className="coin-art" />;
export const Wall = () => <Art src={wall} />;
export const Crack = () => <Art src={crack} />;
export const Skull = () => <Art src={skull} />;
export const Torch = () => <Art src={torch} />;

/** A life: a ruby heart, or the empty socket it left. */
export const Heart = ({ full }: { full: boolean }) => (
  <Art src={heart} className={full ? 'heart' : 'heart spent'} />
);

const HEROES = {
  pyr: { girl: pyra, boy: pyros },
  hydor: { girl: hydora, boy: hydoros },
};

export const Hero = ({ hero }: { hero: HeroType }) => (
  <img
    className={`art hero-art ${hero.element}`}
    src={HEROES[hero.element][hero.look]}
    alt=""
    title={heroName(hero)}
    draggable={false}
    aria-hidden="true"
  />
);

const POSES = {
  happy: { pyr: { girl: happyPyra, boy: happyPyros }, hydor: { girl: happyHydora, boy: happyHydoros } },
  sad: { pyr: { girl: sadPyra, boy: sadPyros }, hydor: { girl: sadHydora, boy: sadHydoros } },
};

/** The hero at the end of the day: cheering with gold, or sad and sooty. */
export const HeroPose = ({ hero, mood }: { hero: HeroType; mood: 'happy' | 'sad' }) => (
  <Art src={POSES[mood][hero.element][hero.look]} className={`pose ${mood}`} />
);

const POOLS: Record<TrapKind, string> = { poison, tar, lava, water };

export const Pool = ({ kind }: { kind: TrapKind }) => <Art src={POOLS[kind]} className="pool-art" />;

export const Logo = () => (
  <img className="logo" src={logo} alt="Leave a Trap" draggable={false} />
);
