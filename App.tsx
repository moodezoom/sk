import React, { useState, useEffect } from 'react';
import { Plus, Download, RefreshCw, UserPlus, BookOpen, AlertTriangle, ScanLine, Settings as SettingsIcon } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Student, GradeField, DEFAULT_COLUMNS, ColumnDefinition } from './types';
import GradeTable from './components/GradeTable';
import AIReportModal from './components/AIReportModal';
import ScanModal from './components/ScanModal';
import ConfirmModal from './components/ConfirmModal';
import BehaviorModal from './components/BehaviorModal';
import ColumnSettingsModal from './components/ColumnSettingsModal';

// --- Constants ---
const STORAGE_KEY = 'gradebook_students_v1';
const SETTINGS_KEY = 'gradebook_settings_v1';

const INITIAL_STUDENT_STATE: Omit<Student, 'id' | 'name'> = {
  participation: 0,
  performanceTasks: 0,
  monthlyTest1: 0,
  monthlyTest2: 0,
  practicalTest: 0,
  badBehavior: [], // Initialized as empty array
};

// Robust ID generation fallback
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const App: React.FC = () => {
  // --- State ---
  const [students, setStudents] = useState<Student[]>([]);
  const [newStudentName, setNewStudentName] = useState('');
  
  // Settings State
  const [columnsConfig, setColumnsConfig] = useState<ColumnDefinition[]>(DEFAULT_COLUMNS);
  const [totalMaxScore, setTotalMaxScore] = useState<number>(100);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  
  // AI Modal State
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [currentStudentForAI, setCurrentStudentForAI] = useState<Student | null>(null);
  const [aiReport, setAiReport] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Scan Modal State
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Behavior Modal State
  const [isBehaviorModalOpen, setIsBehaviorModalOpen] = useState(false);
  const [currentStudentForBehavior, setCurrentStudentForBehavior] = useState<Student | null>(null);

  // Delete Confirmation State
  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);

  // --- Effects ---
  useEffect(() => {
    // Load students
    const savedStudents = localStorage.getItem(STORAGE_KEY);
    if (savedStudents) {
      try {
        const parsedData = JSON.parse(savedStudents);
        // Migration logic: Convert number badBehavior to string[]
        const migratedData = parsedData.map((s: any) => ({
          ...s,
          badBehavior: Array.isArray(s.badBehavior) 
            ? s.badBehavior 
            : Array(Number(s.badBehavior) || 0).fill('سلوك عام (قديم)')
        }));
        setStudents(migratedData);
      } catch (e) {
        console.error("Failed to parse students", e);
      }
    }

    // Load Settings
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        if (parsedSettings.columns) setColumnsConfig(parsedSettings.columns);
        if (parsedSettings.totalMaxScore) setTotalMaxScore(parsedSettings.totalMaxScore);
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    const settings = {
      columns: columnsConfig,
      totalMaxScore: totalMaxScore
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [columnsConfig, totalMaxScore]);

  // --- Handlers ---
  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const newStudent: Student = {
      id: generateId(),
      name: newStudentName.trim(),
      ...INITIAL_STUDENT_STATE
    };

    setStudents([...students, newStudent]);
    setNewStudentName('');
  };

  const handleDeleteRequest = (id: string) => {
    setStudentToDelete(id);
  };

  const confirmDeleteStudent = () => {
    if (studentToDelete) {
      setStudents(prevStudents => prevStudents.filter(s => s.id !== studentToDelete));
      setStudentToDelete(null);
    }
  };

  const handleUpdateScore = (id: string, field: GradeField, value: number) => {
    // This handler is now only for numeric fields
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  const handleOpenBehaviorModal = (student: Student) => {
    setCurrentStudentForBehavior(student);
    setIsBehaviorModalOpen(true);
  };

  const handleUpdateBehavior = (studentId: string, newBehaviors: string[]) => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, badBehavior: newBehaviors };
      }
      return s;
    }));
    
    // Update local current student state if open so the modal reflects changes immediately
    if (currentStudentForBehavior && currentStudentForBehavior.id === studentId) {
      setCurrentStudentForBehavior(prev => prev ? { ...prev, badBehavior: newBehaviors } : null);
    }
  };

  const handleSaveSettings = (newColumns: ColumnDefinition[], newTotal: number) => {
    setColumnsConfig(newColumns);
    setTotalMaxScore(newTotal);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    if (window.confirm('هل أنت متأكد من مسح جميع بيانات الطلاب؟ لا يمكن التراجع عن هذا الإجراء.')) {
      setStudents([]);
    }
  };

  // --- Gemini Integration: Report ---
  const handleGenerateReport = async (student: Student) => {
    setCurrentStudentForAI(student);
    setIsAIModalOpen(true);
    setAiReport('');
    setIsAiLoading(true);

    try {
      const apiKey = process.env.API_KEY;
      
      if (!apiKey) {
        setAiReport("عذراً، مفتاح API غير متوفر. يرجى إعداد مفتاح Google Gemini API.");
        setIsAiLoading(false);
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const behaviorList = student.badBehavior.length > 0 
        ? student.badBehavior.join('، ')
        : "لا توجد مخالفات";

      // Dynamic scores breakdown based on columns config
      const scoresBreakdown = columnsConfig
        .filter(c => c.key !== 'badBehavior')
        .map(c => `- ${c.label}: ${student[c.key]} / ${c.maxScore}`)
        .join('\n');

      const currentTotalScore = columnsConfig.reduce((acc, col) => {
          if (col.key === 'badBehavior') return acc;
          return acc + (student[col.key] as number || 0);
      }, 0);

      const prompt = `
        أنت مساعد معلم ذكي ومحترف. قم بتحليل درجات الطالب التالي واكتب تقريراً مختصراً ومفيداً لولي الأمر.
        
        بيانات الطالب:
        الاسم: ${student.name}
        
        الدرجات وتوزيعها:
        ${scoresBreakdown}
        
        سجل المخالفات السلوكية:
        - العدد: ${student.badBehavior.length}
        - التفاصيل: ${behaviorList}
        
        المجموع الكلي: ${currentTotalScore} / ${totalMaxScore}
        
        التعليمات:
        1. ابدأ بنقاط القوة لدى الطالب.
        2. اذكر نقاط الضعف إن وجدت بأسلوب تربوي لطيف.
        3. إذا كان هناك "مخالفات سلوكية"، ناقشها بأسلوب تربوي واقترح حلولاً بناءً على نوع المخالفات المسجلة. إذا لم توجد، امدح انضباطه.
        4. اختم بنصيحة عملية للتحسن.
        5. استخدم اللغة العربية الفصحى بأسلوب مشجع ومهني.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      setAiReport(response.text || "لم يتم استلام رد من النموذج.");

    } catch (error) {
      console.error("Gemini API Error:", error);
      setAiReport("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي. يرجى المحاولة لاحقاً.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // --- Gemini Integration: Image Scan ---
  const handleScanImage = async (base64Image: string) => {
    setIsScanning(true);
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        alert("مفتاح API غير متوفر.");
        setIsScanning(false);
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const cleanBase64 = base64Image.split(',')[1] || base64Image;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: cleanBase64
              }
            },
            {
              text: `
                Extract the list of student names from this image. 
                The names are in Arabic.
                Return ONLY a valid JSON array of strings. 
                Example: ["أحمد محمد", "خالد علي", "سعيد عمر"]
                Do not include any other text, markdown block, or explanations.
                Ignore headers, numbers, or grades. Just the names.
              `
            }
          ]
        }
      });

      const text = response.text || '';
      const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      try {
        const names: string[] = JSON.parse(jsonString);
        
        if (Array.isArray(names) && names.length > 0) {
          const newStudents: Student[] = names.map(name => ({
             id: generateId(),
             name: name.trim(),
             ...INITIAL_STUDENT_STATE,
             badBehavior: [] // Explicitly empty array
          }));
          
          setStudents(prev => [...prev, ...newStudents]);
          setIsScanModalOpen(false);
          alert(`تم إضافة ${newStudents.length} طالب بنجاح!`);
        } else {
          alert("لم يتم العثور على أسماء صالحة في الصورة. حاول تحديد عمود الأسماء بدقة أكبر.");
        }
      } catch (e) {
        console.error("JSON Parse Error", e);
        alert("فشل في قراءة البيانات من الصورة. يرجى المحاولة مرة أخرى.");
      }

    } catch (error) {
      console.error("Scanning Error:", error);
      alert("حدث خطأ أثناء معالجة الصورة.");
    } finally {
      setIsScanning(false);
    }
  };

  // --- Calculations ---
  // Calculate raw sum of all students' totals to get average
  const sumOfTotals = students.reduce((acc, s) => {
      const studentTotal = columnsConfig.reduce((cAcc, col) => {
          if (col.key === 'badBehavior') return cAcc;
          return cAcc + (s[col.key] as number || 0);
      }, 0);
      return acc + studentTotal;
  }, 0);

  const classAverage = students.length > 0 
    ? ((sumOfTotals / (students.length * totalMaxScore)) * 100).toFixed(1)
    : '0';

  const totalBadBehavior = students.reduce((acc, s) => acc + s.badBehavior.length, 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">كشف متابعة الطلاب</h1>
              <p className="text-xs text-slate-400">نظام الرصد والمتابعة الذكي</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSettingsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white rounded-lg transition-colors font-medium text-sm border border-slate-700 shadow-sm"
              title="تعديل الأعمدة والدرجات"
            >
              <SettingsIcon className="w-4 h-4" />
              <span>تحرير الأعمدة</span>
            </button>
             <button 
              onClick={handleReset}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="إعادة تعيين الكل"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors font-medium text-sm"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">طباعة / PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 no-print">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">عدد الطلاب</p>
              <p className="text-3xl font-bold text-slate-800">{students.length}</p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
              <UserPlus className="w-6 h-6" />
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">متوسط الفصل</p>
              <p className="text-3xl font-bold text-slate-800">{classAverage}%</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">مخالفات سلوكية</p>
              <p className="text-3xl font-bold text-slate-800">{totalBadBehavior}</p>
            </div>
            <div className="p-3 bg-red-50 text-red-600 rounded-full">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Action Bar: Add Manual & Upload */}
        <div className="mb-8 no-print flex flex-col md:flex-row gap-4">
          <form onSubmit={handleAddStudent} className="flex-1 flex gap-4">
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="اكتب اسم الطالب الجديد..."
              className="flex-1 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none shadow-sm text-lg"
            />
            <button
              type="submit"
              disabled={!newStudentName.trim()}
              className="px-6 py-4 bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed font-bold flex items-center gap-2 transition-all shadow-lg shadow-slate-200"
            >
              <Plus className="w-5 h-5" />
              إضافة
            </button>
          </form>

          <button
            onClick={() => setIsScanModalOpen(true)}
            className="px-6 py-4 bg-white text-indigo-700 border-2 border-indigo-100 rounded-xl hover:bg-indigo-50 hover:border-indigo-200 font-bold flex items-center gap-2 transition-all shadow-sm"
          >
            <ScanLine className="w-5 h-5" />
            رفع أسماء الطلاب من صورة
          </button>
        </div>

        {/* Print Only Header */}
        <div className="hidden print-only mb-8 text-center">
            <h1 className="text-3xl font-bold mb-2">كشف درجات الطلاب</h1>
            <p className="text-slate-600">الفترة: ....................................... | المادة: .......................................</p>
        </div>

        {/* Grade Table */}
        <GradeTable 
          students={students}
          columns={columnsConfig}
          totalMaxScore={totalMaxScore}
          onUpdateScore={handleUpdateScore}
          onUpdateBehavior={handleOpenBehaviorModal}
          onDeleteStudent={handleDeleteRequest}
          onGenerateReport={handleGenerateReport}
        />

        {/* Print Only Footer */}
        <div className="hidden print-only mt-12 flex justify-between px-12">
            <div className="text-center">
                <p className="font-bold mb-4">معلم المادة</p>
                <p>.......................................</p>
            </div>
            <div className="text-center">
                <p className="font-bold mb-4">قائد المدرسة</p>
                <p>.......................................</p>
            </div>
        </div>
      </main>

      {/* AI Report Modal */}
      <AIReportModal 
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        student={currentStudentForAI}
        report={aiReport}
        isLoading={isAiLoading}
      />

      {/* Scan Modal */}
      <ScanModal 
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onProcess={handleScanImage}
        isProcessing={isScanning}
      />
      
      {/* Behavior Manager Modal */}
      <BehaviorModal
        isOpen={isBehaviorModalOpen}
        onClose={() => setIsBehaviorModalOpen(false)}
        student={currentStudentForBehavior}
        onUpdateBehavior={handleUpdateBehavior}
      />

      {/* Settings Modal */}
      <ColumnSettingsModal 
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentColumns={columnsConfig}
        currentTotal={totalMaxScore}
        onSave={handleSaveSettings}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!studentToDelete}
        onClose={() => setStudentToDelete(null)}
        onConfirm={confirmDeleteStudent}
        title="تأكيد الحذف"
        message="هل أنت متأكد من رغبتك في حذف هذا الطالب؟ سيتم إزالة جميع الدرجات والملاحظات المرتبطة به. لا يمكن التراجع عن هذا الإجراء."
      />
    </div>
  );
};

export default App;