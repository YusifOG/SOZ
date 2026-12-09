"""Apply the checked, original learning material without changing existing IDs."""
import csv, json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
p = root / 'dist/data.json'
data = json.loads(p.read_text())
rows = list(csv.DictReader((root / 'content/vocabulary-batch-01.tsv').open(), delimiter='\t'))
assert len(rows) == 100
for i, row in enumerate(rows, 952):
    entry = {k: row[k] for k in ('az','en','category','exampleAz','exampleEn','noteAz')}
    entry.update(id=f'w{i}', level='Everyday', pos='verb' if row['category']=='actions' else 'noun', source='azleks', sourceUrl='https://azleks.az/'+row['sourcePath'], vocabularyBatch='everyday-01', sourceCheckedOn='2026-10-18')
    existing = next((e for e in data['entries'] if e['id']==entry['id']), None)
    if existing:
        assert existing['vocabularyBatch']=='everyday-01'
        data['entries'][data['entries'].index(existing)] = entry
    else:
        assert not any(e['az']==entry['az'] for e in data['entries']), entry['az']
        data['entries'].append(entry)
ref = next(r for r in data['references'] if r['id']=='azleks')
ref['noteAz']='İlk genişləndirmədəki 100 yeni sözün seçilmiş mənaları fərdi lüğət maddələri ilə tutuşdurulub. Həmin sözlərin məlumat pəncərəsində birbaşa mənbə keçidi var. Nümunələr və istifadə qeydləri Söz üçün ayrıca hazırlanıb. Bu, bütün toplunun peşəkar redaktor tərəfindən yoxlanıldığı demək deyil.'
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
