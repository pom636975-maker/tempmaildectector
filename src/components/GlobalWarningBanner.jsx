import { useState, useEffect } from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { getPublicConfig } from '../services/api';

export default function GlobalWarningBanner() {
  const [config, setConfig] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const loadConfig = () => {
    getPublicConfig()
      .then((data) => {
        if (data) setConfig(data);
      })
      .catch(() => {
        // Fallback warning banner if API is temporarily unreachable during testing
      });
  };

  useEffect(() => {
    loadConfig();
    const handleUpdate = () => {
      setDismissed(false);
      loadConfig();
    };
    window.addEventListener('stravo-config-updated', handleUpdate);
    return () => window.removeEventListener('stravo-config-updated', handleUpdate);
  }, []);

  if (dismissed || !config) return null;

  const showMaintenance = Boolean(config.maintenance_mode);
  const showWarning = Boolean(config.warning_enabled && config.warning_message);

  if (!showMaintenance && !showWarning) return null;

  const isCritical = showMaintenance;
  const message = showMaintenance
    ? 'System Maintenance Mode Active — Non-admin logins and registrations are temporarily paused.'
    : config.warning_message;

  return (
    <div
      role="alert"
      className={`w-full px-4 py-2.5 text-xs sm:text-sm font-medium border-b flex items-center justify-between gap-3 z-50 ${
        isCritical
          ? 'bg-[#FCECEB] text-[#8C1D18] border-[#F3C5C2]'
          : 'bg-amber-50 text-amber-950 border-amber-200'
      }`}
    >
      <div className="flex items-center justify-center gap-2.5 flex-1 text-center">
        {isCritical ? (
          <ShieldAlert className="w-4 h-4 shrink-0 text-[#BA1A1A]" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
        )}
        <span className="leading-snug">
          <strong className="font-semibold uppercase tracking-wide mr-1.5">
            {isCritical ? 'Maintenance:' : 'Security Notice:'}
          </strong>
          {message}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss warning"
        className={`p-1 rounded-md transition-colors shrink-0 ${
          isCritical
            ? 'text-[#8C1D18] hover:bg-[#F3C5C2]/50'
            : 'text-amber-800 hover:bg-amber-200/60'
        }`}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
