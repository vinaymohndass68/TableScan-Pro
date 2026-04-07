
import { 
  Document, 
  Packer, 
  Paragraph, 
  Table, 
  TableCell, 
  TableRow, 
  WidthType, 
  BorderStyle, 
  TextRun, 
  AlignmentType, 
  ShadingType, 
  ImageRun, 
  TableLayoutType 
} from "docx";
import saveAs from "file-saver";
import { TableData, TableCellData, CellStyle } from "../types";

const getAlignment = (align?: string) => {
  switch (align) {
    case 'center': return AlignmentType.CENTER;
    case 'right': return AlignmentType.RIGHT;
    default: return AlignmentType.LEFT;
  }
};

const cleanHex = (hex?: string) => {
  if (!hex || hex === 'transparent' || hex === 'none') return undefined;
  let clean = hex.replace('#', '').trim();
  // Handle 3-digit hex
  if (clean.length === 3) {
    clean = clean.split('').map(char => char + char).join('');
  }
  // Basic validation - docx needs exactly 6 hex chars
  const hexRegex = /^[0-9A-Fa-f]{6}$/;
  return hexRegex.test(clean) ? clean : undefined;
};

const createCell = (cellData: TableCellData, isHeader: boolean = false) => {
  const style: CellStyle = cellData.style || {};
  const children: any[] = [];

  // Add Image if present
  if (cellData.inlineImageBase64) {
    try {
      const base64Data = cellData.inlineImageBase64.split(',')[1] || cellData.inlineImageBase64;
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const maxWidth = 80;
      const scale = cellData.imageWidth && cellData.imageWidth > maxWidth 
        ? maxWidth / cellData.imageWidth 
        : 1;
      
      const width = (cellData.imageWidth || 50) * scale;
      const height = (cellData.imageHeight || 50) * scale;

      children.push(new Paragraph({
        alignment: getAlignment(style.alignment),
        children: [
          new ImageRun({
            data: bytes,
            transformation: {
              width,
              height,
            },
          }),
        ],
      }));
    } catch (e) {
      console.error("Failed to add image to DOCX cell", e);
    }
  }

  // Add Text
  if (cellData.text || (!cellData.inlineImageBase64 && !cellData.text)) {
    children.push(new Paragraph({
      alignment: getAlignment(style.alignment),
      children: [
        new TextRun({
          text: cellData.text || "",
          bold: style.bold || isHeader,
          italic: style.italic,
          size: style.fontSize ? style.fontSize * 2 : 22,
          font: style.fontFamily || "Calibri",
          color: cleanHex(style.color) || "000000",
        }),
      ],
    }));
  }
  
  const bgColor = cleanHex(style.backgroundColor);

  return new TableCell({
    children,
    columnSpan: cellData.colSpan && cellData.colSpan > 1 ? cellData.colSpan : undefined,
    rowSpan: cellData.rowSpan && cellData.rowSpan > 1 ? cellData.rowSpan : undefined,
    shading: {
      fill: bgColor || (isHeader ? "F3F4F6" : "FFFFFF"),
      type: ShadingType.CLEAR,
    },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
      left: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
      right: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
    }
  });
};

export const generateDocx = async (data: TableData, fileName: string = "extracted_table.docx") => {
  const headerRow = new TableRow({
    children: data.headers.map(h => createCell(h, true))
  });

  const bodyRows = data.rows.map(row => new TableRow({
    children: row.cells.map(c => createCell(c, false))
  }));

  const docTable = new Table({
    rows: [headerRow, ...bodyRows],
    layout: TableLayoutType.AUTOFIT,
    width: {
      size: 100,
      type: WidthType.AUTO,
    }
  });

  const doc = new Document({
    sections: [{
      children: [
        new Paragraph({
          text: "Professional Table Reconstructed",
          heading: "Heading1",
          spacing: { after: 400 }
        }),
        docTable
      ],
    }],
  });

  const blob = await Packer.toBlob(doc);
  const saveFn = typeof saveAs === 'function' ? saveAs : (saveAs as any).saveAs;
  if (saveFn) {
    saveFn(blob, fileName);
  } else {
    console.error("Could not find saveAs function");
  }
};
