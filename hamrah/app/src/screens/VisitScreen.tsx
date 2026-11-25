import { ComponentRef, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";
import { api, Turn, VisitSummary } from "../api";
import { useDictation } from "../useDictation";
import { BigButton, Card, FaText, Loading, TopBar } from "../ui";
import { colors, fa } from "../theme";

export function VisitScreen(props: { onBack: () => void; onDone: (s: VisitSummary, turns: Turn[]) => void }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const dictation = useDictation(async (text, locale) => {
    const speaker: Turn["speaker"] = locale === "en-US" ? "clinician" : "parent";
    const [from, to] = speaker === "clinician" ? (["en", "fa"] as const) : (["fa", "en"] as const);
    setBusy("در حال ترجمه…");
    setError(null);
    try {
      const translation = await api.translate(text, from, to);
      setTurns((t) => [...t, { speaker, original: text, translation }]);
      Speech.speak(translation, { language: to === "fa" ? "fa-IR" : "en-US", rate: 0.95 });
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  });

  function toggle(lang: "en-US" | "fa-IR") {
    Speech.stop();
    if (dictation.listening) dictation.stop();
    else dictation.start(lang);
  }

  async function finish() {
    if (turns.length === 0) return props.onBack();
    setBusy("در حال آماده‌کردن خلاصه ویزیت…");
    setError(null);
    try {
      const summary = await api.summarize(turns);
      props.onDone(summary, turns);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function confirmBack() {
    if (turns.length === 0) return props.onBack();
    Alert.alert("خروج از ویزیت؟", "گفت‌وگوی ترجمه‌شده پاک می‌شود.", [
      { text: "ادامه ویزیت", style: "cancel" },
      { text: "خروج", style: "destructive", onPress: props.onBack },
    ]);
  }

  const listeningAs = dictation.listening ? dictation.activeLocale : null;

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="ویزیت دکتر" onBack={confirmBack} />
      <Card style={styles.consent}>
        <FaText size={15}>قبل از شروع از پزشک اجازه بگیرید:</FaText>
        <Text style={styles.consentEn}>"I'm using a translation app for this visit. Is that okay with you?"</Text>
      </Card>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 12 }}>
        {turns.map((t, i) => (
          <View key={i} style={[styles.turn, t.speaker === "parent" && styles.turnParent]}>
            <Text style={styles.who}>{t.speaker === "clinician" ? "Doctor · دکتر" : "You · شما"}</Text>
            {t.speaker === "clinician" ? (
              <>
                <Text style={styles.en}>{t.original}</Text>
                <FaText style={styles.tr}>{t.translation}</FaText>
              </>
            ) : (
              <>
                <FaText>{t.original}</FaText>
                <Text style={[styles.en, styles.tr]}>{t.translation}</Text>
              </>
            )}
          </View>
        ))}
        {dictation.listening && dictation.partial ? (
          <Text style={[styles.partial, listeningAs === "fa-IR" && fa]}>{dictation.partial}</Text>
        ) : null}
        {busy ? <Loading label={busy} /> : null}
        {error || dictation.error ? <FaText style={{ color: colors.danger }}>{error ?? dictation.error}</FaText> : null}
      </ScrollView>

      <View style={styles.controls}>
        <View style={styles.row}>
          <BigButton
            style={{ flex: 1 }}
            tone={listeningAs === "en-US" ? "danger" : "plum"}
            label={listeningAs === "en-US" ? "Stop" : "Doctor"}
            sub={listeningAs === "en-US" ? "پایان صحبت دکتر" : "دکتر صحبت می‌کند"}
            disabled={!!busy || listeningAs === "fa-IR"}
            onPress={() => toggle("en-US")}
          />
          <BigButton
            style={{ flex: 1 }}
            tone={listeningAs === "fa-IR" ? "danger" : "saffron"}
            label={listeningAs === "fa-IR" ? "تمام" : "من"}
            sub={listeningAs === "fa-IR" ? "پایان صحبت من" : "من صحبت می‌کنم"}
            disabled={!!busy || listeningAs === "en-US"}
            onPress={() => toggle("fa-IR")}
          />
        </View>
        <BigButton label="پایان ویزیت و خلاصه" tone="plain" disabled={!!busy || dictation.listening} onPress={finish} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  consent: { backgroundColor: colors.saffronSoft, borderColor: colors.saffronSoft },
  consentEn: { fontSize: 14, color: colors.muted, fontStyle: "italic" },
  turn: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, gap: 6, marginRight: 32, borderWidth: 1, borderColor: colors.line },
  turnParent: { marginRight: 0, marginLeft: 32 },
  who: { fontSize: 12, fontWeight: "700", color: colors.muted, letterSpacing: 0.5 },
  en: { fontSize: 16, color: colors.ink, lineHeight: 23 },
  tr: { backgroundColor: colors.saffronSoft, borderRadius: 10, padding: 10, overflow: "hidden" },
  partial: { fontSize: 17, color: colors.muted, fontStyle: "italic", paddingHorizontal: 8 },
  controls: { gap: 12, paddingVertical: 12 },
  row: { flexDirection: "row", gap: 12 },
});
