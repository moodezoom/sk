import React, { useState, useMemo } from 'react';
import { X, AlertTriangle, Trash2, CheckCircle2 } from 'lucide-react';
import { Student, BEHAVIOR_TYPES } from '../types';

interface BehaviorModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onUpdateBehavior: (studentId: string, newBehaviors: string[]) => void;
}

const BehaviorModal: React.FC<BehaviorModalProps> = ({ isOpen, onClose, student, onUpdateBehavior }) => {
  const [customBehavior, setCustomBehavior] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  // Group behaviors for display: { "Behavior Name": count }
  const groupedBehaviors = useMemo(() => {
    if (!student) return {};
    const groups: { [key: string]: number } = {};
    student.badBehavior.forEach(b => {
      groups[b] = (groups[b] || 0) + 1;
    });
    return groups;
  }, [student?.badBehavior]);

  if (!isOpen || !student) return null;

  const handleAddBehavior = (behavior: string) => {
    if (behavior === 'أخرى') {
      setShowCustomInput(true);
      return;
    }
    const newBehaviors = [...student.badBehavior, behavior];
    onUpdateBehavior(student.id, newBehaviors);
  };

  const handleAddCustomBehavior = () => {
    if (customBehavior.trim()) {
      const newBehaviors = [...student.badBehavior, customBehavior.trim()];
      onUpdateBehavior(student.id, newBehaviors);
      setCustomBehavior('');
      setShowCustomInput(false);
    }
  };

  const handleDeleteBehavior = (behaviorToRemove: string) => {
    // Remove only one instance of the behavior
    const index = student.badBehavior.indexOf(behaviorToRemove);
    if (index > -1) {
      const newBehaviors = [...student.badBehavior];
      newBehaviors.splice(index, 1);
      onUpdateBehavior(student.id, newBehaviors);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-red-600 p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-white" />
            <h2 className="text-lg font-bold">مخالفات سلوكية: {student.name}</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* Current Behaviors List */}
          <div className="mb-8">
            <h3 className="text-sm font-bold text-slate-500 mb-4 flex justify-between">
              <span>المخالفات المسجلة ({student.badBehavior.length})</span>
            </h3>
            
            {student.badBehavior.length === 0 ? (
              <div className="text-center p-8 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 text-slate-400">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-50 text-emerald-500" />
                <p>سجل الطالب نظيف، لا توجد مخالفات.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(groupedBehaviors).map(([behavior, count]) => (
                  <div key={behavior} className="flex items-center justify-between p-3 bg-red-50 border border-red-100 rounded-lg text-red-800 animate-in slide-in-from-bottom-2">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{behavior}</span>
                      {count > 1 && (
                        <span className="bg-red-200 text-red-800 text-xs font-bold px-2 py-1 rounded-full">
                          ×{count}
                        </span>
                      )}
                    </div>
                    <button 
                      onClick={() => handleDeleteBehavior(behavior)}
                      title="إزالة واحدة"
                      className="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 my-4"></div>

          {/* Add New Behavior */}
          <div>
            <h3 className="text-sm font-bold text-slate-500 mb-4">تسجيل مخالفة جديدة</h3>
            
            {showCustomInput ? (
              <div className="flex gap-2 animate-in fade-in slide-in-from-top-2">
                <input
                  type="text"
                  value={customBehavior}
                  onChange={(e) => setCustomBehavior(e.target.value)}
                  placeholder="اكتب وصف المخالفة..."
                  className="flex-1 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomBehavior()}
                />
                <button 
                  onClick={handleAddCustomBehavior}
                  disabled={!customBehavior.trim()}
                  className="px-4 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  حفظ
                </button>
                <button 
                  onClick={() => setShowCustomInput(false)}
                  className="px-4 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {BEHAVIOR_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => handleAddBehavior(type)}
                    className="px-4 py-2 bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50 hover:text-red-700 rounded-lg transition-all shadow-sm text-slate-600 font-medium active:scale-95"
                  >
                    {type}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t flex justify-center shrink-0">
          <button 
            onClick={onClose}
            className="w-full py-3 text-slate-500 hover:text-slate-800 font-medium transition-colors"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};

export default BehaviorModal;