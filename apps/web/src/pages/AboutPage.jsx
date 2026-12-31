import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal';
import '../styles/AboutPage.css';

const PRINCIPLES = [
  {
    title: 'Clarity',
    desc: 'Make important operational information easier to access and understand.',
  },
  {
    title: 'Accountability',
    desc: 'Encourage traceable records and responsible operational management.',
  },
  {
    title: 'Simplicity',
    desc: 'Reduce unnecessary complexity in everyday fleet and compliance workflows.',
  },
  {
    title: 'Responsible Access',
    desc: 'Ensure users can access information and functionality according to their responsibilities.',
  },
];

const APPROACH_POINTS = [
  {
    label: 'Centralized Information',
    title: 'Centralized fleet and compliance information.',
    detail:
      'Keep vehicle records, driver assignments, and compliance documents in one structured workspace instead of scattered spreadsheets.',
  },
  {
    label: 'Organization Separation',
    title: 'Organization-based data separation.',
    detail:
      'Each carrier agency operates in its own isolated environment so operational records remain private and organized.',
  },
  {
    label: 'Role-Based Access',
    title: 'Role-based access for different users.',
    detail:
      'Administrators, compliance managers, and drivers each see only the tools and records relevant to their responsibilities.',
  },
  {
    label: 'Document Verification',
    title: 'Structured document verification.',
    detail:
      'Submissions follow a clear review workflow with expiration tracking, helping teams stay ahead of upcoming renewals.',
  },
  {
    label: 'Traceable Activity',
    title: 'Traceable operational activity.',
    detail:
      'Important updates, assignments, and verifications are recorded chronologically for clear internal accountability.',
  },
];

