
import React from 'react';
import { TableData, TableCellData } from '../types';
import { Plus, Trash2, Image as ImageIcon } from 'lucide-react';

interface TableEditorProps {
  data: TableData;
  setData: (data: TableData) => void;
}

export const TableEditor: React.FC<TableEditorProps> = ({ data, setData }) => {
  const updateHeader = (index: number, value: string) => {
    const newHeaders = [...data.headers];
    newHeaders[index] = { ...newHeaders[index], text: value };
    setData({ ...data, headers: newHeaders });
  };

  const updateCell = (rowIndex: number, cellIndex: number, value: string) => {
    const newRows = [...data.rows];
    newRows[rowIndex].cells[cellIndex] = { ...newRows[rowIndex].cells[cellIndex], text: value };
    setData({ ...data, rows: newRows });
  };

  const addRow = () => {
    const newRow = { 
      cells: data.headers.map(() => ({ text: '' })) 
    };
    setData({ ...data, rows: [...data.rows, newRow] });
  };

  const deleteRow = (index: number) => {
    const newRows = data.rows.filter((_, i) => i !== index);
    setData({ ...data, rows: newRows });
  };

  const addColumn = () => {
    setData({
      headers: [...data.headers, { text: `New Column` }],
      rows: data.rows.map(row => ({ cells: [...row.cells, { text: '' }] }))
    });
  };

  const deleteColumn = (index: number) => {
    if (data.headers.length <= 1) return;
    setData({
      headers: data.headers.filter((_, i) => i !== index),
      rows: data.rows.map(row => ({ cells: row.cells.filter((_, i) => i !== index) }))
    });
  };

  const getCellStyles = (cell: TableCellData) => {
    if (!cell.style) return {};
    return {
      fontFamily: cell.style.fontFamily,
      fontSize: cell.style.fontSize ? `${cell.style.fontSize}px` : undefined,
      fontWeight: cell.style.bold ? 'bold' : 'normal',
      fontStyle: cell.style.italic ? 'italic' : 'normal',
      color: cell.style.color,
      backgroundColor: cell.style.backgroundColor, // Applied to the TD
      textAlign: (cell.style.alignment || 'left') as any,
    };
  };

  const renderCellContent = (cell: TableCellData, onChange: (val: string) => void) => {
    return (
      <div className="flex flex-col gap-1 w-full min-w-[80px]">
        {cell.inlineImageBase64 && (
          <div className="relative group/img inline-block mx-auto mb-1">
            <img 
              src={cell.inlineImageBase64} 
              className="max-h-12 w-auto rounded border border-gray-200/50 shadow-sm"
              alt="Cell inline"
            />
            <div className="absolute -top-2 -right-2 bg-blue-500 text-white p-0.5 rounded-full ring-2 ring-white">
              <ImageIcon size={10} />
            </div>
          </div>
        )}
        <input
          className="w-full bg-transparent p-1 focus:outline-none focus:ring-1 focus:ring-blue-400 rounded transition-shadow text-sm"
          style={{ 
            color: cell.style?.color,
            textAlign: (cell.style?.alignment || 'left') as any,
            fontWeight: cell.style?.bold ? 'bold' : 'normal',
            fontStyle: cell.style?.italic ? 'italic' : 'normal',
            fontSize: cell.style?.fontSize ? `${cell.style.fontSize}px` : undefined,
            fontFamily: cell.style?.fontFamily
          }}
          value={cell.text}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse table-auto">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {data.headers.map((header, i) => (
                <th 
                  key={i} 
                  rowSpan={header.rowSpan} 
                  colSpan={header.colSpan}
                  className="p-3 border-r border-gray-200 relative group min-w-[120px]"
                  style={getCellStyles(header)}
                >
                  {renderCellContent(header, (val) => updateHeader(i, val))}
                  <button 
                    onClick={() => deleteColumn(i)}
                    className="absolute -top-1 -right-1 hidden group-hover:flex bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 shadow-sm z-10"
                  >
                    <Trash2 size={12} />
                  </button>
                </th>
              ))}
              <th className="p-3 w-10 bg-gray-50">
                <button 
                  onClick={addColumn}
                  className="p-1 hover:bg-blue-100 text-blue-600 rounded transition-colors"
                  title="Add Column"
                >
                  <Plus size={16} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-gray-200 group hover:bg-black/[0.02] transition-colors">
                {row.cells.map((cell, cellIndex) => (
                  <td 
                    key={cellIndex} 
                    rowSpan={cell.rowSpan} 
                    colSpan={cell.colSpan}
                    className="p-2 border-r border-gray-200"
                    style={getCellStyles(cell)}
                  >
                    {renderCellContent(cell, (val) => updateCell(rowIndex, cellIndex, val))}
                  </td>
                ))}
                <td className="p-1 text-center bg-gray-50/30">
                  <button 
                    onClick={() => deleteRow(rowIndex)}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-600 text-gray-400 transition-all"
                    title="Delete Row"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-center">
        <button 
          onClick={addRow}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
        >
          <Plus size={16} /> Add New Row
        </button>
      </div>
    </div>
  );
};
