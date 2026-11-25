import { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { loadSettings, Turn, VisitSummary } from "./src/api";
import { HomeScreen } from "./src/screens/HomeScreen";
import { VisitScreen } from "./src/screens/VisitScreen";
import { SummaryScreen } from "./src/screens/SummaryScreen";
import { LetterScreen } from "./src/screens/LetterScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { colors } from "./src/theme";

type Route =
  | { name: "home" }
  | { name: "visit" }
  | { name: "summary"; summary: VisitSummary; turns: Turn[] }
  | { name: "letter" }
  | { name: "settings" };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [familyName, setFamilyName] = useState("");
  useEffect(() => {
    loadSettings().then((s) => setFamilyName(s.familyName));
  }, [route.name]);

  const home = () => setRoute({ name: "home" });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.page}>
        {route.name === "home" && (
          <HomeScreen
            onVisit={() => setRoute({ name: "visit" })}
            onLetter={() => setRoute({ name: "letter" })}
            onSettings={() => setRoute({ name: "settings" })}
          />
        )}
        {route.name === "visit" && (
          <VisitScreen onBack={home} onDone={(summary, turns) => setRoute({ name: "summary", summary, turns })} />
        )}
        {route.name === "summary" && <SummaryScreen summary={route.summary} familyName={familyName} onHome={home} />}
        {route.name === "letter" && <LetterScreen onBack={home} />}
        {route.name === "settings" && <SettingsScreen onBack={home} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  page: { flex: 1, paddingHorizontal: 18 },
});
