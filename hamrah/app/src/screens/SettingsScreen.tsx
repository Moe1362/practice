import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, Settings } from "../api";
import { BigButton, FaText, TopBar } from "../ui";
import { colors } from "../theme";

// Usually filled in once by the adult child when setting up the parent's phone.
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    loadSettings().then(setS);
  }, []);

  async function save() {
    await saveSettings(s);
    setSaved(true);
    setTimeout(onBack, 600);
  }

  return (
    <View style={{ flex: 1, gap: 16 }}>
      <TopBar title="تنظیمات" onBack={onBack} />
      <Field label="Family member's name (نام فرزند)" value={s.familyName} onChange={(v) => setS({ ...s, familyName: v })} placeholder="Sara" />
      <Field label="Server address" value={s.serverUrl} onChange={(v) => setS({ ...s, serverUrl: v })} placeholder="https://..." />
      <Field label="App token" value={s.appToken} onChange={(v) => setS({ ...s, appToken: v })} secure />
      <BigButton label={saved ? "ذخیره شد" : "ذخیره"} onPress={save} />
      <FaText size={14} style={{ color: colors.muted }}>
        این صفحه را معمولاً فرزند یک بار هنگام نصب پر می‌کند.
      </FaText>
    </View>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; secure?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={props.secure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.ink },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 14, fontSize: 16, color: colors.ink },
});
