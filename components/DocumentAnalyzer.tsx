import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileCheck2,
  X,
  Loader2,
  Sparkles,
  Copy,
  Check,
  Download,
  Send,
  AlertCircle,
  Table2,
  ListChecks,
  Clock,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import { AnalyzedDocumentResponse, DocumentChatMessage } from '../types';

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.pptx'];
const ACCEPT_ATTRIBUTE =
  '.pdf,.docx,.xlsx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation';
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

const FOCUS_PRESETS = [
  'Flight / Train E-Ticket',
  'Hotel & Itinerary',
  'Travel Expense Sheet',
  'Trip Presentation Deck',
  'Visa / Policy Document',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileMeta(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf':
      return {
        label: 'PDF',
        icon: FileText,
        color: 'text-rose-400',
        bg: 'bg-rose-500/10 border-rose-500/25',
      };
    case 'docx':
      return {
        label: 'DOCX',
        icon: FileText,
        color: 'text-blue-400',
        bg: 'bg-blue-500/10 border-blue-500/25',
      };
    case 'xlsx':
      return {
        label: 'XLSX',
        icon: FileSpreadsheet,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10 border-emerald-500/25',
      };
    case 'pptx':
      return {
        label: 'PPTX',
        icon: Presentation,
        color: 'text-amber-400',
        bg: 'bg-amber-500/10 border-amber-500/25',
      };
    default:
      return {
        label: 'DOC',
        icon: FileText,
        color: 'text-primary-light',
        bg: 'bg-primary/10 border-primary/25',
      };
  }
}

// Safely render plain-text markdown-like bullets and **bold** spans without raw HTML injection
function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');

  const renderInlineBold = (line: string, lineKey: number) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`${lineKey}-${idx}`} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={`${lineKey}-${idx}`}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-gray-200">
      {lines.map((rawLine, i) => {
        const line = rawLine.trim();
        if (!line) return <div key={i} className="h-1" />;
        const isBullet = line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ');
        if (isBullet) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
              <span>{renderInlineBold(line.slice(2), i)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(line, i)}</p>;
      })}
    </div>
  );
}

