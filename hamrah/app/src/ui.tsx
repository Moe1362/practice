import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors, fa } from "./theme";

export function BigButton(props: {
  label: string;
  sub?: string;
  onPress: () => void;
  tone?: "plum" | "saffron" | "danger" | "plain";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const tone = props.tone ?? "plum";
  const bg = { plum: colors.plum, saffron: colors.saffron, danger: colors.danger, plain: colors.surface }[tone];
  const fg = tone === "saffron" || tone === "plain" ? colors.ink : "#FFFFFF";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.big,
        { backgroundColor: bg, opacity: props.disabled ? 0.5 : pressed ? 0.85 : 1 },
        tone === "plain" && { borderWidth: 1, borderColor: colors.line },
        props.style,
      ]}
    >
      <Text style={[styles.bigLabel, { color: fg }]}>{props.label}</Text>
      {props.sub ? <Text style={[styles.bigSub, { color: fg }]}>{props.sub}</Text> : null}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function FaText({ children, style, size = 18 }: { children: ReactNode; style?: object; size?: number }) {
  return <Text style={[fa, { fontSize: size, lineHeight: size * 1.7, color: colors.ink }, style]}>{children}</Text>;
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.plum} />
      <FaText style={{ textAlign: "center", color: colors.muted }}>{label}</FaText>
    </View>
  );
}

export function TopBar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.top}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="بازگشت" onPress={onBack} hitSlop={12}>
          <Text style={styles.back}>بازگشت ›</Text>
        </Pressable>
      ) : (
        <View />
      )}
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  big: { borderRadius: 24, paddingVertical: 22, paddingHorizontal: 20, alignItems: "center", gap: 4 },
  bigLabel: { fontSize: 24, fontWeight: "700", textAlign: "center" },
  bigSub: { fontSize: 15, opacity: 0.85, textAlign: "center" },
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: colors.line, gap: 8 },
  loading: { alignItems: "center", gap: 16, padding: 32 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
  back: { fontSize: 18, color: colors.plum, fontWeight: "600" },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink, ...fa },
});
