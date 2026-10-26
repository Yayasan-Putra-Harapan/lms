# Product Requirements Document (PRD)
## Learning Management System Yayasan Pendidikan (Pengembangan Penuh)

**Versi:** 1.0 (Draf Awal)
**Konteks:** Tugas Akhir, bagian dari pengembangan sistem terintegrasi untuk Yayasan Pendidikan Mitra
**Catatan Cakupan:** Dokumen ini mencakup seluruh modul LMS yang akan dibangun. Modul Computer-Based Test (CBT), khususnya mekanisme state recovery dan deteksi perilaku mencurigakan, tetap menjadi objek penelitian akademik Tugas Akhir. Modul lain dibangun untuk kebutuhan fungsional sistem secara keseluruhan.

---

## 1. Ringkasan Eksekutif

LMS ini dikembangkan sebagai sistem informasi akademik terpadu untuk sebuah yayasan pendidikan yang menaungi beberapa sekolah. Data induk seperti pengguna (siswa dan guru), rombel/kelas, mata pelajaran, dan tahun ajaran bersumber dari sistem Master Data Management (MDM) yang dikembangkan mahasiswa lain dalam proyek yayasan yang sama, dan disinkronkan ke basis data lokal LMS. Di atas fondasi data tersebut, sistem ini membangun empat modul utama: Manajemen Presensi, Manajemen Bank Soal Induk, Kalkulasi Nilai Akhir, dan Modul Computer-Based Test (CBT).

Seluruh modul dibangun sebagai satu kesatuan sistem. Untuk kebutuhan akademik Tugas Akhir, hanya Modul CBT, khususnya mekanisme state recovery dan deteksi perilaku mencurigakan, yang menjadi objek penelitian, perancangan mendalam, dan pengujian formal. Modul lain, termasuk lapisan integrasi dengan MDM, tetap dibangun secara fungsional untuk mendukung operasional LMS secara keseluruhan, namun tidak dievaluasi sebagai kontribusi akademik.

## 2. Tujuan Produk
- Menyediakan satu sistem LMS terpadu yang mendigitalisasi proses akademik di seluruh sekolah di bawah yayasan, dibangun di atas data induk (pengguna, kelas, mata pelajaran) yang disinkronkan dari sistem MDM, mencakup presensi, bank soal, ujian, dan nilai.
- Menjamin isolasi data antar sekolah sekaligus menyediakan visibilitas lintas sekolah bagi admin yayasan.
- Menyediakan modul CBT yang tangguh terhadap gangguan teknis dan mampu membantu deteksi indikasi kecurangan secara real-time, sebagai kontribusi akademik utama Tugas Akhir.

## 3. Cakupan Modul dan Status Akademik

Sistem yang dibangun mencakup satu lapisan integrasi data induk dan empat modul fungsional. Tabel di bawah ini merangkum status pengembangan dan status akademiknya, mengingat tidak semua yang dibangun menjadi objek evaluasi Tugas Akhir. Perlu dicatat, data pengguna serta rombel/kelas kini bersumber dari sistem Master Data Management (MDM) yang dikembangkan mahasiswa lain dalam proyek yayasan yang sama, sehingga LMS ini tidak membangun ulang manajemen data tersebut, melainkan menyinkronkannya ke basis data lokal.

**Tabel 1. Cakupan Modul LMS dan Status Akademik**

| Modul | Status Pengembangan | Status Akademik (TA) |
|---|---|---|
| Integrasi Data Induk (Sinkronisasi MDM) | Dibangun (lapisan sinkronisasi dan basis data lokal) | Di luar objek penelitian |
| Manajemen Presensi | Dibangun penuh | Di luar objek penelitian |
| Manajemen Bank Soal Induk | Dibangun penuh | Di luar objek penelitian |
| Kalkulasi Nilai Akhir | Dibangun penuh | Di luar objek penelitian |
| Modul CBT | Dibangun penuh dan didalami | Objek penelitian utama (state recovery dan deteksi perilaku) |

Pembagian ini penting dijaga konsisten sepanjang pengembangan, karena laporan Tugas Akhir hanya akan menjabarkan perancangan dan pengujian mendalam untuk Modul CBT, sementara modul lain cukup dijelaskan sebagai konteks sistem.

## 4. Peran Pengguna

### 4.1 Siswa
Siswa mengakses LMS untuk melihat presensi diri, mengerjakan ujian melalui Modul CBT, serta melihat hasil nilai dan rapor setelah proses kalkulasi nilai selesai.

### 4.2 Guru
Guru berperan paling luas dalam sistem: mencatat presensi kelas yang diampu (berdasarkan data kelas hasil sinkronisasi dari MDM), membuat serta mendistribusikan soal melalui Bank Soal Induk, menjadi pengawas saat Modul CBT berjalan (melalui dashboard monitoring), melakukan penilaian manual untuk soal esai, dan menginput komponen nilai lain ke Kalkulasi Nilai Akhir.

### 4.3 Admin Sekolah
Admin sekolah melihat data pengguna, kelas, dan alokasi mata pelajaran di sekolahnya sendiri (bersumber dari sistem MDM yang telah disinkronkan), serta melihat rekap presensi dan nilai untuk sekolah yang dikelolanya. Pengelolaan data induk itu sendiri (tambah/ubah/hapus pengguna atau kelas) dilakukan melalui sistem MDM, bukan melalui LMS ini. Akses admin sekolah dibatasi hanya pada data sekolahnya sendiri.

### 4.4 Admin Yayasan
Admin yayasan memiliki akses lintas seluruh sekolah, termasuk dashboard perbandingan antar sekolah untuk presensi dan nilai. Admin yayasan juga menjadi pengelola untuk kebutuhan yang bersifat lintas sekolah, seperti tes seleksi calon guru dan evaluasi/pelatihan guru yang dijalankan melalui Modul CBT.

## 5. Kebutuhan Fungsional per Modul

### 5.1 Integrasi Data Induk (Sinkronisasi dengan Sistem MDM)
Data pengguna (siswa dan guru), rombel/kelas, mata pelajaran, dan tahun ajaran bersumber dari sistem Master Data Management (MDM) yang dikembangkan oleh mahasiswa lain dalam proyek yayasan yang sama. LMS ini tidak membangun ulang manajemen data tersebut, melainkan menyinkronkannya ke basis data lokal agar modul-modul LMS, khususnya Modul CBT, tetap dapat beroperasi secara andal tanpa bergantung pada ketersediaan sistem MDM secara real-time.

- **FR-I.1**: Sistem melakukan sinkronisasi data pengguna (siswa dan guru), rombel/kelas, mata pelajaran, dan tahun ajaran dari API sistem MDM ke basis data lokal LMS secara berkala (terjadwal) atau melalui webhook apabila tersedia.
- **FR-I.2**: Sistem menyimpan salinan data tersebut secara lokal sebagai referensi bagi seluruh modul LMS, termasuk Manajemen Presensi, Manajemen Bank Soal Induk, Kalkulasi Nilai Akhir, dan Modul CBT.
- **FR-I.3**: Sistem menyediakan mekanisme autentikasi yang memverifikasi identitas pengguna berdasarkan data yang telah disinkronkan, sehingga satu akun dapat dipakai mengakses seluruh modul LMS.
- **FR-I.4**: Sistem menerapkan isolasi data antar sekolah (multi-tenant) berdasarkan data sekolah yang disinkronkan dari MDM, sehingga admin sekolah hanya dapat melihat data pada sekolahnya sendiri, sementara Admin Yayasan memiliki visibilitas lintas seluruh sekolah.
- **FR-I.5**: Sistem mencatat waktu sinkronisasi terakhir dan menyediakan mekanisme sinkronisasi ulang secara manual apabila diperlukan, untuk mengantisipasi keterlambatan atau kegagalan sinkronisasi otomatis.

### 5.2 Manajemen Presensi
- **FR-P.1**: Sistem mencatat presensi harian per kelas, dilakukan setiap pagi oleh guru atau wali kelas.
- **FR-P.2**: Sistem mendukung pencatatan status kehadiran, yaitu hadir, izin, sakit, dan alfa.
- **FR-P.3**: Sistem menyediakan rekap presensi per siswa, per kelas, dan per sekolah dalam rentang waktu tertentu.
- **FR-P.4**: Data presensi dapat diakses admin sekolah untuk laporan internal dan admin yayasan untuk laporan lintas sekolah.

Catatan: mekanisme presensi ini masih berupa asumsi awal berdasarkan kebutuhan sederhana (presensi per kelas setiap pagi). Detail lebih lanjut, seperti kebutuhan presensi per jam pelajaran atau metode pencatatan tertentu, sebaiknya dikonfirmasi ke pihak yayasan sebelum implementasi. Data kelas yang menjadi acuan presensi bersumber dari hasil sinkronisasi dengan sistem MDM (lihat Bagian 5.1).

### 5.3 Manajemen Bank Soal Induk
- **FR-B.1**: Sistem menyediakan antarmuka bagi guru untuk membuat dan mengelola soal, baik pilihan ganda maupun esai.
- **FR-B.2**: Sistem menyimpan soal ke dalam basis data terpusat yang dapat diakses lintas modul, termasuk oleh Modul CBT saat ujian berlangsung.
- **FR-B.3**: Sistem mendukung pengelompokan soal berdasarkan mata pelajaran, tingkat kesulitan, dan jenis ujian (ujian siswa, tes calon guru, atau evaluasi guru).
- **FR-B.4**: Sistem memungkinkan guru mendistribusikan soal ke sesi ujian tertentu yang akan dijalankan melalui Modul CBT.

### 5.4 Kalkulasi Nilai Akhir
- **FR-N.1**: Sistem merekapitulasi skor ujian, termasuk hasil dari Modul CBT, secara otomatis ke dalam format nilai akhir.
- **FR-N.2**: Sistem menghasilkan laporan nilai dalam format Excel yang dapat disesuaikan secara manual oleh guru.
- **FR-N.3**: Sistem mendukung komponen nilai selain ujian, seperti tugas atau sikap, sebagai input tambahan untuk kalkulasi nilai akhir apabila data tersebut tersedia dari modul lain.

### 5.5 Modul Computer-Based Test (CBT), Fokus Akademik Tugas Akhir

Modul ini merupakan objek penelitian utama Tugas Akhir. Seluruh kebutuhan fungsional pada bagian ini akan dijabarkan lebih rinci pada BAB 3 laporan penelitian, dilengkapi dengan pengujian kuantitatif pada BAB 4.

**5.5.1 Antarmuka Ujian Interaktif**
- **FR-C1.1**: Sistem menyediakan halaman pengerjaan ujian yang responsif, dibangun dengan Tailwind CSS dan komponen shadcn/ui.
- **FR-C1.2**: Sistem mewajibkan peserta masuk ke mode fullscreen sebelum sesi ujian dapat dimulai.
- **FR-C1.3**: Sistem menampilkan notifikasi persetujuan (consent) kepada peserta sebelum ujian dimulai, menginformasikan bahwa aktivitas selama ujian akan dipantau.
- **FR-C1.4**: Sistem mendukung dua jenis soal, yaitu pilihan ganda (penilaian otomatis) dan esai (memerlukan alur penilaian manual oleh guru).
- **FR-C1.5**: Sistem melakukan auto-submit jawaban secara otomatis ketika waktu ujian habis.
- **FR-C1.6**: Sistem memungkinkan guru atau pembuat ujian mengonfigurasi perilaku timer saat terjadi gangguan, baik dijeda maupun tetap berjalan.

**5.5.2 Mekanisme State Recovery**
- **FR-C2.1**: Sistem menyimpan setiap perubahan jawaban peserta secara lokal (IndexedDB/Local Storage) dengan status sinkronisasi (`pending`/`synced`).
- **FR-C2.2**: Sistem mengirimkan jawaban ke server secara berkala dan otomatis melalui Fetch API selama koneksi tersedia.
- **FR-C2.3**: Sistem menyimpan seluruh jawaban yang belum berhasil terkirim dalam antrean lokal apabila koneksi terputus, tanpa kehilangan data.
- **FR-C2.4**: Sistem melakukan pengiriman ulang otomatis seluruh jawaban yang tertunda begitu koneksi tersedia kembali, dengan mekanisme upsert berdasarkan kombinasi ID sesi ujian dan ID soal.
- **FR-C2.5**: Sistem membatasi satu sesi ujian aktif hanya dapat diakses dari satu perangkat atau peramban dalam satu waktu; percobaan akses dari perangkat lain akan ditolak sistem.

