import { Apple, AudioLines, Facebook, Globe, Instagram, Music2, Radio, Twitter, Youtube, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  instagram: Instagram,
  tiktok: Music2,
  youtube: Youtube,
  facebook: Facebook,
  spotify: AudioLines,
  apple_music: Apple,
  audiomack: Radio,
  x: Twitter,
  other: Globe,
};

export function SocialIcon({ platform, size = 18 }: { platform: string; size?: number }) {
  const Icon = ICONS[platform] ?? Globe;
  return <Icon size={size} aria-hidden="true" />;
}
