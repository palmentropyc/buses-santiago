export type Parada = {
  codigo: string;
  /** Nombre principal, sin el detalle entre paréntesis: "San Clemente". */
  nombre: string;
  /** Detalle que distingue paradas del mismo nombre: "IES Rosalía de Castro". */
  detalle: string;
  lat: number;
  lon: number;
};

export type Linea = {
  codigo: string;
  /** Lo que se lee en el frontal del autobús: "3", "C2". */
  numero: string;
  fondo: string;
  texto: string;
};

export type Trayecto = {
  linea: string;
  destino: string;
  /** Segmentos del nombre oficial, ya normalizados: ["Vidán", "As Cancelas", "Costa Vella"]. */
  segmentos: string[];
  circular: boolean;
  nocturno: boolean;
  paradas: string[];
};

export type Red = {
  generada: number;
  paradas: Parada[];
  lineas: Linea[];
  trayectos: Trayecto[];
};

export type Llegada = { linea: string; minutos: number };

/** Llegadas por código de parada. */
export type Tiempos = Record<string, Llegada[]>;

export type Posicion = { lat: number; lon: number };
