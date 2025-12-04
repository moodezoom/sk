export interface Student {
  id: string;
  name: string;
  participation: number; // مشاركة
  performanceTasks: number; // مهام ادائية
  monthlyTest1: number; // اختبار شهري 1
  monthlyTest2: number; // اختبار شهري 2
  practicalTest: number; // اختبار عملي
  badBehavior: string[]; // مخالفات سلوكية (List of behavior types)
}

export type GradeField = keyof Omit<Student, 'id' | 'name'>;

export interface ColumnDefinition {
  key: GradeField;
  label: string;
  maxScore: number;
  color: string;
}

export const DEFAULT_COLUMNS: ColumnDefinition[] = [
  { key: 'participation', label: 'مشاركة', maxScore: 10, color: 'text-blue-600' },
  { key: 'performanceTasks', label: 'مهام أدائية', maxScore: 20, color: 'text-purple-600' },
  { key: 'monthlyTest1', label: 'اختبار شهري 1', maxScore: 20, color: 'text-emerald-600' },
  { key: 'monthlyTest2', label: 'اختبار شهري 2', maxScore: 20, color: 'text-emerald-600' },
  { key: 'practicalTest', label: 'اختبار عملي', maxScore: 30, color: 'text-orange-600' },
  { key: 'badBehavior', label: 'مخالفات سلوكية', maxScore: 10, color: 'text-red-600' },
];

export const BEHAVIOR_TYPES = [
  'مشاغبة',
  'نوم',
  'خروج من الصف',
  'مشاجرة',
  'أخرى'
];