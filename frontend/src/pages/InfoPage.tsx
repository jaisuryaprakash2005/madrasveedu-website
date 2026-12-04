import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  PhoneCall,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
} from '../components/DetailIcons'
import AnimatedNumber from '../components/AnimatedNumber'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import styles from './InfoPage.module.css'

interface InfoPageProps {
  page?: string
}

export default function InfoPage({ page }: InfoPageProps) {
  const location = useLocation()
  const params = useParams<{ id?: string }>()
  const pathSlug = location.pathname.replace(/^\//, '')
  const currentSlug = pathSlug || page || 'about-us'

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname])

  return (
    <div className={styles.pageWrap}>
      {renderContent(currentSlug, params)}
    </div>
  )
}

function renderContent(slug: string, params: { id?: string }) {
  const parts = slug.split('/').filter(Boolean)
  const root = parts[0] || 'about-us'
  const detailId = params?.id || (parts.length > 1 ? parts[1] : null)

  if (root === 'blogs' || root === 'blog') {
    if (detailId) {
      return <BlogDetailView blogId={detailId} />
    }
    return <BlogsView />
  }

  switch (root) {
    case 'about-us':
      return <AboutUsView />
    case 'careers':
      return <CareersView />
    case 'contact-us':
      return <ContactUsView />
    case 'privacy':
      return <PrivacyPolicyView />
    case 'madrasveedu-guide':
    case 'bridgeguide':
    case 'guide':
      return <GuideView />
    case 'nri-services':
      return <NriServicesView />
    case 'how-to-buy':
      return <HowToBuyView />
    default:
      return <AboutUsView />
  }
}

/* ══════════════════════════════════════════════════════════════
   1. ABOUT US
══════════════════════════════════════════════════════════════ */
interface LiveStats {
  liveListings: number
  localityCount?: number
  localities: { locality: string; count: number }[]
}

