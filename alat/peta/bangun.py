#!/usr/bin/env python3
"""Bangun SQL D1 dari Pohon Pengetahuan Tanya Kitab (tanya/peta/*.json).

Pemakaian:
  python alat/peta/bangun.py                       -> tulis _kerja/peta.sql + ringkasan
  python alat/peta/bangun.py --sql /jalur/peta.sql -> tulis SQL ke berkas tertentu
  python alat/peta/bangun.py --uji-sqlite          -> uji muat & query di SQLite in-memory
  python alat/peta/bangun.py --muat-d1             -> muat ke Cloudflare D1 lewat REST API
                                                      (butuh CLOUDFLARE_API_TOKEN di env)

Tabel sesuai tanya/peta/SKEMA.md §3–4:
  peta_kitab, peta_simpul, peta_butir, peta_rujuk, peta_tali, peta_ganti
"""
import argparse, glob, json, os, sqlite3, sys, urllib.request

AKAR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(__file__))
from periksa import KITAB, QAUL, DATA, PETA

CF_ACCOUNT_ID = 'ef9c456ad479d3936e48136390d51140'
CF_D1_ID = '32c3ac27-b069-431f-b706-67d5e4aa9744'
QAUL_LEMAH = {'qil', 'qadim', 'dhaif', 'mazhab-lain'}


def sql_val(v):
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return '1' if v else '0'
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        return f'{v:.4f}'.rstrip('0').rstrip('.') if v != int(v) else str(int(v))
    s = str(v).replace("'", "''")
    return f"'{s}'"


def insert_batches(table, cols, rows, chunk=80):
    stmts = []
    col_str = ', '.join(cols)
    for i in range(0, len(rows), chunk):
        part = rows[i:i + chunk]
        vals = ',\n'.join('(' + ', '.join(sql_val(x) for x in r) + ')' for r in part)
        stmts.append(f'INSERT INTO {table} ({col_str}) VALUES\n{vals};')
    return stmts


def indeks_paragraf_unit():
    """Kembalikan kode -> pid_peta -> (slug, pid_asli, unit_index)."""
    out = {}
    for kode, k in KITAB.items():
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
        m = {}
        for idx, s, rows in per_jilid:
            for u, r in enumerate(rows):
                raw_pid = str(r[0])
                pid_peta = f'{idx}:{raw_pid}' if bentrok else raw_pid
                m[pid_peta] = (s, raw_pid, u)
        out[kode] = m
    return out


