# Söz

A buildless English-learning web app for Azerbaijani speakers. Menus, explanations, status messages, and filters are Azerbaijani. Vocabulary, phrase, and saved cards show English first with Azerbaijani meanings. The translator defaults to Azerbaijani → English and remains reversible. English audio uses browser speech synthesis for words, online translations, and example sentences. Voice enumeration is optional: a tap immediately requests the selected English accent (en-US by default, or en-GB) even while the voice list is empty. Bookmarks keep their original storage key and entry IDs.

## Files

- `dist/index.html`, `dist/style.css`, `dist/app.js`: responsive interface.
- `dist/core.mjs`: pure matching and online-result validation.
- `dist/speech.mjs`: user-activated English playback, voice selection, paused-engine recovery, cancellation, and error feedback.
- `dist/experience.mjs`: selected translation meanings and matching example sentences.
- `dist/learning.mjs`: English-first card rendering, sorting, localized labels, and English pronunciation text.
- `dist/data.json`: original vocabulary and selected consultation references.

## Validation

Run `node scripts/check.mjs`, `node --test scripts/*.test.mjs`, and `node --check dist/app.js`.

Live MyMemory requests were checked with generic synthetic sentences in both directions. The endpoint permits cross-origin requests. Every online result must contain a source segment matching the submitted text; a high-scoring approximate corpus match is rejected. Unknown input is never translated by concatenating dictionary words. An explicitly selected voice must be English. If enumeration is empty or fails, the browser resolves the selected English language without a forced voice. Playback runs synchronously within the button click, at full utterance volume, retaining the utterance until completion. Normal speed is 1×; the slow option uses 0.8×. A one-off slow replay does not overwrite the saved speed. The playing button can stop it; navigating or hiding the page cancels it. Errors and silent startup failures produce Azerbaijani retry guidance. Speech still depends on a working device speech engine and audible device volume; no third-party audio endpoint is used.

Visual browser QA was unavailable in the build environment. The interface includes responsive breakpoints, semantic controls, focus states, accessible names, and reduced-motion support, but visual rendering and device audio remain unverified. English-first card content, example order, localized notes, pronunciation payloads, and preserved vocabulary IDs were checked programmatically.

## Data and privacy

The vocabulary is a finite learning collection. Selected entries and conventions were consulted against AZLEKS and Peace Corps references. It has not been independently reviewed in full by a linguist. Editorial difficulty labels are not CEFR certifications. No zero-error claim is made.

Exact built-in matches and favorites stay on the visitor's device. On a deliberate Translate click, unmatched text is sent to `https://api.mymemory.translated.net/get` using its documented read API. Free service quotas apply. The app never contributes text via the service's write endpoint. A clear notice appears before use. There is no cloud storage for bookmarks and no account connector integration.

No package installation or build is required. Serve the `dist` directory with a static web host.

## Organized topics and daily sentences

- `#topics/months`, `#topics/seasons`, `#topics/colors`, and `#topics/numbers` are directly accessible from the main navigation, home page, and dictionary. The 12 months follow calendar order. Four seasons and 11 color swatches show the intended meaning with simple bilingual example sentences. Existing word IDs are unchanged; topic-only cards do not mix summer with the unrelated bow or mechanical spring meanings of Azerbaijani “yay.” The full dictionary now has separately named month, season, and color categories in a compact selector.
- `dist/numbers.mjs` generates the English and Azerbaijani cardinal wording of every integer from 1 through 1,000,000 locally. The current US/UK audio preference also determines American/British number wording. Display, copy, and speech use the same wording. Inputs support digits and consistently grouped thousands; fractions, exponents, negative values, and malformed grouping are rejected. Five small practice groups cover the basics, tens, hundreds, large numbers, and mixed examples. Previous/next, copy, slow playback, and direct example selection are included.
- `#daily` contains 109 short daily phrases in nine situations, including 20 newly added sentences. Search supports both languages and unaccented Azerbaijani typing. Phrase cards show one primary English expression, with fuller explanations available on demand. The complete 185-phrase collection remains available under `#phrases`. Existing translations, voice settings, and saved words are preserved.
- `dist/topics.mjs` holds topic metadata, example sentences, and daily group definitions. Filters keep their keyboard focus when the results change. Pages use bounded card counts and responsive layouts.
- Checks include all original audio and translation regressions, simulated navigation/search/bookmark/audio controls, explicit bilingual numeral cases, and an independent word-to-number round-trip for every one of the million supported integers in both English variants and Azerbaijani. These tests do not verify real browser layout or audible device output; supported browser control was unavailable for this update.

## Audio regression coverage

The audio checks simulate initially empty and late-loading voice lists, preferred English voices, non-English-only lists, paused engines, synchronous gesture-bound playback, rapid switches, completion, cancellation, missing APIs, thrown errors, and startup timeouts. Browser control was not available for this update, so actual iPhone/WebView sound output remains unverified.

## Learning and usability update

- Added American/British pronunciation preferences, available device voice selection, and an explicit voice preview. Settings stay under `soz-audio-v1`; existing saved words keep `soz-collection-v1`. An explicitly chosen voice must match the selected locale; if unavailable, the browser is asked to resolve that locale. The actual voice/available accents remain device-dependent.
- The translator presents one meaning at a time. Meaning buttons align the visible result, copied text, spoken text, and examples. English-to-Azerbaijani playback respects the English source sense. Swapping directions uses the visible result. Online translations remain complete and explicitly machine-labeled; this is not a grammar-correction service.
- Reviewed built-in English phrases/examples, refined 12 entries or phrases, added or enriched 30 teaching examples, and added contextual examples for 14 entries with multiple meanings. Added concise grammar notes, with Cambridge and British Council consultation links. These are editorial improvements, not an independent linguistic certification.
- Added phone bottom navigation, larger touch controls, readable search fields, and 24-card pages for words and phrases. Search input is debounced and sorting reuses collators and cached search keys.
- Regression checks cover grammar surface conventions, alternate meanings, regional voices, speed settings, simulated UI event wiring, and preserved bookmarks. Simulation does not verify rendering or audible output on a physical device. No supported browser-control skill was available for visual QA.

