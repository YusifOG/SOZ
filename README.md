# SÖZ

SÖZ helps Azerbaijani speakers learn English through a bilingual dictionary, everyday phrases, pronunciation practice, and a daily quiz. The interface and usage notes are in Azerbaijani.

- Search 1,055 words and 202 phrases, with bilingual examples and usage notes.
- Translate in either direction using built-in matches and optional online translation.
- Listen to English words and examples in American or British English, or dictate Azerbaijani text in supported browsers.
- Explore conversation lessons, themed vocabulary, and written numbers from 1 to 1,000,000.
- Save words and custom translations, and track daily quiz results in the current browser.

## Run locally

The app has no package dependencies or build step. With Python 3 installed, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Serve the files over HTTP locally so JavaScript modules and dictionary data can load. Use HTTPS when hosting publicly, especially for microphone access.

## Test

With Node.js 24, run:

```sh
node scripts/check.mjs
node --test scripts/*.test.mjs
node --input-type=module --check < dist/app.js
```

The automated checks cover the dataset, app interactions, translation matching, number conversion, quizzes, and simulated speech APIs. Microphone support and audible playback depend on the browser and operating system.

## Deploy and configure

Publish the contents of `dist/` with any static web host. No production credentials or hosted project configuration are required.

MyMemory supplies online translations for unmatched text after the user presses Translate. Requests require an internet connection and are subject to the provider's limits. Browser speech recognition may use a remote service. Bookmarks, saved translations, audio settings, and quiz history use browser storage scoped to the site's origin.

Cloudflare Web Analytics is optional. To enable it, use the commented snippet in `dist/index.html` with the public Web Analytics site token issued for your own deployment. Keep administrative credentials outside the served directory.

## Project layout

- `dist/` contains the complete deployable app, including its JavaScript modules and bilingual dataset.
- `content/` contains editorial source tables and Python scripts for maintaining individual content batches. See [content notes](content/README.md) before running migration scripts.
- `scripts/` contains dataset checks and Node.js tests.

Report reproducible bugs and translation corrections through GitHub Issues. For a content correction, include the entry, the proposed change, and a supporting source where available. Include test results with code contributions.

## License and sources

The original SÖZ code and editorial contributions are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the fonts, external services, and language references. The export is based on Sites version 20. Earlier changes are documented in the [release history](RELEASE-HISTORY.md).
