
import React, { useState, useCallback, useRef } from 'react';
import { FileUpload } from './components/FileUpload';
import { TableEditor } from './components/TableEditor';
import { extractTableFromImage } from './services/geminiService';
import { generateDocx } from './services/docxService';
import { generateExcel } from './services/excelService';
import { TableData, TableCellData } from './types';
import { FileText, Download, RotateCcw, AlertCircle, Loader2, Table as TableIcon, Crop as CropIcon, Check, FileSpreadsheet } from 'lucide-react';
import Cropper from 'react-easy-crop';

interface ExtractedImage {
  base64: string;
  width: number;
  height: number;
}

const extractSubImage = (originalBase64: string, box: number[]): Promise<ExtractedImage> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const [ymin, xmin, ymax, xmax] = box;
      
      const width = Math.max(1, (xmax - xmin) / 1000 * img.width);
      const height = Math.max(1, (ymax - ymin) / 1000 * img.height);
      const x = (xmin / 1000) * img.width;
      const y = (ymin / 1000) * img.height;

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject("No context");
      
      ctx.drawImage(img, x, y, width, height, 0, 0, width, height);
      resolve({
        base64: canvas.toDataURL('image/png'),
        width,
        height
      });
    };
    img.onerror = reject;
    img.src = originalBase64;
  });
};

