import { s, vs } from "react-native-size-matters";

/**
 * Single source of truth for the app's look.
 * Values match the colours already used across the screens, so migrating a screen
 * to these tokens does not change how it looks. Add a token here before using a new colour.
 */
export const colors = {
  // Text and dark fills
  ink: "#111827",          // main text, dark buttons, active chips
  inkSoft: "#374151",      // secondary text
  muted: "#6b7280",        // captions, helper text
  subtle: "#9ca3af",       // placeholders, disabled

  // Brand (taken from the Terapi AI logo)
  brand: "#1E4854",         // logo dark teal: primary buttons, headings
  brandAccent: "#4494B0",   // logo light teal: links, highlights
  brandSoft: "#EAF3F6",     // tinted fills
  canvas: "#F4F9FB",        // screen background for calm, light screens

  // Lines and surfaces
  border: "#e5e7eb",
  borderStrong: "#d1d5db",
  surface: "#ffffff",
  surfaceMuted: "#f9fafb",
  surfaceSunken: "#f3f4f6",

  // Brand / accent
  primary: "#2563eb",
  primarySoft: "#eef2ff",

  // Status
  success: "#166534",
  successSoft: "#dcfce7",
  warning: "#92400e",
  warningSoft: "#fef3c7",
  danger: "#991b1b",
  dangerStrong: "#dc2626",
  dangerSoft: "#fee2e2",
  dangerBorder: "#fca5a5",
} as const;

/** Gradients for hero cards. Each card type keeps its own so the home screen has some colour variety. */
export const gradients = {
  calm: ["#3C9A8A", "#2F6F83"],   // check-in, wellbeing
  night: ["#4B4FA8", "#2B2A63"],  // sleep / unwind
  forest: ["#5E9A62", "#2F6F4F"], // outdoors, movement
  dusk: ["#C27A52", "#8A4B5E"],   // evening, reflection
  psychologist: ["#2F7A5E", "#74B89B"], // psychologist header: green, so the two roles are easy to tell apart
  admin: ["#3F4A8A", "#7C86D1"], // admin header: indigo, the third role colour
} as const;

export const spacing = {
  xs: s(4),
  sm: s(8),
  md: s(12),
  lg: s(16),
  xl: s(24),
  // vertical rhythm
  vSm: vs(8),
  vMd: vs(12),
  vLg: vs(20),
} as const;

export const radius = {
  sm: s(8),
  md: s(12),
  lg: s(16),
  pill: 999,
} as const;

export const font = {
  caption: s(12),
  small: s(13),
  body: s(14),
  title: s(16),
  heading: s(20),
} as const;

export const weight = {
  semibold: "600",
  bold: "700",
  heavy: "800",
  black: "900",
} as const;
