import { apiUrl } from '../services/api';
import { useEffect, useRef, useState } from 'react';
import '../styles/ContactPage.css';

const TOPICS = [
  'Agency Onboarding',
  'Fleet & Driver Management',
  'Compliance & Document Workflows',
  'General Inquiry',
];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [topicOpen, setTopicOpen] = useState(false);
  const topicRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (topicRef.current && !topicRef.current.contains(e.target)) {
        setTopicOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [form, setForm] = useState({
    name: '',
    email: '',
    topic: TOPICS[0],
    message: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not send message. Please try again.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    setForm({ name: '', email: '', topic: TOPICS[0], message: '' });
    setSubmitted(false);
  };

  const handleTopicKeyDown = (e) => {
    const currentIndex = TOPICS.indexOf(form.topic);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!topicOpen) setTopicOpen(true);
      else setForm((prev) => ({ ...prev, topic: TOPICS[(currentIndex + 1) % TOPICS.length] }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!topicOpen) setTopicOpen(true);
      else {
        setForm((prev) => ({
          ...prev,
          topic: TOPICS[(currentIndex - 1 + TOPICS.length) % TOPICS.length],
        }));
      }
    } else if (e.key === 'Escape') {
      setTopicOpen(false);
    } else if (e.key === 'Tab') {
      setTopicOpen(false);
    }
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <main
      onMouseMove={handleMouseMove}
      className="contact-page interactive-grid-bg interactive-grid-bg--dark md:min-h-[calc(100vh-8rem)] flex items-start md:items-center"
    >
      <div className="interactive-grid-dazzle" aria-hidden="true" />
      <section className="relative z-10 w-full max-w-2xl mx-auto px-6 py-8 md:py-16 space-y-8">
        {/* Header above form */}
        <div>
          <div className="w-10 h-0.5 bg-[#C6A15B] mb-5" />
          <h1 className="text-3xl sm:text-4xl font-light tracking-tight leading-[1.15]">
            Get in touch.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#292821]/70 leading-relaxed">
            Questions about onboarding or compliance workflows? Send us a note.
          </p>
        </div>

        {/* Direct Contact Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=arcrm990@gmail.com"
            target="_blank"
            rel="noreferrer"
            className="p-4 rounded-xl border border-[#EDE5D8] bg-white flex items-center gap-3.5 hover:border-[#C6A15B] hover:-translate-y-0.5 transition-all shadow-2xs"
          >
            <div className="w-10 h-10 rounded-lg bg-[#292821] text-[#C6A15B] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M22 6l-10 7L2 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#292821]/55 font-medium">
                Email Us
              </p>
              <p className="text-sm font-medium text-[#292821] truncate">arcrm990@gmail.com</p>
            </div>
          </a>

          <a
            href="https://www.instagram.com/arcrm2026/"
            target="_blank"
            rel="noreferrer"
            className="p-4 rounded-xl border border-[#EDE5D8] bg-white flex items-center gap-3.5 hover:border-[#C6A15B] hover:-translate-y-0.5 transition-all shadow-2xs"
          >
            <div className="w-10 h-10 rounded-lg bg-[#292821] text-[#C6A15B] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="2" y="2" width="20" height="20" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#292821]/55 font-medium">
                Instagram
              </p>
              <p className="text-sm font-medium text-[#292821] truncate">@arcrm2026</p>
            </div>
          </a>
        </div>

        {/* Form Card */}
        <div className="rounded-xl border border-[#EDE5D8] bg-white p-6 sm:p-8 md:p-10 shadow-sm">
          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-10 h-10 rounded-full bg-[#EDE5D8]/60 text-[#292821] mx-auto flex items-center justify-center text-sm font-medium">
                ✓
              </div>
              <h2 className="text-xl font-light text-[#292821]">Message received</h2>
              <p className="text-sm text-[#292821]/70 max-w-sm mx-auto">
                Thank you for reaching out, <strong>{form.name}</strong>. Our team will review your{' '}
                {form.topic.toLowerCase()} note and respond shortly.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-2 px-5 py-2 rounded-full border border-[#EDE5D8] text-xs font-medium text-[#292821] hover:bg-[#EDE5D8]/40 transition-colors cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="contact-input w-full px-4 py-2.5 rounded-md text-sm"
                    placeholder="Jane Doe"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="contact-input w-full px-4 py-2.5 rounded-md text-sm"
                    placeholder="jane@carrier.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-2">
                  Topic
                </label>
                <div ref={topicRef} onKeyDown={handleTopicKeyDown} className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={topicOpen}
                    onClick={() => setTopicOpen((prev) => !prev)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#EDE5D8] bg-white text-sm text-[#292821] flex items-center justify-between hover:border-[#C6A15B]/70 focus:outline-none focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/15 transition-all cursor-pointer"
                  >
                    <span>{form.topic}</span>
                    <svg
                      className={`w-4 h-4 text-[#C6A15B] transition-transform duration-200 ${topicOpen ? 'rotate-180' : ''
                        }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {topicOpen && (
                    <div className="absolute left-0 right-0 mt-2 rounded-xl border border-[#EDE5D8] bg-white shadow-lg py-1.5 z-30">
                      {TOPICS.map((t) => {
                        const active = form.topic === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, topic: t });
                              setTopicOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2 text-sm transition-colors cursor-pointer flex items-center justify-between ${active
                                ? 'bg-[#FAF9F6] text-[#292821] font-medium'
                                : 'text-[#292821]/75 hover:bg-[#FAF9F6] hover:text-[#292821]'
                              }`}
                          >
                            <span>{t}</span>
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292821]/70 mb-2">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="contact-input w-full px-4 py-2.5 rounded-md text-sm"
                  placeholder="Tell us about your fleet size and compliance needs..."
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                data-label={sending ? 'Sending...' : 'Send message'}
                className="btn-slide w-full sm:w-auto px-7 py-2.5 rounded-full bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span className="btn-slide-inner">
                  {sending ? 'Sending...' : 'Send message'}
                </span>
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
