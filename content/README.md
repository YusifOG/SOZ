# Vocabulary batch 01

100 additions, w952–w1051, based on individual AZLEKS English–Azerbaijani dictionary pages read on 18 October 2026. The TSV records each exact source URL path, selected Azerbaijani headword, English learning equivalent, original bilingual example and original Azerbaijani usage note. Examples are not copied from the dictionary. Selected meanings are not exhaustive definitions. Regional alternatives are explained in notes rather than spoken as a single phrase.

These entries were checked by the assistant against the linked dictionary senses; no independent human bilingual review has taken place and no error-free certification is claimed. The older 951 entries are unchanged. Ambiguous or internally inconsistent source entries (including the raspberry definition and baking powder/soda distinction) were excluded. Broader source terms such as nurse, trunk and cereal are narrowed to the appropriate modern learning sense in each entry and example.

Run `python content/build-vocabulary.py` from any directory to apply this batch. Existing IDs are preserved. Each new entry carries a direct source link and batch identifier. The application displays the source in the word detail modal and offers a batch filter in the dictionary.

# Peace Corps lesson collection

The 17-page Peace Corps/Azerbaijan language manual supplied by the user was read as the source for eight adapted lessons (48 distinct entries: 27 reused, 17 new phrases, four new vocabulary entries). `peace-corps-lessons.tsv` records the new phrase pairs, source PDF page numbers, registers and original learning notes. `build-peace-corps.py` is a one-time append migration and rejects duplicate application. Existing published entries are not overwritten. `dist/guide.mjs` records group membership, page references and original learner guidance.

The source is written for English speakers learning Azerbaijani; this collection reverses the learning emphasis for Azerbaijani speakers studying English. Do not imply Peace Corps endorsement. Retain links to the original PDF. The source's English phrase for abdominal pain was corrected to stomachache, incomplete or awkward English questions were adapted, and language-ability examples use the app's existing English-learning entries. The grammar overview, transliteration comparisons and complete original manual are not imported. The manual's listed recordings teach Azerbaijani; the new section uses the existing English speech system instead.

# Complete dictionary examples (version 14)

`example-completion.tsv` supplies 822 original English–Azerbaijani teaching sentence pairs for the previously empty word examples. All 1,055 dictionary entries now have a bilingual sentence. These sentences are editorial teaching material, not quotations from the dictionary or Peace Corps source attached to the headword. Existing examples, vocabulary IDs, translations, source links, and phrase entries are retained.

`example-usage.tsv` supplies contextual and grammatical guidance. The builder also supplies day/month preposition and number-agreement notes (396 notes in total), preserving older notes. `example-senses.json` identifies examples illustrating an alternative English sense so the translation view does not show an unrelated example. Cards and details retain the full example with a sense label where needed.

Run `python content/build-examples.py` to reapply. It is idempotent and only updates the editorial example batch; it refuses to replace older examples. Examples were reviewed by the assistant, not independently certified by a human bilingual editor. Automated checks cover completeness, capitalization, punctuation, rendering, and sense routing; they do not certify linguistic perfection.

# Diagnostic repairs (version 15)

`usage-countable.tsv` lists checked singular article forms and plurals for basic countable nouns. `usage-completion.tsv` supplies word-specific grammar, collocations, countability, and sense distinctions. `build-usage.py` fills 505 previously empty usage notes without overwriting any existing field; all 1,055 entries now have guidance. The same assistant-review limits apply as above.

Saved custom translations no longer have a hidden 500-entry reload cap; browser storage limits still apply and failed writes are reported. Translator examples for an alternative sense remain visible with explicit labeling while speech and copy continue to use the selected translation. Daily questions now rotate through one dictionary word per level, one number, and one of all daily-life phrases. Overlapping answer forms and known synonyms are excluded from distractors. Legacy daily quizzes and their answers remain valid; a saved day's questions are not regenerated. New vocabulary review links open the exact word detail. The quiz is practice, not a standardized assessment of proficiency.
