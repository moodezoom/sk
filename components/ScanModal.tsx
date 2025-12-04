import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Crop, Loader2, Check } from 'lucide-react';

interface ScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProcess: (base64Image: string) => void;
  isProcessing: boolean;
}

const ScanModal: React.FC<ScanModalProps> = ({ isOpen, onClose, onProcess, isProcessing }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setImageSrc(null);
      setSelection(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageSrc(event.target?.result as string);
        setSelection(null);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!imgRef.current) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    const coords = getCoordinates(e);
    setStartPos(coords);
    setIsDragging(true);
    setSelection({ x: coords.x, y: coords.y, w: 0, h: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !startPos) return;
    const current = getCoordinates(e);
    
    setSelection({
      x: Math.min(startPos.x, current.x),
      y: Math.min(startPos.y, current.y),
      w: Math.abs(current.x - startPos.x),
      h: Math.abs(current.y - startPos.y)
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCropAndProcess = () => {
    if (!imgRef.current || !selection) return;
    
    const canvas = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
    const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

    canvas.width = selection.w * scaleX;
    canvas.height = selection.h * scaleY;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      imgRef.current,
      selection.x * scaleX,
      selection.y * scaleY,
      selection.w * scaleX,
      selection.h * scaleY,
      0,
      0,
      selection.w * scaleX,
      selection.h * scaleY
    );

    // Convert to base64 (remove data:image/png;base64, prefix for API if needed, 
    // but usually needed for display, we'll pass full string and strip later if needed)
    const base64 = canvas.toDataURL('image/jpeg');
    onProcess(base64);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="bg-slate-900 p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center gap-2">
            <Crop className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold">رفع أسماء الطلاب من صورة</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 bg-slate-100 flex flex-col items-center justify-center relative select-none">
          {!imageSrc ? (
            <div className="text-center p-12 border-4 border-dashed border-slate-300 rounded-xl bg-slate-50">
              <Upload className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium mb-4">اختر صورة الكشف الورقي</p>
              <label className="cursor-pointer bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors font-bold inline-flex items-center gap-2">
                <Upload className="w-4 h-4" />
                <span>رفع صورة</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>
          ) : (
            <div className="relative shadow-lg" ref={containerRef}>
               <div className="absolute top-2 right-2 z-10 bg-black/60 text-white text-xs px-3 py-1 rounded backdrop-blur-md pointer-events-none">
                 حدد عمود الأسماء فقط للحصول على أفضل دقة
               </div>
              <img 
                ref={imgRef}
                src={imageSrc} 
                alt="Upload preview" 
                className="max-w-full max-h-[60vh] display-block touch-none"
                draggable={false}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onTouchStart={handleMouseDown}
                onTouchMove={handleMouseMove}
                onTouchEnd={handleMouseUp}
              />
              {selection && (
                <div 
                  className="absolute border-2 border-indigo-500 bg-indigo-500/20 pointer-events-none"
                  style={{
                    left: selection.x,
                    top: selection.y,
                    width: selection.w,
                    height: selection.h
                  }}
                >
                  <div className="absolute -top-8 left-0 bg-indigo-600 text-white text-xs px-2 py-1 rounded shadow-sm whitespace-nowrap">
                    منطقة التحديد
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white p-4 border-t flex justify-between items-center shrink-0">
          {imageSrc && (
             <button 
             onClick={() => { setImageSrc(null); setSelection(null); }}
             className="text-slate-500 hover:text-red-600 text-sm font-medium"
           >
             إلغاء واختيار صورة أخرى
           </button>
          )}

          <div className="flex gap-3 mr-auto">
             <button 
              onClick={onClose}
              className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-all font-medium text-slate-700"
            >
              إغلاق
            </button>
            <button 
              onClick={handleCropAndProcess}
              disabled={!selection || selection.w < 10 || isProcessing}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري المعالجة...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  استخراج الأسماء
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanModal;