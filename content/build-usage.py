"""Fill remaining usage guidance; preserve all previously published notes."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=root/'dist/data.json'
data=json.loads(p.read_text())
entries={e['id']:e for e in data['entries']}
notes={}
for filename,width in [('usage-countable.tsv',3),('usage-completion.tsv',2)]:
    seen=set()
    for line in (root/'content'/filename).read_text().splitlines():
        row=line.split('\t');assert len(row)==width and all(row)
        key='w'+row[0];assert key in entries and key not in seen,key
        seen.add(key)
        if width==3:
            notes[key]=f'Bu mənada sayılan isimdir: təkdə «{row[1]}», cəmdə «{row[2]}». Bir neçə ədəd üçün cəm formasından istifadə edin.'
        else:
            notes[key]=row[1]
count=0
for key,e in entries.items():
    if e.get('noteAz'):continue
    contextual=e.get('exampleNoteAz','')
    note=notes.get(key) or (contextual if contextual and not contextual.startswith('Bu nümunədə «') else '')
    if note:
        e['noteAz']=note;e['usageSource']='soz-editorial-2026-10-completion';count+=1
missing=[(e['id'],e['az'],e['en']) for e in entries.values() if not e.get('noteAz')]
assert not missing,missing
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(f'Added {count} usage notes; all {len(entries)} dictionary words have guidance.')
