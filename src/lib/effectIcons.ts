import {
  Balloon, Bug, Candy, Egg, Flag, FlagTriangleRight, Flower, Flower2, Ghost, Gift, HeartHandshake, Heart, Lamp, Leaf,
  Lightbulb, MoonStar, PartyPopper, Ribbon, Rocket, Snowflake, Sparkles, Sun, TreePine, Wind, type LucideIcon,
} from 'lucide-react';
import type { EffectId } from './types';

export const EFFECT_ICONS: Record<EffectId, LucideIcon> = {
  snow: Snowflake,
  heart: Heart,
  confetti: PartyPopper,
  leaf: Leaf,
  petal: Flower2,
  sparkle: Sparkles,
  bat: Ghost,
  firework: Rocket,
  balloon: Balloon,
  crescent: MoonStar,
  lights: Lightbulb,
  tree: TreePine,
  gifts: Gift,
  pumpkins: Candy,
  web: Bug,
  bunting: FlagTriangleRight,
  flag: Flag,
  hearts: HeartHandshake,
  eggs: Egg,
  tulips: Flower,
  balloons: Balloon,
  sun: Sun,
  kite: Wind,
  lanterns: Lamp,
  ribbon: Ribbon,
  halfmast: Flag,
};
