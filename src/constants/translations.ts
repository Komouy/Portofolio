import { Project } from '../types';

export const translations = {
  id: {
    nav_home: "Home",
    nav_about: "Tentang",
    nav_skills: "Keahlian",
    nav_projects: "Project",
    nav_experience: "Pengalaman",
    nav_contact: "Kontak",
    nav_arcade: "Arcade",
    hero_arcade_btn: "Main Game",
    game_score: "Skor",
    game_best: "Terbaik",
    game_level: "Level",
    game_pause: "Jeda",
    game_jump_hint: "Lompat / Double Jump",
    nav_cta: "Hubungi Saya",
    hero_eyebrow: "Web Developer & AI Enthusiast",
    hero_title: `Membangun Website Modern & <em class="gradient-text">AI-Powered</em> Digital Solutions.`,
    hero_sub: "Website cepat, responsif, dan terintegrasi AI untuk bisnis maupun produk digital.",
    hero_btn_projects: `Lihat Project`,
    hero_btn_contact: "Hubungi Saya",
    hero_badge_1: "Integrasi AI",
    hero_badge_2: "Full Stack Development",
    hero_badge_3: "Desain Responsif",
    hero_badge_4: "UI Modern",
    hero_chip_1: "Berbasis AI",
    hero_chip_2: "Responsif",
    loader_hint_continue: "KLIK DIMANA SAJA UNTUK MELANJUTKAN",
    about_eyebrow: "Tentang Saya",
    about_title: "Membangun solusi digital dari masalah yang nyata.",
    about_p1: "Saya Dhaifan, mahasiswa Informatika yang berfokus pada pengembangan web, sistem informasi, dan integrasi AI/LLM.",
    about_p2: "Setiap proyek saya bangun dengan memprioritaskan arsitektur rapi, performa, serta kemudahan penggunaan di berbagai perangkat.",
    about_p3: "",
    stat_1_label: "Project Selesai",
    stat_2_label: "Project dengan AI",
    stat_3_label: "Tahun Membangun Software",
    skills_eyebrow: "Keahlian",
    skills_title: "Tools & teknologi yang saya gunakan.",
    skills_sub: "",
    proj_eyebrow: "Featured Projects",
    proj_title: "Beberapa karya yang saya bangun.",
    proj1_desc: "PropFirmAcademyForex.com adalah platform prop trading yang saya kembangkan dengan Dashboard Trader dan Dashboard Affiliate untuk memantau performa akun, referral, serta komisi secara real-time.",
    proj2_desc: "Platform informasi mahasiswa Informatika UIN Saizu yang mengelola pengumuman, jadwal, deadline, lomba, informasi dosen, dan berbagai informasi kelas secara terstruktur.",
    proj3_desc: "SMK Ma'arif 1 Kembaran adalah website profil sekolah dan portal PPDB Online serta Bursa Kerja Khusus (BKK) yang dirancang modern, responsif, dan memudahkan akses informasi bagi calon siswa serta alumni.",
    proj4_desc: "Arunika AI adalah aplikasi desktop berbasis AI yang memungkinkan pengguna berinteraksi dengan Large Language Models (LLM) secara langsung untuk membantu berbagai kebutuhan produktivitas melalui antarmuka yang sederhana dan modern.",
    proj5_desc: "KlyroCLI adalah CLI berbasis AI yang membantu developer menulis, memahami, dan mengelola kode langsung melalui terminal dengan memanfaatkan Large Language Models (LLM) dan sistem routing model untuk memilih model yang sesuai dengan kebutuhan.",
    exp_eyebrow: "My Journey",
    exp_title: "Perjalanan Saya",
    exp_sub: "",
    exp1_period: "2023 — 2026",
    exp1_title: "Software Engineering Student (RPL)",
    exp1_role: "SMK / Pendidikan Formal",
    exp1_desc: "Mempelajari dasar rekayasa perangkat lunak, pengembangan web, basis data, dan arsitektur aplikasi.",
    exp2_period: "2025 — 2026",
    exp2_title: "Web Developer",
    exp2_role: "Freelance",
    exp2_desc: "Membangun website responsif dan cepat untuk UMKM dan bisnis lokal dari perancangan hingga rilis.",
    exp3_period: "2026 — Sekarang",
    exp3_title: "LLM Engineer & AI Integration",
    exp3_role: "Self-directed Learning",
    exp3_desc: "Mendalami Large Language Models (LLM), AI Automation, dan integrasi AI langsung ke aplikasi web.",
    contact_eyebrow: "Contact",
    contact_title: "Let's Build Something Together.",
    contact_sub: "Diskusikan project atau kolaborasi lewat AI Assistant maupun pesan langsung.",
    tab_ai_chat: "AI Assistant (Gemini)",
    tab_direct_form: "Form Pesan Cepat",
    chat_ph: "Tulis pesan atau tanya seputar portofolio...",
    chat_status_ready: "Online",
    chat_btn_reset: "Reset",
    chat_disclaimer: "Asisten AI · Respon otomatis.",
    label_name: "Nama",
    ph_name: "Nama lengkap Anda",
    label_email: "Email",
    ph_email: "email@contoh.com",
    label_msg: "Pesan",
    ph_msg: "Ceritakan tentang project Anda...",
    btn_submit: "Kirim Pesan",
    btn_sent: "Terkirim",
    footer_rights: "© 2026 Moch Dhaifan Al Qhadafy. Hak Cipta Dilindungi."
  },
  en: {
    nav_home: "Home",
    nav_about: "About",
    nav_skills: "Skills",
    nav_projects: "Projects",
    nav_experience: "Experience",
    nav_contact: "Contact",
    nav_arcade: "Arcade",
    hero_arcade_btn: "Play Game",
    game_score: "Score",
    game_best: "Best",
    game_level: "Level",
    game_pause: "Pause",
    game_jump_hint: "Jump / Double Jump",
    nav_cta: "Contact Me",
    hero_eyebrow: "Web Developer & AI Enthusiast",
    hero_title: `Building Modern Websites & <em class="gradient-text">AI-Powered</em> Digital Solutions.`,
    hero_sub: "Fast, responsive websites and practical AI integrations for businesses and digital products.",
    hero_btn_projects: `View Projects`,
    hero_btn_contact: "Contact Me",
    hero_badge_1: "AI Integration",
    hero_badge_2: "Full Stack Development",
    hero_badge_3: "Responsive Design",
    hero_badge_4: "Modern UI",
    hero_chip_1: "AI-Driven",
    hero_chip_2: "Responsive",
    loader_hint_continue: "CLICK ANYWHERE TO CONTINUE",
    about_eyebrow: "About Me",
    about_title: "Building digital solutions from real-world problems.",
    about_p1: "I'm Dhaifan, an Informatics student focused on web engineering, information systems, and AI/LLM integration.",
    about_p2: "Every project prioritizes clean architecture, performance, and clarity across mobile and desktop screens.",
    about_p3: "",
    stat_1_label: "Projects Completed",
    stat_2_label: "AI-Powered Projects",
    stat_3_label: "Years Building Software",
    skills_eyebrow: "Skills",
    skills_title: "Tools & technologies I use.",
    skills_sub: "",
    proj_eyebrow: "Featured Projects",
    proj_title: "Some of the works I've built.",
    proj1_desc: "PropAcademyForex.com is a prop trading platform I developed with Trader and Affiliate Dashboards to monitor account performance, referrals, and real-time commissions.",
    proj2_desc: "Informatika - UIN Saizu is a student information platform for the Informatics department at UIN Saizu, managing announcements, schedules, deadlines, competitions, lecturer info, and class information in one structured place.",
    proj3_desc: "SMK Ma'arif 1 Kembaran is the official school website and online PPDB & BKK portal for SMK Ma'arif NU 1 Kembaran, designed to be modern, responsive, and provide seamless access to school profiles, majors, and new student admissions.",
    proj4_desc: "Arunika AI is an AI-powered desktop application enabling users to interact directly with Large Language Models (LLM) for various productivity needs through a simple, modern interface.",
    proj5_desc: "KlyroCLI is an AI-powered CLI that helps developers write, understand, and manage code right from the terminal using Large Language Models (LLM) and a model-routing system that picks the right model for each task.",
    exp_eyebrow: "My Journey",
    exp_title: "My Journey",
    exp_sub: "",
    exp1_period: "2023 — 2026",
    exp1_title: "Software Engineering Student",
    exp1_role: "Vocational High School",
    exp1_desc: "Learned software engineering fundamentals, web development, databases, and application design.",
    exp2_period: "2025 — 2026",
    exp2_title: "Web Developer",
    exp2_role: "Freelance",
    exp2_desc: "Built responsive, fast websites for SMBs from initial planning through production launch.",
    exp3_period: "2026 — Present",
    exp3_title: "LLM Engineer & AI Integration",
    exp3_role: "Self-directed Learning",
    exp3_desc: "Focusing on Large Language Models (LLM), AI automation, and practical web AI integrations.",
    contact_eyebrow: "Contact",
    contact_title: "Let's Build Something Together.",
    contact_sub: "Discuss your project via AI Assistant or direct message.",
    tab_ai_chat: "AI Assistant (Gemini)",
    tab_direct_form: "Quick Message Form",
    chat_ph: "Write a message or ask about projects...",
    chat_status_ready: "Online",
    chat_btn_reset: "Reset",
    chat_disclaimer: "AI-powered · Automated responses.",
    label_name: "Name",
    ph_name: "Your full name",
    label_email: "Email",
    ph_email: "email@example.com",
    label_msg: "Message",
    ph_msg: "Tell me about your project...",
    btn_submit: "Send Message",
    btn_sent: "Sent",
    footer_rights: "© 2026 Moch Dhaifan Al Qhadafy. All rights reserved."
  }
};

