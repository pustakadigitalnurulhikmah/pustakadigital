#!/usr/bin/env python3
"""Tulis tanya/peta/hal.json: kode kitab -> judul, tautan baca, dan halaman tiap id paragraf.
Dipakai halaman /p/peta-ilmu untuk tautan "lihat di halaman". Jalankan ulang setiap ada kitab baru di KITAB."""
import json, glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from periksa import KITAB, DATA
daftar = {k['slug']: k for k in json.load(open(os.path.join(DATA, 'daftar.json')))['kitab']}
hasil = {}
for kode, k in KITAB.items():
    slugs = k['slug'] if isinstance(k['slug'], list) else [k['slug']]
    hal = {}
    for s in slugs:
        for f in sorted(glob.glob(os.path.join(DATA, s, 'p*.json'))):
            for r in json.load(open(f)):
                hal[str(r[0])] = [s, r[3]]
    d = daftar.get(slugs[0], {})
    hasil[kode] = {'judul': k['judul'], 'baca': {s: daftar.get(s, {}).get('baca', '') for s in slugs}, 'hal': hal}
with open(os.path.join(os.path.dirname(DATA), 'peta', 'hal.json'), 'w') as o:
    json.dump(hasil, o, ensure_ascii=False, separators=(',', ':'))
print({k: len(v['hal']) for k, v in hasil.items()})