**5.5.3 Deteksi Perilaku Mencurigakan (Anti-Cheat)**
- **FR-C3.1**: Sistem mendeteksi indikasi perilaku mencurigakan melalui beberapa sinyal, termasuk namun tidak terbatas pada frekuensi perpindahan tab atau keluar dari mode fullscreen, durasi hilangnya fokus jendela, deviasi waktu pengerjaan dari rata-rata, dan pola pengumpulan jawaban yang tidak wajar.
- **FR-C3.2**: Sistem menetapkan ambang batas (threshold) independen untuk setiap jenis sinyal, misalnya frekuensi pindah tab melebihi angka tertentu dalam rentang waktu tertentu, atau durasi hilang fokus melebihi batas waktu tertentu. Setiap sinyal yang melewati ambang batasnya ditandai secara terpisah, tanpa digabung menjadi satu skor tunggal. Nilai ambang batas ditentukan berdasarkan kajian literatur terkait dan/atau hasil uji coba internal.
- **FR-C3.3**: Sistem menampilkan efek blur pada halaman soal dan peringatan yang wajib dikonfirmasi peserta ketika salah satu ambang batas sinyal terlampaui.
- **FR-C3.4**: Sistem menampilkan daftar penanda (flag) yang aktif untuk tiap peserta di dashboard guru, misalnya "Perpindahan Tab Berlebihan" atau "Kehilangan Fokus Signifikan", sehingga guru dapat menilai tingkat kecurigaan berdasarkan konteks gabungan seluruh penanda yang muncul.

**5.5.4 Dashboard Monitoring Real-Time**
- **FR-C4.1**: Sistem menyediakan dashboard bagi guru atau pengawas yang menampilkan penanda (flag) aktif seluruh peserta dalam satu sesi ujian secara real-time, menggunakan WebSocket (Laravel Reverb) tanpa perlu memuat ulang halaman.
- **FR-C4.2**: Sistem memungkinkan guru melihat rincian kejadian per peserta, mencakup jenis kejadian, waktu, dan durasi (bila relevan), melalui tampilan detail.
- **FR-C4.3**: Sistem menyediakan opsi bagi guru untuk mengeluarkan peserta dari sesi ujian apabila pelanggaran dinilai berat, dengan jawaban terakhir peserta otomatis tersimpan sebagai submission akhir, menggunakan mekanisme yang sama dengan auto-submit saat waktu habis.

**5.5.5 Audit Trail**
- **FR-C5.1**: Sistem mencatat setiap kejadian anomali ke dalam basis data, mencakup jenis kejadian, cap waktu, durasi (bila relevan), dan ambang batas yang terlampaui pada kejadian tersebut.
- **FR-C5.2**: Data audit trail dapat diakses guru atau pengawas dan digunakan sebagai bukti empiris pasca-ujian, serta sebagai data evaluasi kuantitatif untuk keperluan penelitian.

## 6. Kebutuhan Non-Fungsional
- **Multi-tenancy**: sistem menjamin isolasi data antar sekolah, sekaligus menyediakan agregasi data terpusat untuk kebutuhan admin yayasan.
- **Skalabilitas**: arsitektur sistem mendukung penambahan sekolah baru di kemudian hari tanpa memerlukan perubahan struktur besar.
- **Keandalan Modul CBT**: data jawaban peserta yang sudah tersimpan lokal tidak boleh hilang meskipun sesi ujian terputus dalam durasi tertentu.
- **Keamanan**: sistem menerapkan kontrol akses berbasis peran (role-based access control) dan melindungi data sensitif siswa serta guru.
- **Ketersediaan**: sistem perlu tetap stabil saat CBT berlangsung serentak lintas sekolah dengan jumlah peserta besar.
- **Kompatibilitas**: antarmuka menargetkan dukungan browser modern berbasis Chromium sebagai target utama pengujian.

