
export interface SummaryData {
  [key: string]: string;
}

export interface ChartDataPoint {
  time: number;
  magnitude: number;
  accX: number;
  accY: number;
  accZ: number;
}

export interface Marker {
  name: string;
  time: number;
}
