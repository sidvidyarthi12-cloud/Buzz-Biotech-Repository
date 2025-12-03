import React from 'react';

const illustrationProps = {
    width: "150",
    height: "150",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "text-primary dark:text-accent-gold"
};

export const WelcomeIllustration: React.FC = () => (
  <svg {...illustrationProps}>
    <circle cx="12" cy="12" r="10" />
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
    <line x1="9" y1="9" x2="9.01" y2="9" />
    <line x1="15" y1="9" x2="15.01" y2="9" />
  </svg>
);

export const AddMedicineIllustration: React.FC = () => (
  <svg {...illustrationProps}>
    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
    <path d="m8.5 8.5 7 7" />
    <line x1="12" y1="5" x2="12" y2="19" strokeWidth="2.5" />
    <line x1="5" y1="12" x2="19" y2="12" strokeWidth="2.5" />
  </svg>
);

export const RemindersIllustration: React.FC = () => (
  <svg {...illustrationProps}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    <path d="M2 8c0-2.2.7-4.3 2-6" />
    <path d="M22 8c0-2.2-.7-4.3-2-6" />
  </svg>
);

export const SaveDataIllustration: React.FC = () => (
  <svg {...illustrationProps}>
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    <path d="M19 12a7 7 0 1 0-14 0 7 7 0 0 0 14 0Z" />
    <path d="M22 12h-1" />
    <path d="M3 12H2" />
    <path d="m16.2 3.8-.7.7" />
    <path d="m8.5 15.5-.7.7" />
    <path d="M12 2v1" />
    <path d="M12 21v1" />
    <path d="m3.8 7.8-.7-.7" />
    <path d="m15.5 8.5-.7-.7" />
  </svg>
);