## 7. Asumsi dan Batasan
- Nama yayasan tidak disebutkan secara eksplisit di seluruh dokumen penelitian maupun laporan; digunakan istilah generik "Yayasan Pendidikan Mitra".
- Meskipun seluruh LMS dibangun, hanya Modul CBT (state recovery dan deteksi perilaku) yang dievaluasi secara akademik sebagai kontribusi Tugas Akhir; modul lain dibangun untuk kebutuhan fungsional proyek.
- Presensi harian diasumsikan sederhana, yaitu dilakukan per kelas setiap pagi.
- Satu sesi ujian CBT diasumsikan hanya diakses dari satu perangkat atau peramban aktif dalam satu waktu.
- Modul atau sistem lain yang mungkin dikerjakan mahasiswa lain dalam proyek yayasan yang sama (di luar LMS ini, misalnya PPDB atau keuangan) berada di luar cakupan dokumen ini; integrasi lintas sistem tersebut perlu disepakati terpisah dengan tim terkait.
- Data pengguna, rombel/kelas, mata pelajaran, dan tahun ajaran bersumber dari sistem MDM yang dikembangkan mahasiswa lain, disinkronkan secara berkala ke basis data lokal LMS; LMS ini tidak menyediakan antarmuka CRUD sendiri untuk data tersebut.
- Deteksi perilaku mencurigakan menggunakan ambang batas independen per sinyal (bukan skor komposit berbobot); setiap sinyal yang melewati ambang batasnya ditandai terpisah, dan guru yang menilai gabungan konteksnya secara manual.
- LMS diasumsikan hanya digunakan oleh jenjang SMP dan SMA dari total enam sekolah di bawah yayasan (PG, TK, SD, SMP, SMA, dan Boarding); jenjang lain tetap didaftarkan dalam skema data namun berstatus tidak aktif, untuk mengantisipasi perluasan penggunaan di masa depan tanpa perlu perubahan struktur data.

## 8. Arsitektur Teknis (Awal)
- **Backend**: Laravel dengan basis data MySQL, digunakan sebagai satu backend terpadu untuk seluruh modul.
- **Frontend**: React 19 dengan TypeScript, Tailwind CSS, dan shadcn/ui, dijalankan melalui Inertia sebagai satu kesatuan project dengan backend Laravel (bukan project frontend terpisah yang memanggil REST API internal). Pola ini dipakai konsisten di seluruh modul, bukan hanya Modul CBT.
- **Integrasi Data Induk**: LMS mengonsumsi REST API sistem MDM untuk data pengguna, rombel/kelas, mata pelajaran, dan tahun ajaran, kemudian menyinkronkannya secara berkala (atau via webhook bila tersedia) ke basis data lokal LMS. Modul-modul LMS beroperasi terhadap salinan lokal ini, bukan memanggil API MDM secara langsung tiap kali dibutuhkan, agar tidak bergantung pada ketersediaan sistem MDM secara real-time.
- **Realtime/Broadcasting**: Laravel Reverb untuk WebSocket, digunakan khusus untuk Dashboard Monitoring pada Modul CBT.
- **Arsitektur Data**: direkomendasikan pola multi-tenant (basis data bersama dengan penanda tenant per sekolah), sehingga admin yayasan dapat melakukan agregasi lintas sekolah tanpa duplikasi basis data.
- **Autentikasi**: satu sistem login terpadu untuk seluruh modul LMS, memverifikasi identitas berdasarkan data pengguna yang telah disinkronkan dari MDM.
- **Penyimpanan Sisi Klien**: IndexedDB/Local Storage, digunakan khusus untuk mekanisme state recovery pada Modul CBT.

Rincian arsitektur ini masih bersifat awal dan akan diperbarui begitu detail teknis dari tim proyek yayasan, termasuk kontrak API sistem MDM, dikonfirmasi lebih lanjut.

## 9. Skema Data Utama

Berikut gambaran awal entitas data utama di seluruh sistem, sebagai dasar perancangan basis data lebih lanjut.

**Tabel 2. Ringkasan Entitas Data Utama LMS**

| Entitas | Deskripsi Singkat |
|---|---|
| Sekolah (`schools`) | Salinan hasil sinkronisasi dari MDM, mencakup atribut jenjang (PG/TK/SD/SMP/SMA/Boarding) dan status aktif pada LMS, menjadi dasar penanda tenant pada arsitektur multi-tenant |
| Pengguna (`users`) | Salinan hasil sinkronisasi dari MDM untuk seluruh peran, terhubung ke sekolah tertentu kecuali Admin Yayasan |
| Kelas (`classes`) | Salinan hasil sinkronisasi dari MDM, termasuk wali kelas dan daftar siswa |
| Mata Pelajaran (`subjects`) | Salinan hasil sinkronisasi dari MDM, beserta alokasinya ke kelas |
| Presensi (`attendance`) | Catatan kehadiran harian siswa per kelas |
| Bank Soal (`question_bank`) | Kumpulan soal pilihan ganda dan esai, dikelompokkan per mata pelajaran dan jenis ujian |
| Sesi Ujian (`exam_sessions`) | Satu instansi pengerjaan ujian oleh satu peserta melalui Modul CBT, mencakup jenis ujian dan status |
| Jawaban (`exam_answers`) | Jawaban peserta per soal pada Modul CBT, dengan status sinkronisasi |
| Log Kejadian Anomali (`suspicious_events`) | Catatan kejadian perilaku mencurigakan pada Modul CBT, termasuk jenis sinyal dan ambang batas yang terlampaui |
| Ambang Batas Deteksi (`detection_thresholds`) | Menyimpan nilai ambang batas untuk masing-masing jenis sinyal deteksi pada Modul CBT |
| Nilai Akhir (`final_grades`) | Rekapitulasi nilai akhir siswa dari berbagai komponen penilaian |

