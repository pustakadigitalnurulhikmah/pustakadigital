-- Tanya Kitab: draf jawaban jalur pertanyaan baru (docs/POHON.md §11). Hanya MENAMBAH tabel; tidak mengubah tabel lain.
-- Jalankan sekali di D1 pustakadigital, lalu pasang var DRAF="1" di wrangler.jsonc.
CREATE TABLE IF NOT EXISTS tanya_draf (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, kunci TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'draf', isi TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, model TEXT, ms INTEGER, dibuat INTEGER NOT NULL, diubah INTEGER NOT NULL, catatan TEXT);
CREATE INDEX IF NOT EXISTS idx_tanya_draf_status ON tanya_draf(status, diubah DESC);
CREATE TABLE IF NOT EXISTS tanya_draf_kunci (kunci TEXT PRIMARY KEY, id INTEGER NOT NULL);
