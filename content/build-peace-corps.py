import csv,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=root/'dist/data.json';d=json.loads(p.read_text())
url='https://files.peacecorps.gov/multimedia/audio/languagelessons/azerbaijan/AZ_Azerbaijan_Language_Lessons.pdf'
rows=list(csv.DictReader((root/'content/peace-corps-lessons.tsv').open(),delimiter='\t'))
for r in rows:
    entry={k:r[k] for k in ('id','az','en','category','register','noteAz')}
    entry.update(source='peacecorps',sourceUrl=url+'#page='+r['page'],learningCollection='peacecorps-adapted')
    assert not any(e['id']==entry['id'] or e['az']==entry['az'] for e in d['phrases'])
    d['phrases'].append(entry)
for i,(az,en,exaz,exen,note) in enumerate([
('dadsız','tasteless','Bu şorba dadsızdır.','This soup is tasteless.','Yeməyin dadının olmaması; insanın davranışı haqqında məcazi mənada bu nümunə işlədilmir.'),
('duzsuz','unsalted','Mən duzsuz kərə yağı alıram.','I buy unsalted butter.','Duz əlavə olunmamış ərzaq. Duzun az olması üçün «low-salt» da işlənə bilər.'),
('tünd çay','strong tea','Mən tünd çay xoşlayıram.','I like strong tea.','Çayın dəminin tündlüyü üçün «strong» işlənir; «dark» əsasən rəngi bildirir.'),
('açıq çay','weak tea','Mən açıq çay istərdim.','I would like some weak tea.','Burada zəif dəmlənmiş çay nəzərdə tutulur; «open tea» düzgün qarşılıq deyil.')],1052):
    assert not any(e['az']==az for e in d['entries'])
    d['entries'].append(dict(id=f'w{i}',az=az,en=en,category='food',level='Everyday',pos='adjective' if i<1054 else 'noun',exampleAz=exaz,exampleEn=exen,noteAz=note,source='peacecorps',sourceUrl=url+'#page=14',learningCollection='peacecorps-adapted'))
ref=next(r for r in d['references'] if r['id']=='peacecorps')
ref['noteAz']='Söhbət dərsləri bölməsindəki mövzular üçün istifadə olunub. Material Azərbaycan dilində danışanların ingilis dilini öyrənməsi üçün uyğunlaşdırılıb; mənbədəki bəzi yazılış və tərcümə xətaları düzəldilib. Bu, Peace Corps-un rəsmi tətbiqi deyil. Topludakı bütün maddələr bu vəsaitlə yoxlanılmayıb.'
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