Rincian struktur tabel, relasi antarentitas, dan atribut lengkap akan dijabarkan lebih lanjut pada tahap perancangan sistem, khususnya untuk entitas terkait Modul CBT yang menjadi fokus penelitian.

## 10. Peta Modul dan Prioritas Pengembangan

Urutan pengembangan berikut disusun untuk memastikan fondasi sistem tersedia lebih dulu sebelum modul yang lebih kompleks (CBT) dibangun, mengingat CBT membutuhkan data pengguna, kelas, dan bank soal yang sudah tersedia.

- **Fase 0**: Lapisan integrasi/sinkronisasi dengan sistem MDM, sekaligus fondasi autentikasi yang bergantung pada data tersebut.
- **Fase 1**: Manajemen Presensi dan Manajemen Bank Soal Induk, yang sudah dapat memanfaatkan data pengguna dan kelas hasil sinkronisasi.
- **Fase 2**: Modul CBT, dialokasikan waktu pengembangan lebih besar karena juga menjadi objek penelitian Tugas Akhir.
- **Fase 3**: Kalkulasi Nilai Akhir dan pelaporan.
- **Fase 4**: Pengujian terintegrasi seluruh sistem, dilanjutkan pengujian kuantitatif khusus Modul CBT untuk keperluan Tugas Akhir.

## 11. Metrik Keberhasilan dan Kriteria Evaluasi

**Metrik sistem secara umum:**
- Seluruh modul berfungsi terintegrasi dari ujung ke ujung, misalnya presensi tercatat, nilai ujian terhitung, hingga rapor dalam format Excel berhasil dihasilkan.
- Isolasi data antar sekolah berjalan sesuai rancangan multi-tenant.

**Metrik khusus Modul CBT (untuk evaluasi akademik Tugas Akhir):**
- Tingkat keberhasilan pemulihan jawaban peserta setelah simulasi gangguan koneksi.
- Akurasi deteksi tiap sinyal perilaku mencurigakan, diukur melalui precision, recall, dan tingkat false positive per jenis sinyal, berdasarkan skenario ujian simulasi dengan pelanggaran terkontrol.
- Ketepatan nilai ambang batas yang ditentukan, diuji dengan membandingkan hasil penandaan sistem terhadap penilaian manual pengawas pada skenario simulasi yang sama.

## 12. Item Terbuka (Perlu Konfirmasi Lanjutan)
- Detail kebutuhan presensi yang lebih spesifik (per jam pelajaran atau per hari) masih perlu dikonfirmasi ke pihak yayasan.
- Detail teknis stack final, seperti kebutuhan Redis untuk scaling broadcasting, masih menunggu informasi lebih lanjut dari tim proyek.
- Nilai ambang batas final untuk masing-masing sinyal deteksi belum ditentukan; perlu kajian literatur tambahan dan/atau uji coba internal.
- Perlu klarifikasi apakah "Boarding" merupakan jenjang/sekolah tersendiri dengan siswa dan kurikulum sendiri, atau program asrama yang menaungi sebagian siswa SMP/SMA.
- Batas toleransi durasi offline yang masih dianggap dapat dipulihkan pada Modul CBT belum ditentukan.
- Kebutuhan dukungan perangkat mobile untuk keseluruhan LMS belum dikonfirmasi.
- Skema integrasi dengan sistem lain di luar LMS ini (bila dikerjakan mahasiswa lain dalam proyek yayasan yang sama) belum disepakati.
- Kontrak API sistem MDM (autentikasi, endpoint, mekanisme incremental sync/webhook, rate limit) belum dikonfirmasi ke pengembang sistem MDM; lihat dokumen pertanyaan API contract terpisah.
