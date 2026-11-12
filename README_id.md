<div align="center">

[English](README.md) · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · **Bahasa Indonesia** · [Italiano](README_it.md)

# DSH Host Penjelajah File

### Plugin DeepSeek Harness yang menambahkan entri sidebar kiri untuk menjelajahi sistem berkas mesin tempat Harness berjalan.

[![Lisensi MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![entri sidebar](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#fitur)
[![transpor](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#arsitektur)

</div>

---

Jelajahi sistem berkas mesin host dari dalam Harness: daftar direktori beserta jenis, ukuran, dan waktu modifikasinya, pratinjau berkas teks, serta pembuatan folder. Setiap pembacaan melewati kanal Remote Host/Client, batas yang sama dengan yang dipakai oleh alat sistem berkas milik agent itu sendiri. File dapat diunduh ke peramban, dan gambar dapat dipratinjau langsung di panel. Berkas juga dapat diunggah ke direktori yang terbuka. Berkas bisa langsung dijatuhkan ke panel, panel membaca byte pertama berkas untuk tahu isinya sebenarnya, dan direktori yang terbuka bisa dihitung lalu diekspor.

![Panel file host](assets/screenshot-1.png)

## Fitur

| Fitur | Deskripsi |
| --- | --- |
| Unduh file | menyerahkan file ke peramban melalui rute berkas terautentikasi milik Harness sendiri, dengan nama file aslinya |
| Pratinjau gambar | Menampilkan gambar PNG, JPEG, GIF, WebP, AVIF, atau SVG secara langsung, bukan membacanya sebagai teks |
| Daftar direktori | Direktori ditampilkan lebih dahulu, lalu berkas; masing-masing dilengkapi ukuran dan waktu modifikasi; entri tersembunyi ditampilkan redup |
| Navigasi path | Lompat ke path absolut, naik ke direktori induk, atau gunakan pintasan untuk HOME, tmp, cwd, dan root sistem berkas |
| Pratinjau berkas | Membaca 256 KiB pertama dari berkas teks lalu menampilkannya; berkas biner melaporkan dirinya sendiri alih-alih mencetak keluaran berantakan |
| Pembuatan folder | Membuat subdirektori satu segmen di dalam direktori saat ini |
| Antarmuka multibahasa | Semua teks yang terlihat melewati `ctx.locale`; panel ini memiliki dua belas bahasa dan mengikuti bahasa antarmuka |
| Unggah berkas | Mengirim berkas dari peramban ke direktori yang terbuka dalam satu pemanggilan Remote yang membawa byte-nya |
| Unggah dengan menjatuhkan | Menerima berkas dan folder yang dijatuhkan ke panel lalu menuliskannya ke direktori yang terbuka |
| Deteksi isi | Membaca byte pertama berkas: gambar yang diganti namanya tetap gambar, dan teks tanpa ekstensi tetap teks |
| Unggahan aman | Byte yang sama tidak pernah ditulis dua kali: unggahan yang mengulangi isi yang sudah ada dibiarkan di tempatnya, dan byte yang berbeda ditulis di sebelahnya dengan nama kosong pertama |
| Ringkasan direktori | Menghitung berkas, folder, dan byte pada direktori yang terbuka serta menunjukkan tipe berkas yang memakan ruang |
| Ekspor daftar | Menulis daftar yang terbuka ke berkas CSV atau JSON yang diunduh peramban |
| Bungkus baris panjang | Tombol di panel pratinjau membungkus baris panjang; peramban mengingat pilihan itu |
| Pembuatan berkas | Membuat berkas kosong di dalam direktori yang terbuka; nama yang sudah dipakai tidak pernah ditimpa |
| Pencarian nama | Mencari di pohon yang terbuka berkas yang namanya memuat teks yang diketik |
| Status repositori | Menampilkan cabang dan berkas yang berubah pada repositori tempat direktori yang terbuka berada |
| Konsol perintah | Menjalankan perintah di direktori yang terbuka dan menampilkan keluarannya |

## Instalasi

### Dengan plugin manager (disarankan)

Kloning repositori ini, lalu pasang dari plugin manager Harness:

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

Tool call yang setara adalah `plugin_manager { action: 'install_bundle', target: '<local path>' }`.

### Dari toko plugin

Plugin ini terdaftar di daftar [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin), jadi toko dapat memasangnya langsung dari GitHub:

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### Sebagai dependensi profil

```jsonc Berkas yang diunggah berjalan melalui kanal Remote seperti perintah lain: byte-nya dibawa di dalam perintah itu sendiri, bukan lewat jalur berkas peramban.
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

Setelah pemasangan, sebuah **ikon folder** muncul di sidebar, setelah Plugins dan Schedules. Klik ikon tersebut untuk membuka panel.

> **Catatan**: jika profil Anda memiliki dependensi yang menyertakan agent skills (misalnya `dsh-answer-me-with-html`), pnpm 10.11+ dan 12.x menolak memasang sampai direktori skills dideklarasikan, dan gagal dengan `ERR_PNPM_NO_AGENT_SKILLS_DIR`. Matikan skill linking bawaan pnpm dengan satu stanza di `pnpm-workspace.yaml` milik profil:
>
> ```yaml
> skills:
>   dirs: []
> ```

## Arsitektur

Plugin ini adalah bundle DSH standar dengan separuh Host dan separuh Client:

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

**Separuh Host** menyediakan service `ctx.hostFiles` dan menandai verb-nya untuk transpor Remote dengan marker prototipe `@deepseek-ai/dsh-typert-protocol/remote-methods`, sehingga gateway dapat menemukannya dalam mode SRC:

| Metode | Parameter | Hasil |
| --- | --- | --- |
| `roots()` | — | Lokasi umum (HOME, tmp, cwd, root sistem berkas) |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`, `name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | Berkas terbesar yang boleh diangkut satu unduhan |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` harus menjadi parameter terakhir: gateway mengurai tanda tangan method dengan `Function.prototype.toString()` untuk menurunkan parameter wire, dan tanda tangan yang rusak membuat pemanggilan gagal.

### Cara berkas sampai ke peramban

Halaman tidak pernah mengangkut byte berkas lewat kanal Remote. Halaman bertanya ke Host tentang alamat berkas pada rute berkas terautentikasi milik Harness sendiri — rute yang sama dipakai pratinjau dokumen bawaan untuk gambar di dalam dokumen Markdown — lalu peramban mengambilnya dengan sesi yang sudah dimiliki halaman. Karena itu, unduhan tetap memakai nama berkas aslinya, dan pratinjau menerima tipe konten berkas yang sebenarnya, sehingga PNG digambar sebagai PNG.

Satu jawaban dibatasi oleh batas byte lampiran Harness (20 MiB secara bawaan). Halaman membaca angka itu dari Host dan menolak unduhan yang terlalu besar dengan penjelasan, alih-alih memulai transfer yang pasti gagal.

**Separuh Client** menulis secara manual sebuah kontribusi Typert Remote, memasangkannya dengan `ctx.remote.$mount(...)`, lalu mendaftarkan dua slot:

- `sidebar.panellist`: id `host-files`, urutan `30`, dengan ikon folder sendiri;
- `main`: key `host-files`, panel yang dibuka oleh tombol sidebar.

### Dua jebakan yang perlu diketahui

1. **Namespace tidak dapat dideklarasikan sebagai inject milik plugin itu sendiri.** `remote.hostFiles` yang terpasang adalah sebuah service tersendiri, dan ia baru muncul setelah mount plugin ini berjalan — fiber yang menunggunya tidak akan pernah terbangun, sehingga plugin tidak akan pernah mulai. Bacalah dengan `ctx.get('remote.hostFiles')` sebagai gantinya, titik masuk mixin Cordis yang membaca sebuah service langsung dari store bersama:

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   Plugin yang sudah dirilis dapat menulis `inject: ['remote.agentPresets']` hanya karena paket lain memasang namespace tersebut, sehingga konsumen bebas mendeklarasikan dependensinya.

2. **Separuh client bergantung pada dua layanan client Harness.** Panel membaca daftar sesi (`@deepseek-ai/dsh-api-session-controller`) untuk membuka di direktori kerja sesi, dan memberi tahu `@deepseek-ai/dsh-client-ui-layout` bahwa panel sedang tampil, sehingga bilah sisi kanan menyingkir. Selebihnya hanya memakai `react` dan `zod`.

## Izin dan batasan

- Plugin membaca sistem berkas host dengan **hak akses proses Harness itu sendiri**: ia dapat membaca semua yang dapat dibaca oleh akun yang menjalankannya. Hal ini melekat pada apa itu penjelajah file host, jadi hanya aktifkan di mesin dan akun yang Anda percaya.
- Plugin ini **hanya membaca, selain tulisan yang dilakukan halaman itu sendiri**: ia membuat berkas atau folder dan mengunggah berkas. Ia tidak mengubah, menghapus, atau mengganti nama berkas yang sudah ada: unggahan tidak pernah menggantikan berkas, melainkan ditulis di sebelahnya dengan nama yang kosong.
- Plugin ini dapat **menjalankan perintah** di direktori yang terbuka dan membaca branch serta perubahan repositori di sekitarnya. Perintah itu adalah yang diketik orang tersebut; Harness membatasi pada 20 detik dan 64 KiB keluaran.
- Satu daftar mengembalikan paling banyak 2000 entri, dan satu pratinjau membaca paling banyak 256 KiB.
- Satu unduhan mengangkut paling banyak batas byte lampiran Harness (20 MiB secara bawaan); bila terlampaui, panel menjelaskan alasannya lebih dulu.

## Pengembangan

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

Selama pengembangan lokal, profil menunjuk ke direktori kerja dengan `link:`, sehingga sebuah perubahan langsung aktif setelah penyegaran browser (modul client berversi berdasarkan hash konten).

## Lisensi

MIT, lihat [LICENSE](LICENSE).
