const SECTIONS = [
  {
    id: '1',
    title: 'Introduction & Operator Identity',
    summary:
      'AR.CRM is a multi-tenant Trucking & Carrier Compliance Management System maintained as a portfolio demonstration project by the AR.CRM Project Maintainer (an independent developer, not a registered commercial entity). By using the Platform, you agree to these Terms.',
  },
  {
    id: '2',
    title: 'Eligibility & Account Security',
    summary:
      'You must be 18+ and provide accurate registration details. New accounts and sensitive updates require 6-digit email OTP verification. Credential sharing and false identities are prohibited.',
  },
  {
    id: '3',
    title: 'Roles & Multi-Tenant Isolation',
    summary:
      'Access is strictly role-based (Super Admin, Carrier Admin, Compliance Manager, Driver) within isolated agency Tenants. Privilege escalation and cross-tenant access attempts are strictly prohibited.',
  },
  {
    id: '4',
    title: 'Acceptable Use & Prohibited Conduct',
    summary:
      'Prohibits unauthorized access, scraping, malware/disguised executables, active-script PDFs, bypassing auth/rate limits, IDOR/path-traversal exploits, and forging compliance records.',
  },
  {
    id: '5',
    title: 'Fleet, Driver & Document Verification',
    summary:
      'Users are solely responsible for accurate driver/vehicle records and authentic uploads (PDF/JPEG/PNG). Internal verification by a Compliance Manager is a workflow status only—not government or DOT certification.',
  },
  {
    id: '6',
    title: 'No Guarantee of Alerts or Inspections',
    summary:
      '30-day alerts, digital pre-trip checklists, and insurance records are convenience tools only. Users must not rely exclusively on AR.CRM for legally required expiry monitoring, physical inspections, or insurance coverage.',
  },
  {
    id: '7',
    title: 'Audit Logs & Reports',
    summary:
      'Key security and compliance actions are logged for traceability. Users are responsible for securing and lawfully handling any exported CSV/PDF reports.',
  },
  {
    id: '8',
    title: 'Intellectual Property & Data Handling',
    summary:
      'Platform code and branding belong to the AR.CRM Project Maintainer. You retain ownership of your uploaded documents and grant us a limited, non-exclusive license to store, scan, process, and display them solely to operate the Platform.',
  },
  {
    id: '9',
    title: 'Privacy & Demonstration Disclaimer',
    summary:
      'Personal Information is governed by our Privacy Policy. AR.CRM is a portfolio demonstration project—not a launched commercial service—and is not affiliated with FMCSA, DOT, or any government authority.',
  },
  {
    id: '10',
    title: 'Limitation of Liability & Indemnification',
    summary:
      'Provided "as-is" without an uptime SLA. Subject to applicable law in your jurisdiction, the Maintainer is not liable for indirect or consequential damages, and you agree to indemnify us for claims arising from your misuse or unlawful uploads.',
  },
  {
    id: '11',
    title: 'Suspension, Termination & Governing Law',
    summary:
      'Accounts may be suspended or terminated for misuse or security risks. These Terms are governed by the applicable laws of the Maintainer\'s operating jurisdiction, subject to mandatory local consumer or statutory protections.',
  },
  {
    id: '12',
    title: 'Contact & Version',
    summary:
      'Version 1.0 | Effective Date: December 27, 2026 | Maintainer: AR.CRM Project Maintainer | Contact: contact@arcrm-demo.local',
  },
];

export default function TermsPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 text-[#292821] space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-light text-[#292821]">
          Terms &amp; Conditions
        </h1>
        <span className="text-xs text-[#292821]/60">Version 1.0 &middot; Dec 27, 2026</span>
      </div>

      <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 font-medium">
        <b>Note: </b>Read data carefully.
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
              {SECTIONS.map((sec) => (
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
