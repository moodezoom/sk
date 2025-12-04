import React from 'react';
import { Student, ColumnDefinition, GradeField } from '../types';
import { Trash2, Sparkles } from 'lucide-react';

interface GradeTableProps {
  students: Student[];
  columns: ColumnDefinition[];
  totalMaxScore: number;
  onUpdateScore: (id: string, field: GradeField, value: number) => void;
  onUpdateBehavior: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onGenerateReport: (student: Student) => void;
}

const GradeTable: React.FC<GradeTableProps> = ({ 
  students, 
  columns, 
  totalMaxScore,
  onUpdateScore, 
  onUpdateBehavior, 
  onDeleteStudent, 
  onGenerateReport 
}) => {
  
  const calculateTotal = (s: Student) => {
    // Sum of positive columns dynamically based on provided columns
    // We filter out badBehavior because it's a string array, not a number score
    return columns.reduce((acc, col) => {
      if (col.key === 'badBehavior') return acc;
      const val = s[col.key];
      return acc + (typeof val === 'number' ? val : 0);
    }, 0);
  };

  const getRowColor = (total: number) => {
    const percentage = (total / totalMaxScore) * 100;
    if (percentage >= 90) return 'bg-emerald-50/50 hover:bg-emerald-50';
    if (percentage >= 75) return 'bg-white hover:bg-gray-50';
    if (percentage >= 50) return 'bg-orange-50/50 hover:bg-orange-50';
    return 'bg-red-50/50 hover:bg-red-50';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-right">
          <thead className="bg-slate-800 text-slate-200">
            <tr>
              <th className="p-4 font-bold text-center w-12">#</th>
              <th className="p-4 font-bold min-w-[180px]">اسم الطالب</th>
              {columns.map((col) => (
                <th key={col.key} className="p-4 font-bold text-center min-w-[100px]">
                  <div className="flex flex-col items-center">
                    <span>{col.label}</span>
                    <span className="text-[10px] font-normal opacity-70 mt-1">
                      {col.key === 'badBehavior' ? '(العدد)' : `(من ${col.maxScore})`}
                    </span>
                  </div>
                </th>
              ))}
              <th className="p-4 font-bold text-center min-w-[100px] bg-slate-900">
                 المجموع
                 <span className="block text-[10px] font-normal opacity-70 mt-1">(من {totalMaxScore})</span>
              </th>
              <th className="p-4 font-bold text-center w-24 no-print">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 4} className="p-12 text-center text-slate-400">
                  لا يوجد طلاب مضافين حالياً. ابدأ بإضافة طالب جديد.
                </td>
              </tr>
            ) : (
              students.map((student, index) => {
                const total = calculateTotal(student);
                return (
                  <tr key={student.id} className={`transition-colors ${getRowColor(total)} group`}>
                    <td className="p-4 text-center text-slate-500 font-mono">{index + 1}</td>
                    <td className="p-4 font-medium text-slate-800">{student.name}</td>
                    
                    {columns.map((col) => (
                      <td key={col.key} className="p-2 text-center">
                        {col.key === 'badBehavior' ? (
                          <button
                            onClick={() => onUpdateBehavior(student)}
                            className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto transition-all font-bold text-lg border-2
                              ${student.badBehavior.length > 0 
                                ? 'bg-red-100 border-red-200 text-red-600 hover:bg-red-200 hover:scale-105' 
                                : 'bg-slate-50 border-slate-100 text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                              }
                            `}
                          >
                            {student.badBehavior.length}
                          </button>
                        ) : (
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              max={col.maxScore}
                              value={student[col.key] as number || ''} 
                              onChange={(e) => {
                                const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                                onUpdateScore(student.id, col.key, val);
                              }}
                              className={`w-16 text-center p-2 rounded-lg border-2 transition-all focus:ring-2 outline-none border-slate-100 focus:border-indigo-500 focus:ring-indigo-200 bg-white
                                ${(student[col.key] as number) > col.maxScore ? 'border-red-500 text-red-600' : ''}
                              `}
                            />
                            {(student[col.key] as number) > col.maxScore && (
                              <div className="absolute -bottom-4 w-full text-center text-[9px] text-red-500 font-bold">أكبر من الحد</div>
                            )}
                          </div>
                        )}
                      </td>
                    ))}

                    <td className="p-4 text-center font-bold text-lg bg-slate-50/50">
                      <span className={(total / totalMaxScore) * 100 < 50 ? 'text-red-600' : 'text-indigo-900'}>
                        {total}
                      </span>
                    </td>

                    <td className="p-2 text-center no-print">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onGenerateReport(student);
                          }}
                          title="تحليل بالذكاء الاصطناعي"
                          className="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteStudent(student.id);
                          }}
                          title="حذف الطالب"
                          className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all shadow-sm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GradeTable;