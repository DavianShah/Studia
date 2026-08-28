# CONTENT.md — Indonesian UI Copy

Tone:
- short
- clear
- casual-neutral Indonesian
- not motivational
- not corporate
- no cringe productivity quotes
- no emoji required

Use `matkul` only in conversational secondary copy if desired. Primary labels should generally use `Mata Kuliah` / `Nilai` / `Jadwal`.

## 1. Navigation

- Home
- Planner
- Mata Kuliah
- Habits
- Fokus
- Pengaturan

## 2. Onboarding

Title:
`Atur semester dulu`

Body:
`Biar jadwal, nilai, dan tugas masuk ke semester yang benar.`

Fields:
- `Nama panggilan (opsional)`
- `Nama semester`
- `IPK sebelumnya (opsional)`
- `SKS yang sudah ditempuh (opsional)`

Examples:
- `Semester 3`
- `Ganjil 2026/2027`

Buttons:
- `Mulai`
- `Lewati data IPK`

Validation:
- `IPK harus antara 0 sampai 4.`
- `SKS tidak boleh negatif.`

## 3. Home

Section labels:
- `Estimasi akademik`
- `Selanjutnya`
- `Deadline terdekat`
- `Belajar minggu ini`
- `Habit minggu ini`

Stats:
- `Estimasi IPS`
- `Estimasi IPK`
- `{n} SKS terhitung`
- `Data nilai belum cukup`

No schedule:
`Belum ada jadwal lagi hari ini.`

No task:
`Tugas aman. Belum ada deadline terdekat.`

Quick actions:
- `Tambah tugas`
- `Tambah matkul`
- `Mulai fokus`

## 4. Courses

Screen title:
`Mata Kuliah`

Empty:
- title: `Belum ada mata kuliah`
- body: `Tambah matkul semester ini biar jadwal dan nilai bisa mulai dilacak.`
- action: `Tambah mata kuliah`

Course metadata:
- `{n} SKS`
- `Est. {grade} / {point}`
- `Nilai belum cukup`

Form labels:
- `Nama mata kuliah`
- `Kode matkul`
- `SKS`
- `Dosen`
- `Ruangan default`
- `Warna`
- `Skala nilai`

Buttons:
- `Simpan mata kuliah`
- `Simpan perubahan`
- `Hapus mata kuliah`

Delete confirmation:
Title: `Hapus mata kuliah?`
Body: `Komponen nilai untuk mata kuliah ini ikut terhapus. Tugas dan jadwal yang terhubung tetap ada, tapi tidak lagi terhubung ke matkul.`
Actions: `Batal` / `Hapus`

## 5. Grades

Section title:
`Nilai`

Actions:
- `Tambah komponen`
- `Atur skala nilai`

Fields:
- `Nama komponen`
- `Bobot (%)`
- `Nilai (0–100)`
- `Belum ada nilai`

Examples:
- UTS
- UAS
- Tugas
- Kuis 1
- Praktikum
- Kehadiran
- Keaktifan

Summary:
- `Total bobot`
- `Performa saat ini`
- `Kontribusi tercatat`
- `Estimasi nilai akhir`
- `Estimasi nilai mutu`

Weight complete:
`Bobot lengkap: 100%.`

Weight incomplete:
`Total bobot {n}%. Lengkapi sampai 100% supaya estimasi akhir lebih jelas.`

No score:
`Masukin minimal satu nilai buat mulai lihat estimasi.`

Estimate disclaimer label:
`Estimasi, bukan nilai resmi.`

Validation:
- `Bobot harus antara 0 sampai 100.`
- `Nilai harus antara 0 sampai 100.`
- `Nama komponen belum diisi.`

## 6. Grade Scale

Title:
`Skala nilai`

Body:
`Batas nilai bisa beda tiap mata kuliah. Sesuaikan dengan aturan dosen atau RPS.`

Columns/labels:
- `Mutu`
- `Nilai minimum`
- `Bobot mutu`

Action:
`Simpan skala nilai`

Validation:
- `Nilai minimum harus 0–100.`
- `Bobot mutu harus 0–4.`
- `Skala paling bawah harus mencakup nilai 0.`

## 7. Planner — Schedule

Screen title:
`Planner`

