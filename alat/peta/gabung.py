#!/usr/bin/env python3
"""Gabungkan bagian-bagian peta menjadi tanya/peta/<inti>.json.
  python3 alat/peta/gabung.py <inti> bagian1.json bagian2.json ...
Simpul dengan id sama digabung (butir dan tali disambung, padanan disatukan)."""
import json, os, sys
AKAR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
inti, berkas = sys.argv[1], sys.argv[2:]
urut, peta = [], {}
for f in berkas:
    for s in json.load(open(f, encoding='utf-8')).get('simpul', []):
        i = s['id']
        if i not in peta: peta[i] = s; urut.append(i); continue
        a = peta[i]
        a['butir'] = a.get('butir', []) + s.get('butir', [])
        tali_gab = a.get('tali', []) + s.get('tali', [])
        if tali_gab:
            unik_t, dilihat_t = [], set()
            for t in tali_gab:
                kt = (t.get('j'), t.get('ke'))
                if kt not in dilihat_t:
                    dilihat_t.add(kt); unik_t.append(t)
            a['tali'] = unik_t
        pad_gab = list(dict.fromkeys(a.get('padanan', []) + s.get('padanan', [])))
        if pad_gab:
            a['padanan'] = pad_gab
        for k in ('judul', 'ar'):
            if not a.get(k) and s.get(k): a[k] = s[k]
keluar = os.path.join(AKAR, 'tanya', 'peta', inti + '.json')
with open(keluar, 'w', encoding='utf-8') as o:
    o.write('{"inti": "%s", "simpul": [\n' % inti)
    o.write(',\n'.join(json.dumps(peta[i], ensure_ascii=False) for i in urut))
    o.write('\n]}\n')
print(keluar, len(urut), 'simpul')