def kumpulkan_data():
    par_map = indeks_paragraf_unit()
    ker = json.load(open(os.path.join(PETA, 'kerangka.json'), encoding='utf-8'))['inti']

    fg = os.path.join(PETA, 'ganti.json')
    ganti_list = []
    ganti_by_simpul = {}
    if os.path.exists(fg):
        dg = json.load(open(fg, encoding='utf-8'))
        ganti_list = dg if isinstance(dg, list) else dg.get('ganti', [])
        for g in ganti_list:
            sid = g.get('simpul', '')
            if sid:
                ganti_by_simpul.setdefault(sid, []).append(g)

    # Muat semua simpul eksplisit
    simpul_map = {}
    for f in sorted(glob.glob(os.path.join(PETA, '*.json'))):
        bn = os.path.basename(f)
        if bn in ('kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json'):
            continue
        d = json.load(open(f, encoding='utf-8'))
        for s in d.get('simpul', []):
            simpul_map[s['id']] = dict(s)

    # Pastikan inti (tingkat 0) & cabang pokok (tingkat 1) di kerangka ada sebagai baris induk
    for inti, (judul_inti, cabangs) in ker.items():
        if inti not in simpul_map:
            simpul_map[inti] = {'id': inti, 'judul': judul_inti, 'ar': '', 'padanan': [], 'butir': [], 'tali': []}
        for c in cabangs:
            cid = f'{inti}.{c}'
            if cid not in simpul_map:
                simpul_map[cid] = {
                    'id': cid,
                    'judul': c.replace('-', ' ').capitalize(),
                    'ar': '',
                    'padanan': [],
                    'butir': [],
                    'tali': [],
                }

    # Bangun butir, rujukan, tali
    butir_rows = []
    rujuk_rows = []
    tali_rows = []
    bobot_sendiri = {}
    semua_lemah = {}

    for sid, s in simpul_map.items():
        if s.get('alih'):
            bobot_sendiri[sid] = 0.0
            semua_lemah[sid] = False
            continue
        mentah = [b for b in s.get('butir', []) if not b.get('ragu')]
        # Pasangan (k, p) yang ditarjih di ganti.json mendapat prioritas urut paling atas
        tarjih_kp = set()
        for g in ganti_by_simpul.get(sid, []):
            for rg in g.get('rujuk') or []:
                tarjih_kp.add((rg.get('k'), rg.get('p')))

        dinilai = []
        for idx_asli, b in enumerate(mentah):
            q_asli = b.get('q') or 'mutamad'
            rs = b.get('r') or []
            kena_tarjih = 1 if any((r.get('k'), r.get('p')) in tarjih_kp for r in rs) else 0
            # Sesuai SKEMA.md §3: butir yang diangkat resmi di ganti.json naik menjadi pendapat utama (mutamad)
            q = 'mutamad' if (kena_tarjih and q_asli in ('qil', 'qadim')) else q_asli
            fq = QAUL.get(q, 1.0)
            der_maks = max((KITAB[r['k']]['derajat'] for r in rs if r.get('k') in KITAB), default=1.0)
            bb = round(der_maks * fq, 4)
            lemah = 1 if q in QAUL_LEMAH else 0
            dinilai.append((kena_tarjih, -lemah, bb, -idx_asli, idx_asli, b, q, bb))

        # Urutkan: butir tarjih dulu, lalu qaul kuat, lalu bobot tertinggi, lalu urutan asli
        dinilai.sort(reverse=True)

        tot_b = 0.0
        ada_kuat = False
        for urut_b, (_, _, _, _, idx_asli, b, q, bb) in enumerate(dinilai, 1):
            bid = f'{sid}#{urut_b}'
            tot_b += bb
            if q not in QAUL_LEMAH:
                ada_kuat = True
            butir_rows.append((bid, sid, urut_b, b['j'], b['t'], q, round(bb, 3)))
            for r in b.get('r') or []:
                kd = r['k']
                pid_peta = r['p']
                slug, raw_pid, unit = par_map[kd][pid_peta]
                rujuk_rows.append((bid, sid, kd, slug, raw_pid, unit, r['b']))

        bobot_sendiri[sid] = tot_b
        semua_lemah[sid] = (len(dinilai) > 0 and not ada_kuat and sid not in ganti_by_simpul)

        for t in s.get('tali') or []:
            if t.get('ke') in simpul_map:
                tali_rows.append((sid, t['j'], t['ke']))

    # Pohon anak -> induk untuk hitung bobot simpul = butir + 1/2 anak
    anak_map = {}
    for sid in simpul_map:
        ind = sid.rsplit('.', 1)[0] if '.' in sid else None
        anak_map.setdefault(ind, []).append(sid)

    bobot_total = {}
    samping_map = {}
    by_depth = sorted(simpul_map.keys(), key=lambda x: x.count('.'), reverse=True)
    for sid in by_depth:
        ch = anak_map.get(sid, [])
        bt = bobot_sendiri[sid] + 0.5 * sum(bobot_total[c] for c in ch)
        bobot_total[sid] = round(bt, 3)
        if ch:
            samping_map[sid] = 1 if (semua_lemah[sid] and all(samping_map[c] == 1 for c in ch)) else 0
        else:
            samping_map[sid] = 1 if semua_lemah[sid] else 0

    # Hitung urutan antarsaudara (utama dulu menurut bobot menurun, lalu samping)
    urut_simpul = {}
    for ind, sids in anak_map.items():
        sids_urut = sorted(sids, key=lambda x: (samping_map[x], -bobot_total[x], x))
        for u, sid in enumerate(sids_urut, 1):
            urut_simpul[sid] = u

    simpul_rows = []
    for sid in sorted(simpul_map.keys()):
        s = simpul_map[sid]
        ind = sid.rsplit('.', 1)[0] if '.' in sid else None
        tingkat = sid.count('.')
        pad = ' | '.join(s.get('padanan') or [])
        simpul_rows.append((
            sid,
            ind,
            tingkat,
            s.get('judul', ''),
            s.get('ar') or None,
            pad or None,
            bobot_total[sid],
            samping_map[sid],
            s.get('alih') or None,
            urut_simpul.get(sid, 1),
        ))

    kitab_rows = []
    for kode, k in KITAB.items():
        slug_str = ','.join(k['slug']) if isinstance(k['slug'], list) else k['slug']
        kitab_rows.append((kode, slug_str, k['peran'], k['syarah_dari'], k['derajat']))

    ganti_rows = [
        (g['tanggal'], g['simpul'], g['dari'], g['ke'], g['alasan'])
        for g in ganti_list
    ]

    return {
        'kitab': kitab_rows,
        'simpul': simpul_rows,
        'butir': butir_rows,
        'rujuk': rujuk_rows,
        'tali': tali_rows,
        'ganti': ganti_rows,
    }


