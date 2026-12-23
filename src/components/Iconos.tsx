const base = { viewBox: "0 0 24 24", "aria-hidden": true, focusable: false, className: "icono" } as const;
const trazo = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Altavoz = () => (
  <svg {...base}><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19.3 5.5a9 9 0 0 1 0 13" {...trazo} /></svg>
);
export const Cuadrado = () => (
  <svg {...base}><rect x="5" y="5" width="14" height="14" rx="1.5" fill="currentColor" /></svg>
);
export const Poste = () => (
  <svg {...base}><path d="M12 22v-8" {...trazo} /><rect x="4" y="2" width="16" height="12" rx="2" fill="currentColor" /></svg>
);
export const Atras = () => (
  <svg {...base}><path d="M20 12H5M11 5l-7 7 7 7" {...trazo} strokeWidth={3} /></svg>
);
export const Telefono = () => (
  <svg {...base}><path d="M6.6 2.5 9.7 3l1.3 5-2.4 1.9a13 13 0 0 0 5.500 5.5L16 13l5 1.300.5 3.100c0 2.200-1.800 4.100-4 4.100C9.500 21.500 2.500 14.500 2.500 6.500c0-2.200 1.900-4 4.100-4z" fill="currentColor" /></svg>
);
