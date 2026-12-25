#!/usr/bin/env python3
"""Tulis tanya/peta/hal.json dan tanya/peta/ringkas.json:
- hal.json: kode kitab -> judul, tautan baca, dan halaman tiap id paragraf.
- ringkas.json: metadata Koleksi Pohon (Pohon Utama + Pohon per Kitab),
  statistik tiap inti, susunan bab asli tiap kitab, serta indeks pencarian ringan.
Jalankan ulang setiap ada perubahan pohon atau kitab baru di KITAB."""
import json, glob, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from periksa import KITAB, DATA, PETA, muat_paragraf_kitab

BAB = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bab.json'), encoding='utf-8'))
daftar = {k['slug']: k for k in json.load(open(os.path.join(DATA, 'daftar.json'), encoding='utf-8'))['kitab']}
hasil = {}
pid_meta = {}  # kode -> pid -> (urut_par, jilid_no, bab_nama, hal)

for kode, k in KITAB.items():
    slugs = k['slug'] if isinstance(k['slug'], list) else [k['slug']]
    hal = {}
    pm = {}
    bab_terakhir = 'Mukadimah'
    peta_bab = BAB.get(kode, [])
    for urut_p, (pid, s, r) in enumerate(muat_paragraf_kitab(kode)):
        for awal, nama in peta_bab:
            if str(r[0]) >= awal and not (r[1] or '').strip():
                bab_terakhir = nama
        hal[pid] = [s, r[3]]
        m_jil = re.search(r'jilid-(\d+)$', s)
        jil = int(m_jil.group(1)) if m_jil else 0
        bn = (r[1] or '').strip() or bab_terakhir
        bab_terakhir = bn
        pm[pid] = (urut_p, jil, bn, r[3] or 0)
    hasil[kode] = {'judul': k['judul'], 'baca': {s: daftar.get(s, {}).get('baca', '') for s in slugs}, 'hal': hal}
    pid_meta[kode] = pm

with open(os.path.join(PETA, 'hal.json'), 'w', encoding='utf-8') as o:
    json.dump(hasil, o, ensure_ascii=False, separators=(',', ':'))

fg = os.path.join(PETA, 'ganti.json')
jml_tarjih = 0
if os.path.exists(fg):
    dg = json.load(open(fg, encoding='utf-8'))
    jml_tarjih = len(dg if isinstance(dg, list) else dg.get('ganti', []))

stat_inti = {}
total_simpul = 0
total_butir = 0
indeks = []

# Akar pohon: fikih, akidah, dan tasawuf dihitung terpisah, agar angka Pohon Utama Fikih tidak ikut bertambah
_K = json.load(open(os.path.join(PETA, 'kerangka.json'), encoding='utf-8'))
_AKAR = _K.get('akar') or {'fikih': list(_K.get('rubu', {}))}
INTI_AKAR = {n: a for a, rs in _AKAR.items() for r in rs for n in _K['rubu'].get(r, [])}
def akar_simpul(sid):
    if sid.startswith('ulama.al-fudhali'):
        return 'akidah'
    if sid.startswith('ulama.al-ghazali'):
        return 'tasawuf'
    return INTI_AKAR.get(sid.split('.')[0], 'fikih')
stat_akar = {a: {'simpul': 0, 'butir': 0, 'inti': {}} for a in _AKAR}

# Statistik & pemetaan bab asli per kitab
per_kitab = {
    kode: {
        'simpul': 0,
        'butir': 0,
        'inti': {},
        'bab_map': {},   # (jil, bab_nama) -> {'urut': min_urut, 'hal': min_hal, 'simpul': [(min_urut_s, sid)]}
    }
    for kode in KITAB
}

