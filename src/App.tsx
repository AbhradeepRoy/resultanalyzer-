/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import Papa from 'papaparse';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, LabelList
} from 'recharts';
import { 
  Upload, FileText, Download, Trophy, Users, CheckCircle2, XCircle, 
  BarChart3, PieChart as PieChartIcon, Table as TableIcon, Settings,
  GraduationCap, ChevronRight, TrendingUp, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Utility for Tailwind classes */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface StudentData {
  Name: string;
  [key: string]: string | number;
}

interface AnalysisResult extends StudentData {
  Total: number;
  Average: number;
  Rank: number;
  Status: 'Pass' | 'Fail';
}

interface SubjectStat {
  subject: string;
  average: number;
  topper: string;
  maxMarks: number;
}

const INITIAL_DATA: StudentData[] = [
  { Name: "Eleanor Fitzgerald", Math: 95, Physics: 92, Chemistry: 98, English: 97 },
  { Name: "Arjun Mehra", Math: 88, Physics: 95, Chemistry: 94, English: 97 },
  { Name: "Sofia Rossi", Math: 92, Physics: 88, Chemistry: 95, English: 93 },
  { Name: "Lucas Van der Berg", Math: 85, Physics: 90, Chemistry: 85, English: 95 },
  { Name: "Yuki Tanaka", Math: 78, Physics: 82, Chemistry: 80, English: 85 },
  { Name: "Amara Okoro", Math: 90, Physics: 75, Chemistry: 88, English: 92 },
  { Name: "Ivan Petrov", Math: 65, Physics: 70, Chemistry: 68, English: 75 },
  { Name: "Chloe Dubois", Math: 82, Physics: 85, Chemistry: 84, English: 88 },
  { Name: "Sanjay Gupta", Math: 94, Physics: 89, Chemistry: 91, English: 94 },
  { Name: "Isabella Martinez", Math: 87, Physics: 84, Chemistry: 86, English: 90 },
  { Name: "Noah Williams", Math: 45, Physics: 38, Chemistry: 50, English: 60 },
  { Name: "Emma Smith", Math: 72, Physics: 68, Chemistry: 75, English: 82 },
  { Name: "Liam Brown", Math: 35, Physics: 42, Chemistry: 38, English: 55 },
  { Name: "Olivia Jones", Math: 91, Physics: 93, Chemistry: 89, English: 94 },
  { Name: "William Garcia", Math: 60, Physics: 58, Chemistry: 62, English: 70 }
];

const INITIAL_SUBJECTS = ["Math", "Physics", "Chemistry", "English"];

export default function App() {
  const [data, setData] = useState<StudentData[]>(INITIAL_DATA);
  const [subjects, setSubjects] = useState<string[]>(INITIAL_SUBJECTS);
  const [passMarks, setPassMarks] = useState<number>(40);
  const [topN, setTopN] = useState<number>(5);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'ranklist' | 'subjects'>('overview');
  const [selectedSubject, setSelectedSubject] = useState<string | 'all'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      complete: (results) => {
        const parsedData = results.data as StudentData[];
        if (parsedData.length === 0) {
          setError("The CSV file is empty.");
          return;
        }

        const firstRow = parsedData[0];
        if (!firstRow.Name) {
          setError("CSV must contain a 'Name' column.");
          return;
        }

        const detectedSubjects = Object.keys(firstRow).filter(
          key => key !== 'Name' && typeof firstRow[key] === 'number'
        );

        if (detectedSubjects.length === 0) {
          setError("No numeric subject columns detected.");
          return;
        }

        setSubjects(detectedSubjects);
        setData(parsedData.filter(row => row.Name)); // Filter out empty rows
      },
      error: (err) => {
        setError(`Failed to parse CSV: ${err.message}`);
      }
    });
  };

  // --- Analysis Logic ---
  const analyzedData = useMemo<AnalysisResult[]>(() => {
    if (data.length === 0 || subjects.length === 0) return [];

    const computed = data.map(student => {
      let total = 0;
      let pass = true;
      subjects.forEach(sub => {
        const marks = Number(student[sub]) || 0;
        total += marks;
        if (marks < passMarks) pass = false;
      });

      return {
        ...student,
        Total: total,
        Average: total / subjects.length,
        Status: pass ? 'Pass' : 'Fail'
      } as AnalysisResult;
    });

    // Calculate Ranks
    const sorted = [...computed].sort((a, b) => b.Total - a.Total);
    return computed.map(original => {
      const rank = sorted.findIndex(s => s.Total === original.Total) + 1;
      return { ...original, Rank: rank };
    });
  }, [data, subjects, passMarks]);

  const subjectStats = useMemo<SubjectStat[]>(() => {
    if (analyzedData.length === 0) return [];

    return subjects.map(sub => {
      let sum = 0;
      let maxVal = -1;
      let topper = '';

      analyzedData.forEach(student => {
        const val = Number(student[sub]) || 0;
        sum += val;
        if (val > maxVal) {
          maxVal = val;
          topper = student.Name;
        }
      });

      return {
        subject: sub,
        average: sum / analyzedData.length,
        topper: topper,
        maxMarks: maxVal
      };
    });
  }, [analyzedData, subjects]);

  const stats = useMemo(() => {
    if (analyzedData.length === 0) return null;
    const total = analyzedData.length;
    const passed = analyzedData.filter(s => s.Status === 'Pass').length;
    const topper = [...analyzedData].sort((a, b) => b.Total - a.Total)[0];
    const easiestSubject = [...subjectStats].sort((a, b) => b.average - a.average)[0];
    const hardestSubject = [...subjectStats].sort((a, b) => a.average - b.average)[0];

    return { total, passed, passRate: (passed / total) * 100, topper, easiestSubject, hardestSubject };
  }, [analyzedData, subjectStats]);

  const handleDownload = () => {
    const csv = Papa.unparse(analyzedData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analyzed_results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Components ---
  const Card = ({ children, className, title, icon: Icon }: { children: React.ReactNode, className?: string, title?: string, icon?: any }) => (
    <div className={cn("bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-all", className)}>
      {(title || Icon) && (
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/20">
          <div className="flex items-center gap-2">
            {Icon && <Icon className="w-3.5 h-3.5 text-slate-500" />}
            {title && <h3 className="font-bold text-[11px] text-slate-400 uppercase tracking-widest">{title}</h3>}
          </div>
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );

  const Metric = ({ label, value, subtext, icon: Icon, color, borderAccent }: { label: string, value: string | number, subtext?: string, icon: any, color: string, borderAccent?: string }) => (
    <div className={cn("flex flex-col gap-1 p-5 bg-slate-900 border border-slate-800 rounded-2xl", borderAccent)}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest leading-none">{label}</p>
        <Icon className={cn("w-4 h-4", color.replace('bg-', 'text-'))} />
      </div>
      <div className="flex items-baseline gap-2">
        <p className="text-3xl font-light text-white leading-none">{value}</p>
        {subtext && <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">{subtext}</p>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 font-sans selection:bg-emerald-500/20 flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 bg-[#111] border-r border-slate-800 flex flex-col p-6 shrink-0 h-screen overflow-y-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-emerald-600 p-2 rounded-lg">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">ResultAnalyzer</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">v1.0.0</p>
          </div>
        </div>

        <div className="space-y-8 flex-1">
          <div>
            <label className="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-3 block">Datasets</label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-800 rounded-2xl p-6 text-center bg-slate-900/50 hover:border-emerald-500/50 transition-colors cursor-pointer group"
            >
              <Upload className="w-5 h-5 text-slate-600 mx-auto mb-2 group-hover:text-emerald-500 transition-colors" />
              <span className="text-xs text-slate-400 font-medium">{data.length > 0 ? "Replace Dataset" : "Upload CSV"}</span>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                accept=".csv"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-3 block">Passing Threshold</label>
              <div className="relative group">
                <input 
                  type="number" 
                  min="0" max="100" 
                  value={passMarks} 
                  onChange={(e) => setPassMarks(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <Settings className="absolute right-3 top-3 w-4 h-4 text-slate-600 group-hover:text-emerald-500 transition-colors" />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-3 block">Top Sample size</label>
              <select 
                value={topN} 
                onChange={(e) => setTopN(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 appearance-none transition-colors"
              >
                {[3, 5, 10, 20, 50].map(n => <option key={n} value={n}>Top {n} Students</option>)}
              </select>
            </div>
          </div>

          {data.length > 0 && (
            <div className="pt-4">
              <button 
                onClick={handleDownload}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-lg shadow-emerald-900/20 active:scale-[0.98]"
              >
                Download Report (.csv)
              </button>
            </div>
          )}
        </div>

        <div className="mt-8">
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
            <p className="text-[10px] text-slate-500 uppercase font-bold mb-2 tracking-widest">System Status</p>
            <div className="text-[11px] text-emerald-400 space-y-1 font-mono leading-relaxed">
              {data.length > 0 ? (
                <>
                  <p>• {data.length} records processed</p>
                  <p>• {subjects.length} subjects found</p>
                  <p>• Analysis complete</p>
                </>
              ) : (
                <p className="text-slate-500 text-italic tracking-wide">Waiting for data...</p>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-8 overflow-hidden h-screen">
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide">{error}</span>
          </motion.div>
        )}

        {data.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-xl mx-auto">
            <div className="w-24 h-24 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-center mb-8 shadow-2xl">
              <FileText className="w-10 h-10 text-emerald-500" />
            </div>
            <h2 className="text-3xl font-light text-white mb-4">Academic Insight Dashboard</h2>
            <p className="text-slate-500 mb-8 leading-relaxed text-sm font-medium">
              A precise analytical engine for college outcomes. Transform your raw grade data 
              into meaningful visualizations and structured rank lists.
            </p>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="bg-white text-black px-10 py-4 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-all active:scale-95"
            >
              Initialize Upload
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Header Metrics */}
            <div className="grid grid-cols-4 gap-6 mb-8">
               {stats && (
                 <>
                    <Metric 
                      label="Total Students" 
                      value={stats.total} 
                      icon={Users} 
                      color="bg-blue-500" 
                    />
                    <Metric 
                      label="Pass Percentage" 
                      value={`${stats.passRate.toFixed(1)}%`} 
                      subtext={`${stats.passed} Passed`}
                      icon={CheckCircle2} 
                      color="bg-emerald-500" 
                    />
                    <Metric 
                      label="Highest Score" 
                      value={stats.topper.Total} 
                      subtext={`/ ${subjects.length * 100}`}
                      icon={Trophy} 
                      color="bg-amber-500" 
                    />
                    <Metric 
                      label="Hardest Subject" 
                      value={stats.hardestSubject.subject} 
                      subtext="Min Average"
                      icon={AlertCircle} 
                      color="bg-red-500" 
                      borderAccent="border-l-4 border-l-amber-500"
                    />
                 </>
               )}
            </div>

            {/* Tabs Navigation */}
            <div className="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl w-fit mb-8">
              {(['overview', 'ranklist', 'subjects'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "px-8 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest transition-all",
                    activeTab === tab ? "bg-slate-800 text-emerald-400 shadow-xl" : "text-slate-500 hover:text-slate-300"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar">
              <AnimatePresence mode="wait">
                {activeTab === 'overview' && (
                  <motion.div 
                    key="overview"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="grid grid-cols-3 gap-6"
                  >
                    <Card title="Subject-wise Performance" icon={BarChart3} className="col-span-2">
                      <div className="h-[300px] mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={subjectStats}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                            <XAxis 
                              dataKey="subject" 
                              tick={{ fontSize: 10, fill: '#64748b' }} 
                              axisLine={{ stroke: '#1e293b' }}
                            />
                            <YAxis 
                              tick={{ fontSize: 10, fill: '#64748b' }} 
                              axisLine={{ stroke: '#1e293b' }}
                            />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', border: '1px solid', color: '#f1f5f9' }}
                              itemStyle={{ color: '#10b981' }}
                            />
                            <Bar dataKey="average" fill="#10b981" radius={[6, 6, 0, 0]} opacity={0.8} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                    <Card title="Pass Ratio" icon={PieChartIcon}>
                      <div className="h-[300px] mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'Passed', value: stats?.passed || 0 },
                                { name: 'Failed', value: (stats?.total || 0) - (stats?.passed || 0) }
                              ]}
                              cx="50%" cy="40%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={8}
                              dataKey="value"
                            >
                              <Cell fill="#10b981" />
                              <Cell fill="#ef4444" opacity={0.2} />
                            </Pie>
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }}
                            />
                            <Legend 
                              verticalAlign="bottom" 
                              wrapperStyle={{ paddingTop: '20px', fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-12">
                          <span className="text-2xl font-bold text-white">{stats?.passRate.toFixed(0)}%</span>
                          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Success</span>
                        </div>
                      </div>
                    </Card>
                    
                    <Card title={`Top ${topN} Leaderboard`} icon={Trophy} className="col-span-3">
                      <div className="h-[300px] mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart 
                            layout="vertical" 
                            data={analyzedData.sort((a, b) => a.Rank - b.Rank).slice(0, topN)}
                          >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#1e293b" />
                            <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={{ stroke: '#1e293b' }} />
                            <YAxis 
                              dataKey="Name" 
                              type="category" 
                              tick={{ fontSize: 10, fill: '#f1f5f9' }} 
                              width={100}
                              axisLine={{ stroke: '#1e293b' }}
                            />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }}
                            />
                            <Bar dataKey="Total" fill="#3b82f6" radius={[0, 4, 4, 0]} opacity={0.8} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </motion.div>
                )}

                {activeTab === 'ranklist' && (
                  <motion.div 
                    key="ranklist"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                  >
                    <Card title="Detailed Rank Distribution" icon={TableIcon} className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-slate-950/40 border-b border-slate-800">
                              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest w-24">Rank</th>
                              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Student Identity</th>
                              {subjects.map(s => (
                                <th key={s} className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">{s}</th>
                              ))}
                              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Final Score</th>
                              <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Outcome</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40 text-sm">
                            {analyzedData.sort((a, b) => a.Rank - b.Rank).map((student) => (
                              <tr 
                                key={student.Name} 
                                className={cn(
                                  "hover:bg-slate-800/30 transition-colors",
                                  student.Rank === 1 ? "bg-emerald-500/5" : ""
                                )}
                              >
                                <td className="px-6 py-4 font-mono text-xs">
                                  {student.Rank === 1 ? (
                                    <span className="text-emerald-500 font-bold">#01</span>
                                  ) : (
                                    <span className="text-slate-600">#{student.Rank.toString().padStart(2, '0')}</span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                                    <span className={cn("font-medium", student.Rank === 1 ? "text-emerald-400" : "text-white")}>{student.Name}</span>
                                  </div>
                                </td>
                                {subjects.map(s => (
                                  <td key={s} className="px-6 py-4 text-center font-mono text-xs">
                                    <span className={cn(Number(student[s]) < passMarks ? "text-red-500" : "text-slate-400")}>
                                      {student[s]}
                                    </span>
                                  </td>
                                ))}
                                <td className="px-6 py-4 text-center font-bold text-slate-300 font-mono">{student.Total}</td>
                                <td className="px-6 py-4 text-center">
                                  <span className={cn(
                                    "inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                                    student.Status === 'Pass' ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                                  )}>
                                    {student.Status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </motion.div>
                )}

                {activeTab === 'subjects' && (
                  <motion.div 
                    key="subjects"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="space-y-6"
                  >
                    {/* Subject Filter Header */}
                    <div className="flex items-center justify-between gap-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl mb-2">
                       <div className="flex items-center gap-3">
                         <div className="p-2 bg-indigo-500/20 rounded-lg">
                           <BarChart3 className="w-4 h-4 text-indigo-400" />
                         </div>
                         <div>
                           <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Analysis Focus</p>
                           <h4 className="text-sm font-bold text-white mt-1">Deep-Dive Filter</h4>
                         </div>
                       </div>
                       <select 
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-500 transition-all cursor-pointer min-w-[200px]"
                       >
                         <option value="all">Comprehensive Analysis (All)</option>
                         {subjects.map(s => <option key={s} value={s}>{s} specific detail</option>)}
                       </select>
                    </div>

                    <div className="grid grid-cols-3 gap-6">
                      <div className="col-span-2">
                        {selectedSubject === 'all' ? (
                          <Card title="Subject Efficiency Analysis" icon={BarChart3}>
                            <div className="h-[350px] mt-4">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={subjectStats}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                                  <XAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={{ stroke: '#1e293b' }} />
                                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={{ stroke: '#1e293b' }} />
                                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }} />
                                  <Bar dataKey="average" fill="#6366f1" radius={[6, 6, 0, 0]} opacity={0.8}>
                                    <LabelList 
                                      dataKey="average" 
                                      position="top" 
                                      content={(props: any) => {
                                        const { x, y, width, index } = props;
                                        const entry = subjectStats[index];
                                        const isHardest = entry.average === stats?.hardestSubject.average;
                                        const isEasiest = entry.average === stats?.easiestSubject.average;
                                        if (!isHardest && !isEasiest) return null;
                                        return (
                                          <text 
                                            x={x + width / 2} 
                                            y={y - 12} 
                                            fill={isHardest ? "#ef4444" : "#10b981"} 
                                            textAnchor="middle" 
                                            fontSize={9} 
                                            fontWeight="bold"
                                            className="uppercase tracking-widest"
                                          >
                                            {isHardest ? "Hardest" : "Easiest"}
                                          </text>
                                        );
                                      }}
                                    />
                                    {subjectStats.map((entry, index) => (
                                      <Cell 
                                        key={`cell-${index}`} 
                                        fill={entry.average === stats?.hardestSubject.average ? '#ef4444' : entry.average === stats?.easiestSubject.average ? '#10b981' : '#6366f1'} 
                                      />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>
                        ) : (
                          <Card title={`${selectedSubject} Performance Density`} icon={BarChart3}>
                            <div className="h-[350px] mt-4">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={analyzedData.sort((a, b) => Number(a[selectedSubject]) - Number(b[selectedSubject]))}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                                  <XAxis dataKey="Name" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={{ stroke: '#1e293b' }} interval={0} angle={-45} textAnchor="end" height={60} />
                                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={{ stroke: '#1e293b' }} />
                                  <Tooltip 
                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b' }}
                                    formatter={(value) => [`${value} Points`, selectedSubject]}
                                  />
                                  <Bar dataKey={selectedSubject} fill="#8b5cf6" radius={[4, 4, 0, 0]} opacity={0.8}>
                                     {analyzedData.sort((a, b) => Number(a[selectedSubject]) - Number(b[selectedSubject])).map((entry, index) => (
                                        <Cell 
                                          key={`cell-${index}`} 
                                          fill={Number(entry[selectedSubject]) < passMarks ? '#ef4444' : '#8b5cf6'} 
                                        />
                                     ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </Card>
                        )}
                      </div>
                      <div className="space-y-6">
                        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl border-l-4 border-l-red-500">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Hardest Module</p>
                          <p className="text-2xl font-light text-white">{stats?.hardestSubject.subject}</p>
                          <div className="mt-4 flex items-center gap-2">
                             <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-red-500" style={{ width: `${stats?.hardestSubject.average}%` }}></div>
                             </div>
                             <span className="text-[10px] font-bold text-red-500">{stats?.hardestSubject.average.toFixed(1)}%</span>
                          </div>
                        </div>

                        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl border-l-4 border-l-emerald-500">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Easiest Module</p>
                          <p className="text-2xl font-light text-white">{stats?.easiestSubject.subject}</p>
                          <div className="mt-4 flex items-center gap-2">
                             <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${stats?.easiestSubject.average}%` }}></div>
                             </div>
                             <span className="text-[10px] font-bold text-emerald-500">{stats?.easiestSubject.average.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <Card title="Subject Achievement Records" icon={Trophy}>
                      <div className="grid grid-cols-4 gap-4">
                        {subjectStats.map((sub) => {
                          const isHardest = sub.average === stats?.hardestSubject.average;
                          const isEasiest = sub.average === stats?.easiestSubject.average;
                          return (
                            <div 
                              key={sub.subject} 
                              className={cn(
                                "p-5 rounded-2xl border transition-all group relative overflow-hidden",
                                isHardest ? "border-red-500/60 bg-red-500/10 shadow-[0_0_25px_rgba(239,68,68,0.15)] ring-1 ring-red-500/20" : 
                                isEasiest ? "border-emerald-500/60 bg-emerald-500/10 shadow-[0_0_25px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/20" : 
                                "border-slate-800 bg-slate-950/20"
                              )}
                            >
                              {/* Performance Badge */}
                              {(isHardest || isEasiest) && (
                                <div className={cn(
                                  "absolute top-0 right-0 px-3 py-1 text-[8px] font-black uppercase tracking-[0.1em] rounded-bl-xl shadow-lg",
                                  isHardest ? "bg-red-500 text-white" : "bg-emerald-500 text-white"
                                )}>
                                  {isHardest ? "Hardest" : "Easiest"}
                                </div>
                              )}
                              
                              <p className={cn(
                                "text-[10px] font-bold uppercase tracking-widest mb-2",
                                isHardest ? "text-red-400/80" : isEasiest ? "text-emerald-400/80" : "text-slate-500"
                              )}>{sub.subject}</p>
                              <p className="font-medium text-white truncate text-sm">{sub.topper}</p>
                              <div className="mt-3 flex items-center justify-between">
                                <span className={cn(
                                  "text-[10px] font-bold font-mono tracking-tighter",
                                  isEasiest ? "text-emerald-400" : isHardest ? "text-red-400" : "text-slate-500"
                                )}>MAX SCORE</span>
                                <span className="text-sm font-bold text-white font-mono">{sub.maxMarks}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
