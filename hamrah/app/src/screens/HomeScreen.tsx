import { StyleSheet, Text, View } from "react-native";
import { BigButton, FaText } from "../ui";
import { colors } from "../theme";

export function HomeScreen(props: { onVisit: () => void; onLetter: () => void; onSettings: () => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.logo}>همراه</Text>
        <FaText style={{ color: colors.muted, textAlign: "center" }}>امروز چه کمکی لازم دارید؟</FaText>
      </View>
      <View style={styles.actions}>
        <BigButton label="ویزیت دکتر" sub="ترجمه زنده گفت‌وگو با پزشک" onPress={props.onVisit} style={styles.tall} />
        <BigButton label="توضیح نامه یا قبض" sub="از نامه عکس بگیرید" tone="saffron" onPress={props.onLetter} style={styles.tall} />
      </View>
      <BigButton label="تنظیمات" tone="plain" onPress={props.onSettings} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "space-between", gap: 24, paddingVertical: 24 },
  header: { alignItems: "center", gap: 8, paddingTop: 24 },
  logo: { fontSize: 48, fontWeight: "800", color: colors.plum },
  actions: { gap: 16 },
  tall: { paddingVertical: 40 },
});