def bangun_pernyataan_sql(data):
    stmts = [
        'DROP TABLE IF EXISTS peta_rujuk;',
        'DROP TABLE IF EXISTS peta_butir;',
        'DROP TABLE IF EXISTS peta_tali;',
        'DROP TABLE IF EXISTS peta_ganti;',
        'DROP TABLE IF EXISTS peta_simpul;',
        'DROP TABLE IF EXISTS peta_kitab;',
        'CREATE TABLE peta_kitab (kode TEXT PRIMARY KEY, slug TEXT NOT NULL, peran TEXT, syarah_dari TEXT, derajat REAL NOT NULL);',
        'CREATE TABLE peta_simpul (id TEXT PRIMARY KEY, induk TEXT, tingkat INTEGER NOT NULL, judul TEXT NOT NULL, ar TEXT, padanan TEXT, bobot REAL NOT NULL, samping INTEGER NOT NULL DEFAULT 0, alih TEXT, urut INTEGER NOT NULL DEFAULT 1);',
        'CREATE TABLE peta_butir (id TEXT PRIMARY KEY, simpul TEXT NOT NULL, urut INTEGER NOT NULL, jenis TEXT NOT NULL, teks TEXT NOT NULL, qaul TEXT NOT NULL, bobot REAL NOT NULL);',
        'CREATE TABLE peta_rujuk (butir TEXT NOT NULL, simpul TEXT NOT NULL, kode TEXT NOT NULL, slug TEXT NOT NULL, pid TEXT NOT NULL, unit INTEGER NOT NULL, bukti TEXT NOT NULL);',
        'CREATE TABLE peta_tali (dari TEXT NOT NULL, jenis TEXT NOT NULL, ke TEXT NOT NULL);',
        'CREATE TABLE peta_ganti (tanggal TEXT NOT NULL, simpul TEXT NOT NULL, dari TEXT NOT NULL, ke TEXT NOT NULL, alasan TEXT NOT NULL);',
    ]
    stmts.extend(insert_batches('peta_kitab', ['kode', 'slug', 'peran', 'syarah_dari', 'derajat'], data['kitab'], 50))
    stmts.extend(insert_batches('peta_simpul', ['id', 'induk', 'tingkat', 'judul', 'ar', 'padanan', 'bobot', 'samping', 'alih', 'urut'], data['simpul'], 80))
    stmts.extend(insert_batches('peta_butir', ['id', 'simpul', 'urut', 'jenis', 'teks', 'qaul', 'bobot'], data['butir'], 80))
    stmts.extend(insert_batches('peta_rujuk', ['butir', 'simpul', 'kode', 'slug', 'pid', 'unit', 'bukti'], data['rujuk'], 80))
    stmts.extend(insert_batches('peta_tali', ['dari', 'jenis', 'ke'], data['tali'], 120))
    if data['ganti']:
        stmts.extend(insert_batches('peta_ganti', ['tanggal', 'simpul', 'dari', 'ke', 'alasan'], data['ganti'], 50))
    stmts.extend([
        'CREATE INDEX idx_peta_simpul_induk ON peta_simpul(induk, samping, urut);',
        'CREATE INDEX idx_peta_butir_simpul ON peta_butir(simpul, urut);',
        'CREATE INDEX idx_peta_rujuk_par ON peta_rujuk(slug, pid);',
        'CREATE INDEX idx_peta_rujuk_simpul ON peta_rujuk(simpul);',
        'CREATE INDEX idx_peta_tali_dari ON peta_tali(dari);',
        'CREATE INDEX idx_peta_ganti_simpul ON peta_ganti(simpul);',
    ])
    return stmts


