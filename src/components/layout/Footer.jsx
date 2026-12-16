
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import './layout.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <Link to="/" className="footer-logo">
          <span className="logo-icon">
            <BookOpen size={20} />
          </span>
          <span>Etika<span className="logo-highlight">Ku</span></span>
        </Link>

        <p className="footer-copyright">
          © 2026 EtikaKu. Mulai dari hal kecil, dampak besar.
        </p>

      </div>
    </footer>
  );
}

export default Footer;
