
import ExcelJS from 'exceljs';
import saveAs from 'file-saver';
import { TableData, TableCellData, CellStyle } from '../types';

const cleanHex = (hex?: string) => {
  if (!hex || hex === 'transparent' || hex === 'none') return undefined;
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map(char => char + char).join('');
  }
  // ExcelJS needs ARGB format, we assume fully opaque (FF)
  return clean.length === 6 ? `FF${clean.toUpperCase()}` : undefined;
};

const applyCellStyle = (cell: ExcelJS.Cell, style?: CellStyle, isHeader: boolean = false) => {
  if (!style && !isHeader) return;

  const fontColor = cleanHex(style?.color);
  const bgColor = cleanHex(style?.backgroundColor) || (isHeader ? 'FFF3F4F6' : undefined);

  cell.font = {
    name: style?.fontFamily || 'Calibri',
    size: style?.fontSize || 11,
    bold: style?.bold || isHeader,
    italic: style?.italic,
    color: fontColor ? { argb: fontColor } : { argb: 'FF000000' }
  };

  if (bgColor) {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: bgColor }
    };
  }

  cell.alignment = {
    vertical: 'middle',
    horizontal: style?.alignment || 'left',
    wrapText: true
  };

  cell.border = {
    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
  };
};

export const generateExcel = async (data: TableData, fileName: string = "extracted_table.xlsx") => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Table Data');

  // Track merges to avoid double-processing
  const mergeRanges: { top: number, left: number, bottom: number, right: number }[] = [];

  // Helper to get column letter from index
  const getCol = (idx: number) => worksheet.getColumn(idx + 1);

  // Add Headers
  const headerRow = worksheet.getRow(1);
  let currentCol = 1;
  data.headers.forEach((h, i) => {
    const cell = headerRow.getCell(currentCol);
    cell.value = h.text;
    applyCellStyle(cell, h.style, true);
    
    if ((h.colSpan && h.colSpan > 1) || (h.rowSpan && h.rowSpan > 1)) {
      const rs = (h.rowSpan || 1) - 1;
      const cs = (h.colSpan || 1) - 1;
      worksheet.mergeCells(1, currentCol, 1 + rs, currentCol + cs);
    }
    
    // Add images to excel
    if (h.inlineImageBase64) {
      const imageId = workbook.addImage({
        base64: h.inlineImageBase64,
        extension: 'png',
      });
      worksheet.addImage(imageId, {
        tl: { col: currentCol - 0.9, row: 0.1 },
        ext: { width: 40, height: 40 },
        editAs: 'oneCell'
      });
    }

    currentCol += (h.colSpan || 1);
  });
  headerRow.height = 30;

  // Add Rows
  data.rows.forEach((row, rowIndex) => {
    const excelRowIndex = rowIndex + 2;
    const excelRow = worksheet.getRow(excelRowIndex);
    let currentCol = 1;

    row.cells.forEach((c) => {
      // Find the next available column (skipping merged ranges from above)
      while (worksheet.getCell(excelRowIndex, currentCol).isMerged && worksheet.getCell(excelRowIndex, currentCol).master.address !== worksheet.getCell(excelRowIndex, currentCol).address) {
        currentCol++;
      }

      const cell = excelRow.getCell(currentCol);
      cell.value = c.text;
      applyCellStyle(cell, c.style, false);

      if ((c.colSpan && c.colSpan > 1) || (c.rowSpan && c.rowSpan > 1)) {
        const rs = (c.rowSpan || 1) - 1;
        const cs = (c.colSpan || 1) - 1;
        worksheet.mergeCells(excelRowIndex, currentCol, excelRowIndex + rs, currentCol + cs);
      }

      if (c.inlineImageBase64) {
        const imageId = workbook.addImage({
          base64: c.inlineImageBase64,
          extension: 'png',
        });
        worksheet.addImage(imageId, {
          tl: { col: currentCol - 0.8, row: excelRowIndex - 0.9 },
          ext: { width: 40, height: 40 },
          editAs: 'oneCell'
        });
      }

      currentCol += (c.colSpan || 1);
    });
    excelRow.height = 40;
  });

  // Auto-fit columns (basic implementation)
  worksheet.columns.forEach(column => {
    let maxLength = 0;
    column.eachCell!({ includeEmpty: true }, cell => {
      const columnLength = cell.value ? cell.value.toString().length : 10;
      if (columnLength > maxLength) {
        maxLength = columnLength;
      }
    });
    column.width = Math.min(50, Math.max(12, maxLength + 2));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, fileName);
};