def uji_sqlite(stmts):
    con = sqlite3.connect(':memory:')
    cur = con.cursor()
    cur.executescript('\n'.join(stmts))
    ringkas = {}
    for tbl in ('peta_kitab', 'peta_simpul', 'peta_butir', 'peta_rujuk', 'peta_tali', 'peta_ganti'):
        ringkas[tbl] = cur.execute(f'SELECT COUNT(*) FROM {tbl}').fetchone()[0]
    # Uji query suara paragraf lintas 4 kitab (mt, fq, mn, fm)
    sampel_suara = cur.execute("""
        SELECT r.simpul, COUNT(*), ROUND(SUM(b.bobot), 2)
        FROM peta_rujuk r JOIN peta_butir b ON b.id = r.butir
        WHERE (r.slug = 'matan-taqrib' AND r.pid = '0031')
           OR (r.slug = 'fathul-muin-jilid-2' AND r.pid = '00252')
        GROUP BY r.simpul
    """).fetchall()
    assert len(sampel_suara) >= 2, f'Query suara gagal: {sampel_suara}'
    con.close()
    print('Uji SQLite LULUS:', ringkas, '| sampel suara:', sampel_suara)


def muat_d1(stmts):
    token = os.environ.get('CLOUDFLARE_API_TOKEN', '').strip()
    if not token:
        print('GALAT: CLOUDFLARE_API_TOKEN belum diset di environment.', file=sys.stderr)
        sys.exit(1)
    url = f'https://api.cloudflare.com/client/v4/accounts/{CF_ACCOUNT_ID}/d1/database/{CF_D1_ID}/query'
    # Kirim per kelompok ~12 pernyataan agar aman di bawah batas ukuran payload API D1
    kelompok = 12
    for i in range(0, len(stmts), kelompok):
        sql_chunk = '\n'.join(stmts[i:i + kelompok])
        req = urllib.request.Request(
            url,
            data=json.dumps({'sql': sql_chunk}).encode('utf-8'),
            headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
            method='POST',
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            res = json.loads(resp.read().decode('utf-8'))
            if not res.get('success'):
                raise RuntimeError(f'D1 gagal pada batch {i}: {res}')
        print(f'D1 batch {i // kelompok + 1}/{(len(stmts) + kelompok - 1) // kelompok} selesai')
    print('Seluruh tabel Pohon Pengetahuan berhasil dimuat ke Cloudflare D1!')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sql', default=os.path.join(AKAR, '_kerja', 'peta.sql'), help='Jalur keluaran berkas SQL')
    ap.add_argument('--uji-sqlite', action='store_true', help='Uji eksekusi SQL di SQLite in-memory')
    ap.add_argument('--muat-d1', action='store_true', help='Muat langsung ke Cloudflare D1 lewat API')
    args = ap.parse_args()

    data = kumpulkan_data()
    stmts = bangun_pernyataan_sql(data)
    os.makedirs(os.path.dirname(os.path.abspath(args.sql)), exist_ok=True)
    with open(args.sql, 'w', encoding='utf-8') as o:
        o.write('\n'.join(stmts) + '\n')

    uk = os.path.getsize(args.sql)
    print(
        f"SQL ditulis ke {args.sql} ({uk / 1024 / 1024:.2f} MB, {len(stmts)} pernyataan): "
        f"{len(data['kitab'])} kitab, {len(data['simpul'])} simpul, {len(data['butir'])} butir, "
        f"{len(data['rujuk'])} rujukan, {len(data['tali'])} tali, {len(data['ganti'])} ganti"
    )
    if args.uji_sqlite:
        uji_sqlite(stmts)
    if args.muat_d1:
        muat_d1(stmts)


if __name__ == '__main__':
    main()