function AboutUsView() {
  // Live figures from the database — never hard-coded marketing numbers.
  const [stats, setStats] = useState<LiveStats | null>(null)
  const [builderCount, setBuilderCount] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    api<LiveStats>('/meta/stats')
      .then((s) => alive && setStats(s))
      .catch(() => {})
    api<{ items: unknown[] }>('/meta/builders')
      .then((r) => alive && setBuilderCount(r.items.length))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Corporate Overview</span>
          <h1 className={styles.heroTitle}>About MadrasVeedu</h1>
          <p className={styles.heroSub}>
            Chennai&apos;s premier real estate advisory platform — connecting homebuyers, verified property owners,
            and leading developers with complete transparency and local market expertise.
          </p>
        </div>
      </div>

      <div className={styles.statsStrip}>
        {[
          { val: <AnimatedNumber value={stats?.liveListings} />, label: 'Verified Properties' },
          { val: <AnimatedNumber value={stats ? (stats.localityCount ?? stats.localities.length) : undefined} />, label: 'Chennai Localities' },
          { val: <AnimatedNumber value={builderCount} />, label: 'Partner Builders' },
          { val: '100%', label: 'Admin-checked Listings' },
        ].map((s) => (
          <div key={s.label} className={styles.statItem}>
            <div className={styles.statVal}>{s.val}</div>
            <div className={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className={styles.section}>
        <div className={styles.splitRow}>
          <div className={styles.splitText}>
            <span className={styles.sectionTag}>Our Mission</span>
            <h2 className={styles.sectionTitle}>Built for Chennai Homebuyers</h2>
            <p className={styles.paragraph}>
              MadrasVeedu.com is built on deep roots in Chennai&apos;s real estate landscape. Founded with a vision to
              bring complete transparency to the city&apos;s property market, we bridge the gap between discerning
              homebuyers, verified property owners, and trusted corporate developers.
            </p>
            <p className={styles.paragraph}>
              From discovering the ideal apartment in Velachery or Anna Nagar to scheduling on-ground site visits,
              legal verification of CMDA/DTCP approvals, home loans, and key handover, MadrasVeedu stands with you at every step.
            </p>
          </div>
          <div className={styles.splitImage}>
            <img
              src="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&q=80"
              alt="MadrasVeedu advisory team"
              className={styles.roundedImg}
            />
          </div>
        </div>
      </div>

      <div className={styles.sectionAlt}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitleCenter}>Why Choose MadrasVeedu</h2>
          <div className={styles.grid4}>
            {[
              {
                icon: <ShieldCheck size={28} />,
                title: '100% Verified Listings',
                text: 'Every home, plot, and villa listed undergoes physical on-ground inspection and legal paperwork vetting.',
              },
              {
                icon: <Award size={28} />,
                title: 'Zero Brokerage Options',
                text: 'Connect directly with verified owners and premium builder-partner projects without middleman charges.',
              },
              {
                icon: <Building2 size={28} />,
                title: 'Top Chennai Builders',
                text: 'Exclusive partnerships with leading developers across OMR, ECR, Porur, and central Chennai.',
              },
              {
                icon: <PhoneCall size={28} />,
                title: 'Dedicated Local Advisors',
                text: 'Personalized advisory, escorted site visits, negotiation support, and bank loan assistance.',
              },
            ].map((f) => (
              <div key={f.title} className={styles.iconCard}>
                <div className={styles.iconWrap}>{f.icon}</div>
                <h3 className={styles.iconCardTitle}>{f.title}</h3>
                <p className={styles.iconCardText}>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitleCenter}>What Our Clients Say</h2>
          <div className={styles.grid3}>
            {[
              {
                name: 'Suresh Kumar',
                loc: 'Anna Nagar, Chennai',
                rating: 5,
                text: 'MadrasVeedu helped me find a verified 3BHK flat in Anna Nagar with zero brokerage. The legal paperwork check gave my family complete peace of mind.',
              },
              {
                name: 'Kavitha Raman',
                loc: 'Velachery, Chennai',
                rating: 5,
                text: 'The advisory team arranged 4 site visits in one weekend along OMR. Found an under-construction project from a top builder with great payment plans.',
              },
              {
                name: 'Arunachalam S.',
                loc: 'Dubai, UAE (NRI)',
                rating: 5,
                text: 'As an NRI living in Dubai, the video walkthroughs and legal diligence on CMDA approval allowed me to invest seamlessly in a villa plot in Tambaram.',
              },
            ].map((t) => (
              <div key={t.name} className={styles.testimonialCard}>
                <div className={styles.stars}>
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={15} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <p className={styles.testimonialText}>&ldquo;{t.text}&rdquo;</p>
                <div className={styles.testimonialAuthor}>
                  <div className={styles.avatarCircle}>{t.name[0]}</div>
                  <div>
                    <div className={styles.authorName}>{t.name}</div>
                    <div className={styles.authorCity}>{t.loc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   2. CAREERS
══════════════════════════════════════════════════════════════ */
interface CareerRole {
  title: string
  dept: string
  loc: string
  type: string
  experience: string
  salary: string
  image: string
  description?: string
}

interface AdminSectionItem {
  id: string
  title: string
  subtitle: string
  link: string
  active?: boolean
}

function CareersView() {
  const ROLES: CareerRole[] = [
    {
      title: 'Real Estate Portfolio Advisor',
      dept: 'Advisory & Sales',
      loc: 'Chennai (Anna Nagar & OMR)',
      type: 'Full-time',
      experience: '2-5 years',
      salary: '₹6L - ₹12L PA',
      image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80',
      description: 'Guide homebuyers through site visits, developer project analysis, and transaction negotiations in Chennai.',
    },
    {
      title: 'Full Stack Web & Mobile Engineer',
      dept: 'Technology',
      loc: 'Chennai / Hybrid',
      type: 'Full-time',
      experience: '2-4 years',
      salary: '₹8L - ₹15L PA',
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80',
      description: 'Build fast, responsive web & mobile experiences for MadrasVeedu using React, TypeScript, and Node.js.',
    },
    {
      title: 'Field Verification Specialist',
      dept: 'Operations & Legal',
      loc: 'Chennai (South & Central)',
      type: 'Full-time',
      experience: '1-3 years',
      salary: '₹4L - ₹7L PA',
      image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80',
      description: 'Conduct on-site inspections of properties, capture photos, and verify CMDA/DTCP approvals.',
    },
    {
      title: 'Digital Marketing & Content Lead',
      dept: 'Growth Marketing',
      loc: 'Chennai',
      type: 'Full-time',
      experience: '3-6 years',
      salary: '₹7L - ₹12L PA',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80',
      description: 'Drive real estate lead generation, social media storytelling, and local neighborhood guides.',
    },
  ]

  const [roles, setRoles] = useState<CareerRole[]>(ROLES)

  useEffect(() => {
    let active = true
    api<{ items: AdminSectionItem[] }>('/meta/content/careers')
      .then((res) => {
        if (!active || !res.items || res.items.length === 0) return
        const adminRoles: CareerRole[] = res.items.map((item, idx) => ({
          title: item.title,
          dept: item.subtitle.split('·')[0]?.trim() || 'General',
          loc: item.subtitle.split('·')[1]?.trim() || 'Chennai',
          type: 'Full-time',
          experience: '1-5 years',
          salary: 'Best in Industry',
          image: ROLES[idx % ROLES.length]?.image || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80',
          description: `Application & queries: ${item.link || 'careers@madrasveedu.com'}`,
        }))
        setRoles(adminRoles)
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [])

  const [selectedRole, setSelectedRole] = useState<CareerRole | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', experience: '', note: '' })
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [applyError, setApplyError] = useState('')

  function openApply(role: CareerRole) {
    setSelectedRole(role)
    setForm({ name: '', email: '', phone: '', experience: '', note: '' })
    setSubmitted(false)
    setApplyError('')
  }

  /** Applications are stored as 'career' leads and appear in the admin Enquiries page. */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedRole) return
    setBusy(true)
    setApplyError('')
    try {
      await api('/enquiries', {
        method: 'POST',
        body: {
          kind: 'career',
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          message: [
            `Application: ${selectedRole.title} (${selectedRole.dept}, ${selectedRole.loc})`,
            form.experience.trim() && `Experience: ${form.experience.trim()}`,
            form.note.trim() && `Note: ${form.note.trim()}`,
          ].filter(Boolean).join(' · ').slice(0, 1000),
        },
      })
      setSubmitted(true)
    } catch (err) {
      setApplyError((err as Error).message || 'Could not submit your application. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Join Our Team</span>
          <h1 className={styles.heroTitle}>Careers at MadrasVeedu</h1>
          <p className={styles.heroSub}>
            Help shape the future of real estate discovery in Chennai. Work alongside passionate property advisors,
            engineers, and market specialists.
          </p>
        </div>
      </div>

      <div className={styles.sectionAlt}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitleCenter}>Why Build With Us</h2>
          <div className={styles.grid4}>
            {[
              { icon: <TrendingUp size={26} />, title: 'High Growth', text: 'Accelerated career growth in Chennai’s fastest expanding real estate network.' },
              { icon: <Users size={26} />, title: 'Meritocracy', text: 'Transparent culture where your results directly drive recognition and rewards.' },
              { icon: <Award size={26} />, title: 'Industry Leadership', text: 'Partner with top developers, legal counsels, and financial institutions.' },
              { icon: <Globe size={26} />, title: 'Flexible Culture', text: 'Modern work environment with collaborative offices across Chennai.' },
            ].map((b) => (
              <div key={b.title} className={styles.iconCard}>
                <div className={styles.iconWrap}>{b.icon}</div>
                <h3 className={styles.iconCardTitle}>{b.title}</h3>
                <p className={styles.iconCardText}>{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitle}>Open Positions ({roles.length})</h2>
          <div className={styles.rolesList}>
            {roles.map((role) => (
              <div key={role.title} className={styles.roleCard}>
                <div className={styles.roleLeft}>
                  <img src={role.image} alt={role.title} className={styles.roleImg} />
                  <div>
                    <h3 className={styles.roleTitle}>{role.title}</h3>
                    <p className={styles.roleMeta}>
                      {role.dept} · {role.loc} · {role.experience} · {role.salary}
                    </p>
                    {role.description && <p style={{ fontSize: 13, color: '#666', marginTop: 4 }}>{role.description}</p>}
                  </div>
                </div>
                <div className={styles.roleRight}>
                  <span className={styles.roleBadge}>{role.type}</span>
                  <button className={styles.applyBtn} onClick={() => openApply(role)}>
                    Apply Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedRole && (
        <div className={styles.modalBackdrop} onClick={() => setSelectedRole(null)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => setSelectedRole(null)} aria-label="Close">
              <X size={18} />
            </button>

            {submitted ? (
              <div className={styles.successCard}>
                <CheckCircle size={48} color="#1d7a46" />
                <h3>Application Submitted!</h3>
                <p>
                  Thank you, <strong>{form.name}</strong>! We have received your application for{' '}
                  <strong>{selectedRole.title}</strong>. Our hiring team will contact you shortly at{' '}
                  <strong>{form.email}</strong>.
                </p>
                <button className={styles.submitBtn} onClick={() => setSelectedRole(null)} style={{ marginTop: 12 }}>
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className={styles.modalHeader}>
                  <span className={styles.heroTag} style={{ marginBottom: 6 }}>Apply Position</span>
                  <h2 className={styles.modalTitle}>{selectedRole.title}</h2>
                  <p className={styles.modalSub}>Fill in your details below to submit your application.</p>
                </div>

                <form className={styles.modalForm} onSubmit={handleSubmit}>
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. ramesh@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Experience &amp; Current Role</label>
                    <input
                      type="text"
                      placeholder="e.g. 3 years as Property Advisor"
                      value={form.experience}
                      onChange={(e) => setForm({ ...form, experience: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Note / Cover Letter (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="Why do you want to join MadrasVeedu?"
                      value={form.note}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  {applyError && <div className="alert alert-error" role="alert">{applyError}</div>}
                  <button type="submit" className={styles.submitBtn} disabled={busy}>
                    <Send size={15} style={{ marginRight: 6 }} />
                    {busy ? 'Submitting…' : 'Submit Application'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   3. CONTACT US
══════════════════════════════════════════════════════════════ */
function ContactUsView() {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [sendError, setSendError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.name.trim() || !formData.phone.trim()) return

    setSubmitting(true)
    setSendError('')
    try {
      await api('/enquiries', {
        method: 'POST',
        body: {
          kind: 'contact',
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          message: formData.message.trim() || 'General inquiry from Contact Us page',
        },
      })
      setSubmitted(true)
    } catch (err) {
      // Never pretend a lead was delivered when it wasn't.
      setSendError((err as Error).message || 'Could not send your message. Please try again or call us.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1497366216548-37526070297c?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Get in Touch</span>
          <h1 className={styles.heroTitle}>Contact MadrasVeedu</h1>
          <p className={styles.heroSub}>
            Have questions about a property in Chennai, project site visits, or home loan verification?
            Our advisory desk is ready to help.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.contactGrid}>
            {[
              {
                icon: <MapPin size={22} />,
                label: 'Corporate Offices',
                val: '314, IT Plaza, Dubai Silicon Oasis & Anna Nagar, Chennai',
              },
              {
                icon: <PhoneCall size={22} />,
                label: 'Direct Phone & WhatsApp',
                val: '+91 9176663200',
              },
              {
                icon: <Mail size={22} />,
                label: 'Official Email',
                val: 'info@madrasveedu.com',
              },
              {
                icon: <Clock size={22} />,
                label: 'Advisory Desk Hours',
                val: 'Mon to Sat: 9:30 AM – 6:30 PM',
              },
            ].map((c) => (
              <div key={c.label} className={styles.contactBox}>
                <div className={styles.contactBoxIcon}>{c.icon}</div>
                <div>
                  <div className={styles.contactBoxLabel}>{c.label}</div>
                  <div className={styles.contactBoxVal}>{c.val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.sectionAlt}>
        <div className={styles.sectionInner}>
          <div className={styles.contactSplitRow}>
            <div className={styles.mapWrap}>
              <div className={styles.mapHeaderRow}>
                <div>
                  <h2 className={styles.sectionTitle} style={{ margin: 0 }}>Find Us</h2>
                  <p style={{ margin: '4px 0 0', color: '#7a6366', fontSize: 13 }}>
                    MadrasVeedu Global Advisory Headquarters
                  </p>
                </div>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=314,+IT+Plaza+-+Nadd+Hessa,+Dubai+Silicon+Oasis,+Dubai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.openMapBtn}
                >
                  <MapPin size={15} />
                  <span>Open Map</span>
                  <ExternalLink size={13} />
                </a>
              </div>
              <iframe
                title="MadrasVeedu Office Location"
                src="https://maps.google.com/maps?q=314,%20IT%20Plaza%20-%20Nadd%20Hessa,%20Dubai%20Silicon%20Oasis,%20Dubai&t=&z=16&ie=UTF8&iwloc=&output=embed"
                className={styles.mapIframe}
                loading="lazy"
              />
              <div className={styles.mapAddressBanner}>
                <MapPin size={16} color="#b5121b" style={{ flexShrink: 0 }} />
                <span>314, IT Plaza - Nadd Hessa, Dubai Silicon Oasis, Dubai &amp; Anna Nagar, Chennai</span>
              </div>
            </div>

            <div className={styles.formWrap}>
              <h2 className={styles.sectionTitle}>Send Us a Message</h2>
              {submitted ? (
                <div className={styles.successCard}>
                  <CheckCircle size={46} color="#1d7a46" />
                  <h3>Inquiry Received</h3>
                  <p>
                    Thank you, <strong>{formData.name}</strong>! Your message has been sent to our senior Chennai
                    property advisors. We will contact you at <strong>{formData.phone}</strong> within 24 hours.
                  </p>
                  <button className={styles.submitBtn} onClick={() => setSubmitted(false)} style={{ marginTop: 12 }}>
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className={styles.contactForm}>
                  <div className={styles.formRow2}>
                    <div className={styles.inputGroup}>
                      <label className={styles.inputLabel}>Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Ramesh Kumar"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className={styles.inputField}
                      />
                    </div>
                    <div className={styles.inputGroup}>
                      <label className={styles.inputLabel}>Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className={styles.inputField}
                      />
                    </div>
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Email Address</label>
                    <input
                      type="email"
                      placeholder="e.g. ramesh@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>How Can We Help?</label>
                    <textarea
                      rows={4}
                      placeholder="Tell us about the property locality, budget, or service you are interested in..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className={styles.inputField}
                    />
                  </div>

                  {sendError && <div className="alert alert-error" role="alert">{sendError}</div>}
                  <button type="submit" className={styles.submitBtn} disabled={submitting}>
                    <Send size={15} style={{ marginRight: 6 }} />
                    {submitting ? 'Sending Message…' : 'Submit Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   4. PRIVACY POLICY
══════════════════════════════════════════════════════════════ */
function PrivacyPolicyView() {
  const sections = [
    {
      num: '01',
      title: '1. Introduction',
      text: 'MadrasVeedu.com ("MadrasVeedu", "we", "us", or "our") is dedicated to protecting your privacy. This policy outlines our data collection, handling, and security practices across our website, mobile application, and property advisory services in India.',
    },
    {
      num: '02',
      title: '2. Information We Collect',
      text: 'When you register, request a property site visit, or submit an enquiry, we collect basic details including your name, contact phone number, email address, preferred localities in Chennai, budget parameters, and property configurations. Diagnostic technical data such as IP address and browser type may also be logged to ensure platform reliability.',
    },
    {
      num: '03',
      title: '3. How We Use Your Data',
      text: 'We utilize your contact information exclusively to connect you with verified sellers or builder partners, arrange guided site visits, process enquiry requests, and offer updates on matching property releases. We never sell or rent your personal information to third-party marketing brokers.',
    },
    {
      num: '04',
      title: '4. Data Security & Contact',
      text: 'All communications on MadrasVeedu are encrypted via SSL/TLS protocols and stored in secure, permission-controlled databases. For any data review, correction, or deletion inquiries, reach our compliance team at privacy@madrasveedu.com.',
    },
  ]

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Legal &amp; Compliance</span>
          <h1 className={styles.heroTitle}>Privacy Policy</h1>
          <p className={styles.heroSub}>
            How MadrasVeedu collects, secures, and respects your personal data under Indian IT regulations.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          {sections.map((s) => (
            <div key={s.num} className={styles.policyCard}>
              <div className={styles.policyNum}>{s.num}</div>
              <div>
                <h2 className={styles.policyTitle}>{s.title}</h2>
                <p className={styles.paragraph}>{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   5. MADRASVEEDU GUIDE
══════════════════════════════════════════════════════════════ */
interface GuideItem {
  id: string
  title: string
  category: string
  fileName: string
  fileSize: string
  description: string
  image: string
}

function GuideView() {
  const GUIDES: GuideItem[] = [
    {
      id: 'g1',
      title: 'Chennai Homebuyer Legal & CMDA Approval Handbook',
      category: 'Legal & Verification',
      fileName: 'chennai-legal-handbook.pdf',
      fileSize: '2.4 MB',
      description: 'Essential checklist of Patta, Chitta, CMDA/DTCP planning permissions, encumbrance certificates, and RERA registration checks.',
      image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&q=80',
    },
    {
      id: 'g2',
      title: 'First-Time Apartment Buyer Guide: Chennai Edition',
      category: 'Buyer Handbook',
      fileName: 'apartment-buyer-guide.pdf',
      fileSize: '1.8 MB',
      description: 'Step-by-step walkthrough covering carpet area vs super-builtup ratio, UDS (Undivided Share of Land) calculations, and maintenance charges.',
      image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80',
    },
    {
      id: 'g3',
      title: 'NRI Property Investment & FEMA Tax Handbook',
      category: 'NRI Investment',
      fileName: 'nri-investment-fema.pdf',
      fileSize: '3.1 MB',
      description: 'Complete guide for overseas Indians investing in Chennai real estate: NRE/NRO accounts, Power of Attorney execution, and capital gains tax.',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
    },
    {
      id: 'g4',
      title: 'Tamil Nadu Stamp Duty & Registration Guide (2025-2026)',
      category: 'Tax & Stamp Duty',
      fileName: 'stamp-duty-guide.pdf',
      fileSize: '1.2 MB',
      description: 'Current guideline values, sub-registrar office registration fees, concessions for women buyers, and online token booking procedures.',
      image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&q=80',
    },
  ]

  const [guides, setGuides] = useState<GuideItem[]>(GUIDES)

  useEffect(() => {
    let active = true
    api<{ items: AdminSectionItem[] }>('/meta/content/guide')
      .then((res) => {
        if (!active || !res.items || res.items.length === 0) return
        const adminGuides: GuideItem[] = res.items.map((item, idx) => ({
          id: item.id,
          title: item.title,
          category: item.subtitle.includes('·')
            ? item.subtitle.split('·')[0].trim()
            : GUIDES[idx % GUIDES.length]?.category || 'Buyer Handbook',
          fileName: `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}.pdf`,
          fileSize: '1.5 - 3.0 MB',
          description: item.subtitle || 'Verified due diligence handbook published by MadrasVeedu property advisors.',
          image: GUIDES[idx % GUIDES.length]?.image || 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&q=80',
        }))
        setGuides(adminGuides)
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [])

  const [activeCategory, setActiveCategory] = useState('All')
  const categories = ['All', ...Array.from(new Set(guides.map((g) => g.category).filter(Boolean)))]

  const filtered = activeCategory === 'All' ? guides : guides.filter((g) => g.category === activeCategory)

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1560184897-ae75f418493e?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Real Estate Knowledge Hub</span>
          <h1 className={styles.heroTitle}>MadrasVeedu Property Guide</h1>
          <p className={styles.heroSub}>
            Expert handbooks, legal checklists, CMDA regulations, and downloadable PDF guides to make confident
            home purchases in Chennai.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
            <div>
              <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
                Official Handbooks ({filtered.length})
              </h2>
              <p style={{ margin: '4px 0 0', color: '#7a6366', fontSize: 13.5 }}>
                Curated by senior legal counsels and property appraisers in Chennai.
              </p>
            </div>
            <Link to="/blogs" style={{ color: '#b5121b', fontWeight: 700, fontSize: 14 }}>
              Read Articles &amp; Market Insights →
            </Link>
          </div>

          <div className={styles.blogFilterPills} style={{ marginBottom: 24 }}>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`${styles.blogFilterPill} ${activeCategory === c ? styles.blogFilterPillActive : ''}`}
                onClick={() => setActiveCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className={styles.guideGrid}>
            {filtered.map((g) => (
              <div key={g.id} className={styles.guideCard}>
                <div className={styles.guideImgWrap}>
                  <img src={g.image} alt={g.title} className={styles.guideImg} />
                  <span className={styles.articleCat}>{g.category}</span>
                  <span className={styles.guidePdfBadge}>
                    <FileText size={11} style={{ marginRight: 3 }} /> PDF
                  </span>
                </div>

                <div className={styles.guideBody}>
                  <div className={styles.guideDocMeta}>
                    <span>📄 {g.fileName}</span>
                    <span>({g.fileSize})</span>
                  </div>
                  <h3 className={styles.guideTitle}>{g.title}</h3>
                  <p className={styles.guideDesc}>{g.description}</p>

                  <div className={styles.guideActionRow}>
                    <Link
                      to="/contact-us"
                      className={styles.readGuidePrimaryBtn}
                    >
                      <BookOpen size={15} />
                      <span>Request Guide</span>
                      <ExternalLink size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   6. BLOGS & ARTICLES
══════════════════════════════════════════════════════════════ */
interface BlogItem {
  id: string
  title: string
  category: string
  author: string
  readTime: string
  date: string
  image: string
  description: string
  highlights: string[]
}

const SAMPLE_BLOGS: BlogItem[] = [
  {
    id: 'chennai-real-estate-trends-2026',
    title: 'Chennai Real Estate Market Trends: OMR, Porur & ECR Price Growth',
    category: 'Market Trends',
    author: 'MadrasVeedu Research',
    readTime: '5 min read',
    date: '15 Feb 2026',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
    description: 'An in-depth analysis of Chennai’s residential micro-markets following Metro Phase 2 expansions, IT corridor rental demands, and upcoming arterial highway connections.',
    highlights: [
      'OMR IT corridor rental yields touch 4.5% to 5.2% annually.',
      'Porur and Poonamallee witness 18% appreciation driven by Metro corridor work.',
      'ECR luxury villas see strong NRI demand from Gulf countries and North America.',
    ],
  },
  {
    id: 'cmda-approval-checklist',
    title: 'How to Verify CMDA & DTCP Approvals for Plots and Flats in Chennai',
    category: 'Legal Due-Diligence',
    author: 'Legal Desk',
    readTime: '6 min read',
    date: '02 Feb 2026',
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&q=80',
    description: 'Learn how to verify planning permissions, layout sanction numbers, gift deed transfers for roads/parks, and building completion certificates before booking.',
    highlights: [
      'Check RERA registration number directly on TNRERA portal.',
      'Examine encumbrance certificate (EC) for a minimum period of 30 years.',
      'Ensure parent title documents have continuous chain of ownership.',
    ],
  },
  {
    id: 'uds-undivided-share-importance',
    title: 'Why UDS (Undivided Share of Land) is the Most Important Number in Chennai',
    category: 'Buyer Education',
    author: 'Advisory Team',
    readTime: '4 min read',
    date: '20 Jan 2026',
    image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80',
    description: 'Demystifying UDS in Chennai apartments: how it determines long-term resale value, redevelopment compensation, and land ownership rights.',
    highlights: [
      'Standard healthy UDS ranges from 45% to 60% of apartment carpet area.',
      'Higher UDS protects your asset during building redevelopment after 30+ years.',
      'Never finalize an agreement without verifying exact registered UDS square footage.',
    ],
  },
]

function BlogsView() {
  const navigate = useNavigate()
  const [blogs, setBlogs] = useState<BlogItem[]>(SAMPLE_BLOGS)

  useEffect(() => {
    let active = true
    api<{ items: AdminSectionItem[] }>('/meta/content/blogs')
      .then((res) => {
        if (!active || !res.items || res.items.length === 0) return
        const adminBlogs: BlogItem[] = res.items.map((item, idx) => {
          const parts = item.subtitle.split('·').map((s) => s.trim())
          const cat = parts[0] || 'Market Trends'
          const author = parts[1] || 'MadrasVeedu Editorial'
          const existing = SAMPLE_BLOGS.find((b) => b.id === item.id)
          return {
            id: item.id || `blog-${idx}`,
            title: item.title,
            category: cat,
            author,
            readTime: '5 min read',
            date: 'Recent',
            image:
              existing?.image ||
              SAMPLE_BLOGS[idx % SAMPLE_BLOGS.length]?.image ||
              'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
            description: existing?.description || item.subtitle || item.title,
            highlights: existing?.highlights || [
              `Verified real estate market report for ${item.title}.`,
              'In-depth neighborhood due-diligence and price trend metrics.',
            ],
          }
        })
        setBlogs(adminBlogs)
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [])

  const [activeCategory, setActiveCategory] = useState('All')
  const categories = ['All', ...Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)))]

  const filtered = activeCategory === 'All' ? blogs : blogs.filter((b) => b.category === activeCategory)

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Knowledge &amp; Insights</span>
          <h1 className={styles.heroTitle}>MadrasVeedu Blogs &amp; Articles</h1>
          <p className={styles.heroSub}>
            Chennai property price trends, RERA guidance, neighborhood spotlights, and investment advice from local real estate experts.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.blogFilterHeader}>
            <div>
              <h2 className={styles.sectionTitle} style={{ margin: 0 }}>All Articles</h2>
              <p style={{ margin: '4px 0 0', color: '#7a6366', fontSize: 13.5 }}>
                Curated insights to help you make informed investment and living choices.
              </p>
            </div>
            <div className={styles.blogFilterPills}>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`${styles.blogFilterPill} ${activeCategory === c ? styles.blogFilterPillActive : ''}`}
                  onClick={() => setActiveCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.blogGrid}>
            {filtered.map((b) => (
              <article key={b.id} className={styles.blogCard}>
                <div
                  className={styles.blogImgWrap}
                  onClick={() => navigate(`/blogs/${b.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <img src={b.image} alt={b.title} className={styles.blogImg} />
                  <span className={styles.articleCat}>{b.category}</span>
                </div>

                <div className={styles.blogBody}>
                  <div className={styles.blogMetaRow}>
                    <span>{b.author}</span>
                    <span>·</span>
                    <span>{b.date}</span>
                    <span>·</span>
                    <span>{b.readTime}</span>
                  </div>

                  <h3 className={styles.blogTitle} onClick={() => navigate(`/blogs/${b.id}`)}>
                    {b.title}
                  </h3>
                  <p className={styles.blogDesc}>{b.description}</p>

                  <button
                    type="button"
                    className={styles.blogReadBtn}
                    onClick={() => navigate(`/blogs/${b.id}`)}
                  >
                    Read Article →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function BlogDetailView({ blogId }: { blogId: string }) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [blog, setBlog] = useState<BlogItem>(() => SAMPLE_BLOGS.find((b) => b.id === blogId) || SAMPLE_BLOGS[0])

  useEffect(() => {
    let active = true
    api<{ items: AdminSectionItem[] }>('/meta/content/blogs')
      .then((res) => {
        if (!active || !res.items) return
        const match = res.items.find((x) => x.id === blogId)
        if (match) {
          const parts = match.subtitle.split('·').map((s) => s.trim())
          const existing = SAMPLE_BLOGS.find((b) => b.id === match.id)
          setBlog({
            id: match.id,
            title: match.title,
            category: parts[0] || 'Market Trends',
            author: parts[1] || 'MadrasVeedu Editorial',
            readTime: '5 min read',
            date: 'Recent',
            image: existing?.image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
            description: existing?.description || match.subtitle || match.title,
            highlights: existing?.highlights || [
              `Verified real estate market report for ${match.title}.`,
              'In-depth neighborhood due-diligence and price trend metrics.',
            ],
          })
        }
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [blogId])

  function handleShare() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <>
      <div className={styles.blogDetailHero}>
        <div className={styles.blogDetailHeroInner}>
          {/* <div className={styles.blogDetailTopNav}>
            <Link to="/blogs" className={styles.backPillBtn}>
              ← All Articles
            </Link>
          </div> */}

          <div style={{ marginTop: 18 }}>
            <span className={styles.articleCatBadge}>{blog.category}</span>
            <h1 className={styles.blogDetailPageTitle}>{blog.title}</h1>
            <div className={styles.blogDetailMetaRow}>
              <div className={styles.blogDetailMetaLeft}>
                <span>By {blog.author}</span>
                <span>{blog.date}</span>
                <span>{blog.readTime}</span>
              </div>
              <button type="button" className={styles.blogShareBtn} onClick={handleShare}>
                {copied ? <Check size={14} /> : <Share2 size={14} />}
                <span>{copied ? 'Link Copied!' : 'Share Article'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.blogDetailMainSection}>
        <div className={styles.blogArticleSplit}>
          <div className={styles.blogDetailImgWrap}>
            <img src={blog.image} alt={blog.title} className={styles.blogDetailImg} />
          </div>

          <div className={styles.blogDetailBodyText}>
            <p className={styles.blogDetailLeadPara}>{blog.description}</p>
            <p className={styles.blogDetailPara}>
              Investing in Chennai&apos;s real estate market requires an understanding of localized micro-trends. With
              the ongoing expansion of the Chennai Metro Rail Phase 2, connectivity is unlocking previously distant
              corridors along Poonamallee High Road, OMR link roads, and the Outer Ring Road.
            </p>
            <p className={styles.blogDetailPara}>
              Buyers should prioritize developers with proven track records of timely possession, valid CMDA planning
              permits, and clear titles vetted through thirty-year encumbrance certificates.
            </p>
          </div>
        </div>

        {blog.highlights.length > 0 && (
          <div className={styles.blogDetailFactorsCard}>
            <div className={styles.blogDetailFactorsHeader}>
              <div className={styles.factorsIconCircle}>
                <Sparkles size={18} />
              </div>
              <div>
                <h4 className={styles.blogDetailFactorsTitle}>Key Strategic Takeaways</h4>
                <p style={{ margin: 0, fontSize: 13, color: '#7a6366' }}>
                  Verified insights from MadrasVeedu property advisors.
                </p>
              </div>
            </div>
            <ul className={styles.blogDetailFactorsList}>
              {blog.highlights.map((h, i) => (
                <li key={i} className={styles.blogDetailFactorItem}>
                  <CheckCircle size={18} className={styles.factorCheckIcon} />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.blogDetailCtaCard}>
          <div>
            <h4 className={styles.blogDetailCtaTitle}>Need Tailored Advice on Chennai Real Estate?</h4>
            <p className={styles.blogDetailCtaText}>
              Connect with our Chennai relationship managers for verified builder due-diligence and site visits.
            </p>
          </div>
          <Link to="/contact-us" className={styles.blogDetailCtaBtn}>
            Speak with an Advisor →
          </Link>
        </div>

        {(() => {
          const others = SAMPLE_BLOGS.filter((b) => b.id !== blog.id)
          if (others.length === 0) return null
          return (
            <div className={styles.moreArticlesSection}>
              <div className={styles.moreArticlesHeader}>
                <div>
                  <h3 className={styles.moreArticlesTitle}>
                    More Articles &amp; Market Insights
                  </h3>
                  <p className={styles.moreArticlesSub}>
                    Curated property research and legal checklists
                  </p>
                </div>
                <Link to="/blogs" className={styles.moreArticlesViewAll}>
                  View All Articles →
                </Link>
              </div>
              <div className={styles.moreArticlesGrid}>
                {others.slice(0, 3).map((b) => (
                  <article key={b.id} className={styles.moreArticleCard}>
                    <div
                      className={styles.moreArticleImgWrap}
                      onClick={() => navigate(`/blogs/${b.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <img src={b.image} alt={b.title} className={styles.moreArticleImg} />
                      <span className={styles.moreArticleCat}>{b.category}</span>
                    </div>
                    <div className={styles.moreArticleBody}>
                      <h4 className={styles.moreArticleTitle} onClick={() => navigate(`/blogs/${b.id}`)}>
                        {b.title}
                      </h4>
                      <div className={styles.moreArticleMeta}>
                        <span>{b.readTime}</span>
                        <button
                          type="button"
                          className={styles.moreArticleReadLink}
                          onClick={() => navigate(`/blogs/${b.id}`)}
                        >
                          Read →
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )
        })()}

        <div className={styles.blogDetailBottomNav}>
          <Link to="/blogs" className={styles.backPillBtn} style={{ color: '#b5121b' }}>
            ← Back to All Articles
          </Link>
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   7. NRI SERVICES
══════════════════════════════════════════════════════════════ */
function NriServicesView() {
  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Global Indian Solutions</span>
          <h1 className={styles.heroTitle}>NRI Real Estate Services</h1>
          <p className={styles.heroSub}>
            Dedicated overseas property desk. Helping Non-Resident Indians buy, verify, manage, and monitor
            prime Chennai properties with confidence from anywhere in the world.
          </p>
        </div>
      </div>

      <div className={styles.sectionAlt}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitleCenter}>Tailored Assistance for Overseas Homebuyers</h2>
          <div className={styles.grid4}>
            {[
              {
                icon: <Sparkles size={28} />,
                title: 'Live Video Walkthroughs',
                text: 'High-definition video tours, drone footage, and construction milestone reports delivered straight to your WhatsApp.',
              },
              {
                icon: <ShieldCheck size={28} />,
                title: 'FEMA & PoA Legal Compliance',
                text: 'Complete guidance on NRE/NRO remittances, Power of Attorney drafting, and Indian capital gains tax exemptions.',
              },
              {
                icon: <Award size={28} />,
                title: 'Grade-A Developer Portfolios',
                text: 'Direct access to gated communities, luxury villas in ECR, and high-yielding commercial assets in Chennai.',
              },
              {
                icon: <Building2 size={28} />,
                title: 'End-to-End Tenancy Management',
                text: 'Tenant background verification, rental agreement execution, and on-time rent remittances to your NRO account.',
              },
            ].map((f) => (
              <div key={f.title} className={styles.iconCard}>
                <div className={styles.iconWrap}>{f.icon}</div>
                <h3 className={styles.iconCardTitle}>{f.title}</h3>
                <p className={styles.iconCardText}>{f.text}</p>
              </div>
            ))}
          </div>

          <div className={styles.callout}>
            📞 Connect with our NRI advisory team directly on WhatsApp at <strong>+91 9176663200</strong> or email{' '}
            <strong>nri@madrasveedu.com</strong>.
          </div>
        </div>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   8. HOW TO BUY
══════════════════════════════════════════════════════════════ */
function HowToBuyView() {
  const STEPS = [
    {
      num: 1,
      title: 'Search & Shortlist Verified Listings',
      desc: 'Use MadrasVeedu filters to search by Chennai locality (Anna Nagar, Velachery, OMR, Porur), budget, configuration (1, 2, 3 BHK, Villas, Plots), and zero-brokerage direct owner homes.',
      img: 'https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?w=600&q=80',
    },
    {
      num: 2,
      title: 'Schedule a Guided Site Visit',
      desc: 'Book on-site physical visits or live virtual video tours. Our relationship managers coordinate directly with owners and builders for seamless access.',
      img: 'https://images.unsplash.com/photo-1560184897-ae75f418493e?w=600&q=80',
    },
    {
      num: 3,
      title: 'Legal Vetting & Title Verification',
      desc: 'Review CMDA/DTCP planning permits, Patta/Chitta land records, encumbrance certificates, and TNRERA registration alongside our panel of legal advocates.',
      img: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&q=80',
    },
    {
      num: 4,
      title: 'Fast-Track Home Loan Sanction',
      desc: 'Get preferential interest rates and pre-approved loan sanctions through our banking partnerships with SBI, HDFC, ICICI, and Axis Bank.',
      img: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
    },
    {
      num: 5,
      title: 'Sale Deed Registration & Key Handover',
      desc: 'Complete token payment securely, execute the registered sale deed at the local sub-registrar office, and celebrate your key handover!',
      img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
    },
  ]

  return (
    <>
      <div
        className={styles.fullHero}
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1560184897-ae75f418493e?w=1600&q=80')` }}
      >
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <span className={styles.heroTag}>Buyer Roadmap</span>
          <h1 className={styles.heroTitle}>How to Buy with MadrasVeedu</h1>
          <p className={styles.heroSub}>
            A transparent 5-step roadmap to discovering and purchasing your dream home in Chennai without hidden surprises.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionInner}>
          <h2 className={styles.sectionTitleCenter}>Your 5-Step Journey to Home Ownership</h2>
          <div className={styles.timeline}>
            {STEPS.map((s) => (
              <div key={s.num} className={styles.timelineItem}>
                <div className={styles.timelineImg}>
                  <img src={s.img} alt={s.title} />
                </div>
                <div className={styles.timelineConnector}>
                  <div className={styles.timelineNum}>{s.num}</div>
                </div>
                <div className={styles.timelineContent}>
                  <h3 className={styles.stepTitle}>{s.title}</h3>
                  <p className={styles.stepDesc}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