export const DocumentAnalyzer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [focus, setFocus] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalyzedDocumentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [messages, setMessages] = useState<DocumentChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAsking]);

  const validateAndSetFile = (file: File) => {
    setError(null);
    setAskError(null);
    const lowerName = file.name.toLowerCase();
    const isValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!isValidExt) {
      setError('Unsupported file format. Please upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file.');
      return;
    }
    if (file.size === 0) {
      setError('The selected file is empty. Please choose another document.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('This file exceeds the 25 MB upload limit. Please upload a smaller document.');
      return;
    }
    setSelectedFile(file);
    setResult(null);
    setMessages([]);
    setQuestion('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
    // Reset input so re-selecting the same file still fires onChange
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setResult(null);
    setError(null);
    setAskError(null);
    setMessages([]);
    setQuestion('');
    setFocus('');
  };

  const handleAnalyze = async () => {
    if (!selectedFile || isAnalyzing) return;
    setIsAnalyzing(true);
    setError(null);
    setAskError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (focus.trim()) {
        formData.append('focus', focus.trim());
      }

      const response = await fetch('/api/documents/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to analyze document. Please try again.');
      }

      setResult(data as AnalyzedDocumentResponse);
      setMessages([]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong while analyzing the document.';
      setError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAskQuestion = async (overrideQuestion?: string) => {
    const trimmed = (overrideQuestion ?? question).trim();
    if (!selectedFile || !trimmed || isAsking) return;

    setAskError(null);
    const userMessage: DocumentChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setQuestion('');
    setIsAsking(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('question', trimmed);
      formData.append(
        'history',
        JSON.stringify(
          messages.slice(-8).map((m) => ({
            role: m.role,
            text: m.text,
          }))
        )
      );

      const response = await fetch('/api/documents/ask', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to answer that question right now.');
      }

      const assistantMessage: DocumentChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to get an answer from the document.';
      setAskError(msg);
    } finally {
      setIsAsking(false);
    }
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const { analysis } = result;
    const lines: string[] = [
      `${analysis.title} (${analysis.documentType})`,
      '',
      'Summary:',
      analysis.summary,
      '',
      'Key Points:',
      ...analysis.keyPoints.map((p) => `- ${p}`),
    ];
    if (analysis.structuredFields.length > 0) {
      lines.push('', 'Extracted Fields:');
      analysis.structuredFields.forEach((f) => lines.push(`${f.label}: ${f.value}`));
    }
    if (analysis.actionItems.length > 0) {
      lines.push('', 'Important Notes & Actions:');
      analysis.actionItems.forEach((a) => lines.push(`- ${a}`));
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in some sandboxed contexts
    }
  };

  const handleDownloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = result.fileName.replace(/\.[^.]+$/, '');
    link.download = `${baseName}-analysis.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const fileMeta = selectedFile ? getFileMeta(selectedFile.name) : null;
  const SelectedIcon = fileMeta?.icon || FileText;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      {/* Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-3">
            Trip Document <span className="text-accent">Analyzer</span>
          </h1>
          <p className="text-gray-400 max-w-2xl">
            Upload e-tickets, itineraries, expense sheets, travel decks, or any office document to summarize key takeaways, extract structured details, and ask questions grounded directly in your file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { ext: 'PDF', cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
            { ext: 'DOCX', cls: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
            { ext: 'XLSX', cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
            { ext: 'PPTX', cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
          ].map((badge) => (
            <span
              key={badge.ext}
              className={`px-2.5 py-1 rounded-md border text-xs font-semibold tracking-wide ${badge.cls}`}
            >
              {badge.ext}
            </span>
          ))}
        </div>
      </div>

      {/* Upload & Controls Card */}
      <div className="bg-dark-card border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl shadow-black/40 mb-8">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          onChange={handleFileChange}
          className="hidden"
        />

        {!selectedFile ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-10 md:p-14 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-accent bg-accent/5 scale-[1.01]'
                : 'border-white/15 hover:border-primary/70 hover:bg-white/[0.02]'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center mx-auto mb-5">
              <Upload className="w-8 h-8 text-primary-light" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Drop your document here, or <span className="text-primary-light underline underline-offset-4">browse files</span>
            </h2>
            <p className="text-sm text-gray-400">
              Supports PDF, Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) up to 25 MB
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Selected File Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-black/30 border border-white/10">
              <div className="flex items-center gap-4 min-w-0">
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${fileMeta?.bg}`}>
                  <SelectedIcon className={`w-6 h-6 ${fileMeta?.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold truncate">{selectedFile.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {fileMeta?.label} Document · {formatBytes(selectedFile.size)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing || isAsking}
                  className="px-3.5 py-2 text-xs font-medium text-gray-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors disabled:opacity-50"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleClearFile}
                  disabled={isAnalyzing || isAsking}
                  aria-label="Remove file"
                  className="p-2 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Optional Focus Context */}
            <div>
              <label htmlFor="doc-focus" className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                Optional Focus Area
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {FOCUS_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFocus(focus === preset ? '' : preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      focus === preset
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="doc-focus"
                  type="text"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  maxLength={300}
                  placeholder="e.g., Extract passenger names, PNR, baggage allowance, and cancellation fees..."
                  className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="px-6 py-3 bg-primary hover:bg-primary-dark text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-2 shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-accent" />
                      {result ? 'Re-Analyze File' : 'Analyze Document'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Inline Error */}
        {error && (
          <div className="mt-5 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
            {selectedFile && !isAnalyzing && (
              <button
                type="button"
                onClick={handleAnalyze}
                className="text-xs font-medium text-rose-200 hover:text-white flex items-center gap-1 shrink-0"
              >
                <RotateCcw size={13} /> Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Analyzing State */}
      {isAnalyzing && (
        <div className="bg-dark-card border border-white/10 rounded-2xl p-12 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-7 h-7 text-primary-light animate-spin" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-1">Reading & extracting structured insights</h3>
          <p className="text-sm text-gray-400">
            Parsing tables, dates, key points, and details from {selectedFile?.name}...
          </p>
        </div>
      )}

      {/* Results + Grounded Q&A Layout */}
      {!isAnalyzing && selectedFile && result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-slide-up">
          {/* Left: Structured Analysis */}
          <div className="lg:col-span-7 space-y-6">
            {/* Executive Summary */}
            <div className="bg-dark-card border border-white/10 rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent mb-2">
                    <FileCheck2 size={14} /> {result.analysis.documentType}
                  </span>
                  <h2 className="text-2xl font-bold text-white leading-snug">{result.analysis.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 transition-colors"
                  >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 transition-colors"
                  >
                    <Download size={14} /> JSON
                  </button>
                </div>
              </div>
              <p className="text-gray-200 text-sm md:text-base leading-relaxed">{result.analysis.summary}</p>
            </div>

            {/* Key Takeaways */}
            {result.analysis.keyPoints.length > 0 && (
              <div className="bg-dark-card border border-white/10 rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                  <ListChecks size={18} className="text-primary-light" /> Key Takeaways
                </h3>
                <ul className="space-y-2.5">
                  {result.analysis.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-gray-200 leading-relaxed">
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-accent shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Structured Fields Grid */}
            {result.analysis.structuredFields.length > 0 && (
              <div className="bg-dark-card border border-white/10 rounded-2xl p-6">
                <h3 className="text-base font-semibold text-white mb-4">Extracted Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.analysis.structuredFields.map((field, idx) => (
                    <div
                      key={idx}
                      className="bg-black/30 border border-white/5 rounded-xl p-3.5"
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                        {field.label}
                      </div>
                      <div className="text-sm font-medium text-white break-words">{field.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Extracted Tables */}
            {result.analysis.tables.length > 0 &&
              result.analysis.tables.map((table, tIdx) => (
                <div key={tIdx} className="bg-dark-card border border-white/10 rounded-2xl p-6">
                  <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                    <Table2 size={18} className="text-emerald-400" /> {table.title}
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-white/10">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-white/5 text-gray-300">
                        <tr>
                          {table.columns.map((col, cIdx) => (
                            <th key={cIdx} className="px-4 py-3 font-semibold whitespace-nowrap border-b border-white/10">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-white/[0.02]">
                            {table.columns.map((_, cIdx) => (
                              <td key={cIdx} className="px-4 py-2.5 text-gray-200 whitespace-nowrap">
                                {row[cIdx] ?? '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

            {/* Deadlines / Rules / Action Items */}
            {result.analysis.actionItems.length > 0 && (
              <div className="bg-dark-card border border-amber-500/20 rounded-2xl p-6">
                <h3 className="text-base font-semibold text-amber-300 mb-3 flex items-center gap-2">
                  <Clock size={18} /> Important Dates, Rules & Action Items
                </h3>
                <ul className="space-y-2">
                  {result.analysis.actionItems.map((item, idx) => (
                    <li key={idx} className="text-sm text-gray-200 flex items-start gap-2.5 leading-relaxed">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right: Grounded Document Q&A */}
          <div className="lg:col-span-5">
            <div className="bg-dark-card border border-white/10 rounded-2xl flex flex-col lg:sticky lg:top-24 h-[620px]">
              <div className="p-5 border-b border-white/10 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-primary-light" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-white text-sm">Ask This Document</h3>
                  <p className="text-xs text-gray-400 truncate">Answers grounded strictly in {result.fileName}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {messages.length === 0 && (
                  <div className="space-y-4">
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Ask about specific dates, costs, rules, tables, or sections in this file. Try one of these suggested questions:
                    </p>
                    <div className="space-y-2">
                      {result.analysis.suggestedQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAskQuestion(q)}
                          disabled={isAsking}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-primary/15 border border-white/10 hover:border-primary/40 text-xs text-gray-200 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-primary text-white text-sm'
                          : 'bg-black/35 border border-white/10'
                      }`}
                    >
                      {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
                    </div>
                  </div>
                ))}

                {isAsking && (
                  <div className="flex justify-start">
                    <div className="bg-black/35 border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-gray-300">
                      <Loader2 className="w-3.5 h-3.5 text-primary-light animate-spin" />
                      Checking document...
                    </div>
                  </div>
                )}

                {askError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <span>{askError}</span>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskQuestion();
                }}
                className="p-4 border-t border-white/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={2000}
                  disabled={isAsking}
                  placeholder="Ask a question about this file..."
                  className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-primary focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!question.trim() || isAsking}
                  aria-label="Send question"
                  className="p-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Pre-analysis helper Q&A option if file is selected but not yet analyzed */}
      {!isAnalyzing && selectedFile && !result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
          {[
            {
              title: 'Executive Summary',
              desc: 'Get a concise overview and key takeaways from multi-page PDFs, Word docs, and slide decks.',
              icon: Sparkles,
            },
            {
              title: 'Structured Extraction',
              desc: 'Pull dates, booking IDs, routes, totals, and spreadsheet tables into clean, exportable JSON.',
              icon: Table2,
            },
            {
              title: 'Grounded Q&A',
              desc: 'Ask specific follow-up questions with answers strictly tied to the contents of your uploaded file.',
              icon: MessageSquare,
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-dark-card/60 border border-white/5 rounded-2xl p-5">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                  <Icon className="w-4 h-4 text-primary-light" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{card.title}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
