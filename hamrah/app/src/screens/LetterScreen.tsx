import { useState } from "react";
import { Image, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";
import { api, LetterExplanation } from "../api";
import { BigButton, Card, FaText, Loading, TopBar } from "../ui";
import { colors } from "../theme";

export function LetterScreen({ onBack }: { onBack: () => void }) {
  const [uri, setUri] = useState<string | null>(null);
  const [result, setResult] = useState<LetterExplanation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(source: "camera" | "library") {
    setError(null);
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setError("برای عکس گرفتن، اجازه دوربین لازم است.");
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, base64: true };
    const res = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    const asset = res.assets[0];
    if (!asset?.base64) return setError("عکس خوانده نشد. دوباره امتحان کنید.");
    setUri(asset.uri);
    setResult(null);
    setBusy(true);
    try {
      // With base64 enabled the picker returns JPEG data.
      setResult(await api.explainLetter(asset.base64, "image/jpeg"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="توضیح نامه" onBack={onBack} />
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 16 }}>
        {uri ? <Image source={{ uri }} style={styles.photo} resizeMode="contain" /> : null}
        {busy ? <Loading label="در حال خواندن نامه…" /> : null}
        {error ? <FaText style={{ color: colors.danger }}>{error}</FaText> : null}
        {result ? (
          <>
            {result.looks_like_scam && (
              <Card style={{ borderColor: colors.danger }}>
                <FaText style={{ color: colors.danger, fontWeight: "700" }}>
                  احتیاط: این نامه شبیه کلاهبرداری است. قبل از هر پرداختی با خانواده تماس بگیرید.
                </FaText>
              </Card>
            )}
            <Card>
              <Text style={styles.kind}>{result.kind_en}</Text>
              <FaText>{result.explanation_fa}</FaText>
              {result.deadline ? <FaText style={styles.key}>مهلت: {result.deadline}</FaText> : null}
              {result.amount_due ? <FaText style={styles.key}>مبلغ: {result.amount_due}</FaText> : null}
              <BigButton label="خواندن با صدا" tone="plain" onPress={() => Speech.speak(result.explanation_fa, { language: "fa-IR", rate: 0.9 })} />
            </Card>
            {result.action_items_fa.length > 0 && (
              <Card>
                <FaText style={{ fontWeight: "700" }}>چه کاری باید انجام دهید</FaText>
                {result.action_items_fa.map((a, i) => (
                  <FaText key={i} size={17}>• {a}</FaText>
                ))}
              </Card>
            )}
            <BigButton
              label="ارسال برای خانواده"
              onPress={() =>
                Share.share({
                  message: `Hamrah letter check: ${result.kind_en}\n\n${result.note_for_family_en}` +
                    (result.deadline ? `\nDeadline: ${result.deadline}` : "") +
                    (result.amount_due ? `\nAmount: ${result.amount_due}` : ""),
                })
              }
            />
          </>
        ) : null}
      </ScrollView>
      <View style={styles.row}>
        <BigButton style={{ flex: 1 }} label="عکس بگیرید" tone="saffron" disabled={busy} onPress={() => pick("camera")} />
        <BigButton style={{ flex: 1 }} label="از گالری" tone="plain" disabled={busy} onPress={() => pick("library")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: "100%", height: 220, borderRadius: 16, backgroundColor: colors.line },
  kind: { fontSize: 13, fontWeight: "700", color: colors.muted, letterSpacing: 0.5 },
  key: { fontWeight: "700" },
  row: { flexDirection: "row", gap: 12, paddingVertical: 12 },
});
