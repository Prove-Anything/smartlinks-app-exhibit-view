// The icons Core Exhibits lets a kind pick from, by the name it saves. These are icon names, not kinds:
// a kind with an icon this app doesn't know gets the plain one.
import { createElement } from 'react';
import { Amphora, Bone, BookOpen, Building2, Car, FerrisWheel, Gem, Landmark, Leaf, Music, Palette, PawPrint, Rocket, Shapes, type LucideIcon, type LucideProps } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  palette: Palette, bone: Bone, amphora: Amphora, 'paw-print': PawPrint, leaf: Leaf, 'ferris-wheel': FerrisWheel,
  landmark: Landmark, building: Building2, music: Music, rocket: Rocket, car: Car, gem: Gem, book: BookOpen, shapes: Shapes,
};

export const KindIcon = ({ name, ...props }: { name?: string } & LucideProps) =>
  createElement((name && ICONS[name]) || Shapes, { 'aria-hidden': true, ...props });