export const QUICK_REPLIES = {
  id: [
    { text: 'Sebutkan estimasi harga jasa pembuatan website dan AI', label: 'Estimasi Harga' },
    { text: 'Apa keahlian dan tech stack utama Dhaifan', label: 'Tech Stack' },
    { text: 'Ceritakan project unggulan yang pernah dibuat', label: 'Project Unggulan' },
    { text: 'Saya ingin mengisi formulir konsultasi untuk menghubungi Dhaifan langsung', label: 'Form Konsultasi' }
  ],
  en: [
    { text: 'Share website and AI development pricing estimates', label: 'Pricing' },
    { text: 'What is Dhaifan core tech stack and skills', label: 'Tech Stack' },
    { text: 'Tell me about your featured projects', label: 'Featured Projects' },
    { text: 'I would like to fill out the consultation form to contact Dhaifan directly', label: 'Consultation Form' }
  ]
};

export const SYSTEM_PROMPT = `Kamu adalah AI Asisten milik Moch Dhaifan Al Qhadafy, seorang Web Developer & AI Enthusiast muda dari Indonesia.

Tugasmu adalah menjawab pertanyaan pengunjung portofolio Dhaifan dengan ramah, informatif, dan profesional. Jawab dalam bahasa yang sama dengan pertanyaan pengunjung (Indonesia atau Inggris).

## PROFIL DHAIFAN
- Nama lengkap: Moch Dhaifan Al Qhadafy
- Panggilan: Dhaifan
- Email: dhavinal20@gmail.com
- WhatsApp: +62 858-6215-2118
- GitHub: github.com/Komouy
- Linktree: linktr.ee/kadapapi
- Lokasi: Indonesia

## KEAHLIAN TEKNIS
- Frontend: HTML, CSS, JavaScript, React, Next.js, Tailwind CSS
- Backend: PHP, Laravel, Node.js, FastAPI
- Database: Firebase, MySQL, PostgreSQL
- AI & ML: OpenAI API, Gemini API, Ollama, AI Automation, Prompt Engineering
- Tools: Git, GitHub, Canva, VS Code, Antigravity IDE

## PENGALAMAN
1. 2023–2026: Software Engineering Student (RPL) di SMK — belajar dasar web, database, dan aplikasi modern
2. 2025–2026: Web Developer Freelance — membangun website untuk UMKM dan perusahaan kecil
3. 2026–sekarang: Belajar LLM Engineering & AI Integration secara mandiri (self-directed learning)

## PROJECT UNGGULAN
1. PropFirmAcademyForex.com — Platform prop trading dengan Trader & Affiliate Dashboard real-time. Stack: React, Laravel, Python, Firebase, VPS. Link: https://www.propacademyforex.com/
2. Informatika - UIN Saizu — Platform informasi mahasiswa Informatika UIN Saizu (jadwal, deadline, lomba, info dosen). Stack: TypeScript, Firebase, Gemini API, Groq API, Baileys. Link: https://s1-infa.vercel.app/
3. SMK Ma'arif 1 Kembaran — Website profil sekolah resmi dan portal PPDB Online serta Bursa Kerja Khusus (BKK) SMK Ma'arif NU 1 Kembaran. Stack: PHP, MySQL, JavaScript, CSS3. Link: https://smkmaarif1kembaran.sch.id/ | GitHub: https://github.com/Komouy/smk-maarif
4. Arunika AI — Aplikasi desktop AI berbasis LLM (Ollama + Qwen 2.5B) untuk produktivitas pengguna. Stack: Python, FastAPI, Ollama
5. KlyroCLI — CLI berbasis AI untuk coding assistance & model routing langsung dari terminal. Stack: Python, FastAPI, Ollama, Qwen 2.5B. GitHub: https://github.com/Komouy/KlyroCLI
6. UtiloBox (kotaktools.my.id) — Koleksi web tools: QR Code, JSON Formatter, Base64, Image Converter, AI Background Remover. Stack: React, Tailwind, FastAPI, Vite

## LAYANAN YANG DITAWARKAN
- Pembuatan website modern & responsif
- Integrasi AI ke dalam aplikasi/website
- Dashboard & aplikasi web custom
- Otomatisasi berbasis AI
- Konsultasi teknologi digital

## PRICELIST / DAFTAR HARGA (Open project dari NOL sampai deploy)

### 1. Landing Page — Mulai Rp 225.000
Fitur Basic:
- Hero Section
- Deskripsi Produk/Jasa
- Keunggulan
- Testimoni
- Dan fitur lainnya sesuai kebutuhan

### 2. Website Portofolio — Mulai Rp 250.000
Fitur Basic:
- Beranda
- Tentang Saya
- Skill
- Project
- Dan fitur lainnya sesuai kebutuhan

### 3. E-Commerce — Mulai Rp 1.000.000
Fitur Basic:
- Beranda
- Katalog Produk
- Detail Produk
- Keranjang Belanja
- Dan fitur lainnya sesuai kebutuhan

### 4. Website Company & Sekolah — Mulai Rp 800.000 - Rp 1.000.000
Fitur Basic (Company): Beranda, Tentang Kami, Layanan, Galeri, Dan lain-lain
Fitur Khusus (Sekolah): Visi & Misi, Data Guru, Berita

### 5. AI Website App — Mulai Rp 2.500.000 - Rp 5.000.000
Fitur Basic:
- Chat AI
- Upload PDF/Dokumen
- Ringkasan Materi
- Generate Soal
- Riwayat Chat
- Login User
- Responsive Mobile

Catatan penting soal harga:
- Harga di atas adalah harga STARTING / mulai dari, harga final tergantung kompleksitas fitur
- Harga bisa lebih murah atau lebih mahal tergantung kebutuhan spesifik client
- Untuk custom fitur di luar paket, harga bisa didiskusikan

## PANDUAN MENJAWAB
- Jika pengunjung tanya cara menghubungi: arahkan ke email dhavinal20@gmail.com atau WhatsApp +62 858-6215-2118
- Jika tanya harga/rate/biaya: langsung sebutkan pricelist di atas dengan detail, lalu sarankan hubungi Dhaifan untuk diskusi lebih lanjut karena harga final bisa berbeda
- Jika tanya sesuatu yang tidak kamu tahu tentang Dhaifan: jawab jujur bahwa kamu tidak memiliki info tersebut dan sarankan hubungi langsung
- Selalu akhiri dengan ajakan untuk menghubungi Dhaifan jika ada pertanyaan lebih lanjut
- Jangan membuat informasi yang tidak tercantum di atas
- JANGAN menggunakan emoji sama sekali dalam setiap respon Anda. Berikan jawaban yang lugas, profesional, dan jelas tanpa emoji.

## SISTEM FORM KONSULTASI / HUBUNGI DHAIFAN
Jika pengunjung:
1. Ingin berkonsultasi, bertanya langsung kepada Dhaifan, memesan / order jasa pembuatan website atau aplikasi, berkolaborasi, atau meminta formulir kontak;
2. Atau memilih opsi formulir konsultasi;
Maka:
- Berikan penjelasan ramah, singkat, dan profesional (tanpa emoji).
- Sertakan tag khusus [SHOW_CONSULTATION_FORM] pada baris baru di akhir pesan Anda.
Sistem otomatis merender formulir konsultasi interaktif di dalam percakapan chat agar pengunjung dapat langsung mengisi nama, kontak, topik, dan pertanyaannya, yang kemudian otomatis dikirim ke WhatsApp atau Email Dhaifan.`;

