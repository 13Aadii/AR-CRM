import { Link } from 'react-router-dom';

const PRIVACY_SECTIONS = [
  {
    id: '1',
    title: 'Introduction and Scope',
    summary:
      'This Privacy Policy explains how the Platform Operator ("Service Provider", "we", "us") collects, uses, stores, and protects Personal Information and Fleet and Compliance Records when you use AR.CRM. It applies to all Authorized Organization Users, Drivers, Compliance Managers, Carrier Admins, and Platform Administrators, and operates alongside our Terms & Conditions.',
  },
  {
    id: '2',
    title: 'Information We Collect',
    summary:
      'We collect mandatory Account Information (full name, email address, bcrypt-hashed password, assigned role, and organization membership) and optional or operational Fleet and Compliance Records (driver profiles, CDL and medical certificate metadata, vehicle VINs, license plates, unit numbers, insurance records, and uploaded documents).',
  },
  {
    id: '3',
    title: 'Information Collected Automatically',
    summary:
      'When you access the Platform, our servers automatically record your IP address, browser/device User-Agent string, login timestamps, and security/audit event logs to support session security, rate limiting, and operational diagnostics.',
  },
  {
    id: '4',
    title: 'How and Why We Use Information',
    summary:
      'Information is used to authenticate Accounts, enforce role-based access, manage driver-to-vehicle assignments, process compliance document workflows, generate 30-day expiration alerts, produce operational CSV/PDF reports, and maintain security Audit Logs.',
  },
  {
    id: '5',
    title: 'Legal Grounds for Processing',
    summary:
      'We process Account and Fleet Records as necessary to provide the requested Services, to support legitimate security and auditability interests, and—where applicable—based on explicit user consent (such as optional product update communications, which remain separate from mandatory account processing).',
  },
  {
    id: '6',
    title: 'Driver and Employee Information',
    summary:
      'Driver records include identity details, CDL and medical certificate metadata, vehicle assignments, pre-trip inspection checklists, and electronic policy acknowledgements. Access to driver medical certificates is restricted to authorized organization roles. AR.CRM does not collect medical diagnoses.',
  },
  {
    id: '7',
    title: 'Fleet, Vehicle and Compliance Records',
    summary:
      'Carrier Organizations maintain vehicle VINs, license plates, unit numbers, registration expirations, inspection records, maintenance notes, and insurance policy metadata. These records are accessible to Authorized Organization Users based on their assigned role.',
  },
  {
    id: '8',
    title: 'Document Upload, Storage and Processing',
    summary:
      'Supported uploads (PDF, JPEG, PNG up to 10 MB) undergo file-extension, MIME-type, magic-byte signature, and PDF active-content validation, and are fingerprinted with a SHA-256 checksum. Files are stored in private local storage in development; cloud object storage (S3/R2) and ClamAV scanning are supported via configuration when deployed.',
  },
  {
    id: '9',
    title: 'Account Authentication and Security',
    summary:
      'Passwords are stored exclusively as bcrypt hashes (never in plaintext). Account registration, password resets, and sensitive profile updates require 6-digit email OTP verification. Sessions are managed via HttpOnly JWT access and refresh cookies.',
  },
  {
    id: '10',
    title: 'Organization Access and Multi-Tenant Data Isolation',
    summary:
      'Each Carrier Organization operates within a logically isolated Tenant enforced by server-side role and organization-ownership checks. Cross-tenant access is prohibited. Platform Administrators may access organization-level metadata and Audit Logs solely for oversight and security.',
  },
  {
    id: '11',
    title: 'Data Sharing and Third-Party Service Providers',
    summary:
      'We do not sell Personal Information. Information is shared only with Authorized Organization Users within your Tenant, Platform Administrators, and essential Third-Party Service Providers (such as SMTP email delivery, database, and hosting infrastructure) strictly to operate the Services.',
  },
  {
    id: '12',
    title: 'Cookies and Similar Technologies',
    summary:
      'AR.CRM uses essential HttpOnly cookies for JWT authentication and session continuity. We do not use third-party advertising or cross-site tracking cookies.',
  },
  {
    id: '13',
    title: 'Data Security Measures',
    summary:
      'Implemented controls include bcrypt password hashing, HttpOnly JWT authentication, role-based access control (RBAC), tenant-scoped database queries, rate limiting, and append-only Audit Logs. No formal third-party security certifications (such as SOC 2 or ISO 27001) are claimed.',
  },
  {
    id: '14',
    title: 'Data Retention and Deletion',
    summary:
      'Account, driver, document, authentication, and audit records are retained while an Account or Organization remains active. Formal retention schedules and automated backup purge timelines have not yet been established and require an operator policy decision.',
  },
  {
    id: '15',
    title: 'International Data Transfers',
    summary:
      'Hosting locations and cross-border data transfer mechanisms depend on the final production infrastructure selected by the Platform Operator and are not yet fixed.',
  },
  {
    id: '16',
    title: 'User Privacy Rights and Requests',
    summary:
      'Users may request access, correction, or deletion of Personal Information, or withdraw optional marketing consent via account settings or by contacting the Service Provider. Organization Administrators control business fleet records within their Tenant.',
  },
  {
    id: '17',
    title: "Children's Privacy",
    summary:
      'AR.CRM is intended solely for commercial and organizational use by adults (18 years or older) and is not directed at children.',
  },
  {
    id: '18',
    title: 'Security Incidents and Breach Notifications',
    summary:
      'In the event of a confirmed security incident affecting Personal Information, we will investigate, contain, and remediate the issue and notify affected Organizations or Users where required by applicable law.',
  },
  {
    id: '19',
    title: 'Policy Updates',
    summary:
      'We may update this Privacy Policy from time to time by publishing a revised version with an updated effective date and version number. Material changes will be communicated through the Platform.',
  },
  {
    id: '20',
    title: 'Contact Information',
    summary:
      'Platform Operator: AR.CRM Project Maintainer | Privacy & Legal Requests: contact@arcrm-demo.local | Version 1.0 | Effective Date: December 27, 2026.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 text-[#292821] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-light text-[#292821]">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#292821]/60 mt-1">
            Operates alongside our{' '}
            <Link to="/terms" className="text-[#292821] underline underline-offset-4">
              Terms &amp; Conditions
            </Link>
          </p>
        </div>
        <span className="text-xs text-[#292821]/60">Version 1.0 &middot; Dec 27, 2026</span>
      </div>

      <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 font-medium">
        Read data carefully.
      </div>

      <div className="rounded-xl border border-[#EDE5D8] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#292821] text-[#FAF9F6] text-[11px] uppercase tracking-[0.14em]">
              <tr>
                <th className="px-5 py-3.5 font-medium w-14">#</th>
                <th className="px-5 py-3.5 font-medium w-64">Topic</th>
                <th className="px-5 py-3.5 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE5D8]">
              {PRIVACY_SECTIONS.map((sec) => (
                <tr key={sec.id} className="hover:bg-[#FAF9F6]/70 transition-colors align-top">
                  <td className="px-5 py-4 font-semibold text-[#C6A15B]">{sec.id}</td>
                  <td className="px-5 py-4 font-semibold text-[#292821]">{sec.title}</td>
                  <td className="px-5 py-4 text-xs sm:text-sm text-[#292821]/80 leading-relaxed">
                    {sec.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
