
export interface CellStyle {
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  backgroundColor?: string;
  alignment?: 'left' | 'center' | 'right';
}

export interface TableCellData {
  text: string;
  style?: CellStyle;
  /** Normalized coordinates [ymin, xmin, ymax, xmax] if an image is detected in the cell */
  imageBox?: number[];
  /** The extracted sub-image in base64 format */
  inlineImageBase64?: string;
  /** Dimensions of the extracted image for aspect ratio preservation */
  imageWidth?: number;
  imageHeight?: number;
  /** Support for merged cells */
  rowSpan?: number;
  colSpan?: number;
  /** Internal flag to skip rendering of cells that are part of a merge */
  isMergedChild?: boolean;
}

export interface TableRow {
  cells: TableCellData[];
}

export interface TableData {
  headers: TableCellData[];
  rows: TableRow[];
}

export interface ExtractionResponse {
  table: TableData;
  confidence: number;
}
