import { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, View } from "react-native";

/**
 * How many pixels of a view the on-screen keyboard covers (0 when it is closed).
 * Attach `ref` to the view whose bottom edge should stay above the keyboard and add `overlap` as bottom padding.
 * Needed because on edge-to-edge Android the window is not always resized when the keyboard opens.
 *
 * The view's own position can still move right after the keyboard appears (the bottom tab bar hides, the window
 * resizes), so it is measured again once things have settled. That also avoids lifting the view twice.
 */
export function useKeyboardOverlap() {
  const ref = useRef<View>(null);
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    let timers: ReturnType<typeof setTimeout>[] = [];
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };

    const show = Keyboard.addListener(showEvt, (e) => {
      const keyboardTop = e.endCoordinates.screenY;
      const measure = () =>
        ref.current?.measureInWindow((_x, y, _w, h) => {
          // padding sits inside the view, so its outer box (and bottom edge) does not move when we add it
          setOverlap(Math.max(0, Math.round(y + h - keyboardTop)));
        });
      clear();
      measure();
      timers = [setTimeout(measure, 150), setTimeout(measure, 450)];
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      clear();
      setOverlap(0);
    });

    return () => {
      clear();
      show.remove();
      hide.remove();
    };
  }, []);

  return { ref, overlap };
}
