/**
 * Numbers shown on the Crisis Help screen.
 * EMERGENCY_NUMBER: confirm it for the country the app is released in.
 * HELPLINES: add the lines your psychologists approve. The section stays hidden while the list is empty.
 */
export const EMERGENCY_NUMBER = "112";

export type Helpline = { name: string; number: string; hours?: string };

export const HELPLINES: Helpline[] = [
  // { name: "Name of the helpline", number: "000 000", hours: "24/7" },
];