Segments:
- `Jadwal`
- `Tugas`

Add menu:
- `Jadwal kelas`
- `Jadwal belajar`

Schedule form:
- `Judul`
- `Mata kuliah (opsional)`
- `Hari`
- `Mulai`
- `Selesai`
- `Lokasi`

Types:
- `Kelas`
- `Belajar`

Buttons:
- `Simpan jadwal`
- `Hapus jadwal`

Conflict:
`Ada jadwal lain di jam yang sama.`
Secondary:
`Tetap bisa disimpan.`

Empty today:
`Belum ada jadwal di hari ini.`

## 8. Planner — Tasks

Filters:
- `Semua`
- `Hari ini`
- `Mendatang`
- `Selesai`

Task form:
- `Judul tugas`
- `Mata kuliah (opsional)`
- `Catatan`
- `Deadline`
- `Prioritas`

Priority:
- `Rendah`
- `Sedang`
- `Tinggi`

Actions:
- `Simpan tugas`
- `Tandai selesai`
- `Buka lagi`
- `Hapus tugas`

States:
- `Terlambat`
- `Hari ini`
- `Besok`
- `Tanpa deadline`

Empty:
`Belum ada tugas di filter ini.`

## 9. Habits

Title:
`Study Habits`

Stats:
- `Progress minggu ini`
- `Streak {n} hari`
- `{current} / {target} menit`
- `{current} / {target} kali`

Add:
`Tambah habit`

Form:
- `Nama habit`
- `Cara ngitung`
- `Target`
- `Frekuensi`

Measurement:
- `Checklist`
- `Menit`
- `Jumlah`

Frequency:
- `Harian`
- `Mingguan`

Examples:
- `Review materi`
- `Latihan soal`
- `Baca materi sebelum kelas`
- `Belajar fokus`
- `Rapihin catatan`

Empty:
Title: `Belum ada habit`
Body: `Bikin satu habit yang emang mau lu pantau. Gak perlu banyak.`
Action: `Buat habit`

Delete confirmation:
`Habit dan riwayatnya akan dihapus.`

## 10. Focus / Pomodoro

Title:
`Fokus`

Idle:
- `Pilih mata kuliah (opsional)`
- `25 menit fokus`
- `Mulai`

Running:
- `Pause`
- `Selesai`
- `Reset`

Paused:
- `Lanjut`

Break:
- `Istirahat pendek`
- `Istirahat panjang`

Session stats:
- `Sesi hari ini`
- `{n} sesi`
- `{n} menit`

Finish confirmation if early:
Title: `Selesaiin sesi sekarang?`
Body: `Waktu aktual tetap dicatat kalau sesi disimpan sebagai selesai.`
Actions: `Lanjut fokus` / `Selesai`

## 11. Settings

Title:
`Pengaturan`

Sections:
- `Profil akademik`
- `Tampilan`
- `Pomodoro`
- `Data`
- `Tentang`

Theme:
- `Tema`
- `Ikuti sistem`
- `Terang`
- `Gelap`

Academic:
- `Semester aktif`
- `IPK sebelumnya`
- `SKS sebelumnya`

Pomodoro:
- `Durasi fokus`
- `Istirahat pendek`
- `Istirahat panjang`
- `Istirahat panjang setiap`

Data:
- `Ekspor data`
- `Impor data`
- `Reset semua data`

Reset confirmation:
Title: `Reset semua data?`
Body: `Semua semester, mata kuliah, nilai, jadwal, tugas, habit, dan sesi fokus di perangkat ini akan dihapus.`
Actions: `Batal` / `Reset`

## 12. Generic Form / Error Copy

- `Wajib diisi.`
- `Formatnya belum valid.`
- `Gagal menyimpan. Coba lagi.`
- `Gagal memuat data.`
- `Coba lagi`
- `Batal`
- `Simpan`
- `Edit`
- `Hapus`
- `Selesai`
- `Kembali`

## 13. Date / Time Copy

Prefer local readable formats:
- `Jum, 28 Agu`
- `28 Agu 2026`
- `13:00`
- `13:00–14:40`

Relative labels may be used for tasks:
- `Hari ini`
- `Besok`
- `Terlambat 2 hari`

Do not use relative labels for stored/history dates when ambiguity matters.
