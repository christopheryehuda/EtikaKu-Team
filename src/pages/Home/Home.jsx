import { Link } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  Users,
  Flag,
  Star,
  Trophy,
  Clock,
  ShieldCheck,
  Heart,
  Scale,
  Globe,
  Lightbulb
} from 'lucide-react';

import heroImage from '../../assets/belajar.png';
import './home.css';

const features = [
  {
    title: 'Materi Edukasi',
    description: 'Wawasan praktis untuk mengambil keputusan yang lebih bijak.',
    icon: BookOpen,
    color: 'purple'
  },
  {
    title: 'Kuis Interaktif',
    description: 'Uji pemahamanmu lewat situasi yang mungkin kamu temui.',
    icon: ClipboardCheck,
    color: 'pink'
  },
  {
    title: 'Simulasi Kasus',
    description: 'Rasakan dampak dari setiap pilihan dalam situasi nyata.',
    icon: Users,
    color: 'cyan'
  },
  {
    title: 'Tantangan Harian',
    description: 'Ubah hal baik menjadi kebiasaan, satu langkah setiap hari.',
    icon: Flag,
    color: 'yellow'
  },
  {
    title: 'Poin & Pencapaian',
    description: 'Rayakan perjalananmu dengan poin dan lencana bermakna.',
    icon: Star,
    color: 'green'
  },
  {
    title: 'Leaderboard',
    description: 'Saling menyemangati bersama komunitas pembelajar etika.',
    icon: Trophy,
    color: 'orange'
  }
];

const values = [
  {
    title: 'Tanggung Jawab',
    description: 'Tuntaskan apa yang kamu mulai.',
    icon: ShieldCheck,
    color: 'blue'
  },
  {
    title: 'Kesopanan',
    description: 'Hargai siapa pun yang kamu temui.',
    icon: Heart,
    color: 'green'
  },
  {
    title: 'Kedisiplinan',
    description: 'Tepati waktu dan komitmenmu.',
    icon: Clock,
    color: 'orange'
  },
  {
    title: 'Toleransi',
    description: 'Beri ruang untuk perbedaan.',
    icon: Users,
    color: 'purple'
  },
  {
    title: 'Keadilan',
    description: 'Bersikap adil, tanpa pilih kasih.',
    icon: Scale,
    color: 'pink'
  },
  {
    title: 'Kepedulian',
    description: 'Peka dan hadir untuk sesama.',
    icon: Heart,
    color: 'cyan'
  },
  {
    title: 'Menghargai Hak Orang Lain',
    description: 'Hakmu penting, hak mereka juga.',
    icon: Globe,
    color: 'yellow'
  },
  {
    title: 'Kesadaran Moral',
    description: 'Pikirkan dampak sebelum bertindak.',
    icon: Lightbulb,
    color: 'green'
  },
  {
    title: 'Integritas',
    description: 'Tetap jujur, meski tak dilihat.',
    icon: ShieldCheck,
    color: 'orange'
  }
];

const steps = [
  {
    number: '01',
    title: 'Belajar',
    description: 'Pilih materi dan kenali nilai etikanya.'
  },
  {
    number: '02',
    title: 'Uji Pemahaman',
    description: 'Ikuti kuis dan jelajahi simulasi kasus.'
  },
  {
    number: '03',
    title: 'Praktikkan',
    description: 'Lakukan tantangan baik setiap hari.'
  }
];

function Home() {
  return (
    <div className="home-page">
      <header className="home-navbar">
        <div className="home-navbar-inner">
          <Link to="/" className="home-brand">
            <span className="brand-mark">
              <BookOpen size={21} strokeWidth={2.5} />
            </span>
            <span>EtikaKu</span>
          </Link>

          {/* Navbar khusus pengunjung yang belum login */}
          <div className="home-nav-actions">
            <Link to="/login" className="nav-login">Masuk</Link>
            <Link to="/register" className="nav-register">Daftar</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="home-hero home-container">
          <div className="hero-copy">
            <span className="eyebrow">KEBAIKAN KECIL, DAMPAK BESAR</span>
            <h1>Etika Dimulai dari Hal Kecil di Kehidupan Sehari-hari</h1>
            <p>
              Belajar memahami, berani memilih, dan terbiasa berbuat baik.
              Mulai perjalanan etikamu dengan cara yang seru dan bermakna.
            </p>

            <div className="hero-actions">
              <Link to="/register" className="button-orange">Mulai Belajar</Link>
            </div>

            <span className="hero-note">
              Gratis untuk semua • Belajar sesuai ritmemu
            </span>
          </div>

          <div className="hero-visual">
            <img
              src={heroImage}
              alt="Ilustrasi siswa belajar dan saling membantu"
            />
          </div>
        </section>

        <section className="home-container home-features" id="fitur">
          <div className="section-intro">
            <h2>Banyak cara untuk jadi lebih baik</h2>
            <p>Temukan pengalaman belajar yang dekat dengan keseharianmu.</p>
          </div>

          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article className="feature-card" key={feature.title}>
                  <div className={`feature-icon ${feature.color}`}>
                    <Icon size={19} />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="home-container values-section">
          <div className="values-heading">
            <h2>9 nilai, satu langkah lebih bermakna</h2>
            <p>Bukan sekadar dipahami. Nilai-nilai ini hidup dalam tindakan kita.</p>
          </div>

          <div className="values-grid">
            {values.map((value) => {
              const Icon = value.icon;
              return (
                <article className="value-card" key={value.title}>
                  <div className={`value-icon ${value.color}`}>
                    <Icon size={19} />
                  </div>
                  <h3>{value.title}</h3>
                  <p>{value.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="home-container steps-section" id="cara-belajar">
          <h2>Mulai dari tahu. Lanjut jadi terbiasa.</h2>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-item" key={step.number}>
                <strong>{step.number}</strong>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-container home-cta">
          <div>
            <h2>Versi terbaikmu dimulai hari ini.</h2>
            <p>Satu pelajaran kecil bisa membawa perubahan besar.</p>
          </div>
          <Link to="/register" className="cta-button">Mulai Perjalananmu</Link>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-inner">
          <Link to="/" className="footer-brand">
            <span className="brand-mark">
              <BookOpen size={21} strokeWidth={2.5} />
            </span>
            <span>EtikaKu</span>
          </Link>

          <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
