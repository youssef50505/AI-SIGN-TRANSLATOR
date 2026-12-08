<div align="center">

# AI Sign Language Translator

**Point a webcam at your hand and the browser reads the sign. It tracks both hands, matches them against a built-in dictionary, learns new signs you record yourself, and turns the result into a sentence.**

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![React](https://img.shields.io/badge/React-19-61dafb)
![MediaPipe](https://img.shields.io/badge/MediaPipe-hand%20landmarks-0097a7)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-KNN-ff6f00)
![Gemini](https://img.shields.io/badge/Gemini-sentence%20building-8e75b2)

<img src="docs/screenshots/home.png" alt="The translator interface: camera panel in the middle, system status and translation history on the right, language and settings controls in the header" width="860">

</div>

## What is this?

A sign language translator that runs entirely in the browser. Nothing is uploaded: the hand tracking and the recognition both happen on your machine.

- **Hand tracking with MediaPipe.** The Tasks Vision `HandLandmarker` reads up to two hands from the camera and gives 21 landmarks per hand, frame by frame.
- **A dictionary of 42 signs.** 25 one-hand signs and 17 two-hand signs, each defined as a five-finger extended/folded pattern plus its Arabic meaning (`src/utils/signLogic.js`).
- **A second engine you train yourself.** The Training Studio records your own examples of a sign into a TensorFlow.js KNN classifier, which is kept in `localStorage`, so a sign the dictionary does not know still works after you teach it once.
- **Smoothing instead of flicker.** Recognition looks at a short buffer of frames before it commits to a sign, so a hand passing through a shape on its way to the next one does not get printed.
- **Sentences, not a word list.** The detected words go to Gemini, which returns one natural sentence in the language you picked.
- **Arabic and English.** The whole interface flips to RTL in Arabic, and the sentence and the text-to-speech follow the same choice.
- **A desktop build.** The same app is packaged with Electron for Windows.

## What you can learn from it

- **How hand landmarks become a decision.** MediaPipe gives coordinates; the app turns them into five booleans (which fingers are extended) and compares that pattern with the dictionary. That is a rule-based classifier, and it is the right first tool before reaching for a model.
- **Why normalization matters.** The same sign looks different depending on how far your hand is from the camera. The features are built so hand size, distance and position do not change the answer, which is the difference between a demo that works on your desk and one that works for anyone.
- **Training a classifier in the app.** `tfjsModel.js` shows the whole KNN loop: collect examples, `addExample`, `predictClass`, then serialize the dataset into `localStorage` so it survives a reload. It is the smallest possible end-to-end ML pipeline.
- **Wiring an LLM where it earns its place.** Gemini is not used to recognize signs; it is used only to join words into a sentence, which is a job rules do badly and a language model does well.
- **Packaging a web app for the desktop.** `electron/main.cjs` and `preload.js` show the wrapper and the narrow bridge between the window and the app.

## Requirements

- A webcam and Chrome, Edge or another browser with camera access
- Node.js 20 or newer
- A Gemini API key, only if you want the sentence step (the sign recognition works without it)

## Run it

```bash
git clone https://github.com/youssef50505/AI-SIGN-TRANSLATOR.git
cd AI-SIGN-TRANSLATOR
npm install
npm run dev          # http://localhost:5173
```

The Gemini key goes in one of two places:

1. **Environment file (recommended).** Copy `.env.example` to `.env.local` and set `VITE_GEMINI_API_KEY`. Both `.env` and `.env.local` are git-ignored, so the key stays out of the repository.
2. **The app itself.** Open Settings inside the app and paste the key. It is stored in the browser's `localStorage` only.

Get a key from [Google AI Studio](https://aistudio.google.com/apikey).

Desktop build:

```bash
npm run electron:dev     # the app in an Electron window
npm run electron:build   # Windows executable in dist_electron/
```

## How to use it

- **Translator**: sign in front of the camera; detected signs are added to the history, and the sentence is built from them.
- **AI Training Studio**: type a label, hold Record, and perform the sign a few times. It is added to the KNN model immediately.
- **Dictionary**: the full list of built-in signs, one hand and two hands.
- **AR / EN**: switches the interface language, the direction, and the language of the sentence and the speech.

## Project layout

```
src/App.jsx                  the shell: tabs, language, theme, dictionary and settings modals
src/components/CameraFeed.jsx        MediaPipe hand tracking over the video element
src/components/TranslationBoard.jsx  recognized words, sentence, history
src/components/AITrainingStudio.jsx  recording and training the KNN model
src/components/SignDictionary.jsx    the built-in signs
src/components/SettingsModal.jsx     the Gemini key and app settings
src/utils/signLogic.js       the 42-sign dictionary and the finger-state rules
src/utils/tfjsModel.js       the KNN classifier and its persistence
src/utils/llm.js             the Gemini call that builds the sentence
src/utils/translations.js    the Arabic and English strings
electron/                    the desktop wrapper
docs/screenshots/            the screenshot above
```

## About the screenshot

It was taken from the production build with no camera attached, so the camera panel is empty and the status reads "awaiting gesture". The rest of the interface, the layout and the controls are exactly what you get when you run it.

## Author

Youssef Hassan

## License

MIT. See [LICENSE](LICENSE).
