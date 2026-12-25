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
    'mt': {
        'slug': 'matan-taqrib',
        'peran': 'matan',
        'syarah_dari': None,
        'derajat': 1.0,
        'judul': 'Matan Taqrib',
        'ar': 'متن الغاية والتقريب',
        'penulis': 'Abu Syuja\'',
        'sampul': '/assets/sampul-matan-taqrib-v4.webp',
        'url': '/2026/11/matan-taqrib',
    },
    'fq': {
        'slug': 'fathul-qarib',
        'peran': 'syarah',
        'syarah_dari': 'mt',
        'derajat': 1.0,
        'judul': 'Fathul Qarib',
        'ar': 'فتح القريب المجيب',
        'penulis': 'Ibnu Qasim al-Ghazzi',
        'sampul': '/assets/sampul-fathul-qarib-v2.webp',
        'url': '/2026/12/fathul-qarib',
    },
    'mn': {
        'slug': [
            'minhajut-thalibin-jilid-1',
            'minhajut-thalibin-jilid-2',
            'minhajut-thalibin-jilid-3',
            'minhajut-thalibin-jilid-4',
        ],
        'peran': 'matan',
        'syarah_dari': None,
        'derajat': 1.5,
        'judul': 'Minhaj ath-Thalibin',
        'ar': 'منهاج الطالبين',
        'penulis': 'Imam an-Nawawi',
        'sampul': '/assets/sampul-minhajut-thalibin-jilid-1.webp',
        'url': '/2026/11/minhajut-thalibin-jilid-1',
    },
    'fm': {
        'slug': [
            'fathul-muin-jilid-1',
            'fathul-muin-jilid-2',
        ],
        'peran': 'syarah',
        'syarah_dari': None,
        'derajat': 1.2,
        'judul': 'Fathul Mu\'in',
        'ar': 'فتح المعين',
        'penulis': 'Zainuddin al-Malibari',
        'sampul': '/assets/sampul-fathul-muin-jilid-1.webp',
        'url': '/2026/11/fathul-muin-jilid-1',
    },
    'ka': {
        'slug': 'kifayatul-awam',
        'peran': 'matan',
        'syarah_dari': None,
        'derajat': 1.0,
        'judul': 'Kifayatul Awam',
        'ar': 'كفاية العوام فيما يجب عليهم من علم الكلام',
        'penulis': 'Muhammad al-Fudhali',
        'sampul': '/assets/sampul-kifayatul-awam.webp',
        'url': '/2026/11/kifayatul-awam',
        'akar': 'akidah',
    },
    'bh': {
        'slug': 'bidayatul-hidayah',
        'peran': 'mandiri',
        'syarah_dari': None,
        'derajat': 1.0,
        'judul': 'Bidayatul Hidayah',
        'ar': 'بداية الهداية',
        'penulis': 'Imam al-Ghazali',
        'sampul': '/assets/sampul-bidayatul-hidayah.webp',
        'url': '/2026/11/bidayatul-hidayah',
        'akar': 'tasawuf',
    },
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
def muat_paragraf_kitab(kode):
    k = KITAB[kode]
    slugs = k['slug'] if isinstance(k['slug'], list) else [k['slug']]
    per_jilid, hitung = [], {}
    for idx, s in enumerate(slugs, 1):
        rows = []
        for f in sorted(glob.glob(os.path.join(DATA, s, 'p*.json'))):
            rows.extend(json.load(open(f, encoding='utf-8')))
        per_jilid.append((idx, s, rows))
        for r in rows:
            pid = str(r[0])
            hitung[pid] = hitung.get(pid, 0) + 1
    bentrok = len(slugs) > 1 and any(n > 1 for n in hitung.values())
    hasil = []
    for idx, s, rows in per_jilid:
        for r in rows:
            pid = f'{idx}:{r[0]}' if bentrok else str(r[0])
            hasil.append((pid, s, r))
    return hasil


def paragraf(kode):
    if kode in _P: return _P[kode]
    d = {}
    for pid, s, r in muat_paragraf_kitab(kode):
        d[pid] = {'tr': r[5], 'trn': lat(r[5]), 'ar': r[4], 'hal': r[3], 'bab': r[1], 'sub': r[2], 'slug': s}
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
    fk = os.path.join(PETA, 'kunci-terkunci.txt')
    terkunci = set()
    if os.path.exists(fk):
        terkunci = {line.strip() for line in open(fk, encoding='utf-8') if line.strip()}
    induk_sah = semua_id if keras else (semua_id | terkunci)
    nb = nr = 0
    for i, s in ids.items():
        induk = i.rsplit('.', 1)[0] if '.' in i else None
        if induk and induk not in induk_sah: galat.append(f'{i}: induk "{induk}" tidak ada')
        if i.split('.')[0] not in {x.split('.')[0] for x in kids}: galat.append(f'{i}: inti tidak dikenal')
        elif '.' in i and '.'.join(i.split('.')[:2]) not in kids: galat.append(f'{i}: cabang pokok "{i.split(".")[1]}" tidak ada di kerangka.json')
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
    if keras and terkunci:
        for x in sorted(terkunci):
            if x not in semua_id: galat.append(f'id terkunci hilang: {x}')
    # periksa ganti.json bila ada
    fg = os.path.join(PETA, 'ganti.json')
    if keras and os.path.exists(fg):
        try:
            dg = json.load(open(fg, encoding='utf-8'))
            daftar_g = dg if isinstance(dg, list) else dg.get('ganti', [])
            for idx_g, g in enumerate(daftar_g, 1):
                tg = f'ganti.json[{idx_g}]'
                for wajib in ('tanggal', 'simpul', 'dari', 'ke', 'alasan'):
                    if not str(g.get(wajib, '')).strip():
                        galat.append(f'{tg}: kolom "{wajib}" kosong')
                if g.get('simpul') and g.get('simpul') not in semua_id:
                    galat.append(f'{tg}: simpul "{g.get("simpul")}" tidak ada')
                rs_g = g.get('rujuk') or []
                if not rs_g:
                    galat.append(f'{tg}: tanpa rujuk ibarat tarjih')
                for r in rs_g:
                    k = r.get('k')
                    if k not in KITAB: galat.append(f'{tg}: kitab "{k}" tidak terdaftar'); continue
                    P = paragraf(k); p = r.get('p')
                    if p not in P: galat.append(f'{tg}: paragraf {k} {p} tidak ada'); continue
                    bk = lat(r.get('b', ''))
                    if len(bk.split()) < 3 or bk not in P[p]['trn']:
                        galat.append(f'{tg}: bukti tidak ditemukan persis di {k} {p}')
        except Exception as e:
            galat.append(f'ganti.json: JSON rusak: {e}')
    return galat, peringatan, len(ids), nb, nr


def main():
    a = sys.argv[1:]
    berkas = sorted(glob.glob(os.path.join(PETA, '*.json')))
    berkas = [f for f in berkas if os.path.basename(f) not in ('kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json')]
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