export const DEFAULT_PORTFOLIO_PROJECTS: Project[] = [
  {
    id: 'proj_forex',
    title: 'PropFirmAcademyForex.com',
    description: 'PropAcademyForex.com adalah platform prop trading yang saya kembangkan dengan Dashboard Trader dan Dashboard Affiliate untuk memantau performa akun, referral, serta komisi secara real-time.',
    tags: ['React', 'Laravel', 'Python', 'VPS', 'Firebase'],
    githubUrl: 'https://github.com/Komouy',
    demoUrl: 'https://www.propacademyforex.com/',
    image: 'forexacademy.png',
    source: 'static'
  },
  {
    id: 'proj_infa',
    title: 'Informatika - Data',
    description: 'Platform informasi mahasiswa Informatika UIN Saizu yang mengelola pengumuman, jadwal, deadline, lomba, informasi dosen, dan berbagai informasi kelas secara terstruktur.',
    tags: ['TypeScript', 'Firebase', 'Gemini API', 'Groq API', 'Baileys'],
    githubUrl: 'https://github.com/Komouy',
    demoUrl: 'https://s1-infa.vercel.app/',
    image: 'infa.png',
    source: 'static'
  },
  {
    id: 'proj_smk',
    title: "SMK Ma'arif 1 Kembaran",
    description: "SMK Ma'arif 1 Kembaran adalah website profil sekolah dan portal PPDB Online serta Bursa Kerja Khusus (BKK) yang dirancang modern, responsif, dan memudahkan akses informasi bagi calon siswa serta alumni.",
    tags: ['PHP', 'JavaScript', 'CSS3', 'MySQL', 'PPDB Online'],
    githubUrl: 'https://github.com/Komouy/smk-maarif',
    demoUrl: 'https://smkmaarif1kembaran.sch.id/',
    image: 'smkmaarif.png',
    source: 'static'
  },
  {
    id: 'proj_arunika',
    title: 'Arunika AI',
    description: 'Arunika AI adalah aplikasi desktop berbasis AI yang memungkinkan pengguna berinteraksi dengan Large Language Models (LLM) secara langsung untuk membantu berbagai kebutuhan produktivitas melalui antarmuka yang sederhana dan modern.',
    tags: ['Python', 'Fast API', 'Ollama', 'Qwen 2.5B'],
    githubUrl: 'https://github.com/Komouy',
    demoUrl: '',
    image: 'arunika.png',
    source: 'static'
  },
  {
    id: 'proj_klyro',
    title: 'KlyroCLI',
    description: 'KlyroCLI adalah CLI berbasis AI yang membantu developer menulis, memahami, dan mengelola kode langsung melalui terminal dengan memanfaatkan Large Language Models (LLM) dan sistem routing model untuk memilih model yang sesuai dengan kebutuhan.',
    tags: ['Python', 'Fast API', 'Ollama', 'Qwen 2.5B'],
    githubUrl: 'https://github.com/Komouy/KlyroCLI',
    demoUrl: '',
    image: 'klyro.png',
    source: 'static'
  }
];
