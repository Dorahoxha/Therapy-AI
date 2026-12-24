import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { s } from "react-native-size-matters";
import { colors, radius, weight } from "styles/theme";

type Props = {
  /** days that have an appointment: key "YYYY-MM-DD" -> true = something still ahead, false = only past/cancelled */
  days: Record<string, boolean>;
  selected: string | null;
  onSelect: (dateKey: string) => void;
};

/** Month view in the brand colours. A dot marks days with a session; the selected day is filled. */
export default function MonthCalendar({ days, selected, onSelect }: Props) {
  const marked = useMemo(() => {
    const m: Record<string, any> = {};
    Object.entries(days).forEach(([key, upcoming]) => {
      m[key] = { marked: true, dotColor: upcoming ? colors.brandAccent : colors.subtle };
    });
    if (selected) {
      m[selected] = { ...(m[selected] ?? {}), selected: true, selectedColor: colors.brand };
    }
    return m;
  }, [days, selected]);

  return (
    <View style={styles.card}>
      <Calendar
        firstDay={1}
        enableSwipeMonths
        markedDates={marked}
        onDayPress={(d) => onSelect(d.dateString)}
        theme={{
          calendarBackground: colors.surface,
          textSectionTitleColor: colors.muted,
          dayTextColor: colors.ink,
          textDisabledColor: colors.borderStrong,
          todayTextColor: colors.brandAccent,
          todayBackgroundColor: colors.brandSoft,
          selectedDayBackgroundColor: colors.brand,
          selectedDayTextColor: colors.surface,
          arrowColor: colors.brand,
          monthTextColor: colors.ink,
          textMonthFontWeight: weight.heavy,
          textDayFontWeight: "500",
          textDayHeaderFontWeight: weight.semibold,
          textMonthFontSize: s(15.5),
          textDayFontSize: s(13.5),
          textDayHeaderFontSize: s(11.5),
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg + 4,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    paddingBottom: 4,
  },
});