## Daily challenge

The previously published organized learning update remains version 5. `dist/quiz.mjs` adds a daily five-question challenge to that version, with four choices per question and one question each about months, seasons, colors, numbers, and simple daily sentences. Prompts and feedback are Azerbaijani; answer options are English. Number questions explicitly use American written forms. Question selection and option order are deterministic for the visitor's local calendar date, and each day's question snapshot is saved with their first answers.

The dismissible dialog automatically opens on a new visit when today's challenge is unfinished. It resumes partial attempts, prevents re-answering for extra points, and stops prompting once all five answers have been submitted. The home banner and daily-sentences page can reopen the challenge or its results. A new local day resets the daily questions without deleting earlier results. Returning to a page from browser history and returning after midnight are handled. Other open dialogs delay automatic prompting.

Results include score out of five, the previous completed test comparison, a consecutive-day streak, average accuracy, seven recent scores, and an expandable review of each answer with English playback and a link to its learning section. The latest 365 days are retained under `soz-daily-quiz-v1`, independently of bookmarks and voice preferences. Data stays in that browser and is not synchronized across devices. Storage failures display a clear notice and keep the current in-memory attempt usable. These are short practice results, not standardized proficiency measurements.

Quiz checks cover 365 daily question sets, unique answer choices, deterministic questions, first-answer scoring, incomplete-attempt recovery, completion and next-day behavior, local dates, streak gaps, cross-tab updates, invalid stored data, escaped content, and blocked storage. Existing translation, number, bookmarking, and speech tests remain in place. Browser visual QA and physical-device audio remain unavailable in this environment.

## Azerbaijani microphone input

`dist/microphone.mjs` requests the browser's speech-recognition service explicitly as `az-AZ`, only after the visitor presses the microphone button. Live interim words appear separately; finalized segments are added to the editable source text as they arrive. Edits are preserved when later segments arrive or the session finishes. The user reviews and edits that text before deliberately pressing Translate. Recognition never automatically submits a transcript to MyMemory, never switches to Turkish, and never promotes an unconfirmed interim guess to final text. Existing local dictionary translations and strict online source matching remain in place.

Continuous recognition stays active through pauses until Stop is pressed. If the browser ends recognition after silence, the app opens a new recognition session and appends its finalized segments without duplicating prior results. No 45-second or 240-character recording cutoff remains. Repeated immediate failures are bounded to prevent a restart loop; permission, network, or language errors stop recording with a clear message while retaining the text already written. Stop during recovery cancels the queued restart. Startup and finalization watchdogs remain for stalled services.

Users can edit finalized words during recording. New speech is appended to the current edited text rather than rewriting it from an old transcript. “Yeni mətn” replaces the previous input on the first finalized segment; “Mətnə əlavə et” continues an existing draft. After speech has been added, the next recording defaults to append. Navigation, direction changes, playback, another dialog, hiding the page, and leaving the page still stop the microphone, retaining the written draft. The app does not store audio recordings.

The translation editor now accepts up to 6,000 characters. Longer dictation is preserved without silent truncation, but must be shortened or divided before translation. Longer valid drafts are split into service-sized requests, preferring complete sentence boundaries and otherwise splitting at word boundaries. Each part satisfies the provider's 240-character / 500-byte limit and exact source-match validation. Requests are sequential and cancellable; the UI shows progress. Results appear only after every part succeeds, so a quota or network error cannot masquerade as a complete translation. Translation happens only on the user's Translate click. The underlying provider's quotas still apply and inter-sentence context may be weaker across parts; the result is explicitly labeled accordingly.

The Web Speech API and Azerbaijani recognition availability vary by browser/service. No suitable server-side speech credentials are configured, so this implementation does not claim universal Azerbaijani speech support. A clear unsupported-language message offers typed input or a keyboard with Azerbaijani dictation support. A dedicated speech backend would require a configured service and further validation. This feature is not a zero-error grammar correction or simultaneous interpretation system. Automated tests use simulated recognition events; live Azerbaijani audio, dialect coverage, native-speaker review, and physical-device microphone output remain unverified.

References consulted for this update:
- MDN SpeechRecognition and language/error behavior: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition and https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognitionErrorEvent/error
- Azure language support (a potential dedicated-service option, not connected): https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support
- Peace Corps Azerbaijani language lessons: https://files.peacecorps.gov/multimedia/audio/languagelessons/azerbaijan/AZ_Azerbaijan_Language_Lessons.pdf
- AZLEKS's distinct meanings of “çay”: https://azleks.az/en/dictionary/cay-2

Language references inform vocabulary and contextual explanations; consulting them does not train the browser's speech recognizer or establish perfect translation accuracy.


Continuous-dictation checks cover pause recovery, cumulative final-result deduplication, stop during reconnection, silence errors, stale callbacks, permission failures, retained edits, append mode, long drafts, request size boundaries, and all-or-nothing translation results. Physical-device pause recovery still requires live browser testing.
