import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  CARRIER_ADMIN: 'Carrier Admin',
  COMPLIANCE_MANAGER: 'Compliance Manager',
  DRIVER: 'Driver',
};

export default function SettingsSection({ orgName = '', orgId = '', user = null, role: propRole = '' }) {
  const { memberships } = useAuth();
  const activeMembership = memberships?.find((m) => m.organizationId === orgId) || memberships?.[0];
  const resolvedRole =
    propRole ||
    (user?.isSuperAdmin ? 'SUPER_ADMIN' : activeMembership?.role || 'CARRIER_ADMIN');
  const roleLabel = ROLE_LABELS[resolvedRole] || resolvedRole;
  const isOrgAdmin = resolvedRole === 'CARRIER_ADMIN' || resolvedRole === 'SUPER_ADMIN';
  const isSuperAdmin = resolvedRole === 'SUPER_ADMIN';

  const [sysControls, setSysControls] = useState(() => {
    try {
      const savedSys = localStorage.getItem('arcrm_superadmin_system_settings');
      if (savedSys) return JSON.parse(savedSys);
    } catch {
      // ignore
    }
    return {
      allowNewRegistrations: true,
      requireEmailOtp: true,
      enforceTurnstile: true,
      maintenanceMode: false,
    };
  });
  const [sysSaved, setSysSaved] = useState(false);

  const toggleSysControl = (key) => {
    setSysControls((prev) => ({ ...prev, [key]: !prev[key] }));
    setSysSaved(false);
  };

  const handleSaveSysControls = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem('arcrm_superadmin_system_settings', JSON.stringify(sysControls));
    } catch {
      // ignore
    }
    setSysSaved(true);
  };

  const [prefs, setPrefs] = useState({
    driverExpiryAlerts: true,
    vehicleAlerts: true,
    dailyDigest: false,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!orgId || !isOrgAdmin) return;
    apiFetch(`/api/orgs/${orgId}/notifications/preferences`)
      .then((res) => {
        if (res?.preference) {
          setPrefs({
            driverExpiryAlerts: res.preference.docExpiry ?? true,
            vehicleAlerts: res.preference.truckExpiry ?? true,
            dailyDigest: res.preference.docVerification ?? false,
          });
        }
      })
      .catch(() => {});
  }, [orgId]);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newName, setNewName] = useState(user?.name || '');
  const [newPassword, setNewPassword] = useState('');
  const [secLoading, setSecLoading] = useState(false);
  const [secMsg, setSecMsg] = useState('');
  const [secErr, setSecErr] = useState('');

  const handleRequestOtp = async () => {
    setSecErr('');
    setSecMsg('');
    setSecLoading(true);
    try {
      const data = await apiFetch('/api/auth/request-update-otp', { method: 'POST' });
      setOtpSent(true);
      setSecMsg(data.message || 'Verification OTP sent to your email.');
    } catch (err) {
      setSecErr(err.message || 'Could not send OTP.');
    } finally {
      setSecLoading(false);
    }
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    setSecErr('');
    setSecMsg('');
    setSecLoading(true);
    try {
      const payload = { otp };
      if (newName.trim() && newName.trim() !== user?.name) payload.name = newName.trim();
      if (newPassword) payload.newPassword = newPassword;

      const data = await apiFetch('/api/auth/verify-and-update-profile', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSecMsg(data.message || 'Account updated successfully.');
      setOtp('');
      setNewPassword('');
      setOtpSent(false);
    } catch (err) {
      setSecErr(err.message || 'Verification or update failed.');
    } finally {
      setSecLoading(false);
    }
  };

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    setSaved(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (orgId) {
      await apiFetch(`/api/orgs/${orgId}/notifications/preferences`, {
        method: 'PATCH',
        body: JSON.stringify({
          docExpiry: prefs.driverExpiryAlerts,
          truckExpiry: prefs.vehicleAlerts,
          docVerification: prefs.dailyDigest,
        }),
      }).catch(() => {});
    }
    setSaved(true);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium text-[#292821]">Portal Settings</h2>
        {saved && (
          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            Preferences saved
          </span>
        )}
      </div>

      {/* Organization & Account Details */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#292821]">Organization &amp; Account Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Carrier Agency</p>
            <p className="text-sm font-medium text-[#292821] mt-1 truncate">{orgName || '—'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Portal Role</p>
            <p className="text-sm font-medium text-[#292821] mt-1 truncate">{roleLabel}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Full Name</p>
            <p className="text-sm font-medium text-[#292821] mt-1 truncate">{user?.name || '—'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EDE5D8] min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-[#292821]/55">Admin Email</p>
            <p className="text-sm font-medium text-[#292821] mt-1 break-all">{user?.email || '—'}</p>
          </div>
        </div>
      </div>

      {isSuperAdmin && (
        <form onSubmit={handleSaveSysControls} className="rounded-xl border border-[#EDE5D8] bg-white p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#292821]">System Controls</h3>
              <p className="text-xs text-[#292821]/60 mt-0.5">
                Platform-wide security, registration, and maintenance controls.
              </p>
            </div>
            {sysSaved && (
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
                System settings saved
              </span>
            )}
          </div>

          <div className="divide-y divide-[#EDE5D8]">
            {[
              {
                key: 'allowNewRegistrations',
                label: 'Allow New Agency Registrations',
                desc: 'Permit new Carrier Admins, Compliance Managers, and Drivers to register.',
              },
              {
                key: 'requireEmailOtp',
                label: 'Require Email OTP Verification',
                desc: 'Enforce 6-digit email OTP verification before new accounts can sign in.',
              },
              {
                key: 'enforceTurnstile',
                label: 'Enforce Security Verification (Turnstile)',
                desc: 'Require Cloudflare Turnstile verification on login and registration.',
              },
              {
                key: 'maintenanceMode',
                label: 'Maintenance Mode',
                desc: 'Temporarily restrict non-admin portal access during scheduled maintenance.',
              },
            ].map((item) => (
              <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#292821]">{item.label}</p>
                  <p className="text-xs text-[#292821]/60 mt-0.5">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sysControls[item.key]}
                  onClick={() => toggleSysControl(item.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    sysControls[item.key] ? 'bg-[#C6A15B]' : 'bg-[#EDE5D8]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      sysControls[item.key] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer"
            >
              Save System Controls
            </button>
          </div>
        </form>
      )}

      {/* Alert & Notification Preferences (Admin only) */}
      {isOrgAdmin && (
      <form onSubmit={handleSave} className="rounded-xl border border-[#EDE5D8] bg-white p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#292821]">Alert &amp; Notification Preferences</h3>

        <div className="divide-y divide-[#EDE5D8]">
          {[
            {
              key: 'driverExpiryAlerts',
              title: 'Driver CDL & Medical Expiry Alerts',
              desc: 'Notify when driver medical cards or licenses are within 30 days of expiration.',
            },
            {
              key: 'vehicleAlerts',
              title: 'Vehicle Registration & Inspection Alerts',
              desc: 'Notify when fleet units approach registration or annual inspection deadlines.',
            },
            {
              key: 'dailyDigest',
              title: 'Daily Compliance Digest',
              desc: 'Receive a daily summary of open tasks and audit events.',
            },
          ].map((item) => (
            <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#292821]">{item.title}</p>
                <p className="text-xs text-[#292821]/60 mt-0.5">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[item.key]}
                onClick={() => togglePref(item.key)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                  prefs[item.key] ? 'bg-[#C6A15B]' : 'bg-[#EDE5D8]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    prefs[item.key] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 transition-colors cursor-pointer border border-[#C6A15B]/30"
          >
            Save Preferences
          </button>
        </div>
      </form>
      )}

      {/* Account & Password Update (OTP Verified) */}
      <div className="rounded-xl border border-[#EDE5D8] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#292821]">
              Update Profile &amp; Password (OTP Verified)
            </h3>
            <p className="text-xs text-[#292821]/60 mt-0.5">
              Verify your email with a 6-digit OTP before changing your name or password.
            </p>
          </div>
          <button
            type="button"
            disabled={secLoading}
            onClick={handleRequestOtp}
            className="px-3.5 py-2 rounded-xl bg-[#C6A15B] text-[#292821] text-xs font-semibold hover:bg-[#C6A15B]/90 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {secLoading && !otpSent ? 'Sending...' : 'Send Verification OTP'}
          </button>
        </div>

        {secMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {secMsg}
          </div>
        )}
        {secErr && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {secErr}
          </div>
        )}

        {otpSent && (
          <form onSubmit={handleUpdateAccount} className="space-y-4 pt-2 border-t border-[#EDE5D8]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                  6-Digit OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-sm tracking-widest focus:outline-none focus:border-[#C6A15B]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                  Full Name (Optional)
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="New name"
                  className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C6A15B]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#292821]/60 mb-1">
                  New Password (Optional)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, A-Z, 0-9, symbol"
                  className="w-full px-3 py-2 rounded-lg border border-[#EDE5D8] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C6A15B]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={secLoading || otp.length !== 6}
                className="px-4 py-2 rounded-xl bg-[#292821] text-[#FAF9F6] text-xs font-medium hover:bg-[#292821]/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {secLoading ? 'Updating...' : 'Verify OTP & Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
