import type { ReactNode } from 'react';

const iconPaths = {
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  left: <path d="M20 12H5m6 6-6-6 6-6" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5l3 1.5" /></>,
  age: <><circle cx="9.2" cy="8" r="2.8" /><path d="M3.5 19v-1.3a5.7 5.7 0 0 1 11.4 0V19m1.9-13a2.9 2.9 0 0 1 0 5.8m4 7.2v-1.3a5 5 0 0 0-3-4.6" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  play: <path d="m9 5 11 7-11 7z" />,
  video: <><rect x="3.5" y="6" width="12.5" height="12" rx="3" /><path d="m16 10 4.5-2.5v9L16 14" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="15" rx="3" /><path d="M8 3v5m8-5v5M4 11h16m-11 4 2 2 4-4" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  spark: <path d="M12 2v5m0 10v5M2 12h5m10 0h5m-6.5-3.5L19 5m-14 14 3.5-3.5m0-7L5 5m10.5 10.5L19 19" />,
  school: <><path d="M3 20h18M5 20V9l7-5 7 5v11m-9 0v-5h4v5" /><circle cx="12" cy="10" r="1" /></>,
} satisfies Record<string, ReactNode>;

export default function KidexIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg className="k-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {iconPaths[name]}
    </svg>
  );
}
