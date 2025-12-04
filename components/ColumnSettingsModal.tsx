import React, { useState, useEffect } from 'react';
import { X, Settings, AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { ColumnDefinition } from '../types';

interface ColumnSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentColumns: ColumnDefinition[];
  currentTotal: number;
  onSave: (newColumns: ColumnDefinition[], newTotal: number) => void;
}

const ColumnSettingsModal: React.FC<ColumnSettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  currentColumns, 
  currentTotal, 
  onSave 
}) => {
  const [totalScore, setTotalScore] = useState(100);
  const [columns, setColumns] = useState<ColumnDefinition[]>([]);

  useEffect(() => {
    if (isOpen) {
      setTotalScore(currentTotal);
      // Deep copy to avoid mutating props directly
      setColumns(JSON.parse(JSON.stringify(currentColumns)));
    }
  }, [isOpen, currentColumns, currentTotal]);

  if (!isOpen) return null;

  const handleColumnChange = (key: string, field: 'label' | 'maxScore', value: string | number) => {
    setColumns(prev => prev.map(col => {
      if (col.key === key) {
        return { ...col, [field]: value };
      }
      return col;
    }));
  };

  // Calculate sum of all grade columns (excluding behavior)
  const currentSum = columns.reduce((acc, col) => {
    if (col.key === 'badBehavior') return acc;
    return acc + (Number(col.maxScore) || 0);
  }, 0);

  const isValid = currentSum === totalScore;
  const difference = totalScore - currentSum;

  const handleSave = () => {
    if (isValid) {
      onSave(columns, totalScore);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-800 p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold">إعدادات الأعمدة والدرجات</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
          
          {/* Global Total Input */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6">
            <label className="block text-sm font-bold text-slate-700 mb-2">
              المجموع الكلي للدرجات
            </label>
            <div className="flex items-center gap-4">
              <input
                type="number"
                min="1"
                value={totalScore}
                onChange={(e) => setTotalScore(Math.max(1, parseInt(e.target.value) || 0))}
                className="w-32 p-3 text-center text-xl font-bold bg-indigo-50 border-2 border-indigo-100 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-indigo-900 placeholder-indigo-300"
              />
              <span className="text-slate-500 text-sm">
                يجب أن يكون مجموع درجات الأعمدة مساوياً لهذا الرقم.
              </span>
            </div>
          </div>

          {/* Columns List */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-700 mb-2">توزيع الدرجات</h3>
            {columns.map((col) => {
              if (col.key === 'badBehavior') return null; // Skip behavior column for scoring

              return (
                <div key={col.key} className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-slate-400 mb-1 block">اسم العمود</label>
                    <input
                      type="text"
                      value={col.label}
                      onChange={(e) => handleColumnChange(col.key, 'label', e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 outline-none transition-all font-medium bg-white text-slate-900"
                    />
                  </div>
                  <div className="w-24">
                     <label className="text-xs font-bold text-slate-400 mb-1 block text-center">الدرجة</label>
                     <input
                      type="number"
                      min="0"
                      value={col.maxScore}
                      onChange={(e) => handleColumnChange(col.key, 'maxScore', parseFloat(e.target.value) || 0)}
                      className="w-full p-2 text-center border border-slate-200 rounded focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 outline-none transition-all font-bold text-slate-700 bg-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Validation Status */}
          <div className={`mt-6 p-4 rounded-xl border-2 flex items-center justify-between ${isValid ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
            <div className="flex items-center gap-3">
              {isValid ? (
                <div className="p-2 bg-emerald-100 rounded-full text-emerald-600">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              ) : (
                <div className="p-2 bg-red-100 rounded-full text-red-600">
                  <AlertCircle className="w-6 h-6" />
                </div>
              )}
              <div>
                <p className={`font-bold text-lg ${isValid ? 'text-emerald-800' : 'text-red-800'}`}>
                  المجموع الحالي: {currentSum} / {totalScore}
                </p>
                {!isValid && (
                  <p className="text-sm text-red-600">
                    {difference > 0 
                      ? `متبقى ${difference} درجة يجب توزيعها.` 
                      : `لديك زيادة ${Math.abs(difference)} درجة فوق الحد المسموح.`}
                  </p>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t flex justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium"
          >
            إلغاء
          </button>
          <button 
            onClick={handleSave}
            disabled={!isValid}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            حفظ التغييرات
          </button>
        </div>
      </div>
    </div>
  );
};

export default ColumnSettingsModal;