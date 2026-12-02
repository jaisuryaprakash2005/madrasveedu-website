import { Link } from 'react-router-dom'
import logoWhite from '../assets/logo-white.png'
import { MapPin, Phone } from './DetailIcons'

const POPULAR = ['Anna Nagar', 'Adyar', 'Velachery', 'OMR', 'T. Nagar', 'Tambaram', 'Porur', 'ECR']

const MailIcon = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
)

const SOCIAL = [
  {
    label: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=61594013548834',
    icon: (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    url: 'https://www.youtube.com/@Probridgeofficial',
    icon: (
      <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    url: 'https://www.instagram.com/probridgeofficial/?hl=en',
    icon: (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    label: 'X (Twitter)',
    url: 'https://x.com/Probbridge/status/2114328176268849582?s=20',
    icon: (
      <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/probridge-hr-714b19432/?isSelfProfile=true',
    icon: (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
]

const COMPANY_LINKS = [
  { label: 'About Us', to: '/about-us' },
  { label: 'Home', to: '/' },
  { label: 'Careers', to: '/careers' },
  { label: 'Contact Us', to: '/contact-us' },
  { label: 'Privacy Policy', to: '/privacy' },
]

const RESOURCE_LINKS = [
  { label: 'MadrasVeedu Guide', to: '/guide' },
  { label: 'Blogs & Articles', to: '/blogs' },
  { label: 'NRI Services', to: '/nri-services' },
  { label: 'How to Buy', to: '/how-to-buy' },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <img src={logoWhite} alt="MadrasVeedu.com" />
          <p>
            MadrasVeedu.com is Chennai&apos;s trusted real estate advisory platform, helping families find, buy, sell,
            and rent verified homes. From discovering the right property and scheduling site visits to documentation,
            home loans, and possession, we support you at every step.
          </p>
          <div className="footer-contact-list">
            <div className="footer-contact-row">
              <MapPin size={16} />
              <span>314, IT Plaza - Nadd Hessa, Dubai Silicon Oasis, Dubai &amp; Chennai</span>
            </div>
            <div className="footer-contact-row">
              <MailIcon />
              <a href="mailto:info@madrasveedu.com">info@madrasveedu.com</a>
            </div>
            <div className="footer-contact-row">
              <Phone size={15} />
              <span>
                <a href="tel:+919176663200">+91 9176663200</a> · Toll Free (9:30 AM to 6:30 PM)
              </span>
            </div>
          </div>
        </div>

        <div>
          <h4>Company</h4>
          {COMPANY_LINKS.map((item) => (
            <Link key={item.label} to={item.to}>{item.label}</Link>
          ))}
        </div>

        <div>
          <h4>Resources</h4>
          {RESOURCE_LINKS.map((item) => (
            <Link key={item.label} to={item.to}>{item.label}</Link>
          ))}
        </div>

        <div>
          <h4>Explore</h4>
          <Link to="/properties?listingType=sale">Property for Sale</Link>
          <Link to="/properties?listingType=rent">Property for Rent</Link>
          <Link to="/properties?propertyType=plot">Plots &amp; Land</Link>
          <Link to="/properties?propertyType=commercial_office,commercial_shop">Commercial</Link>
          <Link to="/post-property">Post Property Free</Link>
        </div>

        <div>
          <h4>Popular Localities</h4>
          <div className="footer-tags">
            {POPULAR.map((l) => (
              <Link key={l} to={`/properties?locality=${encodeURIComponent(l)}`}>{l}</Link>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} MadrasVeedu.com · All rights reserved.</span>
          <div className="footer-social">
            {SOCIAL.map((s) => (
              <a
                key={s.label}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                aria-label={s.label}
                title={s.label}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
