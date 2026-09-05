import React from 'react'

const svgProps = (size=18) => ({
  width:size,
  height:size,
  viewBox:"0 0 24 24",
  fill:"none",
  stroke:"currentColor",
  strokeWidth:1.9,
  strokeLinecap:"round",
  strokeLinejoin:"round",
  "aria-hidden":"true",
})

export const IconBot = ({size=18})=>(
  <svg {...svgProps(size)}><rect x="3" y="7" width="18" height="12" rx="3"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/><circle cx="9" cy="13" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.6" fill="currentColor" stroke="none"/><path d="M9 16a3 3 0 0 0 6 0"/></svg>
)
export const IconBell = ({size=18})=>(
  <svg {...svgProps(size)}><path d="M6 8a6 6 0 0 1 12 0c0 7-6 5-6 9a2 2 0 0 1-4 0c0-4-6-2-6-9"/><path d="M10.2 21h3.6"/></svg>
)
export const IconLayoutGrid = ({size=16})=>(
  <svg {...svgProps(size)}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
)
export const IconFileText = ({size=16})=>(
  <svg {...svgProps(size)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
)
export const IconBarChart = ({size=16})=>(
  <svg {...svgProps(size)}><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-9"/><path d="M22 20V14"/></svg>
)
// styled thicker for analytics
export const IconBarChart2 = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d="M5 20V10"/><path d="M11 20V4"/><path d="M17 20v-7"/></svg>
)
export const IconClipboardList = ({size=16})=>(
  <svg {...svgProps(size)}><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="M9 12h6"/><path d="M9 16h6"/><path d="M9 8h1"/></svg>
)
export const IconMessageCircle = ({size=16})=>(
  <svg {...svgProps(size)}><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.5A8.5 8.5 0 0 1 21 11.5z"/><path d="M8 12h8"/><path d="M8 8h5"/></svg>
)
export const IconShieldCheck = ({size=16})=>(
  <svg {...svgProps(size)}><path d="M12 3l7 3v6c0 4-3 6-7 7-4-1-7-3-7-7V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>
)
export const IconSettings = ({size=16})=>(
  <svg {...svgProps(size)}><circle cx="12" cy="12" r="3"/><path d="M12 1v2"/><path d="M12 21v2"/><path d="M4.2 4.2l1.4 1.4"/><path d="M18.4 18.4l1.4 1.4"/><path d="M1 12h2"/><path d="M21 12h2"/><path d="M4.2 19.8l1.4-1.4"/><path d="M18.4 5.6l1.4-1.4"/></svg>
)
export const IconBrain = ({size=22})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5a3 3 0 0 0-2 1 3 3 0 0 0-5 2 3 3 0 0 0 1 4 3 3 0 0 0 1 4 3 3 0 0 0 5 1 3 3 0 0 0 2-1 3 3 0 0 0 5-1 3 3 0 0 0 1-4 3 3 0 0 0 1-4 3 3 0 0 0-5-2 3 3 0 0 0-2-1z"/>
    <path d="M12 5v14"/><path d="M9 9c0 1 1 1 1 2s-1 1-1 2"/><path d="M15 9c0 1-1 1-1 2s1 1 1 2"/><path d="M9 13a2 2 0 0 0 0 3"/><path d="M15 13a2 2 0 0 0 0 3"/>
  </svg>
)
export const IconInfo = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
)
export const IconChevronDown = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
)
export const IconMenu = ({size=18})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>
)
export const IconX = ({size=18})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
)
export const IconDownload = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v13"/><path d="M7 10l5 5 5-5"/><path d="M3 17v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/></svg>
)
export const IconMoreVertical = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="6" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="18" r="1.8"/></svg>
)
export const IconCheck = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7"/></svg>
)
export const IconTrendingUp = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>
)
export const IconAlertTriangle = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 16H3L12 3z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>
)
export const IconSparkles = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 3l1.2 4.8L18 9l-4.8 1.2L12 15l-1.2-4.8L6 9l4.8-1.2L12 3z"/><path d="M19 13l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z"/><path d="M5 14l1 1.5L7.5 16 6 17l-1 1.5L4 17l-1.5-1L4 14.5 5 14z"/></svg>
)
export const IconGraduationCap = ({size=26})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4L3 9l9 5 9-5-9-5z"/><path d="M3 9v5l9 5 9-5V9"/><path d="M12 14v5"/><path d="M7 11v3"/><path d="M17 11v3"/>
  </svg>
)
export const IconClock = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></svg>
)
export const IconMessages = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M21 11.5a4.5 4.5 0 0 1-6 4.2L12 17l-1-1.3A4.5 4.5 0 0 1 5 11.5 4.5 4.5 0 0 1 9.5 7h6A4.5 4.5 0 0 1 21 11.5z"/><path d="M9 11h6"/><path d="M9 8h3"/></svg>
)
export const IconFlag = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M5 3v18"/><path d="M5 7h12l-2 3 2 3H5"/></svg>
)
export const IconCheckCircle = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>
)
export const IconArrowRight = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>
)
export const IconArrowUp = ({size=12})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>
)
export const IconChevronRight = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 6l6 6-6 6"/></svg>
)
export const IconStar = ({size=12})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 3l1.8 5.2H19l-4.2 3 1.6 5.2L12 14.8 7.6 17.4l1.6-5.2L5 8.2h5.2L12 3z"/></svg>
)
export const IconIterations = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 5a7 7 0 1 0 4.5 1.2"/><path d="M12 5V3"/><path d="M12 5l3 3"/><path d="M12 12v6"/><path d="M12 18h.01"/></svg>
)
export const IconBotSmall = ({size=28})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#FF6B11" strokeWidth={1.6}><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><circle cx="9" cy="13.5" r="1.3" fill="#FF6B11" stroke="none"/><circle cx="15" cy="13.5" r="1.3" fill="#FF6B11" stroke="none"/><path d="M9 17a3 3 0 0 0 6 0"/><path d="M2 13h2"/><path d="M20 13h2"/></svg>
)
export const IconLightbulb = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1.3A7 7 0 0 0 12 2z"/></svg>
)
export const IconSearchDiff = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="11" cy="11" r="6"/><path d="M15 15l4 4"/><path d="M8 11h6"/><path d="M11 8v6"/></svg>
)
export const IconPencil = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
)
export const IconLayers = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 2l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 17l9 5 9-5"/></svg>
)
export const IconRefresh = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v6h-6"/><path d="M4 12a8 8 0 1 0 2.3 5.7"/><path d="M4 20v-6h6"/></svg>
)
export const IconGitBranch = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 7.5v4a4 4 0 0 0 4 4h2"/><path d="M18 7.5v4a4 4 0 0 1-4 4h-2"/></svg>
)
export const IconShield = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 3l7 4v5c0 4-3 6-7 7-4-1-7-3-7-7V7l7-4z"/></svg>
)
export const IconHourglass = ({size=12})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M5 3h14"/><path d="M5 21h14"/><path d="M8 3a8 8 0 0 0 8 8 8 8 0 0 0-8 8"/><path d="M16 3a8 8 0 0 1-8 8 8 8 0 0 1 8 8"/></svg>
)
export const IconPlus = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 5v14"/><path d="M5 12h14"/></svg>
)
export const IconMinus = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M5 12h14"/></svg>
)
export const IconMaximize = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>
)
export const IconExternal = ({size=12})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}><path d="M15 3h6v6"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"/><path d="M21 3L9 15"/></svg>
)
export const IconSave = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg>
)
export const IconTrash = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
)
export const IconCopy = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V7a2 2 0 0 1 2-2h8"/></svg>
)
export const IconEdit = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
)
export const IconGrip = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>
)
export const IconAward = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="8" r="5"/><path d="M8.5 13.5L7 21l5-2 5 2-1.5-7.5"/><path d="M9 8h6"/><path d="M10 12h4"/></svg>
)
export const IconSliders = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/></svg>
)
export const IconTarget = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>
)
export const IconLayers2 = ({size=14})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
)
export const IconUploadCloud = ({size=22})=>(
  <svg {...svgProps(size)}><path d="M16.5 17.5H18a3.5 3.5 0 0 0 .3-6.99A5.5 5.5 0 0 0 7.6 9.2 4.4 4.4 0 0 0 8 17.5h1.5"/><path d="M12 21V11"/><path d="M8.6 13.9 12 10.6l3.4 3.3"/></svg>
)
export const IconEye = ({size=14})=>(
  <svg {...svgProps(size)}><path d="M2.2 12S5.7 5.8 12 5.8 21.8 12 21.8 12 18.3 18.2 12 18.2 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
)
export const IconHistory = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/><path d="M7 12a9 9 0 0 1 7-7"/></svg>
)
export const IconSearch = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M16.2 16.2l4.3 4.3"/></svg>
)
export const IconFilter = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M3 5h18l-7 7v5l-4 2v-7L3 5z"/></svg>
)
export const IconCalendar = ({size=16})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>
)

