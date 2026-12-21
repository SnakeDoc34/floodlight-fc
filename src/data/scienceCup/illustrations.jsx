export function SpecimenEmblem({ emblem, className = 'w-16 h-16' }) {
  const common = { className, viewBox: '0 0 80 80', role: 'img', 'aria-hidden': true };
  switch (emblem) {
    case 'nucleus':
      return (
        <svg {...common}>
          <circle cx="40" cy="40" r="30" fill="#0f172a" stroke="#22d3ee" strokeWidth="3" />
          <circle cx="40" cy="40" r="12" fill="#22d3ee" />
          <circle cx="28" cy="30" r="4" fill="#fbbf24" />
          <circle cx="54" cy="50" r="5" fill="#34d399" />
        </svg>
      );
    case 'leaf-cell':
      return (
        <svg {...common}>
          <rect x="14" y="18" width="52" height="44" rx="6" fill="#14532d" stroke="#86efac" strokeWidth="3" />
          <circle cx="40" cy="40" r="8" fill="#22d3ee" />
          <rect x="22" y="26" width="10" height="8" rx="2" fill="#4ade80" />
          <rect x="48" y="46" width="10" height="8" rx="2" fill="#4ade80" />
        </svg>
      );
    case 'fronts':
      return (
        <svg {...common}>
          <path d="M8 50 L40 18 L72 50" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <path d="M8 58 L40 30 L72 58" fill="none" stroke="#f43f5e" strokeWidth="4" />
        </svg>
      );
    case 'clouds':
      return (
        <svg {...common}>
          <ellipse cx="40" cy="46" rx="24" ry="12" fill="#e2e8f0" />
          <circle cx="28" cy="40" r="10" fill="#f8fafc" />
          <circle cx="46" cy="36" r="12" fill="#f8fafc" />
        </svg>
      );
    case 'rain':
      return (
        <svg {...common}>
          <ellipse cx="40" cy="30" rx="22" ry="12" fill="#cbd5e1" />
          <path d="M28 46 L24 62" stroke="#38bdf8" strokeWidth="3" />
          <path d="M40 46 L36 64" stroke="#38bdf8" strokeWidth="3" />
          <path d="M52 46 L48 62" stroke="#38bdf8" strokeWidth="3" />
        </svg>
      );
    case 'lever':
      return (
        <svg {...common}>
          <rect x="10" y="36" width="60" height="8" rx="2" fill="#fbbf24" transform="rotate(-18 40 40)" />
          <polygon points="40,48 32,66 48,66" fill="#22d3ee" />
        </svg>
      );
    case 'pulley':
      return (
        <svg {...common}>
          <circle cx="40" cy="28" r="14" fill="none" stroke="#fbbf24" strokeWidth="4" />
          <path d="M26 28 V62" stroke="#e2e8f0" strokeWidth="3" />
          <path d="M54 28 V50" stroke="#e2e8f0" strokeWidth="3" />
          <rect x="46" y="50" width="16" height="12" fill="#22d3ee" />
        </svg>
      );
    case 'ramp':
      return (
        <svg {...common}>
          <polygon points="12,64 68,64 68,28" fill="#34d399" />
          <rect x="48" y="22" width="14" height="12" fill="#fbbf24" />
        </svg>
      );
    case 'wheel':
      return (
        <svg {...common}>
          <circle cx="40" cy="40" r="22" fill="none" stroke="#22d3ee" strokeWidth="6" />
          <circle cx="40" cy="40" r="6" fill="#fbbf24" />
          <path d="M40 18 V62 M18 40 H62" stroke="#94a3b8" strokeWidth="3" />
        </svg>
      );
    case 'wedge':
      return (
        <svg {...common}>
          <polygon points="12,60 68,60 68,22" fill="#fb923c" />
          <path d="M20 28 h28 a8 8 0 0 1 0 16 h-28" fill="none" stroke="#e2e8f0" strokeWidth="3" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="40" cy="40" r="26" fill="none" stroke="#22d3ee" strokeWidth="4" />
          <path d="M40 16 A24 24 0 0 1 64 40" fill="none" stroke="#fbbf24" strokeWidth="4" />
          <path d="M58 28 L66 40 L52 40" fill="#fbbf24" />
        </svg>
      );
  }
}

export function StoryIllustration({ name }) {
  const box = 'w-full h-36';
  if (name === 'cell' || name === 'plant-animal') {
    return (
      <svg className={box} viewBox="0 0 320 140" role="img" aria-label="Cell diagram">
        <rect width="320" height="140" fill="#f8fafc" />
        <rect x="24" y="24" width="120" height="92" rx="10" fill="#dcfce7" stroke="#166534" strokeWidth="4" />
        <circle cx="84" cy="70" r="16" fill="#38bdf8" />
        <rect x="40" y="40" width="18" height="12" fill="#22c55e" />
        <ellipse cx="200" cy="70" rx="50" ry="38" fill="#e0f2fe" stroke="#0369a1" strokeWidth="4" />
        <circle cx="200" cy="70" r="14" fill="#38bdf8" />
      </svg>
    );
  }
  if (name === 'fronts' || name === 'clouds' || name === 'rain') {
    return (
      <svg className={box} viewBox="0 0 320 140" role="img" aria-label="Weather diagram">
        <rect width="320" height="140" fill="#e0f2fe" />
        <path d="M0 90 L110 40 L220 90" fill="#fecaca" />
        <path d="M100 100 L210 50 L320 100" fill="#bfdbfe" />
        <ellipse cx="80" cy="36" rx="36" ry="16" fill="#fff" />
        <path d="M250 70 L242 110 M270 70 L262 114 M290 70 L282 110" stroke="#0284c7" strokeWidth="4" />
      </svg>
    );
  }
  if (name === 'cycle') {
    return (
      <svg className={box} viewBox="0 0 320 140" role="img" aria-label="Water cycle diagram">
        <rect width="320" height="140" fill="#ecfeff" />
        <circle cx="48" cy="36" r="18" fill="#fbbf24" />
        <ellipse cx="160" cy="40" rx="40" ry="16" fill="#fff" stroke="#64748b" />
        <path d="M40 110 Q160 80 280 110" fill="#38bdf8" />
        <path d="M150 56 L146 86 M168 56 L164 90" stroke="#0284c7" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg className={box} viewBox="0 0 320 140" role="img" aria-label="Simple machine diagram">
      <rect width="320" height="140" fill="#fff7ed" />
      <rect x="30" y="64" width="140" height="10" fill="#f59e0b" transform="rotate(-16 100 70)" />
      <polygon points="100,78 88,112 112,112" fill="#0ea5e9" />
      <polygon points="190,112 290,112 290,48" fill="#34d399" />
      <circle cx="250" cy="40" r="16" fill="none" stroke="#b45309" strokeWidth="5" />
    </svg>
  );
}
