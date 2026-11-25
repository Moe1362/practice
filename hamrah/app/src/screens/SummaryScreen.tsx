import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";
import { VisitSummary } from "../api";
import { BigButton, Card, FaText, TopBar } from "../ui";
import { colors } from "../theme";

const CHANGE_FA = { new: "جدید", changed: "تغییر دوز", stopped: "قطع شد", unchanged: "بدون تغییر" };

export function SummaryScreen({ summary, familyName, onHome }: { summary: VisitSummary; familyName: string; onHome: () => void }) {
  function shareWithFamily() {
    const meds = summary.medications
      .map((m) => `• ${m.name} ${m.dose} — ${m.schedule_en} (${m.change})`)
      .join("\n");
    const follow = summary.follow_ups.map((f) => `• ${f.what_en} — ${f.when}`).join("\n");
    const unclear = summary.unclear_points.map((u) => `• ${u}`).join("\n");
    const message = [
      "Hamrah visit summary",
      "",
      summary.family_summary_en,
      meds && `\nMedications:\n${meds}`,
      follow && `\nNext steps:\n${follow}`,
      unclear && `\nPlease confirm with the clinic:\n${unclear}`,
    ]
      .filter(Boolean)
      .join("\n");
    Share.share({ message });
  }

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="خلاصه ویزیت" />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 16 }}>
        <Card>
          <FaText size={20}>{summary.parent_summary_fa}</FaText>
          <BigButton
            label="خواندن با صدا"
            tone="plain"
            onPress={() => Speech.speak(summary.parent_summary_fa, { language: "fa-IR", rate: 0.9 })}
          />
        </Card>

        {summary.medications.length > 0 && (
          <Card>
            <FaText size={20} style={{ fontWeight: "700" }}>داروها</FaText>
            {summary.medications.map((m, i) => (
              <View key={i} style={styles.med}>
                <View style={styles.medHead}>
                  <Text style={styles.pill}>{CHANGE_FA[m.change]}</Text>
                  <Text style={styles.medName}>{m.name} {m.dose}</Text>
                </View>
                <FaText size={17}>{m.schedule_fa}</FaText>
              </View>
            ))}
          </Card>
        )}

        {summary.follow_ups.length > 0 && (
          <Card>
            <FaText size={20} style={{ fontWeight: "700" }}>کارهای بعدی</FaText>
            {summary.follow_ups.map((f, i) => (
              <FaText key={i} size={17}>• {f.what_fa} ({f.when})</FaText>
            ))}
          </Card>
        )}

        {summary.unclear_points.length > 0 && (
          <Card style={{ borderColor: colors.saffron }}>
            <FaText size={17} style={{ fontWeight: "700" }}>این موارد را از مطب دوباره بپرسید</FaText>
            {summary.unclear_points.map((u, i) => (
              <Text key={i} style={styles.en}>• {u}</Text>
            ))}
          </Card>
        )}
      </ScrollView>
      <View style={{ gap: 12, paddingVertical: 12 }}>
        <BigButton
          label={familyName ? `ارسال برای ${familyName}` : "ارسال برای خانواده"}
          sub="خلاصه انگلیسی"
          onPress={shareWithFamily}
        />
        <BigButton label="صفحه اصلی" tone="plain" onPress={onHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  med: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 4 },
  medHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  medName: { fontSize: 17, fontWeight: "700", color: colors.ink, flexShrink: 1 },
  pill: { backgroundColor: colors.saffronSoft, color: colors.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, fontSize: 13, overflow: "hidden" },
  en: { fontSize: 15, color: colors.ink, lineHeight: 22 },
});