/* Mascot — the PoT robot that greets the instructor on the create screen. */
export const IconMascot = ({size=64})=>(
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <path d="M33 13c-.6-5 2.8-8.6 6.7-7.4 3.6 1.1 3.8 6.4-.7 7.6" stroke="#FF6B11" strokeWidth="3.2" strokeLinecap="round"/>
    <rect x="5" y="24" width="6.5" height="12" rx="3.2" fill="#FF8A2E"/>
    <rect x="52.5" y="24" width="6.5" height="12" rx="3.2" fill="#FF8A2E"/>
    <rect x="10" y="12.5" width="44" height="34" rx="14" fill="#fff" stroke="#FF6B11" strokeWidth="3"/>
    <rect x="16" y="19" width="32" height="21" rx="10.5" fill="#FFF1E4"/>
    <circle cx="26" cy="28" r="3.6" fill="#1A1E2B"/>
    <circle cx="38" cy="28" r="3.6" fill="#1A1E2B"/>
    <circle cx="27.4" cy="26.6" r="1.2" fill="#fff"/>
    <circle cx="39.4" cy="26.6" r="1.2" fill="#fff"/>
    <circle cx="20.4" cy="32.4" r="2.3" fill="#FFC7A3"/>
    <circle cx="43.6" cy="32.4" r="2.3" fill="#FFC7A3"/>
    <path d="M29 33.6c1.8 1.7 4.2 1.7 6 0" stroke="#1A1E2B" strokeWidth="2" strokeLinecap="round"/>
    <path d="M18.5 46.5h27a8.5 8.5 0 0 1 8.5 8.5v5.5H10V55a8.5 8.5 0 0 1 8.5-8.5Z" fill="#FF6B11"/>
    <path d="M26 53.5h12" stroke="#fff" strokeWidth="2.8" strokeLinecap="round"/>
  </svg>
)
export const IconUnlock = ({size=14})=>(
  <svg {...svgProps(size)}><rect x="4" y="10.5" width="16" height="10.5" rx="2.4"/><path d="M8 10.5V7a4 4 0 0 1 7.7-1.5"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/></svg>
)
export const IconSend = ({size=14})=>(
  <svg {...svgProps(size)}><path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5 21 3Z"/></svg>
)
