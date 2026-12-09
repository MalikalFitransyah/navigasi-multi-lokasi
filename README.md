# Proyek 2: Aplikasi Navigasi Multi Lokasi

Struktur Data dan Analisa Algoritma (EC234303)

Satu kurir, satu titik jemput, beberapa titik antar. Aplikasi ini menjawab dua pertanyaan:
**lewat jalan mana**, dan **titik antar mana yang didatangi lebih dulu**.

Pengguna memilih satu titik jemput dan beberapa titik antar di peta. Aplikasi lalu menampilkan
rute yang harus ditempuh, dengan dua cara menjalankan rute: **Sesuai Urutan** dan **Otomatis (Greedy)**.

## Demo

![Tampilan aplikasi](assets/tampilanui.png)

![Demo Video](https://github.com/user-attachments/assets/e587302b-b2bb-47cd-a7e3-8770325b0dbd)

Tampilan Ui untuk aplikasi ini

![Simulasi navigasi multi lokasi](assets/simulasi.gif)

Animasi di atas menunjukkan satu kasus yang sama dijalankan dengan dua cara:
Sesuai Urutan menempuh 13,72 km, Otomatis (Greedy) menempuh 10,85 km.

## Fitur

- Memilih **satu titik jemput** dan **1 sampai 6 titik antar** langsung di peta (OpenStreetMap).
- **Sesuai Urutan:** titik antar dikunjungi sesuai urutan klik pengguna.
- **Otomatis (Greedy):** urutan klik diabaikan. Dari posisi sekarang, kurir selalu menuju titik antar
  terdekat yang belum dikunjungi, lalu mengulanginya sampai semua dikunjungi.
- Untuk kedua cara, aplikasi menampilkan:
  - garis rute di peta,
  - urutan kunjungan titik antar,
  - jarak tiap ruas dan jarak total.
- Tombol **Bandingkan** menampilkan total jarak kedua cara untuk titik yang sama.

**Kreasi tambahan:** animasi kurir yang bergerak di sepanjang rute, tampilan dashboard dengan menu
(Navigasi, Data graph, Algoritma, Tentang), mode gelap dan terang dengan border bercahaya, serta
simulasi Dijkstra langkah demi langkah.

## Cara menjalankan

Kebutuhan: Python 3.9 atau lebih baru dan koneksi internet (untuk ubin peta).

```bash
# 1. Buat dan aktifkan virtual environment
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux

# 2. Pasang dependensi
pip install -r requirements.txt

# 3. Jalankan server
python backend/app.py
```

Buka http://127.0.0.1:5000 di browser.

## Cara memakai

1. Klik satu tempat di peta sebagai **titik jemput** (penanda **J**).
2. Klik 1 sampai 6 tempat lain sebagai **titik antar**. Nomor penanda mengikuti urutan klik.
3. Tekan **Sesuai Urutan** atau **Otomatis (Greedy)** untuk melihat rutenya.
4. Tekan **Bandingkan** untuk melihat selisih jarak kedua cara.
5. Tekan **Ulang** untuk memulai dari awal. Tombol **Pakai contoh** mengisi contoh otomatis.

## Struktur proyek

```
navigasi-multi-lokasi/
├── backend/
│   ├── app.py          # Server Flask dan API
│   ├── graph.py        # Struktur data graph (adjacency list) dan jarak Haversine
│   ├── dijkstra.py     # Algoritma Dijkstra dengan min-heap
│   └── routing.py      # Mode Sesuai Urutan dan Greedy
├── frontend/
│   ├── index.html      # Halaman aplikasi
│   ├── style.css       # Tampilan
│   └── app.js          # Peta Leaflet dan interaksi
├── data/
│   ├── locations.json  # Node: nama dan koordinat tempat
│   └── roads.json      # Ruas: pasangan tempat yang terhubung jalan
├── assets/
│   └── simulasi.gif    # Animasi simulasi untuk README
├── requirements.txt
└── README.md
```

## Cara kerja

### 1. Graph

Peta jalan dimodelkan sebagai **graph tak berarah berbobot**:

- **Node** adalah tempat (Galaxy Mall, PENS, Hang Tuah, dan seterusnya). Data bawaan: 14 node.
- **Edge** adalah jalan penghubung dua tempat, dua arah. Data bawaan: 19 ruas.
- **Bobot** edge adalah jarak dalam kilometer, dihitung dari koordinat kedua tempat dengan rumus Haversine.

Graph disimpan sebagai **adjacency list**: dictionary yang memetakan tiap node ke daftar
`(tetangga, jarak)`. Pilihan ini hemat memori untuk graph yang jarang (sedikit ruas dibanding
jumlah pasangan node) dan membuat penelusuran tetangga cepat.

```python
adj = {
    "pens": [("masjid_manarul", 0.71), ("perpustakaan_its", 0.72), ("pakuwon_city", 0.92)],
    ...
}
```

### 2. Dijkstra: jarak terpendek antar dua tempat

Dijkstra mencari jarak terpendek dari satu node asal ke semua node lain, dengan syarat bobot tidak negatif.

1. Beri semua node jarak tak hingga, node asal bernilai 0.
2. Ambil node dengan jarak terkecil yang belum diproses (dari min-heap).
3. Untuk tiap tetangganya, periksa apakah lewat node ini lebih pendek. Jika ya, perbarui jaraknya
   (disebut *relaksasi*) dan catat node sebelumnya.
4. Ulangi langkah 2 dan 3 sampai tidak ada node tersisa.
5. Jalur dari asal ke tujuan disusun mundur dari catatan node sebelumnya.

```python
def dijkstra(graph, source):
    dist = {n: inf for n in graph.nodes}
    prev = {n: None for n in graph.nodes}
    dist[source] = 0.0
    pq = [(0.0, source)]
    while pq:
        d, u = heappop(pq)
        if d > dist[u]:          # entri usang, lewati
            continue
        for v, w in graph.adj[u]:
            if d + w < dist[v]:  # relaksasi
                dist[v] = d + w
                prev[v] = u
                heappush(pq, (dist[v], v))
    return dist, prev
```

Memakai min-heap membuat pemilihan node terdekat cukup O(log V), bukan O(V) seperti pencarian linear.
Lihat langkah-langkahnya di tab **Dijkstra langkah demi langkah** pada simulasi interaktif.

### 3. Sesuai Urutan

Titik antar dikunjungi persis sesuai urutan klik. Untuk tiap pasangan titik berurutan
(jemput, tujuan 1, tujuan 2, dan seterusnya), jalankan Dijkstra, ambil jalur dan jaraknya,
lalu gabungkan semua ruas menjadi satu rute.

### 4. Otomatis (Greedy, nearest neighbor)

Urutan klik diabaikan. Aplikasi menyusun urutan sendiri:

1. Mulai dari titik jemput sebagai posisi sekarang.
2. Jalankan Dijkstra dari posisi sekarang.
3. Dari titik antar yang belum dikunjungi, pilih yang jaraknya **paling kecil**.
4. Pindah ke titik itu, lalu ulangi dari langkah 2 sampai semua titik antar dikunjungi.

```python
def greedy_order(graph, start, destinations):
    remaining, order, current = list(destinations), [], start
    while remaining:
        dist, _ = dijkstra(graph, current)
        nearest = min(remaining, key=lambda d: dist[d])
        order.append(nearest)
        remaining.remove(nearest)
        current = nearest
    return order
```

### 5. Kompleksitas

V adalah jumlah node, E jumlah ruas, dan k jumlah titik antar.

| Bagian | Kompleksitas waktu |
|---|---|
| Satu kali Dijkstra (min-heap) | O((V + E) log V) |
| Sesuai Urutan (k ruas, tiap ruas satu Dijkstra) | O(k (V + E) log V) |
| Greedy (k kali Dijkstra, ditambah memilih minimum tiap langkah) | O(k (V + E) log V + k²) |

Untuk graph dan k sekecil ini, keduanya berjalan seketika.

## Contoh hasil

Angka berikut diambil dari data bawaan proyek.

### Greedy menang

Jemput di **Asrama Haji**, titik antar diklik berurutan: PENS, Hang Tuah, Kampus C Unair, Term. Keputih.

| Sesuai Urutan | km | Otomatis (Greedy) | km |
|---|---:|---|---:|
| Asrama Haji → PENS | 2,95 | Asrama Haji → Hang Tuah | 2,77 |
| PENS → Hang Tuah | 1,97 | Hang Tuah → Term. Keputih | 1,52 |
| Hang Tuah → Kampus C Unair | 3,65 | Term. Keputih → PENS | 2,73 |
| Kampus C Unair → Term. Keputih | 5,14 | PENS → Kampus C Unair | 3,83 |
| **Total** | **13,72** | **Total** | **10,85** |

Urutan klik bolak-balik melintasi kampus, sedangkan Greedy menyusun urutan yang lebih rapat.
Selisihnya 2,87 km.

### Greedy kalah

Jemput di **Pakuwon City**, titik antar: Term. Keputih, Asrama ITS, Kampus C Unair.

| Urutan manual | km | Otomatis (Greedy) | km |
|---|---:|---|---:|
| Pakuwon City → Term. Keputih | 2,56 | Pakuwon City → Asrama ITS | 2,45 |
| Term. Keputih → Asrama ITS | 2,33 | Asrama ITS → Term. Keputih | 2,33 |
| Asrama ITS → Kampus C Unair | 2,84 | Term. Keputih → Kampus C Unair | 5,14 |
| **Total** | **7,72** | **Total** | **9,93** |

Greedy memilih Asrama ITS lebih dulu karena paling dekat saat itu (2,45 km), tetapi akibatnya
harus menempuh 5,14 km dari Term. Keputih ke Kampus C Unair di akhir.
Memilih yang terbaik sekarang belum tentu terbaik secara keseluruhan.

## Batasan dan pengembangan

- **Greedy tidak menjamin rute terpendek.** Mencari urutan terbaik adalah masalah *Traveling Salesman*
  (NP-hard). Untuk k kecil, semua urutan bisa dicoba (k! kemungkinan). Untuk k besar, dipakai
  pendekatan seperti Held-Karp (pemrograman dinamis) atau perbaikan lokal 2-opt.
- **Bobot adalah jarak garis lurus** antar tempat, bukan panjang jalan sebenarnya, dan garis rute
  di peta menghubungkan titik-titik tempat. Untuk jarak jalan sebenarnya, graph bisa dibangun dari
  data jalan OpenStreetMap atau memakai layanan routing seperti OSRM.
- **Graph kecil dan ditulis manual** di `data/`. Koordinat tempat adalah perkiraan.
- Jarak tidak memperhitungkan kemacetan, jalan searah, atau waktu tempuh.

## Mengubah data

- Tambah tempat di `data/locations.json` dengan `id`, `name`, `lat`, dan `lng`.
- Tambah ruas di `data/roads.json` sebagai pasangan id: `["id_a", "id_b"]`.
  Bobot dihitung otomatis dari koordinat, atau isi manual dalam km: `["id_a", "id_b", 1.25]`.
- Pastikan graph terhubung, artinya dari tempat mana pun selalu ada jalur ke tempat lain.

## API

| Endpoint | Metode | Fungsi |
|---|---|---|
| `/api/graph` | GET | Daftar node dan ruas beserta jaraknya |
| `/api/route` | POST | Rute satu mode. Body: `start`, `destinations`, `mode` (`order` atau `greedy`) |
| `/api/compare` | POST | Rute kedua mode sekaligus untuk titik yang sama |

## Teknologi

- **Python 3** dan **Flask** untuk server dan API.
- **Graph, Dijkstra, dan Greedy** ditulis sendiri (`heapq` dari pustaka standar untuk min-heap), tanpa pustaka routing.
- **Leaflet** dan **OpenStreetMap** untuk peta.
- HTML, CSS, dan JavaScript tanpa framework untuk tampilan.

## Sumber

- Peta: © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Pustaka peta: [Leaflet](https://leafletjs.com/).
- Tugas: Proyek 2, Struktur Data dan Analisa Algoritma (EC234303).
