import Image from "next/image";
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  CircleDot,
  Clock3,
  Cpu,
  Layers3,
  LayoutGrid,
  Plus,
  Radio,
  Siren,
} from "lucide-react";
import Navigation from "@/features/landing/components/navigation";
import { Brand } from "@/components/shared/brand";
import { signInPath } from "@/features/auth/config/sign-in";
import HeroModel from "@/features/landing/components/hero-model";
import { features, reliability, faqs, indicators } from "./content";
import Miniature from "@/features/landing/components/miniature";
import Workflow from "@/features/landing/components/workflow";
import { LocationExplorer } from "@/features/landing/components/explorers";

const highlights = [
  [Clock3, "24/7", "Continuous Monitoring Capability"],
  [Cpu, "IoT", "Connected Fire Detection"],
  [Activity, "Real-Time", "Emergency Notifications"],
  [LayoutGrid, "Centralized", "Unified Monitoring Platform"],
] as const;
function Actions() {
  return (
    <div className="actions">
      <a className="button primary" href={signInPath}>
        Access Fire Guard <ArrowRight size={17} />
      </a>
      <a className="button secondary" href="#features">
        Explore Features <ChevronDown size={15} />
      </a>
    </div>
  );
}
function Heading({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div className="section-label">
        <i />
        {label}
      </div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}
const capabilities = [
  "Early smoke and heat detection",
  "Real-time device monitoring",
  "Centralized incident information",
  "Establishment location monitoring",
  "Connected control panels",
  "Emergency notifications",
  "Organized incident documentation",
];
const year = new Date().getFullYear();
const overviewCards = [
  [Building2, "Establishment", "Harbor Exchange"],
  [Layers3, "Selected floor", "Level 02"],
  [Radio, "Panel link", "Connected"],
] as const;
const footerColumns = [
  [
    "Platform",
    [
      ["Overview", "#about"],
      ["Features", "#features"],
      ["How It Works", "#workflow"],
      ["Incident Localization", "#localization"],
    ],
  ],
  ["Resources", [["Frequently Asked Questions", "#faq"]]],
  ["Account", [["Sign In", signInPath]]],
] as const;

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation access={signInPath} />
      <main id="main">
        <section className="hero" id="home">
          <div className="wrap hero-inner">
            <div className="hero-copy">
              <div className="hero-label">
                <i />
                Connected fire safety platform
              </div>
              <h1>
                Detect Early.
                <br />
                Monitor Instantly.
                <br />
                <span>Respond Faster.</span>
              </h1>
              <p>
                Fire Guard integrates connected fire detection devices,
                real-time emergency notifications, incident localization, and
                centralized monitoring into one powerful platform designed to
                enhance establishment safety and emergency coordination.
              </p>
              <Actions />
              <ul className="hero-indicators">
                {indicators.map(([Icon, label]) => (
                  <li key={label}>
                    <Icon size={14} />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            <HeroModel />
          </div>
        </section>
        <section aria-label="System highlights" className="highlights">
          <div className="wrap highlight-inner">
            {highlights.map(([Icon, title, text]) => (
              <div className="highlight" key={title}>
                <div className="highlight-icon">
                  <Icon size={23} />
                </div>
                <div>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="section wrap about" id="about">
          <div>
            <Heading
              label="Connected fire safety"
              title="One Platform. Complete Fire Safety Visibility."
            >
              Fire Guard brings connected detection devices, establishment
              monitoring, emergency notifications, incident localization, and
              centralized incident management together into a unified platform.
              It provides authorized administrators with timely information to
              support effective fire safety monitoring and emergency
              coordination.
            </Heading>
            <ul className="checks">
              {capabilities.map((c) => (
                <li key={c}>
                  <Check size={13} />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="about-screen">
            <div className="window-bar">
              <span className="window-dots">
                <i />
                <i />
                <i />
              </span>
              <span>Fire Guard / Monitoring</span>
              <em>Illustrative</em>
            </div>
            <div className="about-body">
              <div className="micro">
                <CircleDot size={12} /> Monitoring overview
              </div>
              <h3>Establishment overview</h3>
              <div className="small-kpis">
                {overviewCards.map(([Icon, label, value]) => (
                  <div key={label}>
                    <Icon size={16} />
                    <small>{label}</small>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
              <div className="about-plot">
                <div>
                  <span>
                    <Activity size={13} /> Detector signal
                  </span>
                  <small>Sample trace</small>
                </div>
                <Miniature type="signal" />
              </div>
              <a href="#localization">
                Explore incident localization <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </section>
        <section className="section band" id="features">
          <div className="wrap">
            <Heading
              label="Core features"
              title="Everything You Need for Connected Fire Safety"
            >
              Powerful fire detection and emergency monitoring capabilities
              integrated into one centralized platform.
            </Heading>
            <div className="feature-grid">
              {features.map((f) => (
                <article className="feature-card" key={f.title}>
                  <f.icon className="feature-icon" size={23} />
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                  <div className="feature-visual">
                    <Miniature type={f.visual} />
                    <span>{f.caption}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="section wrap" id="workflow">
          <Heading
            label="How it works"
            title="From Detection to Centralized Monitoring"
          >
            Connected devices and centralized monitoring work together to
            provide timely fire detection information and organized incident
            management.
          </Heading>
          <Workflow />
          <p className="workflow-note">
            <Siren size={15} /> Follow local emergency reporting procedures
            immediately when a fire is suspected.
          </p>
        </section>
        <section className="section wrap" id="localization">
          <Heading
            label="Incident localization"
            title="Know Where an Incident Is Detected"
          >
            Select a floor and a detector to inspect its registered location.
            The reporting detector identifies the room associated with an alert.
            The point of ignition may be elsewhere.
          </Heading>
          <LocationExplorer />
        </section>
        <section className="section band" id="reliability">
          <div className="wrap">
            <Heading
              label="Reliability and security"
              title="Designed for Reliability and Authorized Access"
            />
            <div className="reliability-grid">
              {reliability.map((f) => (
                <article key={f.title}>
                  <f.icon size={22} />
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="section wrap faq" id="faq">
          <Heading label="Support" title="Frequently Asked Questions" />
          <div className="questions">
            {faqs.map(([q, a]) => (
              <details key={q} name="fire-guard-faq">
                <summary>
                  {q}
                  <Plus size={16} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="final-cta">
          <div className="wrap">
            <Image
              src="/images/Fire-Guard-Logo.webp"
              alt=""
              width={260}
              height={260}
              className="cta-logo"
            />
            <div className="section-label">
              <i />
              Fire Guard
            </div>
            <h2>
              Be Connected. Be Prepared.
              <br />
              <span>Stay Protected.</span>
            </h2>
            <p>
              Experience centralized fire detection, connected device
              monitoring, incident localization, and real-time emergency
              management through one unified platform.
            </p>
            <Actions />
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <Brand />
              <p className="footer-tag">
                Connected Protection. Faster Response.
              </p>
              <p>
                Connected fire safety and centralized emergency monitoring for
                authorized administrators.
              </p>
            </div>
            {footerColumns.map(([title, items]) => (
              <div key={title}>
                <h3>{title}</h3>
                {items.map(([label, url]) => (
                  <a key={label} href={url}>
                    {label}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="copyright">
            © {year} Fire Guard. All rights reserved.
          </div>
        </div>
      </footer>
    </>
  );
}
