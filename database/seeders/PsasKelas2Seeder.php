<?php

namespace Database\Seeders;

use App\Models\Material;
use App\Models\Subject;
use Illuminate\Database\Seeder;

/**
 * Materi PSAS Kelas 2 (7-10 Desember 2026), dari kisi-kisi yang dibagikan Bu Erna lewat WA.
 *
 * Tiap materi berisi dua bagian:
 *   - "Kisi-kisi": disalin dari pesan guru, tidak diubah.
 *   - "Ringkasan pendukung": fakta dasar supaya AI punya bahan untuk kunci jawaban
 *     (prompt generator hanya boleh memakai fakta yang tertulis di materi).
 *     Bagian ini perlu dicek guru dengan buku paket sebelum soal disetujui.
 *
 * Nama materi diawali "Kls 2 -" karena materi disimpan per mapel, bukan per kelas,
 * sehingga tidak tercampur dengan materi kelas 4.
 * Aman dijalankan berulang (updateOrCreate per mapel + nama).
 *
 * Jalankan: php artisan db:seed --class=PsasKelas2Seeder
 */
class PsasKelas2Seeder extends Seeder
{
    /** Nama mapel yang dicari dulu (nama pertama dipakai bila belum ada). */
    private const SUBJECTS = [
        'pai' => ['Pendidikan Agama Islam dan Budi Pekerti', 'Pendidikan Agama Islam', 'PAI', 'PAIBP', 'Agama Islam'],
        'pjok' => ['PJOK', 'Pendidikan Jasmani, Olahraga, dan Kesehatan', 'Penjas'],
        'bindo' => ['Bahasa Indonesia', 'B. Indonesia'],
        'pancasila' => ['Pendidikan Pancasila', 'Pancasila', 'PPKn'],
        'english' => ['Bahasa Inggris', 'Fun English', 'B. Inggris'],
        'sbdp' => ['Seni Budaya dan Prakarya', 'SBdP'],
        'mtk' => ['Matematika'],
        'sunda' => ['Bahasa Sunda', 'B. Sunda'],
    ];

    public function run(): void
    {
        foreach ($this->materials() as $key => $items) {
            $subject = $this->subject($key);

            foreach ($items as $name => $description) {
                Material::updateOrCreate(
                    ['subject_id' => $subject->id, 'name' => $name],
                    ['description' => trim($description)]
                );
            }
        }
    }

    private function subject(string $key): Subject
    {
        $names = self::SUBJECTS[$key];

        foreach ($names as $name) {
            $found = Subject::whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
            if ($found) {
                return $found;
            }
        }

        return Subject::create(['name' => $names[0]]);
    }

    private function materials(): array
    {
        return [
            'pai' => [
                'Kls 2 - Surah An-Nas dan Asmaulhusna' => <<<'TXT'
Kisi-kisi:
1. Hafal urutan ayat surah An-Nas.
2. Arti asmaulhusna Al-Hafiz, Al-Wali, Al-'Alim, dan Al-Khabir.

Ringkasan pendukung (cek dengan buku paket):
- Surah An-Nas adalah surah ke-114 (surah terakhir) dalam Al-Qur'an, terdiri dari 6 ayat, artinya "Manusia".
- Urutan ayat: (1) Qul a'udzu birabbin-nas, (2) Malikin-nas, (3) Ilahin-nas, (4) Min syarril-waswasil-khannas, (5) Alladzi yuwaswisu fi shudurin-nas, (6) Minal-jinnati wan-nas.
- Al-Hafiz: Allah Maha Memelihara/Menjaga.
- Al-Wali: Allah Maha Melindungi.
- Al-'Alim: Allah Maha Mengetahui.
- Al-Khabir: Allah Maha Teliti (Maha Mengetahui hal yang tersembunyi).
TXT,
                'Kls 2 - Perilaku Terpuji' => <<<'TXT'
Kisi-kisi:
1. Arti berperilaku terpuji (sayang sesama, empati, jujur, dan bertutur kata lemah lembut).
2. Contoh sikap terpuji (sayang sesama, empati, jujur, dan bertutur kata lembut).

Ringkasan pendukung (cek dengan buku paket):
- Perilaku terpuji adalah perbuatan baik yang disukai Allah dan sesama.
- Sayang sesama: menyayangi teman, keluarga, dan makhluk Allah, contohnya berbagi bekal dan menolong teman.
- Empati: ikut merasakan perasaan orang lain, contohnya menghibur teman yang sedih atau menjenguk teman yang sakit.
- Jujur: berkata dan berbuat sesuai kenyataan, contohnya mengakui kesalahan dan mengembalikan barang temuan.
- Bertutur kata lemah lembut: berbicara dengan sopan dan pelan, contohnya mengucapkan tolong, maaf, dan terima kasih.
TXT,
                'Kls 2 - Azan dan Ikamah' => <<<'TXT'
Kisi-kisi:
1. Arti azan dan ikamah.

Ringkasan pendukung (cek dengan buku paket):
- Azan adalah panggilan untuk memberi tahu bahwa waktu salat sudah tiba. Orang yang mengumandangkan azan disebut muazin.
- Ikamah adalah seruan tanda salat berjamaah akan segera dimulai.
- Arti lafaz: Allahu Akbar = Allah Maha Besar; Asyhadu alla ilaha illallah = aku bersaksi tiada Tuhan selain Allah; Asyhadu anna Muhammadar Rasulullah = aku bersaksi Nabi Muhammad utusan Allah; Hayya 'alash-shalah = marilah salat; Hayya 'alal-falah = marilah menuju kemenangan; La ilaha illallah = tiada Tuhan selain Allah.
- Pada azan subuh ada tambahan Ash-shalatu khairum minan-naum = salat lebih baik daripada tidur.
- Pada ikamah ada Qad qamatish-shalah = salat akan segera didirikan.
TXT,
                'Kls 2 - Kisah Nabi Nuh a.s.' => <<<'TXT'
Kisi-kisi:
1. Mengetahui kisah Nabi Nuh a.s.
2. Contoh meneladani sifat Nabi Nuh a.s. (sabar dan kerja keras).

Ringkasan pendukung (cek dengan buku paket):
- Nabi Nuh a.s. berdakwah mengajak kaumnya menyembah Allah dalam waktu yang sangat lama, tetapi hanya sedikit yang beriman.
- Allah memerintahkan Nabi Nuh membuat kapal besar. Kaumnya mengejek, tetapi Nabi Nuh tetap sabar dan terus bekerja keras.
- Allah menurunkan banjir besar. Orang beriman dan hewan berpasangan selamat di kapal. Kan'an, anak Nabi Nuh yang tidak beriman, tenggelam.
- Meneladani sabar: tidak marah ketika diejek teman, tetap tenang saat menghadapi kesulitan.
- Meneladani kerja keras: rajin belajar, menyelesaikan tugas sampai selesai, tidak mudah menyerah.
TXT,
            ],
            'pjok' => [
                'Kls 2 - Macam-macam Gerak' => <<<'TXT'
Kisi-kisi:
1. Gerak lokomotor (pengertian, contoh).
2. Gerak non-lokomotor (pengertian, contoh).
3. Gerak manipulatif (pengertian, contoh).

Ringkasan pendukung (cek dengan buku paket):
- Gerak lokomotor: gerak berpindah tempat. Contoh: berjalan, berlari, melompat, meloncat, merayap.
- Gerak non-lokomotor: gerak di tempat, tanpa berpindah tempat. Contoh: membungkuk, memutar badan, mengayun lengan, menekuk lutut, menoleh.
- Gerak manipulatif: gerak menggunakan alat/benda. Contoh: melempar bola, menangkap bola, menendang bola, memantulkan bola, memukul bola.
TXT,
                'Kls 2 - Latihan Kekuatan Otot' => <<<'TXT'
Kisi-kisi:
1. Push-up = melatih kekuatan tangan.
2. Sit-up = melatih kekuatan perut.

Ringkasan pendukung (cek dengan buku paket):
- Push-up: badan telungkup lurus, kedua tangan menopang di lantai, lalu badan diturunkan dan dinaikkan dengan menekuk dan meluruskan lengan. Melatih otot tangan/lengan.
- Sit-up: berbaring telentang, lutut ditekuk, lalu badan diangkat ke posisi duduk dan kembali berbaring. Melatih otot perut.
- Lakukan pemanasan sebelum latihan dan pendinginan sesudahnya.
TXT,
            ],
            'bindo' => [
                'Kls 2 - Kalimat Perintah dan Tanda Seru' => <<<'TXT'
Kisi-kisi:
1. Penggunaan tanda (!) dalam kalimat perintah.

Ringkasan pendukung (cek dengan buku paket):
- Kalimat perintah adalah kalimat yang berisi suruhan atau permintaan agar orang lain melakukan sesuatu.
- Kalimat perintah diakhiri tanda seru (!).
- Kata perintah sering memakai akhiran -lah, contohnya: "Buanglah sampah pada tempatnya!", "Tutuplah pintu itu!".
TXT,
                'Kls 2 - Rambu Lalu Lintas' => <<<'TXT'
Kisi-kisi:
1. Mengenal dan membaca simbol dari rambu-rambu lalu lintas.

Ringkasan pendukung (cek dengan buku paket):
- Lampu lalu lintas: merah = berhenti, kuning = hati-hati/bersiap, hijau = boleh jalan.
- Rambu dilarang parkir: huruf P dicoret garis merah.
- Rambu dilarang berhenti: huruf S dicoret.
- Rambu tempat penyeberangan orang (zebra cross): gambar orang berjalan di atas garis-garis.
- Rambu larangan umumnya berbentuk lingkaran dengan tepi merah; rambu petunjuk umumnya berwarna biru.
TXT,
                'Kls 2 - Kata Baru' => <<<'TXT'
Kisi-kisi:
1. Mengenal istilah kata baru (mendiang, usang, noken, stop kontak, pecah belah).

Ringkasan pendukung (cek dengan buku paket):
- Mendiang: sebutan untuk orang yang sudah meninggal dunia.
- Usang: sudah lama, sudah tua, atau tidak terpakai lagi.
- Noken: tas tradisional khas Papua yang dibuat dari serat kayu atau anyaman, dibawa dengan dikaitkan di kepala.
- Stop kontak: tempat colokan listrik di dinding.
- Pecah belah: barang yang mudah pecah, seperti piring, gelas, dan mangkuk dari kaca atau keramik.
TXT,
                'Kls 2 - Kalimat Aktif, Pasif, dan SPO' => <<<'TXT'
Kisi-kisi:
1. Menulis kalimat aktif dan pasif.
2. Membuat kalimat SPO: subjek (pelaku), predikat (kata kerja), objek (kata benda).

Ringkasan pendukung (cek dengan buku paket):
- Kalimat aktif: subjek melakukan pekerjaan, predikat biasanya berawalan me-. Contoh: "Ibu menyiram tanaman di kebun."
- Kalimat pasif: subjek dikenai pekerjaan, predikat biasanya berawalan di-. Contoh: "Tanaman disiram Ibu di kebun."
- Contoh mengubah pasif ke aktif: "Donat itu dibuat Kakak tadi pagi." menjadi "Kakak membuat donat itu tadi pagi."
- Subjek (S) = pelaku, contoh: Adik, Ayah, Kucing.
- Predikat (P) = kata kerja, contoh: makan, membaca, menendang.
- Objek (O) = kata benda yang dikenai pekerjaan, contoh: nasi, buku, bola.
- Contoh kalimat SPO: "Adik (S) membaca (P) buku (O)."
TXT,
            ],
            'pancasila' => [
                'Kls 2 - Aturan di Rumah' => <<<'TXT'
Kisi-kisi:
1. Mengetahui arti aturan dan jenis aturan tertulis dan tidak tertulis di rumah.
2. Mengetahui contoh aturan di rumah.

Ringkasan pendukung (cek dengan buku paket):
- Aturan adalah petunjuk tentang apa yang boleh dan tidak boleh dilakukan agar hidup tertib, aman, dan nyaman.
- Aturan tertulis: aturan yang ditulis, misalnya jadwal piket di rumah yang ditempel atau tulisan "Lepas sepatu sebelum masuk".
- Aturan tidak tertulis: aturan yang tidak ditulis tetapi tetap harus ditaati, misalnya meminta izin sebelum bermain dan berpamitan saat pergi.
- Contoh aturan di rumah: bangun pagi, merapikan tempat tidur, makan bersama, membuang sampah pada tempatnya, belajar pada waktunya, tidur tepat waktu.
TXT,
                'Kls 2 - Garuda Pancasila dan Simbol Sila' => <<<'TXT'
Kisi-kisi:
1. Mengetahui lambang negara Burung Garuda serta simbol dan bunyi sila-sila Pancasila.
2. Mengetahui contoh sikap dan makna pengamalan sila-sila Pancasila pada kehidupan sehari-hari.

Ringkasan pendukung (cek dengan buku paket):
- Lambang negara Indonesia adalah Garuda Pancasila, dengan semboyan Bhinneka Tunggal Ika (berbeda-beda tetapi tetap satu).
- Sila 1: Ketuhanan Yang Maha Esa, simbol bintang. Contoh: rajin beribadah, menghormati teman yang berbeda agama.
- Sila 2: Kemanusiaan yang adil dan beradab, simbol rantai. Contoh: menolong teman, tidak mengejek.
- Sila 3: Persatuan Indonesia, simbol pohon beringin. Contoh: bermain dengan semua teman tanpa membeda-bedakan.
- Sila 4: Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan, simbol kepala banteng. Contoh: musyawarah memilih ketua kelas.
- Sila 5: Keadilan sosial bagi seluruh rakyat Indonesia, simbol padi dan kapas. Contoh: berbagi dengan adil, tidak serakah.
TXT,
                'Kls 2 - Pahlawan Perumus Pancasila' => <<<'TXT'
Kisi-kisi:
1. Mengetahui nama-nama pahlawan perumus Pancasila.
2. Mengetahui sikap meneladani pahlawan Pancasila.

Ringkasan pendukung (cek dengan buku paket):
- Tokoh yang mengusulkan rumusan dasar negara: Mr. Muhammad Yamin, Mr. Soepomo, dan Ir. Soekarno.
- Ir. Soekarno menyampaikan pidato tentang Pancasila pada 1 Juni 1945, yang diperingati sebagai Hari Lahir Pancasila.
- Meneladani pahlawan: cinta tanah air, rajin belajar, berani menyampaikan pendapat dengan sopan, mau bermusyawarah, dan bekerja sama.
TXT,
            ],
            'english' => [
                'Kls 2 - Fun English Chapter 3: Body and Possession' => <<<'TXT'
Kisi-kisi:
1. Part of body, describing animals and describing people.
2. Possession (have got, has got). Ex: What has she got? She has got a veil.
3. Has he got glasses? Yes, he has.
4. Complete the missing word / fill in the blank with possession. Ex: He has got glasses. I have got brown hair.
5. Arrange the following jumbled words. Ex: hasn't - She - got - hair - curly (She hasn't got curly hair).

Ringkasan pendukung (cek dengan buku paket):
- Parts of body: head, hair, eyes, ears, nose, mouth, hands, legs, feet.
- I / You / We / They + have got. He / She / It + has got.
- Negative: haven't got / hasn't got. Question: Have you got...? Has he got...?
- Short answers: Yes, he has. / No, he hasn't. Yes, I have. / No, I haven't.
- Describing people: long hair, short hair, curly hair, straight hair, brown hair, glasses.
TXT,
                'Kls 2 - Fun English Chapter 4 & 5: Animals and Clothes' => <<<'TXT'
Kisi-kisi:
1. Vocabulary of animals.
2. Describing animals.
3. Vocabulary of clothes.
4. To know about possessive adjective (my, our, their, her, his, its, your). Ex: I am buying shoes, my shoes are blue. She is wearing a dress, her dress is beautiful. They are wearing sweaters, their sweaters are white.
5. Subject pronouns (I, you, we, they, he, she, it) and their possessive adjectives (my, your, our, their, his, her, its).

Ringkasan pendukung (cek dengan buku paket):
- Animals: cat, dog, rabbit, bird, fish, elephant, giraffe, monkey, cow, duck.
- Describing animals: big, small, long tail, long neck, four legs, two wings.
- Clothes: shirt, T-shirt, dress, skirt, trousers, sweater, jacket, hat, shoes, socks.
- I - my, you - your, we - our, they - their, he - his, she - her, it - its.
TXT,
            ],
            'sbdp' => [
                'Kls 2 - Seni Teater' => <<<'TXT'
Kisi-kisi:
1. Pengertian seni teater.
2. Teater dilakukan oleh seorang seniman.
3. Pantomim.
4. Suara-suara tiruan.

Ringkasan pendukung (cek dengan buku paket):
- Seni teater adalah seni pertunjukan yang menampilkan cerita lewat gerak, suara, dan ekspresi di atas panggung.
- Orang yang memerankan tokoh dalam teater disebut pemain/aktor (seniman teater).
- Pantomim adalah pertunjukan tanpa kata-kata, hanya memakai gerak tubuh dan ekspresi wajah. Pemain pantomim biasanya berwajah putih.
- Suara tiruan adalah suara yang dibuat untuk menirukan bunyi di sekitar, misalnya suara hewan (meong, guk-guk, kukuruyuk), suara kendaraan, atau suara hujan.
TXT,
                'Kls 2 - Seni Tari' => <<<'TXT'
Kisi-kisi:
1. Pengertian tema tari.
2. Macam-macam tema tari.
3. Jenis-jenis rangsang tari dan bagian tubuh yang digunakan.
4. 3 hal yang digunakan untuk membuat gerak tari: ruang (tinggi, sedang, rendah), tenaga, waktu.
5. Gerak di tempat, gerak berpindah tempat dan bagian tubuh yang menyebabkan berpindah tempat.

Ringkasan pendukung (cek dengan buku paket):
- Tema tari adalah gagasan atau ide pokok yang ingin disampaikan lewat tarian, misalnya tema binatang, alam, kegiatan sehari-hari, atau kepahlawanan.
- Rangsang tari adalah hal yang memunculkan ide gerak, misalnya rangsang visual (melihat), rangsang dengar (mendengar musik/bunyi), dan rangsang gagasan.
- Unsur gerak tari: ruang (level tinggi, sedang, rendah), tenaga (kuat atau lemah), dan waktu (cepat atau lambat).
- Gerak di tempat: gerak tanpa berpindah, misalnya menggerakkan tangan, kepala, dan badan.
- Gerak berpindah tempat: gerak yang membuat penari berpindah posisi; bagian tubuh yang menyebabkan berpindah tempat adalah kaki.
TXT,
            ],
            'mtk' => [
                'Kls 2 - Bilangan Cacah' => <<<'TXT'
Kisi-kisi:
1. Bilangan cacah: membaca dan menuliskan, mengurutkan, nilai tempat, membandingkan bilangan cacah.
2. Penjumlahan dan pengurangan bilangan cacah: garis bilangan, bersusun, pasangan bilangan, soal cerita.

Ringkasan pendukung (cek dengan buku paket):
- Bilangan cacah dimulai dari 0: 0, 1, 2, 3, dan seterusnya. Untuk kelas 2, bilangan sampai ratusan.
- Membaca dan menulis: 245 dibaca "dua ratus empat puluh lima".
- Nilai tempat: pada 245, angka 2 bernilai 200 (ratusan), angka 4 bernilai 40 (puluhan), angka 5 bernilai 5 (satuan).
- Membandingkan memakai tanda > (lebih dari), < (kurang dari), = (sama dengan).
- Mengurutkan dari terkecil ke terbesar (naik) atau dari terbesar ke terkecil (turun).
- Penjumlahan pada garis bilangan melompat ke kanan; pengurangan melompat ke kiri.
- Penjumlahan dan pengurangan bersusun dihitung mulai dari satuan, lalu puluhan, lalu ratusan.
TXT,
                'Kls 2 - Bangun Datar dan Bangun Ruang' => <<<'TXT'
Kisi-kisi:
1. Bangun datar dan bangun ruang (plane & solid shape): nama-namanya dalam bahasa Inggris, contoh barangnya.

Ringkasan pendukung (cek dengan buku paket):
- Bangun datar (plane shape): persegi = square (contoh: papan catur), persegi panjang = rectangle (contoh: pintu, buku), segitiga = triangle (contoh: penggaris segitiga), lingkaran = circle (contoh: jam dinding, uang logam).
- Bangun ruang (solid shape): kubus = cube (contoh: dadu), balok = cuboid (contoh: kotak susu, lemari), tabung = cylinder (contoh: kaleng, gelas), kerucut = cone (contoh: topi ulang tahun, cone es krim), bola = sphere (contoh: bola sepak), limas = pyramid.
TXT,
                'Kls 2 - Posisi Benda dan Pola' => <<<'TXT'
Kisi-kisi:
1. Posisi benda dan pola: posisi benda, macam-macam pola, membuat contoh polanya.

Ringkasan pendukung (cek dengan buku paket):
- Posisi benda: di atas, di bawah, di depan, di belakang, di samping kanan, di samping kiri, di antara, di dalam.
- Pola adalah susunan yang berulang dengan aturan tertentu.
- Macam pola: pola gambar/bentuk (segitiga, lingkaran, segitiga, lingkaran, ...), pola warna (merah, biru, merah, biru, ...), dan pola bilangan (2, 4, 6, 8, ...).
- Menentukan pola berikutnya dengan melihat bagian yang berulang.
TXT,
            ],
            'sunda' => [
                'Kls 2 - Beberesih jeung Pancen' => <<<'TXT'
Kisi-kisi:
1. Mengetahui contoh kegiatan "beberesih di imah jeung di sakola".
2. Mengetahui contoh "pancen di imah jeung di sakola".

Ringkasan pendukung (cek dengan buku paket):
- Beberesih = bersih-bersih. Contoh di imah (rumah): nyapu (menyapu), ngepel (mengepel), ngelapan kaca (mengelap kaca), ngaberesan kamar/ranjang (merapikan kamar/tempat tidur), miceun runtah (membuang sampah).
- Contoh di sakola (sekolah): piket kelas, nyapu kelas, miceun runtah kana tempatna (membuang sampah ke tempatnya), ngaberesan meja.
- Pancen = tugas/kewajiban. Pancen di imah: mantuan indung (membantu ibu), ngaberesan kaulinan (membereskan mainan). Pancen di sakola: diajar (belajar), piket, nyieun PR (mengerjakan PR).
TXT,
                'Kls 2 - Rohangan di Imah' => <<<'TXT'
Kisi-kisi:
1. Mengetahui ruangan-ruangan di rumah beserta fungsinya (dalam bahasa Sunda).

Ringkasan pendukung (cek dengan buku paket):
- Rohangan tamu (ruang tamu): tempat narima semah (menerima tamu).
- Rohangan tengah (ruang keluarga): tempat ngariung kulawarga (berkumpul keluarga).
- Kamar (kamar tidur): tempat sare (tidur).
- Dapur: tempat masak (memasak).
- Kamar mandi / jamban: tempat mandi.
- Rohangan dahar (ruang makan): tempat dahar (makan).
TXT,
                'Kls 2 - Hak, Kawajiban, jeung Pangalaman di Sakola' => <<<'TXT'
Kisi-kisi:
1. Memahami pengertian hak dan kewajiban.
2. Mengetahui contoh hak dan kewajiban murid di sekolah.
3. Mampu menuliskan pengalaman menyenangkan selama di sekolah.

Ringkasan pendukung (cek dengan buku paket):
- Hak: hal yang pantas kita terima. Kawajiban (kewajiban): hal yang harus kita lakukan.
- Conto hak murid: meunang pangajaran (mendapat pelajaran), ulin waktu reureuh (bermain saat istirahat), make fasilitas sakola (memakai fasilitas sekolah).
- Conto kawajiban murid: diajar (belajar), datang ulah telat (datang tidak terlambat), ngajaga kabersihan kelas (menjaga kebersihan kelas), hormat ka guru (hormat kepada guru).
- Pangalaman nu matak bungah (pengalaman menyenangkan) di sakola, misalnya: diajar babarengan, ulin jeung babaturan, ngiringan lomba.
TXT,
            ],
        ];
    }
}
