import { Link, useNavigate } from 'react-router-dom';

const PRESETS = {
  404: {
    code: '404',
    eyebrow: 'Page not found',
    title: 'We could not find that page',
    description:
      'The link may be broken, or the page may have been moved. Check the URL or head back to the home page.',
  },
  500: {
    code: '500',
    eyebrow: 'Server error',
    title: 'Something went wrong on our end',
    description:
      'An unexpected error occurred while processing your request. Please try again in a moment.',
  },
  403: {
    code: '403',
    eyebrow: 'Access denied',
    title: 'You do not have permission to view this',
    description:
      'Please sign in with an authorized account or return to your dashboard.',
  },
};

function ErrorIllustration({ status }) {
  if (status === 404) {
    return (
      <svg
        className="w-24 h-24 mx-auto mb-4"
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="44" cy="44" r="24" fill="#EDE5D8" fillOpacity="0.6" stroke="#C6A15B" strokeWidth="2" />
        <path d="M61 61L78 78" stroke="#292821" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M37 37L51 51M51 37L37 51" stroke="#292821" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (status === 403) {
    return (
      <svg
        className="w-24 h-24 mx-auto mb-4"
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="24" y="42" width="48" height="36" rx="8" fill="#EDE5D8" fillOpacity="0.6" stroke="#C6A15B" strokeWidth="2" />
        <path d="M34 42V32C34 24.268 40.268 18 48 18C55.732 18 62 24.268 62 32V42" stroke="#292821" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="48" cy="58" r="4" fill="#292821" />
        <path d="M48 62V68" stroke="#292821" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      className="w-24 h-24 mx-auto mb-4"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M48 16L80 74H16L48 16Z"
        fill="#EDE5D8"
        fillOpacity="0.6"
        stroke="#C6A15B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M48 38V54" stroke="#292821" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="63" r="2.5" fill="#292821" />
    </svg>
  );
}

export default function ErrorPage({
  status = 404,
  title,
  description,
  onRetry,
}) {
  const navigate = useNavigate();
  const preset = PRESETS[status] || PRESETS[500];

  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-16 bg-[#FAF9F6] text-[#292821]">
      <div className="w-full max-w-lg p-8 sm:p-10 rounded-xl border border-[#EDE5D8] bg-white shadow-sm text-center">
        <ErrorIllustration status={status} />
        <p className="text-xs uppercase tracking-[0.22em] text-[#C6A15B] font-medium mb-2">
          {preset.eyebrow}
        </p>
        <div className="text-6xl sm:text-7xl font-light tracking-tight text-[#292821]/20 select-none">
          {preset.code}
        </div>
        <h1 className="mt-3 text-2xl sm:text-3xl font-light text-[#292821]">
          {title || preset.title}
        </h1>
        <p className="mt-3 text-sm text-[#292821]/70 leading-relaxed">
          {description || preset.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="px-5 py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer"
            >
              Try again
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 rounded-md border border-[#EDE5D8] bg-white text-[#292821] text-sm font-medium hover:border-[#C6A15B] transition-colors cursor-pointer"
            >
              Go back
            </button>
          )}
          <Link
            to="/"
            className="px-5 py-2.5 rounded-md bg-[#292821] text-[#FAF9F6] text-sm font-medium hover:bg-[#292821]/90 transition-colors"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
