# Hamrah · همراه

A voice-first mobile app for immigrant parents in the Bay Area. It translates doctor visits live (English ↔ Farsi), explains letters and bills from a photo, and sends a short English summary to the adult child.

This is a **prototype** for testing with a few families. It is not ready for real patients yet (see "Before real patients" below).

## Folders

| Folder | What it is |
|---|---|
| `app/` | Expo (React Native) app for iPhone and Android |
| `server/` | Small Node server that calls Claude. The API key lives only here, never in the app |
| `landing/` | The waitlist landing page |

## How it works

```
Phone mic ─► on-device speech-to-text (en-US / fa-IR)
          ─► server /translate  ─► Claude ─► translation
          ─► spoken aloud on the phone (expo-speech)

End of visit ─► server /summarize ─► Persian summary for the parent
                                   + English summary to share with the family

Photo of a letter ─► server /explain-letter ─► Persian explanation, deadline, amount, scam check
```

## 1. Run the server

You need an Anthropic API key from https://console.anthropic.com.

```bash
cd server
npm install
export ANTHROPIC_API_KEY=sk-ant-...
export APP_TOKEN=pick-any-long-random-string   # the app must send this
npm run dev                                     # http://localhost:8787
```

Check it: `curl http://localhost:8787/health` → `{"ok":true}`

To test from a phone, the phone must reach the server: use your computer's local IP on the same Wi-Fi (for example `http://192.168.1.23:8787`), or deploy the server (Render, Railway, Fly.io, etc.).

## 2. Run the app

The app uses native speech recognition, so it **does not run in Expo Go**. Build a development app once:

```bash
cd app
npm install
npx expo run:ios       # needs a Mac with Xcode, iPhone connected or simulator
npx expo run:android   # needs Android Studio, phone connected or emulator
```

Or build in the cloud without Xcode/Android Studio: `npx eas-cli build --profile development`.

In the app, open **تنظیمات (Settings)** and enter the server address, the same `APP_TOKEN`, and the family member's name.

## Things to check on real phones

- **Persian speech recognition:** Android supports `fa-IR` through the Google app. On iPhone, support for Persian dictation depends on the iOS version. Test on the parent's actual phone first. If it does not work well, the fallback is sending audio to a server-side speech-to-text service.
- **Persian voice:** reading text aloud in Persian needs a Persian voice installed on the phone. If none is installed, the text still shows on screen.

## Cost

Each spoken sentence is one short Claude call; the summary is one longer call. A typical 15-minute visit should cost well under a dollar. Check real numbers in the Anthropic Console after a few test visits, then set your price.

## Before real patients

- **Privacy (HIPAA):** this prototype does not store recordings or transcripts on the server, but conversations pass through Claude's API. Before working with clinics or paying users, talk to a lawyer about HIPAA and sign the needed agreements (BAA) with every provider.
- **Consent:** the app shows a consent sentence for the doctor at the start of each visit. Keep it.
- **Not medical advice:** the prompts tell Claude to translate and summarize only, and to list unclear doses or dates instead of guessing. Keep it that way.
