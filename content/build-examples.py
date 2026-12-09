"""Apply original learning examples without changing vocabulary identities or senses."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'dist/data.json'
data = json.loads(TARGET.read_text())
entries = {entry['id']: entry for entry in data['entries']}

def rows(filename, width):
    seen = set()
    for line_number, line in enumerate((ROOT / 'content' / filename).read_text().splitlines(), 1):
        if not line.strip():
            continue
        row = line.split('\t')
        assert len(row) == width and all(part.strip() for part in row), (filename, line_number)
        assert row[0] in entries and row[0] not in seen, (filename, row[0])
        seen.add(row[0])
        yield row

count = 0
for entry_id, english, azerbaijani in rows('example-completion.tsv', 3):
    entry = entries[entry_id]
    # Refuse to overwrite an older or independently edited example.
    for field, value in [('exampleEn', english), ('exampleAz', azerbaijani)]:
        assert not entry.get(field) or entry[field] == value or entry.get('exampleSource') == 'soz-editorial-2026-10', (entry_id, field)
        entry[field] = value
    entry['exampleSource'] = 'soz-editorial-2026-10'
    count += 1

notes = dict(rows('example-usage.tsv', 2))
for entry in entries.values():
    # Specific context and grammar guidance, without replacing earlier notes.
    n = int(entry['id'][1:])
    if 336 <= n <= 342:
        notes.setdefault(entry['id'], 'Həftənin günləri ingiliscədə böyük hərflə başlayır. Günlə «on» işlənir: «on ' + entry['en'] + '».')
    if 357 <= n <= 368:
        notes.setdefault(entry['id'], 'Ay adları ingiliscədə böyük hərflə başlayır. Ayla «in» işlənir: «in ' + entry['en'] + '». Konkret tarix üçün «on» işlənir.')
    if 379 <= n <= 397:
        notes.setdefault(entry['id'], 'Birdən böyük saylardan sonra sayılan isim ingiliscədə cəmdə olur. Azərbaycan dilində isə saydan sonra isim adətən təkdə qalır.')
    if entry['id'] in notes:
        note = notes[entry['id']]
        if not entry.get('noteAz'):
            entry['noteAz'] = note
        elif entry['noteAz'] != note and not entry.get('exampleNoteAz'):
            entry['exampleNoteAz'] = note

senses = json.loads((ROOT / 'content/example-senses.json').read_text())
for entry_id, sense in senses.items():
    entry = entries[entry_id]
    available = [re.sub(r'\s*\([^)]*\)', '', x).strip() for x in re.split(r';\s*|\s+/\s+', entry['en'])]
    assert sense in available, (entry_id, sense, available)
    entry['exampleSense'] = sense
    if not entry.get('exampleNoteAz'):
        entry['exampleNoteAz'] = f'Bu nümunədə «{sense}» qarşılığı işlənir.'

assert count == 822, count
assert all(entry.get('exampleEn', '').strip() and entry.get('exampleAz', '').strip() for entry in entries.values())
TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(f'Applied {count} bilingual examples and {len(notes)} usage notes; all {len(entries)} words now have examples.')
