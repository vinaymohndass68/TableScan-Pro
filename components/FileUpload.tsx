
import React, { useRef, useState, useEffect } from 'react';
import { Upload, Camera, X, RefreshCw, Check } from 'lucide-react';

interface FileUploadProps {
  onImageSelect: (base64: string) => void;
  isLoading: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onImageSelect, isLoading }) => {
  const [dragActive, setDragActive] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: false 
      });
      setStream(mediaStream);
      setShowCamera(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please ensure you've granted permissions.");
    }
  };

  useEffect(() => {
    if (showCamera && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [showCamera, stream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        onImageSelect(dataUrl);
        stopCamera();
      }
    }
  };

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        onImageSelect(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-6">
      <div 
        className={`relative border-2 border-dashed rounded-3xl p-12 transition-all cursor-pointer ${
          dragActive ? 'border-blue-500 bg-blue-50/50 shadow-inner' : 'border-slate-300 bg-white shadow-sm'
        } ${isLoading ? 'opacity-50 pointer-events-none' : 'hover:border-blue-400 hover:bg-slate-50'}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          ref={fileInputRef}
          type="file" 
          className="hidden" 
          accept="image/*"
          onChange={handleChange}
        />
        
        <div className="flex flex-col items-center justify-center space-y-6">
          <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
            <Upload size={32} />
          </div>
          <div className="text-center">
            <p className="text-xl font-bold text-slate-800">Drop your table image here</p>
            <p className="text-slate-500 mt-1">or click to browse from your device</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <div className="h-[1px] flex-grow bg-slate-200"></div>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">or</span>
        <div className="h-[1px] flex-grow bg-slate-200"></div>
      </div>

      <button 
        onClick={(e) => {
          e.stopPropagation();
          startCamera();
        }}
        className="w-full flex items-center justify-center gap-3 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm active:scale-[0.98]"
      >
        <Camera size={20} className="text-blue-600" />
        Capture using Camera
      </button>

      {showCamera && (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col relative">
            <button 
              onClick={stopCamera}
              className="absolute top-4 right-4 z-20 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="relative aspect-video bg-black overflow-hidden">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
              
              {/* Camera Overlays */}
              <div className="absolute inset-0 pointer-events-none border-[40px] border-black/20 flex items-center justify-center">
                <div className="w-full h-full border-2 border-white/50 border-dashed rounded-lg flex items-center justify-center">
                   <p className="text-white/80 text-xs font-bold uppercase tracking-widest bg-black/40 px-3 py-1 rounded-full">Align table within frame</p>
                </div>
              </div>
            </div>

            <div className="p-8 bg-white flex flex-col items-center gap-4">
              <button 
                onClick={capturePhoto}
                className="group relative w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center border-4 border-white ring-4 ring-blue-600 shadow-xl transition-all active:scale-90"
              >
                <div className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center text-white group-hover:bg-blue-700 transition-colors">
                  <Camera size={28} />
                </div>
              </button>
              <p className="text-sm font-semibold text-slate-600">Snap a photo of the table</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
