import React, { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Image, Keyboard, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import BrandBackground from "components/auth/BrandBackground";
import { ScrollIntoViewContext } from "components/inputs/ScrollIntoView";
import { IMAGES } from "constants/images-paths";
import { colors, font, weight } from "styles/theme";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Optional row under the card */
  footer?: ReactNode;
  /** Smaller logo for long forms (sign up) so the fields stay in view */
  compact?: boolean;
};

/**
 * Shared frame of the sign in / sign up screens: brand background, small logo tile, white card.
 * The form is scrollable and keeps the focused field above the keyboard. This is done by hand
 * (not KeyboardAvoidingView) because the app is edge-to-edge on Android and the window is not resized.
 */
export default function AuthLayout({ title, subtitle, children, footer, compact }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const [keyboardPad, setKeyboardPad] = useState(0);
  const [typing, setTyping] = useState(false); // keyboard open: collapse the heading to give the form room
  const viewBottom = useRef(0); // bottom edge of the scroll area in window coordinates

  // How much of the scroll area the keyboard covers
  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvt, (e) => {
      const covered = viewBottom.current - e.endCoordinates.screenY;
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTyping(true);
      setKeyboardPad(Math.max(0, covered));
      setTimeout(scrollToFocused, 250); // after the heading has collapsed
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTyping(false);
      setKeyboardPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  /** Scrolls so the focused input sits in the upper part of the visible area. */
  const scrollToFocused = useCallback(() => {
    const input: any = (TextInput as any).State?.currentlyFocusedInput?.();
    const inner: any = (scrollRef.current as any)?.getInnerViewRef?.();
    if (!input || !inner) return;
    input.measureLayout(
      inner,
      (_x: number, y: number) => scrollRef.current?.scrollTo({ y: Math.max(0, y - vs(120)), animated: true }),
      () => {}
    );
  }, []);

  const onFieldFocus = useCallback(() => {
    setTimeout(scrollToFocused, 300);
  }, [scrollToFocused]);

  const tileW = compact ? s(84) : s(100);
  const tileH = compact ? vs(60) : vs(72);

  return (
    <BrandBackground>
      <AppSaveView
        noPadding
        edges={["top", "left", "right", "bottom"]}
        style={styles.transparent}
        safeAreaStyle={styles.transparent}
      >
        <ScrollIntoViewContext.Provider value={onFieldFocus}>
          <ScrollView
            ref={scrollRef}
            onLayout={(e) => {
              (e.target as any).measureInWindow?.((_x: number, y: number, _w: number, h: number) => {
                viewBottom.current = y + h;
              });
            }}
            contentContainerStyle={[styles.scroll, typing && styles.scrollTyping, { paddingBottom: vs(24) + keyboardPad }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.header, compact && { marginBottom: vs(12) }, typing && { marginBottom: vs(14) }]}>
              <View style={[styles.logoTile, { width: tileW, height: tileH }, typing && { marginBottom: 0 }]}>
                <Image source={IMAGES.logo} style={styles.logo} resizeMode="contain" />
              </View>
              {!typing && (
                <>
                  <Text style={styles.title}>{title}</Text>
                  <Text style={styles.subtitle}>{subtitle}</Text>
                </>
              )}
            </View>

            <View style={styles.card}>{children}</View>

            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </ScrollIntoViewContext.Provider>
      </AppSaveView>
    </BrandBackground>
  );
}

const styles = StyleSheet.create({
  transparent: { backgroundColor: "transparent" },
  // content starts near the top instead of being centred, so it stays high and clears the keyboard sooner
  scroll: { flexGrow: 1, paddingHorizontal: s(24), paddingTop: vs(48) },
  scrollTyping: { paddingTop: vs(20) },
  header: { alignItems: "center", marginBottom: vs(20) },
  logoTile: {
    borderRadius: s(20),
    backgroundColor: colors.surface,
    padding: s(10),
    justifyContent: "center",
    alignItems: "center",
    marginBottom: vs(12),
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  logo: { width: "100%", height: "100%" },
  title: { fontSize: s(24), fontWeight: weight.heavy, color: colors.surface },
  subtitle: { marginTop: vs(6), fontSize: font.body, color: "rgba(255,255,255,0.88)", textAlign: "center" },
  card: {
    width: "100%",
    maxWidth: 460, // stays a sensible width on big phones and tablets
    alignSelf: "center",
    borderRadius: s(22),
    backgroundColor: colors.surface,
    padding: s(14),
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, marginTop: vs(20) },
});
