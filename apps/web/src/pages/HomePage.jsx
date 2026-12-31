import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal';
import '../styles/HomePage.css';

const PILLARS = [
  {
    num: '01 / Fleet',
    title: 'Carrier & Truck Control',
    desc: 'Manage active units, maintenance states, and full historical driver assignments with strict agency isolation.',
    detail: 'Includes unit status tracking, VIN records, and driver assignment history.',
  },
  {
    num: '02 / Compliance',
    title: 'Automated Expiry Tracking',
    desc: 'Verify CDL, medical cards, insurance, and inspections while receiving timely alerts before deadlines.',
    detail: 'Includes 30-day expiry alerts, document review queues, and law updates.',
  },
  {
    num: '03 / Operational Transparency',
    title: 'Activity & Compliance History',
    desc: 'Append-only activity logs and clear operational records for complete agency accountability.',
    detail: 'Includes chronological audit trails for every assignment and verification.',
  },
];

export default function HomePage() {
  const [activePillar, setActivePillar] = useState(0);
  return (
    <main className="home-page bg-[#FAF9F6] text-[#292821]">
      {/* Full-bleed Hero with Text & CTA Overlaid on Photo */}
      <section className="relative w-full overflow-hidden">
        <img
          src="/hero-truck.jpg"
          alt="Modern semi-truck on open highway"
          className="w-full h-[560px] sm:h-[640px] md:h-[720px] object-cover object-center"
        />
        {/* Subtle top-to-bottom ivory wash so Charcoal text is crisp over the sky */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF9F6]/90 via-[#FAF9F6]/45 to-transparent" />

        <div className="absolute inset-x-0 top-0 max-w-4xl mx-auto px-6 pt-16 sm:pt-24 text-center z-10">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.08] text-[#292821] max-w-2xl mx-auto">
            Control your fleet like never before.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#292821]/80 max-w-lg mx-auto leading-relaxed">
            Real-time compliance tracking, automated expiry alerts, and seamless
            carrier management — all in one quiet, powerful platform.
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
              to="/about"
              data-label="Learn More"
              className="btn-slide px-6 py-2.5 rounded-full border border-[#EDE5D8] bg-[#FAF9F6]/80 backdrop-blur-sm text-[#292821] text-sm font-medium hover:bg-[#EDE5D8] transition-colors"
            >
              <span className="btn-slide-inner">Learn More</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Subtle 3-column pillars */}
      <section className="home-pillars border-t border-[#EDE5D8] bg-[#EDE5D8]/25">
        <Reveal className="max-w-5xl mx-auto px-6 py-12 md:py-20 grid md:grid-cols-3 gap-5 md:gap-10">
          {PILLARS.map((item, idx) => {
            const isActive = activePillar === idx;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setActivePillar(idx)}
                onMouseEnter={() => setActivePillar(idx)}
                className={`text-left p-5 md:p-6 rounded-lg border transition-all cursor-pointer ${isActive
                    ? 'border-[#C6A15B] bg-white shadow-sm'
                    : 'border-[#EDE5D8] bg-white/70 md:bg-transparent md:border-transparent hover:border-[#EDE5D8]'
                  }`}
              >
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#C6A15B] uppercase tracking-wider">
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] animate-pulse" />
                  )}
                  {item.num}
                </span>
                <h2 className="mt-2 text-lg font-medium text-[#292821]">{item.title}</h2>
                <p className="mt-2 text-sm text-[#292821]/70 leading-relaxed">{item.desc}</p>
                <p
                  className={`mt-3 text-xs text-[#C6A15B] transition-opacity duration-200 ${isActive ? 'opacity-100' : 'opacity-0 md:opacity-0'
                    }`}
                >
                  {item.detail}
                </p>
              </button>
            );
          })}
        </Reveal>
      </section>

      {/* Role-Based Portals */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <Reveal>
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C6A15B] font-medium">
              Built for Every Role
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-light tracking-tight">
              One platform, dedicated workspaces for every part of carrier operations.
            </h2>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-5">
            {[
              {
                role: 'Carrier Administrator',
                desc: 'Manage agency operations, fleet, drivers and team members.',
              },
              {
                role: 'Compliance Manager',
                desc: 'Review documentation, monitor expirations and manage compliance activities.',
              },
              {
                role: 'Driver',
                desc: 'Access assigned vehicles, submit documents and track verification status.',
              },
            ].map((item) => (
              <div
                key={item.role}
                className="p-6 rounded-lg border border-[#EDE5D8] bg-white flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-medium text-[#292821]">{item.role}</h3>
                  <p className="mt-2 text-xs text-[#292821]/70 leading-relaxed">{item.desc}</p>
                </div>
                <span className="mt-5 inline-block text-[11px] uppercase tracking-wider text-[#C6A15B]">
                  Role-Isolated
                </span>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-[#EDE5D8] bg-[#EDE5D8]/20">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-light tracking-tight">
            Ready to streamline your carrier compliance?
          </h2>
          <p className="mt-3 text-sm text-[#292821]/70 max-w-md mx-auto">
            Register with your carrier agency or reach out to our team for a guided walkthrough.
          </p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link
              to="/register"
              data-label="Create Account"
              className="btn-slide px-6 py-2.5 rounded-full bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors"
            >
              <span className="btn-slide-inner">Create Account</span>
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
