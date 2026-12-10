import React, { useEffect, useMemo, useRef, useState } from "react";
import "./kinetic.css";
import { WebsiteConfig, SectionConfig, sanitizeLink, getLinkAttributes } from "website-core";
import { ArrowUpRight, Check, Phone, Mail, MapPin, Clock, ShieldCheck, FileCheck2, Award, Users, Scale, Calculator } from "lucide-react";
import { SHARED_SERVICES, SHARED_CLIENT_REVIEWS, SHARED_FIRM_CONTACT, getUpcomingTaxDates } from "../fixtures/sharedData";
import { useShell, NavItems, LeadForm, SiteFooter } from "../shared/parts";

import { PracticeGallerySection } from "../components/PracticeGallerySection";
import { prefersReducedMotion, useCountUp, useInViewOnce, useScrollScrub } from "./motion";

export interface KineticTemplateProps {
  config: WebsiteConfig;
}

type Shell = ReturnType<typeof useShell>;

// ─── Animation helpers ──────────────────────────────────────────────────────────

const prefersReduced = prefersReducedMotion;

type RevealVariant = "up" | "fade" | "left" | "right" | "scale";

function Reveal({
  children,
  delay = 0,
  className = "",
  variant = "up",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  variant?: RevealVariant;
}) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.14);
  return (
    <div
      ref={ref}
      className={`kn-reveal kn-reveal--${variant} ${seen ? "in" : ""} ${className}`}
      style={{ ["--d" as any]: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function CountUp({ to, suffix = "", duration = 1500 }: { to: number; suffix?: string; duration?: number }) {
  const [ref, seen] = useInViewOnce<HTMLSpanElement>(0.2);
  const val = useCountUp(to, seen, duration);
  return <span ref={ref}>{val.toLocaleString("en-IN")}{suffix}</span>;
}

// ─── Main ───────────────────────────────────────────────────────────────────────

export function KineticTemplate({ config }: KineticTemplateProps) {
  const page = config.pages[0];
  const shell = useShell("kn-hero-form");
  const firm = config.branding.firmName || "Kinetic CA";
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? (h.scrollTop / max) * 100 : 0);
      setScrolled(h.scrollTop > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="kinetic-root">
      <div className="kn-progress" style={{ transform: `scaleX(${progress / 100})` }} aria-hidden />
      <header className={`kn-header ${scrolled ? "scrolled" : ""}`}>
        <div className="kn-header-inner">
          <a href="#home" className="kn-brand" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            {config.branding.logoUrl ? (
              <>
                <img
                  src={config.branding.logoUrl}
                  alt={firm}
                  width={48}
                  height={48}
                  style={{
                    maxHeight: 48,
                    height: 48,
                    width: 48,
                    objectFit: "contain",
                    backgroundColor: "#ffffff",
                    padding: "4px 6px",
                    borderRadius: "6px",
                    display: "inline-block",
                    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.12)"
                  }}
                />
                <span>{firm}</span>
              </>
            ) : (
              <><span className="kn-logo" aria-hidden />{firm}</>
            )}
          </a>
          <nav className="kn-nav" aria-label="Main">
            <NavItems
              config={config}
              linkClass="kn-nav-link"
              menu={shell.menu}
              onSelect={shell.select}
              variant="kinetic"
              fallback={[
                ["Services", "#services"],
                ["Process", "#process"],
                ["Due dates", "#tax-calendar"],
                ["Calculators", "#calculators"],
                ["About", "#about"],
                ["Reviews", "#testimonials"],
                ["Contact", "#contact"],
              ]}
            />
          </nav>
          {config.header.headerCta?.enabled !== false && (
            <a href="#contact" className="kn-btn kn-btn-sm" onClick={(e) => { e.preventDefault(); shell.select(shell.selectedService); }}>
              {config.header.headerCta?.label || "Free consultation"}
            </a>
          )}
        </div>
      </header>

      <main>
        {page?.sections.filter((s) => s.enabled).sort((a, b) => a.order - b.order).map((sec) => (
          <Router key={sec.id} sec={sec} config={config} shell={shell} />
        ))}
      </main>

      <SiteFooter config={config} />
    </div>
  );
}

function Router({ sec, config, shell }: { sec: SectionConfig; config: WebsiteConfig; shell: Shell }) {
  const p = sec.props;
  switch (sec.type) {
    case "hero": return <Hero p={p} config={config} shell={shell} />;
    case "services": return <Services p={p} shell={shell} />;
    case "tax-calendar": return <Calendar p={p} />;
    case "calculators": return <Calculators p={p} />;
    case "about": return <About p={p} config={config} />;
    case "testimonials": return <Reviews p={p} />;
    case "cta": return <Cta p={p} />;
    case "contact": return <Contact p={p} config={config} shell={shell} />;
    default: return null;
  }
}

// ─── Hero: word-by-word headline + animated growth chart ────────────────────────

const BARS = [38, 52, 44, 68, 60, 82, 96];
const CHART_POINTS: [number, number][] = [
  [57, 200],
  [112, 168],
  [167, 182],
  [222, 126],
  [277, 144],
  [332, 92],
  [387, 52],
];
const MARQUEE = ["GST Returns", "Income Tax", "Company Law", "Statutory Audit", "TDS", "Bookkeeping", "Startup India", "FEMA", "Payroll"];

function Hero({ p, config, shell }: { p: any; config: WebsiteConfig; shell: Shell }) {
  const headline: string = p?.headline || "Financial clarity for businesses that mean to grow.";
  const stats = p?.stats || [
    { value: 1200, suffix: "+", label: "Returns filed" },
    { value: 350, suffix: "+", label: "Active clients" },
    { value: 15, suffix: "", label: "Years of practice" },
  ];

  return (
    <>
      <section className="kn-hero" id="home">
        <div className="kn-blob kn-blob-a" aria-hidden />
        <div className="kn-blob kn-blob-b" aria-hidden />
        <div className="kn-hero-inner">
          <div className="kn-hero-copy">
            <p className="kn-badge"><ShieldCheck size={15} /> ICAI-registered chartered accountants</p>
            <h1 className="kn-h1" aria-label={headline}>
              {headline.split(" ").map((w, i) => (
                <span key={i} className="kn-word-mask" aria-hidden>
                  <span className="kn-word" style={{ ["--i" as any]: i }}>{w}&nbsp;</span>
                </span>
              ))}
            </h1>
            <p className="kn-hero-sub">{p?.subheadline || "Audit, tax and compliance handled end to end, with every return reviewed by a CA before it is filed."}</p>
            <div className="kn-hero-actions">
              <a href="#contact" className="kn-btn" onClick={(e) => { e.preventDefault(); shell.select(shell.selectedService); }}>
                {p?.primaryCtaText || "Book a free consultation"} <ArrowUpRight size={17} />
              </a>
              <a href="#process" className="kn-btn kn-btn-ghost">{p?.secondaryCtaText || "How we work"}</a>
            </div>
          </div>

          <div className="kn-hero-visual" aria-hidden>
            <svg viewBox="0 0 440 320" className="kn-chart">
              <defs>
                <linearGradient id="knBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#3ddc97" /><stop offset="1" stopColor="#12a150" />
                </linearGradient>
              </defs>
              {[60, 120, 180, 240].map((y, idx) => (
                <line key={y} x1="20" x2="420" y1={y} y2={y} className="kn-gl" style={{ ["--i" as any]: idx }} />
              ))}
              {BARS.map((h, i) => (
                <rect key={i} x={40 + i * 55} y={280 - h * 2.4} width="34" height={h * 2.4} rx="9" fill="url(#knBar)" className="kn-bar" style={{ ["--i" as any]: i }} />
              ))}
              <path d="M57 200 L112 168 L167 182 L222 126 L277 144 L332 92 L387 52" className="kn-line" />
              {CHART_POINTS.map(([cx, cy], i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={i === CHART_POINTS.length - 1 ? 6.5 : 4.5}
                  className={`kn-dot ${i === CHART_POINTS.length - 1 ? "kn-dot--final" : ""}`}
                  style={{ ["--i" as any]: i }}
                />
              ))}
            </svg>
            <div className="kn-float kn-float-a"><Check size={16} /> GSTR-3B filed</div>
            <div className="kn-float kn-float-b"><FileCheck2 size={16} /> ITC matched</div>
          </div>
        </div>

        <div className="kn-stats">
          {stats.map((s: any, i: number) => (
            <div key={i} className="kn-stat" style={{ ["--i" as any]: i }}>
              <b><CountUp to={s.value} suffix={s.suffix} /></b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="kn-marquee" aria-hidden>
        <div className="kn-marquee-track">
          {[...MARQUEE, ...MARQUEE].map((m, i) => <span key={i}>{m}</span>)}
        </div>
      </div>
    </>
  );
}

// ─── Services (spotlight cards) + process steps ─────────────────────────────────

const STEPS = [
  ["Discuss", "A short call to understand your business and what you need filed."],
  ["Share documents", "Upload securely. We tell you exactly what is missing."],
  ["CA review and filing", "A chartered accountant reviews, files and confirms."],
  ["Track and support", "Reminders for the next deadline and help with any notice."],
];

const STEP_THRESHOLDS = [0.06, 0.36, 0.68, 0.96];

function ProcessSection() {
  const [innerRef, seen] = useInViewOnce<HTMLDivElement>(0.15);
  const [scrubRef, scrubProgress] = useScrollScrub<HTMLOListElement>(0.82, 0.35);
  const reduced = prefersReduced();
  const progress = reduced ? 1 : scrubProgress;

  return (
    <section className="kn-section kn-dark kn-process" id="process">
      <div className={`kn-wrap kn-process-inner ${seen ? "is-started" : ""}`} ref={innerRef}>
        <h2 className="kn-h2 kn-process-h2">
          <span className="kn-process-line"><span style={{ ["--line-d" as string]: "0ms" }}>Four steps from first call</span></span>
          <span className="kn-process-line"><span style={{ ["--line-d" as string]: "120ms" }}>to filed return</span></span>
        </h2>

        <div className="kn-process-scroller">
          <ol
            className="kn-steps"
            ref={scrubRef}
            style={{ ["--kn-scrub" as string]: progress }}
          >
            {STEPS.map(([t, d], i) => {
              const isLit = reduced || progress >= STEP_THRESHOLDS[i];
              return (
                <li key={t} className={`kn-step ${isLit ? "is-on" : ""}`}>
                  <div
                    className={`kn-step-n ${isLit ? "is-on" : ""}`}
                    style={{ ["--dot-d" as string]: `${220 + i * 70}ms` }}
                  >
                    {i + 1}
                    <span className="kn-step-pulse" aria-hidden="true" />
                  </div>
                  <div className="kn-step-body">
                    <h3>{t}</h3>
                    <p>{d}</p>
                  </div>
                </li>
              );
            })}
            <li className="kn-process-track" role="presentation" aria-hidden="true" />
            <li className="kn-process-fill" role="presentation" aria-hidden="true" />
          </ol>
        </div>
      </div>
    </section>
  );
}

function Services({ p, shell }: { p: any; shell: Shell }) {
  const ids = Array.isArray(p?.visibleServiceIds) ? p.visibleServiceIds : null;
  const list = ids !== null ? SHARED_SERVICES.filter((s) => ids.includes(s.id)) : SHARED_SERVICES;

  const spot = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <>
      <section className="kn-section" id="services">
        <div className="kn-wrap">
          <Reveal>
            <h2 className="kn-h2">{p?.title || "Services built around your compliance calendar"}</h2>
            <p className="kn-lede">{p?.subtitle || "Select a service and we will pre-fill your consultation request."}</p>
          </Reveal>
          <div className="kn-grid">
            {list.slice(0, 6).map((s, i) => (
              <Reveal key={s.id} delay={i * 70}>
                <button type="button" className="kn-card" onMouseMove={spot} onClick={() => shell.select(s.title)}>
                  <span className="kn-card-title">{s.title}</span>
                  <span className="kn-card-desc">{s.description}</span>
                  <span className="kn-card-go">Get a quote <ArrowUpRight size={16} /></span>
                </button>
              </Reveal>
            ))}
          </div>

          <PracticeGallerySection
            tiles={p?.galleryTiles}
            title={p?.galleryTitle || "Specialized Advisory Desks"}
            tagline={p?.galleryTagline || "FULL PRACTICE SPECTRUM"}
            subtitle={p?.gallerySubtitle || "Specialized desks for company incorporation, GST compliance, startup India, and tax audits."}
            variant="fintech"
            onSelectService={shell.select}
          />
        </div>
      </section>

      <ProcessSection />
    </>
  );
}

// ─── Calendar ───────────────────────────────────────────────────────────────────

function Calendar({ p }: { p: any }) {
  const [auth, setAuth] = useState("All");
  const upcomingDates = useMemo(() => getUpcomingTaxDates(), []);
  const rows = upcomingDates.filter((d) => auth === "All" || d.authority === auth);
  return (
    <section className="kn-section" id="tax-calendar">
      <div className="kn-wrap">
        <Reveal>
          <div className="kn-row">
            <h2 className="kn-h2">{p?.title || "Upcoming statutory deadlines"}</h2>
            <div className="kn-tabs" role="tablist">
              {["All", "GSTN", "CBDT", "MCA"].map((a) => (
                <button key={a} role="tab" aria-selected={auth === a} className={auth === a ? "on" : ""} onClick={() => setAuth(a)}>{a}</button>
              ))}
            </div>
          </div>
        </Reveal>
        <ul className="kn-dates" key={auth}>
          {rows.map((d, i) => (
            <li key={i} style={{ ["--i" as any]: i }}>
              <time><b>{d.date.split(" ")[0]}</b>{d.date.split(" ").slice(1).join(" ")}</time>
              <div><strong>{d.title}</strong><span>{d.form} · {d.authority} · {d.category}</span></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ─── Calculators ─────────────────────────────────────────────────────────────

function Calculators({ p }: { p: any }) {
  const items = [
    ["GST liability and ITC", "Compute net outward tax liability against eligible input tax credit."],
    ["Old vs new tax regime", "Compare tax obligations under both slabs for optimal take-home savings."],
    ["Advance tax schedule", "Compute quarterly statutory instalments from projected business earnings."],
  ];

  return (
    <section className="kn-section" id="calculators">
      <div className="kn-wrap">
        <Reveal>
          <div className="kn-row">
            <div>
              <h2 className="kn-h2">{p?.title || "Financial & Tax Calculators"}</h2>
              <p className="kn-lede">{p?.subtitle || "Instant financial projection tools tailored for Indian compliance."}</p>
            </div>
          </div>
        </Reveal>
        <div className="kn-calc-grid">
          {items.map(([t, d], i) => (
            <Reveal key={t} delay={i * 90}>
              <div className="kn-calc-card">
                <span className="kn-calc-icon"><Calculator size={22} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
                <button disabled className="kn-btn kn-btn-ghost kn-btn-sm">Coming soon</button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── About Practice ──────────────────────────────────────────────────────────

function About({ p, config }: { p: any; config: WebsiteConfig }) {
  const firm = config.branding.firmName || "RDS & Associates";
  const stats = [
    { to: 15, suffix: "+", label: "Years of Practice", sub: "Serving Indian enterprises since 2009" },
    { to: 500, suffix: "+", label: "Active Retainers", sub: "Startups, SMEs & Private Limiteds" },
    { to: 100, suffix: "%", label: "ICAI Compliant", sub: "Strict adherence to peer-review benchmarks" },
    { to: 0, suffix: "", label: "Late Penalties", sub: "Guaranteed deadline track record" },
  ];

  const pillars = [
    {
      Icon: ShieldCheck,
      title: "Partner-Led Supervision",
      desc: "Every filing, assessment response, and tax audit report is directly reviewed and signed off by qualified Chartered Accountants.",
    },
    {
      Icon: Scale,
      title: "Ethical & Independent",
      desc: "We strictly uphold the Chartered Accountants Act 1949 guidelines, ensuring unbiased audits and transparent client communication.",
    },
    {
      Icon: Users,
      title: "Full-Stack Corporate Advisory",
      desc: "From seed-stage incorporation and DPIIT startup recognition to complex Transfer Pricing and GST appeals under one roof.",
    },
    {
      Icon: Award,
      title: "Zero-Surprise Compliance",
      desc: "Proactive statutory deadline tracking ensures your business never faces interest levies, late fees, or regulatory notices.",
    },
  ];

  return (
    <section className="kn-section kn-about-section" id="about">
      <div className="kn-wrap">
        <Reveal>
          <div className="kn-about-header">
            <span className="kn-about-badge">ABOUT OUR PRACTICE</span>
            <h2 className="kn-h2">{p?.title || `Excellence & Precision at ${firm}`}</h2>
            <p className="kn-lede">
              {p?.subtitle ||
                `${firm} is a multi-disciplinary Chartered Accountancy firm delivering dependable statutory audit, corporate taxation, and strategic financial advisory across India.`}
            </p>
          </div>
        </Reveal>

        {/* Stats Grid */}
        <div className="kn-about-stats">
          {stats.map((st, i) => (
            <Reveal key={i} delay={i * 80} variant="up">
              <div className="kn-about-stat-card">
                <span className="kn-about-stat-val"><CountUp to={st.to} suffix={st.suffix} duration={1300} /></span>
                <strong className="kn-about-stat-label">{st.label}</strong>
                <small className="kn-about-stat-sub">{st.sub}</small>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal variant="fade" delay={120}>
          <div className="kn-about-divider" aria-hidden="true" />
        </Reveal>

        {/* Pillars Grid */}
        <div className="kn-about-pillars">
          {pillars.map((item, i) => {
            const Icon = item.Icon;
            return (
              <Reveal key={i} delay={i * 100}>
                <div className="kn-about-pillar-card">
                  <div className="kn-about-pillar-icon">
                    <Icon size={24} />
                  </div>
                  <h3 className="kn-about-pillar-title">{item.title}</h3>
                  <p className="kn-about-pillar-desc">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Reviews: auto-rotating with progress bar ───────────────────────────────────

function Reviews({ p }: { p: any }) {
  const list = SHARED_CLIENT_REVIEWS.slice(0, 4);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || prefersReduced() || list.length < 2) return;
    const t = setTimeout(() => setI((n) => (n + 1) % list.length), 6000);
    return () => clearTimeout(t);
  }, [i, paused, list.length]);
  if (!list.length) return null;
  const r = list[i];

  return (
    <section className="kn-section kn-tint" id="testimonials">
      <div className="kn-wrap kn-review-wrap" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <Reveal><h2 className="kn-h2">{p?.title || "Clients who stopped worrying about deadlines"}</h2></Reveal>
        <figure className="kn-review" key={r.id}>
          <blockquote>{r.statement}</blockquote>
          <figcaption><span className="kn-avatar">{r.clientInitials}</span><span><strong>Client {r.clientInitials}</strong><small>{r.businessSector}</small></span></figcaption>
        </figure>
        <div className="kn-dots">
          {list.map((x, n) => (
            <button key={x.id} aria-label={`Review ${n + 1}`} className={n === i ? "on" : ""} onClick={() => setI(n)}>
              <span style={n === i && !paused && !prefersReduced() ? { animation: "knFill 6s linear forwards" } : undefined} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta({ p }: { p: any }) {
  const href = sanitizeLink(p?.buttonLink || p?.ctaLink, "#contact");
  return (
    <section className="kn-cta-wrap">
      <Reveal variant="scale">
        <div className="kn-cta">
          <div className="kn-cta-in">
            <h2>{p?.headline || "Let a CA take the next filing off your plate."}</h2>
            <a href={href} {...getLinkAttributes(href)} className="kn-btn">{p?.buttonText || p?.ctaText || "Talk to a CA"} <ArrowUpRight size={17} /></a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Contact({ p, config, shell }: { p: any; config: WebsiteConfig; shell: Shell }) {
  const rows = [
    [MapPin, config.branding.address || SHARED_FIRM_CONTACT.primaryOffice],
    [Phone, config.branding.phone || SHARED_FIRM_CONTACT.phone],
    [Mail, config.branding.email || SHARED_FIRM_CONTACT.email],
    [Clock, "Mon to Sat, 9:30 AM to 6:30 PM"],
  ] as const;
  return (
    <section className="kn-section" id="contact">
      <div className="kn-wrap kn-contact">
        <Reveal variant="left">
          <h2 className="kn-h2">{p?.title || "Talk to a partner"}</h2>
          <ul className="kn-contact-list">
            {rows.map(([Icon, t], i) => (
              <li key={i} style={{ ["--ci" as any]: i }}><span><Icon size={18} /></span>{t}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal variant="right" delay={120}>
          <div id="kn-hero-form" className={`kn-form-card ${shell.formHighlight ? "kn-pulse" : ""}`}>
            <h3>Request a callback</h3>
            <LeadForm config={config} selectedService={shell.selectedService} onServiceChange={shell.select} source="Kinetic Form" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