for f in sorted(glob.glob(os.path.join(PETA, '*.json'))):
    bn = os.path.basename(f)
    if bn in ('kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json'):
        continue
    d = json.load(open(f, encoding='utf-8'))
    inti = d.get('inti') or bn[:-5]
    simpul = d.get('simpul', [])
    nb_inti = 0
    ns_inti = 0
    for s in simpul:
        if s.get('alih'):
            continue
        ns_inti += 1
        butirs = [b for b in s.get('butir', []) if not b.get('ragu')]
        nb_inti += len(butirs)
        sa = stat_akar.setdefault(akar_simpul(s['id']), {'simpul': 0, 'butir': 0, 'inti': {}})
        sa['simpul'] += 1
        sa['butir'] += len(butirs)
        sai = sa['inti'].setdefault(inti, [0, 0])
        sai[0] += 1
        sai[1] += len(butirs)

        # Hitung keterlibatan tiap kitab pada simpul ini
        kitab_butir_cnt = {}
        kitab_first_par = {}  # kode -> (urut_p, jil, bab_nama, hal)
        for b in butirs:
            ks_b = set()
            for r in b.get('r') or []:
                kd = r.get('k')
                pid = r.get('p')
                if kd in per_kitab:
                    ks_b.add(kd)
                    info_p = pid_meta[kd].get(pid)
                    if info_p and (kd not in kitab_first_par or info_p[0] < kitab_first_par[kd][0]):
                        kitab_first_par[kd] = info_p
            for kd in ks_b:
                kitab_butir_cnt[kd] = kitab_butir_cnt.get(kd, 0) + 1

        for kd, cnt_b in kitab_butir_cnt.items():
            pk = per_kitab[kd]
            pk['simpul'] += 1
            pk['butir'] += cnt_b
            si = pk['inti'].setdefault(inti, [0, 0])
            si[0] += 1
            si[1] += cnt_b
            if kd in kitab_first_par:
                urut_p, jil, bab_n, hal_p = kitab_first_par[kd]
                bkey = (jil, bab_n)
                bm = pk['bab_map'].get(bkey)
                if not bm:
                    bm = {'urut': urut_p, 'jil': jil, 'bab': bab_n, 'hal': hal_p, 'simpul': []}
                    pk['bab_map'][bkey] = bm
                else:
                    if urut_p < bm['urut']:
                        bm['urut'] = urut_p
                        bm['hal'] = hal_p
                bm['simpul'].append((urut_p, s['id']))

        kode_str = ','.join([kd for kd in KITAB if kd in kitab_butir_cnt])
        indeks.append([
            s['id'],
            s.get('judul', ''),
            ' '.join(s.get('padanan') or []),
            kode_str,
            s.get('ar', ''),
        ])

    stat_inti[inti] = [ns_inti, nb_inti]
    total_simpul += ns_inti
    total_butir += nb_inti

koleksi_kitab = []
for kode, k in KITAB.items():
    pk = per_kitab[kode]
    daftar_bab = []
    for bm in sorted(pk['bab_map'].values(), key=lambda x: x['urut']):
        sids = [sid for _, sid in sorted(bm['simpul'], key=lambda x: x[0])]
        daftar_bab.append([bm['jil'], bm['bab'], bm['hal'], sids])
    koleksi_kitab.append({
        'kode': kode,
        'judul': k['judul'],
        'ar': k.get('ar', ''),
        'penulis': k.get('penulis', ''),
        'peran': k.get('peran', ''),
        'derajat': k.get('derajat', 1.0),
        'sampul': k.get('sampul', ''),
        'url': k.get('url', ''),
        'akar': k.get('akar', 'fikih'),
        'simpul': pk['simpul'],
        'butir': pk['butir'],
        'inti': pk['inti'],
        'bab': daftar_bab,
    })

# Angka puncak = Pohon Utama Fikih (akar fikih saja); akar lain ada di 'akar'
_f = stat_akar.get('fikih', {'simpul': total_simpul, 'butir': total_butir, 'inti': stat_inti})
ringkas = {
    'kitab': [k['judul'] for k in KITAB.values()],
    'simpul': _f['simpul'],
    'butir': _f['butir'],
    'tarjih': jml_tarjih,
    'inti': _f['inti'],
    'akar': stat_akar,
    'koleksi': koleksi_kitab,
    'cari': indeks,
}
with open(os.path.join(PETA, 'ringkas.json'), 'w', encoding='utf-8') as o:
    json.dump(ringkas, o, ensure_ascii=False, separators=(',', ':'))

print('hal.json:', {k: len(v['hal']) for k, v in hasil.items()})
print(f'ringkas.json: {total_simpul} simpul, {total_butir} butir, {jml_tarjih} tarjih; per akar:', {a: (v['simpul'], v['butir']) for a, v in stat_akar.items()})
for kk in koleksi_kitab:
    print(f"  - {kk['kode']} ({kk['judul']}): {kk['simpul']} simpul, {kk['butir']} butir, {len(kk['bab'])} bab asli")
