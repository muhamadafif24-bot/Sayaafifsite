import type {
  CapabilityItem,
  EditorialNote,
  ProjectCaseStudy,
  ProofMetric,
} from '../types/landing';

export const PROFILE = {
  handle: '@mafifnuruddin',
  fullName: 'Muhamad Afif Nuruddin, S.Pd',
  shortName: 'Afif',
  role: 'Pendidik & Perancang Media Belajar Interaktif',
  location: 'Indonesia',
  email: 'muhamad.afif24@gmail.com',
  heroLead: 'Halo, saya Muhamad Afif Nuruddin, S.Pd.',
  heroBio:
    'Saya seorang pendidik yang merancang media belajar berbasis web, simulasi visual, dan eksperimen antarmuka interaktif agar konsep kelas terasa hidup dan mudah dicoba langsung oleh siswa.',
  heroCtaPrompt:
    'Sentuh atau tarik kepala, badan, tangan, dan kakiku di tengah layar—atau tinggalkan email untuk catatan rutin dua mingguan:',
};

export const PRESS_MENTIONS = [
  { name: 'The Polygon Review', styleClass: 'font-editorial italic' },
  { name: 'RIGGED', styleClass: 'font-display font-extrabold tracking-widest uppercase' },
  { name: 'frameline', styleClass: 'font-display font-extrabold lowercase tracking-tighter' },
  { name: 'Keyframe Quarterly', styleClass: 'font-editorial' },
  { name: 'TOON/DAILY', styleClass: 'font-mono-num tracking-wider' },
  { name: 'Squash & Stretch', styleClass: 'font-editorial italic font-medium' },
];

export const PROOF_METRICS: ProofMetric[] = [
  {
    value: '9+ Tahun',
    label: 'Praktik Mengajar',
    context: 'Merancang alur belajar tatap muka dan kelas digital untuk jenjang dasar hingga menengah',
  },
  {
    value: '34 Modul',
    label: 'Media Interaktif',
    context: 'Simulasi browser, kanvas geometri, dan alat peraga visual yang langsung dipakai di kelas',
  },
  {
    value: '4.200+',
    label: 'Peserta Belajar',
    context: 'Siswa dan rekan guru yang mencoba instrumen ajar serta kuis eksploratif secara langsung',
  },
  {
    value: '60 FPS',
    label: 'Tanpa Instalasi',
    context: 'Setiap eksperimen berjalan ringan di browser ponsel maupun laptop sekolah tanpa aplikasi tambahan',
  },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    index: '01',
    title: 'Media Pembelajaran Interaktif',
    description:
      'Mengubah materi buku teks yang statis menjadi kanvas eksplorasi yang dapat digeser, ditarik, dan diuji sebab-akibatnya langsung oleh peserta didik.',
    deliverable: 'Simulasi web · lembar kerja digital · panduan guru',
  },
  {
    index: '02',
    title: 'Visualisasi 3D & Fisika Elastis',
    description:
      'Memanfaatkan WebGL2 dan fisika pegas sederhana untuk menjelaskan konsep gaya, elastisitas, topografi, serta ekspresi visual dengan respons sentuh yang intuitif.',
    deliverable: 'Shader kustom · interaksi multi-sentuh · ringan di ponsel',
  },
  {
    index: '03',
    title: 'Alur Evaluasi Formatif Bermain',
    description:
      'Menyusun kuis terhubung dengan objek visual agar siswa tidak sekadar menghafal definisi, melainkan menunjuk posisi dan menguji pemahaman konteks secara aktif.',
    deliverable: 'Kuis spasial · umpan balik seketika · tur terpandu',
  },
  {
    index: '04',
    title: 'Pendampingan & Lokakarya Pendidik',
    description:
      'Membantu guru meramu perangkat ajar kreatif yang kontekstual dengan kondisi perangkat di sekolah—mulai dari storyboard hingga siap ditayangkan di depan kelas.',
    deliverable: 'Sesi praktik · templat terbuka · konsultasi kurikulum',
  },
];

