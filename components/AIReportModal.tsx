import React from 'react';
import { X, Sparkles, Loader2, Copy } from 'lucide-react';
import { Student } from '../types';

interface AIReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  report: string;
  isLoading: boolean;
}

const AIReportModal: React.FC<AIReportModalProps> = ({ isOpen, onClose, student, report, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-6 flex justify-between items-center text-white">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-yellow-300" />
            <h2 className="text-xl font-bold">تقرير الذكاء الاصطناعي</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 min-h-[300px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-indigo-600">
              <Loader2 className="w-12 h-12 animate-spin mb-4" />
              <p className="text-lg font-medium animate-pulse">جارٍ تحليل درجات الطالب {student?.name}...</p>
              <p className="text-sm text-slate-500 mt-2">يتم إعداد تقرير شامل للأداء والسلوك</p>
            </div>
          ) : (
            <div className="space-y-4">
               <div className="flex items-center justify-between border-b pb-4 mb-4">
                 <h3 className="font-bold text-lg text-slate-800">الطالب: {student?.name}</h3>
                 <span className="text-sm bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100">
                    تحليل شامل
                 </span>
               </div>
               
               <div className="prose prose-indigo max-w-none text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
                 {report}
               </div>

               <div className="flex justify-end pt-4">
                 <button 
                   onClick={() => navigator.clipboard.writeText(report)}
                   className="flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-600 transition-colors"
                 >
                   <Copy className="w-4 h-4" />
                   نسخ التقرير
                 </button>
               </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all font-medium"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIReportModal;