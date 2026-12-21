#!/usr/bin/env python3
"""Tulis tanya/peta/hal.json dan tanya/peta/ringkas.json:
- hal.json: kode kitab -> judul, tautan baca, dan halaman tiap id paragraf.
- ringkas.json: statistik tiap inti + indeks pencarian ringan (id, judul, ar, padanan)
  agar /p/peta-ilmu cepat dibuka tanpa mengunduh seluruh berkas inti (±5 MB) di awal.
Jalankan ulang setiap ada perubahan pohon atau kitab baru di KITAB."""
import json, glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from periksa import KITAB, DATA, PETA, muat_paragraf_kitab

daftar = {k['slug']: k for k in json.load(open(os.path.join(DATA, 'daftar.json'), encoding='utf-8'))['kitab']}
hasil = {}
for kode, k in KITAB.items():
    slugs = k['slug'] if isinstance(k['slug'], list) else [k['slug']]
    hal = {}
    for pid, s, r in muat_paragraf_kitab(kode):
        hal[pid] = [s, r[3]]
    hasil[kode] = {'judul': k['judul'], 'baca': {s: daftar.get(s, {}).get('baca', '') for s in slugs}, 'hal': hal}

with open(os.path.join(PETA, 'hal.json'), 'w', encoding='utf-8') as o:
    json.dump(hasil, o, ensure_ascii=False, separators=(',', ':'))

stat_inti = {}
total_simpul = 0
total_butir = 0
indeks = []
for f in sorted(glob.glob(os.path.join(PETA, '*.json'))):
    bn = os.path.basename(f)
    if bn in ('kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json'):
        continue
    d = json.load(open(f, encoding='utf-8'))
    inti = d.get('inti') or bn[:-5]
    simpul = d.get('simpul', [])
    nb = sum(len([b for b in s.get('butir', []) if not b.get('ragu')]) for s in simpul)
    stat_inti[inti] = [len(simpul), nb]
    total_simpul += len(simpul)
    total_butir += nb
    for s in simpul:
        if s.get('alih'):
            continue
        indeks.append([
            s['id'],
            s.get('judul', ''),
            ' '.join(s.get('padanan') or []),
        ])

ringkas = {
    'kitab': [k['judul'] for k in KITAB.values()],
    'simpul': total_simpul,
    'butir': total_butir,
    'inti': stat_inti,
    'cari': indeks,
}
with open(os.path.join(PETA, 'ringkas.json'), 'w', encoding='utf-8') as o:
    json.dump(ringkas, o, ensure_ascii=False, separators=(',', ':'))

print('hal.json:', {k: len(v['hal']) for k, v in hasil.items()})
print(f'ringkas.json: {total_simpul} simpul, {total_butir} butir, {len(indeks)} entri cari')