export const PROJECTS: ProjectCaseStudy[] = [
  {
    id: 'tarik-wajah',
    index: '01',
    title: 'Kanvas Ekspresi & Fisika Pegas "Tarik Wajah"',
    category: 'eksperimen-web',
    categoryLabel: 'Eksperimen WebGL',
    year: '2026',
    role: 'Konsep, Shader WebGL2 & Fisika Interaksi',
    summary:
      'Portofolio pembuka interaktif yang menggabungkan deformasi mesh 128x128 dengan hukum Hooke teredam dan shader rona pipi dinamis.',
    outcomeMetric: '4 titik sentuh simultan · respons pegas < 16ms',
    featured: true,
    context:
      'Halaman perkenalan pribadi sering kali terasa kaku dan seragam. Saya ingin pengunjung langsung merasakan cara saya mendekati teknologi pendidikan: mengajak tangan ikut mencoba sebelum membaca paragraf panjang.',
    solution:
      'Dibangun dengan grid verteks terdeformasi Gaussian di WebGL2. Saat ditarik atau dicubit, simulasi pegas menghitung kecepatan lontaran secara real-time, mengubah ekspresi wajah, dan menurunkan indikator kesabaran seiring intensitas tarikan.',
    highlights: [
      'Mendukung sentuhan jari (mobile touch) dan kursor presisi sekaligus.',
      'Transisi ekspresi crossfade 90ms tanpa hentakan frame.',
      'Shader prosedural kemerahan kulit berdasarkan jarak regangan verteks.',
    ],
    accentColor: '#76ABAE',
    tools: ['WebGL2', 'GLSL ES 3.00', 'TypeScript', 'Spring Physics'],
  },
  {
    id: 'diorama-nusantara',
    index: '02',
    title: 'Diorama Bentang Alam & Rantai Ekonomi IPAS',
    category: 'media-ajar',
    categoryLabel: 'Media Ajar Kelas',
    year: '2026',
    role: 'Desain Materi IPAS & Arsitektur 3D',
    summary:
      'Peta 3D prosedural Indonesia dari puncak vulkanik hingga pesisir untuk memetakan adaptasi mata pencaharian dan rantai produksi-konsumsi.',
    outcomeMetric: '13 bentang alam · 25 aktivitas · mode AR kamera',
    context:
      'Siswa sekolah dasar kerap kesulitan membayangkan keterkaitan antara ketinggian wilayah (mdpl), hasil alam, dan pekerjaan masyarakat di sekitarnya hanya dari gambar dua dimensi.',
    solution:
      'Menyajikan pulau mini 3D yang bisa diputar 360 derajat lengkap dengan label ketinggian, tur terpandu 12 pemberhentian, serta kuis tunjuk lokasi langsung di atas medan 3D.',
    highlights: [
      'Materi terstruktur 4 bab inti plus tabel adaptasi ekosistem.',
      'Dukungan penampil AR lewat kamera dan ekspor model GLB.',
      'Suara narasi bawaan browser untuk membantu siswa pembaca pemula.',
    ],
    accentColor: '#FF5722',
    tools: ['WebGL2 Terrain', 'WebXR / Camera', 'GLB Exporter', 'Kurikulum IPAS'],
  },
  {
    id: 'portal-ajar',
    index: '03',
    title: 'Portal Ajar — Pusat Media Pembelajaran',
    category: 'media-ajar',
    categoryLabel: 'Media Ajar Kelas',
    year: '2026',
    role: 'Kurator & Pengembang Portal Belajar',
    summary:
      'Kumpulan media ajar interaktif, bahan presentasi kelas, dan tautan aktivitas belajar yang siap dibuka langsung oleh guru maupun siswa dari satu halaman.',
    outcomeMetric: 'Akses terpusat · siap pakai di kelas',
    context:
      'Guru dan siswa sering kesulitan mencari tautan media belajar yang tercecer di berbagai folder atau grup percakapan saat pelajaran akan dimulai.',
    solution:
      'Menghadirkan Portal Ajar sebagai etalase terpusat yang mengelompokkan media pembelajaran interaktif agar mudah ditemukan dan langsung dijalankan dari browser sekolah maupun ponsel.',
    highlights: [
      'Akses satu pintu untuk berbagai media ajar interaktif dan perangkat bantu kelas.',
      'Tampilan ringkas agar siswa dapat langsung menuju materi yang ditugaskan.',
      'Dapat dibuka langsung melalui tautan aplikasi web Portal Ajar SayaAfif Media.',
    ],
    accentColor: '#303841',
    tools: ['Portal Belajar', 'Media Ajar', 'Web App'],
    externalUrl: 'https://sayaafifmedia.ai.studio',
    externalLabel: 'Buka Portal Ajar',
  },
  {
    id: 'ritme-pecahan',
    index: '04',
    title: 'Papan Balok Pecahan & Perbandingan Senilai',
    category: 'eksperimen-web',
    categoryLabel: 'Eksperimen WebGL',
    year: '2025',
    role: 'Pengembang & Fasilitator Kelas',
    summary:
      'Antarmuka seret-dan-sejajarkan untuk membandingkan pecahan berpenyebut beda lewat panjang batang dan bunyi ketukan ritmis.',
    outcomeMetric: 'Dipakai di 18 sekolah mitra lokakarya',
    context:
      'Siswa sering keliru mengira 1/8 lebih besar dari 1/4 karena angka penyebutnya lebih besar.',
    solution:
      'Menyatukan panjang batang visual yang membelah otomatis dengan audio ketukan tempo pecahan menggunakan Web Audio API sehingga konsep proporsi terasa lewat mata dan telinga sekaligus.',
    highlights: [
      'Umpan balik audio ritmis presisi tanpa berkas suara eksternal.',
      'Mendukung penyamaan penyebut langkah demi langkah di layar.',
      'Ukuran berkas ringkas dan berjalan lancar offline di tablet sekolah.',
    ],
    accentColor: '#76ABAE',
    tools: ['Web Audio API', 'Drag & Snap', 'Micro-interaction'],
  },
  {
    id: 'admin-guru',
    index: '05',
    title: 'Admin Guru — Rencana Merdeka',
    category: 'media-ajar',
    categoryLabel: 'Administrasi Guru',
    year: '2026',
    role: 'Perancang & Pengembang Aplikasi Pendidik',
    summary:
      'Ruang kerja digital untuk membantu guru menyusun administrasi mengajar, perangkat ajar Kurikulum Merdeka, dan dokumentasi kelas secara ringkas.',
    outcomeMetric: 'Perangkat ajar · alur Kurikulum Merdeka',
    context:
      'Pendidik kerap menghabiskan banyak waktu merapikan dokumen perencanaan pembelajaran, modul ajar, dan catatan kelas yang tersebar di berbagai berkas terpisah.',
    solution:
      'Menghadirkan aplikasi Admin Guru berbasis web untuk merancang rencana pembelajaran Kurikulum Merdeka, mengelola administrasi mengajar, dan menjaga keteraturan arsip kelas dalam satu tempat.',
    highlights: [
      'Penyusunan rencana pembelajaran dan perangkat ajar Kurikulum Merdeka lebih terstruktur.',
      'Mendukung kebutuhan administrasi harian guru dari persiapan hingga evaluasi kelas.',
      'Langsung dapat dibuka dan dicoba melalui tautan aplikasi web Rencana Merdeka.',
    ],
    accentColor: '#FF5722',
    tools: ['Kurikulum Merdeka', 'Admin Guru', 'Web App'],
    externalUrl: 'https://rencanamerdeka-sayaafif.ai.studio',
    externalLabel: 'Buka Admin Guru',
  },
];

export const NOTES: EditorialNote[] = [
  {
    id: 'kenapa-tangan-harus-ikut-menyentuh',
    index: '01',
    title: 'Mengapa Tangan Siswa Perlu Menyentuh Konsep Lebih Dulu daripada Menghafal Definisi',
    date: '14 Nov 2026',
    readTime: '4 menit baca',
    topic: 'Pedagogi Interaktif',
    excerpt:
      'Saat layar mengizinkan rasa penasaran merusak dan meregangkan sesuatu—seperti wajah yang bisa ditarik ini—ingatan bekerja dua kali lebih rapat.',
    takeaway: 'Interaksi fisik kecil menurunkan ambang rasa takut salah di ruang kelas.',
    paragraphs: [
      'Di banyak ruang kelas, kesalahan diperlakukan seperti noda tinta merah yang harus segera disembunyikan. Akibatnya siswa ragu mencoba hipotesisnya sendiri dan memilih menunggu jawaban tunggal di papan tulis.',
      'Ketika saya merancang halaman perkenalan “tarik wajahku” ini, tujuannya sederhana: memberi izin kepada pengunjung untuk bersikap bermain-main sejak detik pertama. Tidak ada tombol instruksi yang panjang; hanya panah kecil bertuliskan pull my face dan indikator kesabaran yang bereaksi jujur.',
      'Prinsip yang sama selalu saya bawa ke media pembelajaran IPAS maupun Matematika. Biarkan siswa menarik, memutar, bahkan membuat simulasi bereaksi berlebihan dulu—dari rasa terkejut itulah pertanyaan “kenapa bisa begitu?” lahir secara alami.',
    ],
  },
  {
    id: 'teknologi-ringan-untuk-kelas-nyata',
    index: '02',
    title: 'Merancang Media Ajar Web yang Tetap Gesit di Proyektor dan Ponsel Sekolah',
    date: '28 Okt 2026',
    readTime: '5 menit baca',
    topic: 'Rekayasa Pembelajaran',
    excerpt:
      'Animasi yang mulus bukan kemewahan estetika; ia menentukan apakah diskusi kelas berjalan lancar atau buyar karena loading.',
    takeaway: 'Satu file ringan tanpa ketergantungan berat lebih bermanfaat daripada aplikasi canggih yang macet.',
    paragraphs: [
      'Koneksi internet di ruang kelas tidak pernah seideal di meja pengembang. Jika sebuah media ajar butuh unduhan puluhan megabita aset sebelum terbuka, momentum pembukaan pelajaran bisa langsung hilang.',
      'Karena itu sebagian besar eksperimen yang saya buat mengandalkan geometri prosedural, kanvas 2D, dan WebGL2 langsung tanpa pustaka raksasa. Warna, bayangan, serta gerak pegas dihitung di tempat sehingga sekali halaman termuat, seluruh simulasi berjalan lokal di perangkat guru atau siswa.',
      'Hasilnya bukan cuma lebih cepat dibuka, tetapi juga mudah dibagikan ulang lewat tautan sederhana saat lokakarya guru.',
    ],
  },
  {
    id: 'humor-dan-empati-dalam-antarmuka',
    index: '03',
    title: 'Menyelipkan Humor Kecil ke dalam Umpan Balik Belajar',
    date: '09 Okt 2026',
    readTime: '3 menit baca',
    topic: 'Desain Pengalaman',
    excerpt:
      'Indikator suasana hati dan wajah memerah bukan sekadar lelucon visual—ia membangun dialog dua arah antara layar dan pembelajar.',
    takeaway: 'Umpan balik yang hangat membuat eksplorasi mandiri terasa ditemani.',
    paragraphs: [
      'Saat wajah pada halaman ini terus-menerus ditarik melampaui batas elastisnya, rona kemerahan muncul di pipi lalu ke seluruh wajah sementara tingkat kesabarannya turun perlahan. Pengunjung hampir selalu tersenyum melihat layar merespons tingkah mereka.',
      'Dalam konteks belajar mandiri, sinyal umpan balik yang manusiawi membantu meredakan kebosanan. Ketika jawaban keliru muncul di kuis, kalimat penjelas yang tenang dan langsung menunjuk posisi konsep di layar jauh lebih efektif dibandingkan bunyi bel kesalahan yang kaku.',
    ],
  },
  {
    id: 'catatan-kurikulum-kontekstual',
    index: '04',
    title: 'Menjembatani Bentang Alam Nusantara dengan Pengalaman Sehari-hari Siswa',
    date: '19 Sep 2026',
    readTime: '6 menit baca',
    topic: 'Kurikulum & Materi',
    excerpt:
      'Belajar tentang dataran tinggi dan pesisir jauh lebih membekas ketika siswa bisa melihat rantai perjalanan garam serta sayuran ke meja makan.',
    takeaway: 'Konteks lokal mengubah hafalan peta menjadi pemahaman hidup.',
    paragraphs: [
      'Banyak murid di kota pesisir mengenal terasering hanya sebagai foto kalender, sementara murid di lereng pegunungan menganggap tambak garam sebagai konsep abstrak. Menggabungkan keduanya dalam satu diorama interaktif membuka percakapan lintas daerah.',
      'Dengan memetakan ketinggian tempat, jenis sumber daya alam, teknologi tradisional hingga modern, dan dampak lingkungan dalam satu alur terpadu, siswa melihat bahwa setiap wilayah saling bergantung lewat rantai produksi, distribusi, dan konsumsi.',
    ],
  },
];
