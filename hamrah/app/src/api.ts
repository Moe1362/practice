import AsyncStorage from "@react-native-async-storage/async-storage";

export type Lang = "fa" | "en";
export type Turn = { speaker: "clinician" | "parent"; original: string; translation: string };

export type VisitSummary = {
  parent_summary_fa: string;
  family_summary_en: string;
  medications: {
    name: string;
    dose: string;
    schedule_en: string;
    schedule_fa: string;
    change: "new" | "changed" | "stopped" | "unchanged";
  }[];
  follow_ups: { what_en: string; what_fa: string; when: string }[];
  unclear_points: string[];
};

export type LetterExplanation = {
  kind_en: string;
  explanation_fa: string;
  action_items_fa: string[];
  deadline: string | null;
  amount_due: string | null;
  note_for_family_en: string;
  looks_like_scam: boolean;
};

export type Settings = { serverUrl: string; appToken: string; familyName: string };
const KEY = "hamrah.settings";
export const DEFAULT_SETTINGS: Settings = {
  serverUrl: "http://192.168.1.10:8787",
  appToken: "",
  familyName: "",
};

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const s = await loadSettings();
  let res: Response;
  try {
    res = await fetch(s.serverUrl.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-app-token": s.appToken },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("اتصال به سرور برقرار نشد. اینترنت و آدرس سرور را در تنظیمات بررسی کنید.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `خطای سرور (${res.status})`);
  return data as T;
}

export const api = {
  translate: (text: string, from: Lang, to: Lang) =>
    post<{ translation: string }>("/translate", { text, from, to }).then((r) => r.translation),
  summarize: (turns: Turn[]) => post<VisitSummary>("/summarize", { turns }),
  explainLetter: (imageBase64: string, mediaType: string) =>
    post<LetterExplanation>("/explain-letter", { imageBase64, mediaType }),
};
