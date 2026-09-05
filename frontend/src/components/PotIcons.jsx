import React from 'react';

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function Svg({ children, size = 20, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...base} {...rest}>
      {children}
    </svg>
  );
}

export const IconCanvas = (p) => (
  <Svg {...p}>
    <path d="M12 3a4 4 0 0 0-4 4 3 3 0 0 0-1 5.8V15a4 4 0 0 0 4 4h1V3Z" />
    <path d="M13 3a4 4 0 0 1 4 4 3 3 0 0 1 1 5.8V15a4 4 0 0 1-4 4h-1" />
    <path d="M12 19v2" />
  </Svg>
);

export const IconProgress = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M8 15V11M12 15V8M16 15v-2" />
  </Svg>
);

export const IconHistory = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);

export const IconResources = (p) => (
  <Svg {...p}>
    <path d="M5 4.5h9a2.5 2.5 0 0 1 2.5 2.5v12.5H7.5A2.5 2.5 0 0 1 5 17V4.5Z" />
    <path d="M8.5 8.5h5M8.5 12h5" />
  </Svg>
);

export const IconSettings = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.9 6.1l-1.4 1.4M7.5 16.5l-1.4 1.4M17.9 17.9l-1.4-1.4M7.5 7.5 6.1 6.1" />
  </Svg>
);

export const IconBot = (p) => (
  <Svg {...p}>
    <rect x="4" y="8" width="16" height="11" rx="3.5" />
    <path d="M12 4.5V8M8.5 13v1.5M15.5 13v1.5M2.5 12.5v3M21.5 12.5v3" />
    <circle cx="12" cy="4" r="1.2" />
  </Svg>
);

export const IconStats = (p) => (
  <Svg {...p}>
    <path d="M4 19.5V13M9.3 19.5V6.5M14.7 19.5v-9M20 19.5v-5" />
  </Svg>
);

export const IconTrophy = (p) => (
  <Svg {...p}>
    <path d="M8 4h8v4.5a4 4 0 0 1-8 0V4Z" />
    <path d="M8 5.5H5.5V7a3 3 0 0 0 3 3M16 5.5h2.5V7a3 3 0 0 1-3 3" />
    <path d="M12 12.5V16M9 20h6l-.6-4H9.6L9 20Z" />
  </Svg>
);

export const IconBell = (p) => (
  <Svg {...p}>
    <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10Z" />
    <path d="M10 18.5a2 2 0 0 0 4 0" />
  </Svg>
);

export const IconChevron = (p) => (
  <Svg {...p}>
    <path d="m6 9.5 6 5.5 6-5.5" />
  </Svg>
);

export const IconMic = (p) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="10.5" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
  </Svg>
);

export const IconSend = (p) => (
  <Svg {...p}>
    <path d="M20.5 3.5 10.5 13.5M20.5 3.5l-6.4 17-3.6-7-7-3.6 17-6.4Z" />
  </Svg>
);

export const IconAlert = (p) => (
  <Svg {...p}>
    <path d="M12 4.5 21 19.5H3L12 4.5Z" />
    <path d="M12 10v4M12 16.6v.4" />
  </Svg>
);

export const IconCheck = (p) => (
  <Svg {...p}>
    <path d="m5.5 12.5 4.5 4.5 8.5-10" />
  </Svg>
);

export const IconPlus = (p) => (
  <Svg {...p}>
    <path d="M12 5.5v13M5.5 12h13" />
  </Svg>
);

export const IconFit = (p) => (
  <Svg {...p}>
    <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
  </Svg>
);

export const IconMore = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="5.5" r="1.3" />
    <circle cx="12" cy="12" r="1.3" />
    <circle cx="12" cy="18.5" r="1.3" />
  </Svg>
);

export const IconUndo = (p) => (
  <Svg {...p}>
    <path d="M4 9h9.5a5 5 0 0 1 0 10H9" />
    <path d="M7.5 5.5 4 9l3.5 3.5" />
  </Svg>
);

export const IconRedo = (p) => (
  <Svg {...p}>
    <path d="M20 9h-9.5a5 5 0 0 0 0 10H15" />
    <path d="m16.5 5.5 3.5 3.5-3.5 3.5" />
  </Svg>
);

export const IconCpu = (p) => (
  <Svg {...p}>
    <rect x="7" y="7" width="10" height="10" rx="2.5" />
    <path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5" />
  </Svg>
);

export const IconTimer = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="13" r="7.5" />
    <path d="M12 9.5V13l2.5 1.5M9.5 3h5" />
  </Svg>
);

export const IconMessage = (p) => (
  <Svg {...p}>
    <path d="M20 12.5c0 3.6-3.6 6.5-8 6.5a9.7 9.7 0 0 1-2.6-.35L4.5 20l1.1-3.2A6.2 6.2 0 0 1 4 12.5C4 8.9 7.6 6 12 6s8 2.9 8 6.5Z" />
  </Svg>
);

export const IconShield = (p) => (
  <Svg {...p}>
    <path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6l7-2.5Z" />
    <path d="m9.2 12.2 2 2 3.6-4" />
  </Svg>
);

export const IconCloud = (p) => (
  <Svg {...p}>
    <path d="M7.5 18.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 18 11.4a3.6 3.6 0 0 1-.6 7.1H7.5Z" />
  </Svg>
);

export const IconWifi = (p) => (
  <Svg {...p}>
    <path d="M3.5 9a13 13 0 0 1 17 0M6.8 12.4a8.3 8.3 0 0 1 10.4 0M10 15.8a3.5 3.5 0 0 1 4 0" />
    <circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconRoute = (p) => (
  <Svg {...p}>
    <circle cx="6" cy="6.5" r="2.5" />
    <circle cx="18" cy="17.5" r="2.5" />
    <path d="M8.5 6.5H14a3.5 3.5 0 0 1 0 7h-4a3.5 3.5 0 0 0 0 7h5.5" />
  </Svg>
);

export const IconSpark = (p) => (
  <Svg {...p}>
    <path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.3l-1.8-5.7L4.5 10.8 10.2 9 12 3.5Z" />
  </Svg>
);
