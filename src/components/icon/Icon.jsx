// Zestaw ikon liniowych (24×24). Ozdobne — podpis albo aria-label daje przycisk.
const PATHS = {
  play: "M7 4.5v15l12.5-7.5z",
  repeat: "M4 12a8 8 0 0113.7-5.7L20 8.6M20 4v4.6h-4.6M20 12a8 8 0 01-13.7 5.7L4 15.4M4 20v-4.6h4.6",
  chart: "M5 20v-6M12 20V9M19 20V4",
  history: "M12 7.5V12l3 2M3.5 9A9 9 0 113 12M3 4.5V9h4.5",
  map: "M9 20l-6-3V4l6 3m0 13l6-3m-6 3V7m6 10l6 3V7l-6-3m0 13V4m0 0L9 7",
  refresh: "M20 11A8 8 0 006.3 6.3L4 8.6M4 4v4.6h4.6M4 13a8 8 0 0013.7 4.7l2.3-2.3M20 20v-4.6h-4.6",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4",
  help: "M9.3 9.2a2.8 2.8 0 115 1.8c-1 1-2.3 1.4-2.3 3M12 17.2v.1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  flag: "M5 21V4h13l-3 4.5 3 4.5H5",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  search: "M20.5 20.5L16 16m2-5.5a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z",
  clipboard: "M9 4.5H6v16h12v-16h-3M9 3h6v3.5H9zM9 11h6M9 15h4",
  star: "M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z",
  mail: "M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5",
  globe: "M21 12a9 9 0 11-18 0 9 9 0 0118 0zM3.5 9h17M3.5 15h17M12 3c-3 3-3.6 6-3.6 9s.6 6 3.6 9c3-3 3.6-6 3.6-9S15 6 12 3z",
  warning: "M12 4l9 16H3zM12 10v4.5M12 17.2v.1",
};

const Icon = ({ name, size = 22, filled = false }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

export default Icon;
