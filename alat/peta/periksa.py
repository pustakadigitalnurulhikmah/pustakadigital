#!/usr/bin/env python3
"""Pemeriksa peta pemahaman Tanya Kitab.

  python3 alat/peta/periksa.py                 periksa semua tanya/peta/*.json
  python3 alat/peta/periksa.py tanya/peta/x.json   periksa satu berkas (tali ke berkas lain = peringatan)
  python3 alat/peta/periksa.py --kunci thaharah    cetak id simpul yang sudah ada di inti itu
  python3 alat/peta/periksa.py --kunci-simpan      kunci semua id yang ada sekarang (kunci-terkunci.txt)

Aturan: lihat tanya/peta/SKEMA.md. Keluar dengan kode 1 bila ada galat.
"""
import json, glob, os, re, sys, unicodedata

AKAR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PETA = os.path.join(AKAR, 'tanya', 'peta')
DATA = os.path.join(AKAR, 'tanya', 'data')

# kode -> slug di tanya/data, peran, syarah_dari, derajat (lihat SKEMA.md §3)
KITAB = {
    'mt': {'slug': 'matan-taqrib', 'peran': 'matan', 'syarah_dari': None, 'derajat': 1.0, 'judul': 'Matan Taqrib'},
    'fq': {'slug': 'fathul-qarib', 'peran': 'syarah', 'syarah_dari': 'mt', 'derajat': 1.0, 'judul': 'Fathul Qarib'},
}
JENIS_BUTIR = set('takrif hukum rukun syarat wajib sunah makruh haram batal kecuali tafsil kadar cara khilaf dalil contoh hikmah catatan sejarah'.split())
JENIS_TALI = set('syarat kecuali khilaf dalil contoh lihat sebab akibat sama'.split())
QAUL = {'mutamad': 1.0, 'ashah': 1.0, 'azhar': 1.0, 'shahih': 1.0, 'qil': 0.4, 'qadim': 0.4, 'dhaif': 0.2, 'mazhab-lain': 0.3}
RE_ID = re.compile(r'^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)*$')


def lat(t):
    t = unicodedata.normalize('NFKD', str(t or '').lower())
    t = ''.join(c for c in t if not unicodedata.combining(c))
    t = re.sub(r"[‘’'`ʿʾ]", '', t).replace('**', '')
    return ' ' + re.sub(r'[^a-z0-9]+', ' ', t).strip() + ' '


_P = {}
def paragraf(kode):
    if kode in _P: return _P[kode]
    k = KITAB[kode]; d = {}
    for f in sorted(glob.glob(os.path.join(DATA, k['slug'], 'p*.json'))):
        for r in json.load(open(f, encoding='utf-8')):
            d[r[0]] = {'tr': r[5], 'trn': lat(r[5]), 'hal': r[3], 'bab': r[1], 'sub': r[2]}
    _P[kode] = d
    return d


def muat(berkas):
    semua = []
    for f in berkas:
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            print(f'GALAT {os.path.basename(f)}: JSON rusak: {e}'); sys.exit(1)
        for s in d.get('simpul', []):
            s['_f'] = os.path.basename(f)
            semua.append(s)
    return semua


def kerangka():
    k = json.load(open(os.path.join(PETA, 'kerangka.json'), encoding='utf-8'))['inti']
    ids = set()
    for inti, (_, cab) in k.items():
        ids.add(inti)
        for c in cab: ids.add(inti + '.' + c)
    return k, ids