const App: React.FC = () => {
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  const [tableData, setTableData] = useState<TableData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onCropComplete = useCallback((_area: any, pixels: any) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleCropSave = async () => {
    if (!rawImage || !croppedAreaPixels) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = async () => {
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;
      
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          img,
          croppedAreaPixels.x,
          croppedAreaPixels.y,
          croppedAreaPixels.width,
          croppedAreaPixels.height,
          0,
          0,
          croppedAreaPixels.width,
          croppedAreaPixels.height
        );
      }
      
      const croppedBase64 = canvas.toDataURL('image/png');
      setCroppedImage(croppedBase64);
      setIsCropping(false);
      await analyzeTable(croppedBase64);
    };
    img.src = rawImage;
  };

  const analyzeTable = async (base64: string) => {
    setIsAnalyzing(true);
    setError(null);
    setTableData(null);

    try {
      const result = await extractTableFromImage(base64);
      if (result && result.table) {
        const table = result.table;
        
        const processCell = async (cell: TableCellData) => {
          if (cell.imageBox && cell.imageBox.length === 4) {
            try {
              const imgData = await extractSubImage(base64, cell.imageBox);
              cell.inlineImageBase64 = imgData.base64;
              cell.imageWidth = imgData.width;
              cell.imageHeight = imgData.height;
            } catch (e) {
              console.warn("Sub-image extraction failed", e);
            }
          }
          return cell;
        };

        const headers = await Promise.all(table.headers.map(processCell));
        const rows = await Promise.all(table.rows.map(async row => ({
          cells: await Promise.all(row.cells.map(processCell))
        })));

        setTableData({ headers, rows });
      } else {
        throw new Error("Failed to detect a table structure in this image.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during analysis.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImageSelect = (base64: string) => {
    setRawImage(base64);
    setIsCropping(true);
    setError(null);
    setTableData(null);
  };

  const handleExportDocx = async () => {
    if (!tableData) return;
    try {
      await generateDocx(tableData);
    } catch (err) {
      console.error(err);
      alert("Failed to generate Word document.");
    }
  };

  const handleExportExcel = async () => {
    if (!tableData) return;
    try {
      await generateExcel(tableData);
    } catch (err) {
      console.error(err);
      alert("Failed to generate Excel document.");
    }
  };

  const handleReset = () => {
    setRawImage(null);
    setCroppedImage(null);
    setTableData(null);
    setError(null);
    setIsAnalyzing(false);
    setIsCropping(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <TableIcon size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-800">TableScan Pro</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Image to Smart Tables</p>
            </div>
          </div>
          
          {tableData && (
            <div className="flex items-center gap-3">
              <button onClick={handleReset} className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-full transition-all">
                <RotateCcw size={16} />
                <span className="hidden sm:inline">Start Over</span>
              </button>
              
              <div className="h-6 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>

              <div className="flex items-center gap-2">
                <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-full text-sm font-semibold hover:bg-emerald-700 shadow-md shadow-emerald-100 transition-all active:scale-95">
                  <FileSpreadsheet size={16} />
                  <span>Excel</span>
                </button>
                <button onClick={handleExportDocx} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-semibold hover:bg-blue-700 shadow-md shadow-blue-100 transition-all active:scale-95">
                  <Download size={16} />
                  <span>Word</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {!rawImage && (
          <div className="max-w-2xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="space-y-4">
              <h2 className="text-4xl font-extrabold text-slate-900 sm:text-5xl">
                Convert Tables to <span className="text-blue-600">Smart Docs</span>
              </h2>
              <p className="text-lg text-slate-600 max-w-lg mx-auto leading-relaxed">
                Replicate layout, preserve embedded images, and export to professional Word or Excel formats instantly.
              </p>
            </div>
            <FileUpload onImageSelect={handleImageSelect} isLoading={isAnalyzing} />
          </div>
        )}

        {isCropping && rawImage && (
          <div className="fixed inset-0 z-50 bg-slate-900/95 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[90vh]">
              <div className="p-4 border-b flex items-center justify-between bg-white z-10">
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><CropIcon size={20}/> Adjust Crop Area</h3>
                <div className="flex items-center gap-2">
                  <button onClick={handleReset} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                  <button onClick={handleCropSave} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-xl flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100">
                    <Check size={18} /> Confirm Selection
                  </button>
                </div>
              </div>
              <div className="relative flex-grow bg-slate-200 overflow-hidden">
                <Cropper
                  image={rawImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={undefined}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                  restrictPosition={false}
                  style={{
                    containerStyle: {
                      background: '#e2e8f0',
                      padding: '40px'
                    }
                  }}
                />
              </div>
              <div className="p-6 bg-white border-t z-10">
                <div className="flex flex-col items-center gap-4 max-w-sm mx-auto">
                  <div className="flex items-center gap-4 w-full">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Zoom Level</span>
                    <input
                      type="range"
                      value={zoom}
                      min={0.5}
                      max={3}
                      step={0.1}
                      aria-labelledby="Zoom"
                      onChange={(e: any) => setZoom(e.target.value)}
                      className="flex-grow h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {croppedImage && !isCropping && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-semibold text-slate-700 mb-4">Processed Area</h3>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img src={croppedImage} alt="Cropped Source" className="w-full h-auto max-h-[400px] object-contain" />
                </div>
                <button onClick={() => setIsCropping(true)} className="mt-4 w-full flex items-center justify-center gap-2 py-2 text-sm font-semibold text-blue-600 border border-blue-100 hover:bg-blue-50 rounded-xl transition-colors">
                  <CropIcon size={16} /> Re-adjust Crop
                </button>
              </div>

              {isAnalyzing && (
                <div className="bg-blue-600 text-white p-6 rounded-2xl shadow-lg flex flex-col items-center text-center space-y-4">
                  <Loader2 className="animate-spin" size={32} />
                  <div>
                    <h3 className="font-bold text-lg">Reconstructing Table...</h3>
                    <p className="text-blue-100 text-sm">Identifying cells, styles, and extracting embedded images.</p>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 p-6 rounded-2xl">
                  <h3 className="font-bold text-red-800 flex items-center gap-2 mb-2"><AlertCircle size={20}/> Error</h3>
                  <p className="text-red-600 text-sm mb-4">{error}</p>
                  <button onClick={() => analyzeTable(croppedImage)} className="w-full py-2 bg-red-100 text-red-700 rounded-xl font-bold hover:bg-red-200">Retry</button>
                </div>
              )}
            </div>

            <div className="lg:col-span-8">
              {tableData ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800">Preview & Refine</h2>
                      <p className="text-slate-500">Review your table before exporting to Excel or Word.</p>
                    </div>
                  </div>
                  <TableEditor data={tableData} setData={setTableData} />
                </div>
              ) : !isAnalyzing && (
                <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white border border-slate-200 border-dashed rounded-2xl text-slate-400 p-10 text-center">
                  <TableIcon size={48} className="mb-4 opacity-10" />
                  <p>Your extracted table data will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
