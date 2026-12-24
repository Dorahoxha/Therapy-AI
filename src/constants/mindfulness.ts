import { Ionicons } from "@expo/vector-icons";
import { gradients } from "styles/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Server category names → what the patient reads, with an icon each. Order = filter order. */
export const CATEGORIES: { key: string; label: string; icon: IconName }[] = [
  { key: "Breathing", label: "Breathing", icon: "cloud-outline" },
  { key: "Meditation", label: "Meditation", icon: "flower-outline" },
  { key: "Relaxation", label: "Relaxation", icon: "leaf-outline" },
  { key: "BodyScan", label: "Body scan", icon: "body-outline" },
  { key: "StressRelief", label: "Stress relief", icon: "water-outline" },
  { key: "Anxiety", label: "Anxiety", icon: "heart-outline" },
  { key: "Sleep", label: "Sleep", icon: "moon-outline" },
];

export const categoryLabel = (key?: string | null) => CATEGORIES.find((c) => c.key === key)?.label ?? key ?? "";
export const categoryIcon = (key?: string | null): IconName => CATEGORIES.find((c) => c.key === key)?.icon ?? "sparkles-outline";

const PALETTE = [gradients.calm, gradients.night, gradients.forest, gradients.dusk];

/** Same category always gets the same colour, so lists stay stable between visits. */
export function gradientFor(category: string) {
  let h = 0;
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export const isAudio = (mediaType?: string | null) => mediaType?.toLowerCase() === "audio";