export default function AboutPage() {
  const [activeApproach, setActiveApproach] = useState(0);
  const [activePrinciple, setActivePrinciple] = useState(0);

  const handleHeroMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <main className="about-page">
      {/* Hero */}
      <section className="about-hero-bg" onMouseMove={handleHeroMouseMove}>
        <div className="max-w-5xl mx-auto px-6 pt-16 md:pt-24 pb-20 relative z-10">
          <div className="max-w-3xl">
            <div className="w-10 h-0.5 bg-[#C6A15B] mb-6" />
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-tight leading-[1.12] text-[#292821]">
              About Us — Bringing Clarity to Carrier Operations.
            </h1>
            <p className="mt-6 text-base md:text-lg text-[#292821]/75 max-w-2xl leading-relaxed">
              We are building a centralized platform to simplify how carrier agencies manage fleet
              operations, driver assignments and compliance documentation.
            </p>
          </div>
        </div>
        <div className="about-hero-grid-dazzle" aria-hidden="true" />
        <div className="about-hero-glow" aria-hidden="true" />
      </section>

      {/* Why We Exist */}
      <section className="about-surface">
        <Reveal className="max-w-5xl mx-auto px-6 py-16 md:py-20 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <p className="about-eyebrow text-xs uppercase font-medium mb-3">Why We Exist</p>
            <h2 className="text-2xl sm:text-3xl font-light tracking-tight leading-snug">
              Making Complex Carrier Operations Easier to Manage.
            </h2>
          </div>
          <div className="md:col-span-7 space-y-5 text-sm sm:text-base text-[#292821]/80 leading-relaxed">
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C6A15B] shrink-0" />
                <span>Fleet and driver information can become fragmented across different systems.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C6A15B] shrink-0" />
                <span>Tracking document expirations requires consistent attention.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C6A15B] shrink-0" />
                <span>Managing assignments and operational records can become difficult as agencies grow.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C6A15B] shrink-0" />
                <span>Disconnected processes make it harder to maintain visibility and accountability.</span>
              </li>
            </ul>
            <p className="pt-2 text-[#292821]/75">
              Carrier operations should not depend on scattered information and disconnected
              processes. They should work through organized systems where every responsibility and
              important record has a clear place.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Mission & Vision */}
      <section className="max-w-5xl mx-auto px-6 py-16 md:py-20 grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="text-xl sm:text-2xl font-light tracking-tight mb-4 text-[#292821]">
            Our Mission
          </h2>
          <p className="text-sm sm:text-base text-[#292821]/75 leading-relaxed">
            Our mission is to make carrier operations more organized and manageable by bringing fleet
            oversight, driver coordination and compliance documentation into a centralized digital
            workspace.
          </p>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-light tracking-tight mb-4 text-[#292821]">
            Our Vision
          </h2>
          <p className="text-sm sm:text-base text-[#292821]/75 leading-relaxed">
            We envision a more connected transportation environment where carrier agencies can manage
            their operations with greater clarity, accountability and confidence.
          </p>
        </div>
      </section>

      {/* Core Principles */}
      <section className="max-w-5xl mx-auto px-6 py-12 md:py-16">
        <Reveal>
          <p className="about-eyebrow text-xs uppercase font-medium mb-3">Our Core Principles</p>
          <h2 className="text-2xl sm:text-3xl font-light tracking-tight mb-10">
            What guides how we build.
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {PRINCIPLES.map((item, idx) => {
              const isActive = activePrinciple === idx;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setActivePrinciple(idx)}
                  onMouseEnter={() => setActivePrinciple(idx)}
                  className={`about-principle text-left cursor-pointer ${isActive ? '!border-t-[#C6A15B]' : ''
                    }`}
                >
                  <h3 className="text-base font-medium text-[#292821] inline-flex items-center gap-2">
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] animate-pulse" />
                    )}
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#292821]/70 leading-relaxed">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* Our Approach (Interactive) */}
      <section className="max-w-5xl mx-auto px-6 py-12 md:py-16">
        <div className="rounded-xl border border-[#EDE5D8] bg-white p-6 sm:p-8 md:p-10">
          <p className="about-eyebrow text-xs uppercase font-medium mb-3">Our Approach</p>
          <h2 className="text-xl sm:text-2xl font-light tracking-tight mb-8">
            Structured around real carrier workflows.
          </h2>

          {/* Mobile: horizontal scrollable pills */}
          <div className="flex md:hidden flex-nowrap overflow-x-auto gap-2 mb-6 pb-1">
            {APPROACH_POINTS.map((point, idx) => (
              <button
                key={point.label}
                type="button"
                onClick={() => setActiveApproach(idx)}
                className={`about-tab shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-medium ${activeApproach === idx ? 'active' : ''
                  }`}
              >
                {point.label}
              </button>
            ))}
          </div>

          {/* Desktop: balanced 2-column split */}
          <div className="grid md:grid-cols-12 gap-6 items-stretch">
            <div className="hidden md:flex md:col-span-5 flex-col gap-2">
              {APPROACH_POINTS.map((point, idx) => (
                <button
                  key={point.label}
                  type="button"
                  onClick={() => setActiveApproach(idx)}
                  className={`about-tab text-left px-4 py-3 rounded-lg text-sm font-medium flex items-center justify-between ${activeApproach === idx ? 'active' : ''
                    }`}
                >
                  <span>{point.label}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${activeApproach === idx ? 'bg-[#C6A15B]' : 'bg-transparent'
                      }`}
                  />
                </button>
              ))}
            </div>

            <div className="md:col-span-7 p-6 sm:p-8 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] flex flex-col justify-center">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#C6A15B] font-medium mb-2">
                0{activeApproach + 1} / Approach
              </span>
              <h3 className="text-lg font-medium text-[#292821]">
                {APPROACH_POINTS[activeApproach].title}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-[#292821]/75 leading-relaxed">
                {APPROACH_POINTS[activeApproach].detail}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-[#EDE5D8] bg-[#EDE5D8]/20 mt-8">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-light tracking-tight">
            Building Better Carrier Operations, Together.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#292821]/70 max-w-lg mx-auto">
            Explore how a more organized approach to fleet and compliance management can support your
            agency.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link
              to="/register"
              data-label="Register"
              className="btn-slide px-6 py-2.5 rounded-full bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors"
            >
              <span className="btn-slide-inner">Register</span>
            </Link>
            <Link
              to="/contact"
              data-label="Contact Us"
              className="btn-slide px-6 py-2.5 rounded-full border border-[#EDE5D8] bg-[#FAF9F6] text-[#292821] text-sm font-medium hover:bg-[#EDE5D8]/60 transition-colors"
            >
              <span className="btn-slide-inner">Contact Us</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
