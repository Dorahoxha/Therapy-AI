import { createContext, useContext } from "react";

/**
 * A scrollable form provides this; inputs inside call it when they get focus so the field
 * is scrolled above the keyboard. Without a provider it does nothing.
 */
export const ScrollIntoViewContext = createContext<(() => void) | null>(null);
export const useScrollIntoView = () => useContext(ScrollIntoViewContext);