def periksa(simpul, keras=True):
    galat, peringatan = [], []
    _, kids = kerangka()
    ids = {}
    for s in simpul:
        i = s.get('id', '')
        if not RE_ID.match(i): galat.append(f'{s["_f"]}: id tidak sah "{i}"'); continue
        if i in ids: galat.append(f'{s["_f"]}: id ganda "{i}" (juga di {ids[i]["_f"]})')
        ids[i] = s
    semua_id = set(ids) | kids
    nb = nr = 0
    for i, s in ids.items():
        induk = i.rsplit('.', 1)[0] if '.' in i else None
        if induk and induk not in semua_id: galat.append(f'{i}: induk "{induk}" tidak ada')
        if i.split('.')[0] not in {x.split('.')[0] for x in kids}: galat.append(f'{i}: inti tidak dikenal')
        if not s.get('judul'): galat.append(f'{i}: judul kosong')
        if s.get('alih'): continue
        if not s.get('butir') and i not in kids and not any(x.startswith(i + '.') for x in ids):
            peringatan.append(f'{i}: tanpa butir dan tanpa anak')
        for n, b in enumerate(s.get('butir', []), 1):
            nb += 1
            tag = f'{i} butir {n}'
            if b.get('j') not in JENIS_BUTIR: galat.append(f'{tag}: jenis "{b.get("j")}" tidak dikenal')
            if not str(b.get('t', '')).strip(): galat.append(f'{tag}: teks kosong')
            if b.get('q', 'mutamad') not in QAUL: galat.append(f'{tag}: qaul "{b.get("q")}" tidak dikenal')
            rs = b.get('r') or []
            if not rs: galat.append(f'{tag}: tanpa rujukan'); continue
            for r in rs:
                nr += 1
                k = r.get('k')
                if k not in KITAB: galat.append(f'{tag}: kitab "{k}" tidak terdaftar'); continue
                P = paragraf(k)
                p = r.get('p')
                if p not in P: galat.append(f'{tag}: paragraf {k} {p} tidak ada'); continue
                bk = lat(r.get('b', ''))
                kata = bk.split()
                if len(kata) < 3: galat.append(f'{tag}: bukti {k} {p} terlalu pendek'); continue
                if len(kata) > 60: peringatan.append(f'{tag}: bukti {k} {p} panjang ({len(kata)} kata)')
                if bk not in P[p]['trn']:
                    galat.append(f'{tag}: bukti tidak ditemukan persis di {k} {p}: "{r.get("b", "")[:80]}"')
        for t in s.get('tali', []):
            if t.get('j') not in JENIS_TALI: galat.append(f'{i}: jenis tali "{t.get("j")}" tidak dikenal')
            if t.get('ke') not in semua_id:
                (galat if keras else peringatan).append(f'{i}: tali {t.get("j")} ke "{t.get("ke")}" tidak ada')
    # id terkunci tidak boleh hilang
    fk = os.path.join(PETA, 'kunci-terkunci.txt')
    if os.path.exists(fk):
        for line in open(fk, encoding='utf-8'):
            x = line.strip()
            if x and x not in semua_id: galat.append(f'id terkunci hilang: {x}')
    return galat, peringatan, len(ids), nb, nr


def main():
    a = sys.argv[1:]
    berkas = sorted(glob.glob(os.path.join(PETA, '*.json')))
    berkas = [f for f in berkas if os.path.basename(f) not in ('kerangka.json', 'ganti.json', 'hal.json')]
    if a and a[0] == '--kunci':
        inti = a[1]
        for s in muat(berkas):
            if s['id'].split('.')[0] == inti: print(s['id'], '—', s.get('judul', ''))
        return
    if a and a[0] == '--kunci-simpan':
        ids = sorted(s['id'] for s in muat(berkas))
        open(os.path.join(PETA, 'kunci-terkunci.txt'), 'w', encoding='utf-8').write('\n'.join(ids) + '\n')
        print(len(ids), 'id dikunci'); return
    a = [x for x in a if not x.startswith('--')]
    if a:  # berkas tertentu: tali ke simpul di berkas lain hanya peringatan
        galat, per, n, nb, nr = periksa(muat(a), keras=False)
        galat = [g for g in galat if not g.startswith('id terkunci hilang')]
    else:
        galat, per, n, nb, nr = periksa(muat(berkas))
    for p in per: print('PERINGATAN', p)
    for g in galat: print('GALAT', g)
    print(f'{n} simpul, {nb} butir, {nr} rujukan, {len(galat)} galat, {len(per)} peringatan')
    sys.exit(1 if galat else 0)


if __name__ == '__main__':
    main()
