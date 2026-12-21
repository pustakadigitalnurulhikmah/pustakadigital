#!/usr/bin/env python3
"""Tulis tanya/peta/hal.json: kode kitab -> judul, tautan baca, dan halaman tiap id paragraf.
Dipakai halaman /p/peta-ilmu untuk tautan "lihat di halaman". Jalankan ulang setiap ada kitab baru di KITAB."""
import json, glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from periksa import KITAB, DATA, muat_paragraf_kitab
daftar = {k['slug']: k for k in json.load(open(os.path.join(DATA, 'daftar.json'), encoding='utf-8'))['kitab']}
hasil = {}
for kode, k in KITAB.items():
    slugs = k['slug'] if isinstance(k['slug'], list) else [k['slug']]
    hal = {}
    for pid, s, r in muat_paragraf_kitab(kode):
        hal[pid] = [s, r[3]]
    hasil[kode] = {'judul': k['judul'], 'baca': {s: daftar.get(s, {}).get('baca', '') for s in slugs}, 'hal': hal}
with open(os.path.join(os.path.dirname(DATA), 'peta', 'hal.json'), 'w', encoding='utf-8') as o:
    json.dump(hasil, o, ensure_ascii=False, separators=(',', ':'))
print({k: len(v['hal']) for k, v in hasil.items()})
