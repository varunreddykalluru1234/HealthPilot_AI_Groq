import { useState, useRef, useCallback } from 'react';
import {
  FileText, Upload, Trash2, Eye, Sparkles, FileUp, CheckCircle2, AlertCircle,
  Loader2, ClipboardPaste, X, Zap, Pill, Stethoscope, FlaskConical,
  FileHeart, Syringe, Brain, Plus, Languages, GitCompare, AlertTriangle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useRouter } from '@/context/RouterContext';
import { useToast } from '@/components/Toast';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { formatDate, statusColor, uid, nowISO, classifyResult } from '@/utils/helpers';
import {
  extractFromFile,
  extractFromText,
  createReportFromExtraction,
  sampleReportText,
  samplePrescriptionText,
  sampleBilingualPrescriptionText,
  sampleDischargeSummaryText,
  type ExtractionResult,
} from '@/services/extractionService';
import { analyzeHealthReport } from '@/services/aiService';
import { analyzeReportWithGroq, isGroqAvailable } from '@/services/groqService';
import { useLanguage } from '@/context/LanguageContext';
import { LANGUAGES } from '@/i18n/translations';
import type { ReportResult, ExtractedMedicine, ExtractedDiagnosis, DocumentType } from '@/types';

const DOC_TYPE_META: Record<DocumentType, { label: string; icon: React.ReactNode; color: string }> = {
  lab_report:        { label: 'Lab Report',        icon: <FlaskConical className="w-4 h-4" />, color: 'teal' },
  prescription:      { label: 'Prescription',       icon: <Pill className="w-4 h-4" />,         color: 'blue' },
  discharge_summary: { label: 'Discharge Summary',  icon: <FileHeart className="w-4 h-4" />,    color: 'purple' },
  doctor_note:       { label: "Doctor's Note",     icon: <Stethoscope className="w-4 h-4" />,  color: 'amber' },
  radiology_report:  { label: 'Radiology Report',   icon: <Brain className="w-4 h-4" />,         color: 'indigo' },
  vaccination_record:{ label: 'Vaccination Record', icon: <Syringe className="w-4 h-4" />,      color: 'green' },
  unknown:           { label: 'Medical Document',   icon: <FileText className="w-4 h-4" />,     color: 'slate' },
};

export function ReportsPage() {
  const { state, dispatch, isDemo } = useApp();
  const { navigate, navigateWithParams } = useRouter();
  const { showToast } = useToast();
  const { ocrLang, ocrLangCode, setOcrLang, summaryLang } = useLanguage();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [inlineDragOver, setInlineDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [processing, setProcessing] = useState(false);
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [verifyResults, setVerifyResults] = useState<ReportResult[]>([]);
  const [verifyMedicines, setVerifyMedicines] = useState<ExtractedMedicine[]>([]);
  const [verifyDiagnoses, setVerifyDiagnoses] = useState<ExtractedDiagnosis[]>([]);
  const [verifyMeta, setVerifyMeta] = useState({ title: '', date: '', provider: '' });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'labs' | 'medicines' | 'diagnoses' | 'discharge'>('labs');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inlineFileInputRef = useRef<HTMLInputElement>(null);

  const reports = [...state.reports].sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime());

  const applyExtractionResult = useCallback((result: ExtractionResult) => {
    setExtraction(result);
    setVerifyMeta({ title: result.reportTitle, date: result.reportDate, provider: result.provider });
    setVerifyResults(result.results.map((r) => ({ ...r, userVerified: false })));
    setVerifyMedicines(result.medicines.map((m) => ({ ...m, userVerified: false })));
    setVerifyDiagnoses(result.diagnoses.map((d) => ({ ...d, userVerified: false })));

    if (result.documentType === 'prescription') setActiveTab('medicines');
    else if (result.documentType === 'discharge_summary') setActiveTab('discharge');
    else if (result.documentType === 'lab_report') setActiveTab('labs');
    else if (result.medicines.length > 0) setActiveTab('medicines');
    else if (result.diagnoses.length > 0) setActiveTab('diagnoses');
    else setActiveTab('labs');

    if (!result.success) {
      showToast('No data could be auto-extracted. Please fill in details manually.', 'warning');
    } else if (result.partialExtraction) {
      showToast('Partial extraction — please verify all fields before saving.', 'warning');
    } else {
      showToast(`${DOC_TYPE_META[result.documentType].label} processed. Please verify before saving.`, 'success');
    }
  }, [showToast]);

  const handleFile = useCallback(async (file: File) => {
    setUploadOpen(true);
    setPasteMode(false);
    setUploadedFile(file);
    setProcessing(true);
    setUploadProgress(5);
    setProgressLabel('Starting extraction…');

    try {
      const result = await extractFromFile(file, (pct, label) => {
        setUploadProgress(pct);
        setProgressLabel(label);
      }, ocrLangCode);
      applyExtractionResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      showToast(msg, 'error');
    } finally {
      setProcessing(false);
      setProgressLabel('');
    }
  }, [showToast, ocrLangCode, applyExtractionResult]);

  const handlePaste = async () => {
    if (!pasteText.trim()) { showToast('Please paste some text first.', 'error'); return; }
    setProcessing(true);
    setUploadProgress(50);
    setProgressLabel('Extracting structured medical fields…');
    const result = await extractFromText(pasteText);
    applyExtractionResult(result);
    setUploadProgress(100);
    setProcessing(false);
    setProgressLabel('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleInlineDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setInlineDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleSaveVerified = async () => {
    if (!extraction) return;
    setSaving(true);
    const fileName = uploadedFile?.name ?? 'pasted_text.txt';
    const fileType = uploadedFile?.type ?? 'text/plain';
    const fileSize = uploadedFile?.size ?? pasteText.length;

    const report = createReportFromExtraction(extraction, fileName, fileType, fileSize);
    report.title = verifyMeta.title || report.title;
    report.reportDate = verifyMeta.date || report.reportDate;
    report.provider = verifyMeta.provider || report.provider;
    report.results = verifyResults.map((r) => ({
      ...r,
      userVerified: true,
      status: r.referenceRange ? classifyResult(r.value, r.referenceRange) : r.status,
    }));
    report.medicines = verifyMedicines.map((m) => ({ ...m, userVerified: true }));
    report.diagnoses = verifyDiagnoses.map((d) => ({ ...d, userVerified: true }));
    report.verified = true;
    report.status = 'analyzed';
    report.updatedAt = nowISO();

    const aiCtx = {
      profile: state.profile,
      measurements: state.measurements,
      reports: state.reports,
      medications: state.medications,
      reminders: state.reminders,
      goals: state.goals,
      isDemo,
    };

    if (isGroqAvailable()) {
      try {
        showToast('Analysing with Groq AI…', 'info');
        const groqResult = await analyzeReportWithGroq(report, aiCtx, undefined, summaryLang);
        report.aiSummary = groqResult.summary;
        report.aiExplanation = groqResult.explanation;
        report.doctorQuestions = groqResult.doctorQuestions;
      } catch {
        const aiResult = analyzeHealthReport(report, aiCtx);
        report.aiSummary = aiResult.content;
        report.aiExplanation = aiResult.generalInfo;
        report.doctorQuestions = aiResult.suggestedQuestions;
      }
    } else {
      const aiResult = analyzeHealthReport(report, aiCtx);
      report.aiSummary = aiResult.content;
      report.aiExplanation = aiResult.generalInfo;
      report.doctorQuestions = aiResult.suggestedQuestions;
    }

    dispatch({ type: 'ADD_REPORT', report });
    setSaving(false);
    setUploadOpen(false);
    resetUpload();
    showToast('Report saved and analysed successfully.', 'success');
    navigateWithParams('report-analysis', { reportId: report.id });
  };

  const resetUpload = () => {
    setExtraction(null);
    setUploadedFile(null);
    setUploadProgress(0);
    setProgressLabel('');
    setVerifyResults([]);
    setVerifyMedicines([]);
    setVerifyDiagnoses([]);
    setVerifyMeta({ title: '', date: '', provider: '' });
    setPasteMode(false);
    setPasteText('');
    setActiveTab('labs');
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_REPORT', id });
    showToast('Report deleted.', 'success');
  };

  const updateResult = (id: string, field: keyof ReportResult, value: string) => {
    setVerifyResults((prev) => prev.map((r) => {
      if (r.id !== id) return r;
      const updated = { ...r, [field]: value } as ReportResult;
      if (field === 'value' || field === 'referenceRange') {
        updated.status = updated.referenceRange ? classifyResult(updated.value, updated.referenceRange) : 'review_recommended';
      }
      return updated;
    }));
  };
  const addManualResult = () => setVerifyResults((prev) => [...prev, { id: uid('res-'), testName: '', value: '', unit: '', referenceRange: '', status: 'review_recommended', userVerified: false }]);
  const removeResult = (id: string) => setVerifyResults((prev) => prev.filter((r) => r.id !== id));

  const updateMedicine = (id: string, field: keyof ExtractedMedicine, value: string) => {
    setVerifyMedicines((prev) => prev.map((m) => m.id !== id ? m : { ...m, [field]: value }));
  };
  const addManualMedicine = () => setVerifyMedicines((prev) => [...prev, { id: uid('med-x-'), name: '', dosage: '', frequency: 'As directed', userVerified: false }]);
  const removeMedicine = (id: string) => setVerifyMedicines((prev) => prev.filter((m) => m.id !== id));

  const updateDiagnosis = (id: string, field: keyof ExtractedDiagnosis, value: string) => {
    setVerifyDiagnoses((prev) => prev.map((d) => d.id !== id ? d : { ...d, [field]: value }));
  };
  const addManualDiagnosis = () => setVerifyDiagnoses((prev) => [...prev, { id: uid('dx-'), text: '', type: 'primary', userVerified: false }]);
  const removeDiagnosis = (id: string) => setVerifyDiagnoses((prev) => prev.filter((d) => d.id !== id));

  const loadSample = (type: 'lab' | 'rx' | 'rx_bilingual' | 'dc') => {
    const samples = {
      lab: sampleReportText,
      rx: samplePrescriptionText,
      rx_bilingual: sampleBilingualPrescriptionText,
      dc: sampleDischargeSummaryText,
    };
    setPasteText(samples[type]);
    setPasteMode(true);
    setUploadOpen(true);
  };

  const docMeta = extraction ? DOC_TYPE_META[extraction.documentType] : null;
  const tabCount = {
    labs: verifyResults.length,
    medicines: verifyMedicines.length,
    diagnoses: verifyDiagnoses.length,
    discharge: extraction?.dischargeSummary ? 1 : 0,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Report Analyzer"
        subtitle="Upload lab reports, prescriptions, or clinical documents for structured extraction and AI explanations"
        icon={<FileText className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            {reports.length >= 2 && (
              <Button size="sm" variant="outline" leftIcon={<GitCompare className="w-4 h-4" />} onClick={() => navigate('report-comparison')}>
                Compare Reports
              </Button>
            )}
            <Button size="sm" leftIcon={<Upload className="w-4 h-4" />} onClick={() => { resetUpload(); setUploadOpen(true); }}>
              Upload Report
            </Button>
          </div>
        }
      />

      {/* ── Inline Drag-and-Drop Analyzer Card ─────────────────────────────── */}
      <Card className="overflow-hidden border-slate-200/80">
        <CardBody className="p-5 sm:p-6">
          <div className="grid lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7">
              <div
                onDragOver={(e) => { e.preventDefault(); setInlineDragOver(true); }}
                onDragLeave={() => setInlineDragOver(false)}
                onDrop={handleInlineDrop}
                onClick={() => inlineFileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
                  inlineDragOver
                    ? 'border-[#2563EB] bg-[#EFF6FF]/70 scale-[0.995]'
                    : 'border-slate-300 bg-slate-50/60 hover:border-[#2563EB]/60 hover:bg-[#EFF6FF]/30'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center mx-auto mb-3.5 shadow-sm shadow-blue-600/20">
                  <FileUp className="w-6 h-6" />
                </div>
                <p className="font-heading font-bold text-[#0F172A] text-base mb-1">
                  Drag & drop your medical document here
                </p>
                <p className="text-xs sm:text-sm text-[#64748B] mb-4">
                  Or click to browse from your device — instant OCR & clinical extraction
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {['PDF', 'JPG', 'JPEG', 'PNG', 'Multilingual OCR'].map((fmt) => (
                    <span key={fmt} className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-[#64748B]">
                      {fmt}
                    </span>
                  ))}
                </div>
                <input
                  ref={inlineFileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[#2563EB]" /> OCR Recognition Language
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setOcrLang(l.code)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        ocrLang === l.code
                          ? 'bg-[#2563EB] text-white shadow-2xs'
                          : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200/70'
                      }`}
                    >
                      <span>{l.flag}</span>
                      <span>{l.nativeName}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  Or paste clinical text / try a sample
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" leftIcon={<ClipboardPaste className="w-3.5 h-3.5" />} onClick={() => { resetUpload(); setPasteMode(true); setUploadOpen(true); }}>
                    Paste Text
                  </Button>
                  <button onClick={() => loadSample('lab')} className="px-2.5 py-1.5 rounded-xl bg-[#F0FDFA] text-[#0F766E] border border-[#CCFBF1] text-xs font-semibold hover:bg-teal-100/70 transition-colors cursor-pointer">
                    Sample Lab
                  </button>
                  <button onClick={() => loadSample('rx')} className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] text-xs font-semibold hover:bg-blue-100/70 transition-colors cursor-pointer">
                    Sample Rx
                  </button>
                </div>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ── Report History ─────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h2 className="font-heading font-bold text-[#0F172A] text-base sm:text-lg">
              Report History ({reports.length})
            </h2>
            <p className="text-xs text-[#64748B]">Click any report to view extracted lab results, observations, and plain-language AI explanations</p>
          </div>
        </div>

        {reports.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="w-8 h-8" />}
              title="No medical reports yet"
              description="Upload lab reports, prescriptions, discharge summaries, or any medical document for AI-powered extraction and analysis."
              action={<Button size="sm" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setUploadOpen(true)}>Upload Report</Button>}
            />
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {reports.map((r) => {
              const sc = statusColor(r.status);
              const docType = r.documentType ?? 'unknown';
              const dtMeta = DOC_TYPE_META[docType];
              const outsideCount = r.results.filter((res) => res.status === 'outside_range').length;
              const withinCount = r.results.filter((res) => res.status === 'within_range').length;
              return (
                <Card key={r.id} hover className="p-5 flex flex-col" onClick={() => navigateWithParams('report-analysis', { reportId: r.id })}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] flex items-center justify-center flex-shrink-0">
                      {dtMeta.icon}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={r.status === 'analyzed' ? 'green' : 'blue'}>{sc.label}</Badge>
                      <span className="text-[10px] text-[#64748B] font-semibold">{dtMeta.label}</span>
                    </div>
                  </div>

                  <h3 className="font-heading font-bold text-[#0F172A] mb-1 line-clamp-2">{r.title}</h3>
                  <p className="text-xs text-[#64748B] mb-2">
                    {formatDate(r.reportDate)}{r.provider ? ` · ${r.provider}` : ''}
                  </p>

                  {r.aiSummary && (
                    <p className="text-xs text-[#475569] bg-slate-50 rounded-xl p-2.5 border border-slate-100 line-clamp-2 mb-3 leading-relaxed">
                      {r.aiSummary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-xs mb-3">
                    {withinCount > 0 && <Badge variant="green">{withinCount} normal</Badge>}
                    {outsideCount > 0 && <Badge variant="red" icon={<AlertTriangle className="w-3 h-3" />}>{outsideCount} flagged</Badge>}
                    {(r.medicines?.length ?? 0) > 0 && <Badge variant="blue">{r.medicines!.length} meds</Badge>}
                    {(r.diagnoses?.length ?? 0) > 0 && <Badge variant="purple">{r.diagnoses!.length} dx</Badge>}
                  </div>

                  {r.source === 'demo' && <div className="mb-2"><Badge variant="amber" icon={<Sparkles className="w-3 h-3" />}>Demo Data</Badge></div>}

                  <div className="mt-auto flex items-center gap-2 pt-3 border-t border-slate-100">
                    <span className="flex items-center gap-1 text-xs text-[#2563EB] font-semibold">
                      <Eye className="w-3.5 h-3.5" /> View Analysis
                    </span>
                    {r.source !== 'demo' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}
                        className="flex items-center gap-1 text-xs text-[#EF4444] hover:text-red-700 font-semibold ml-auto cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Upload & Verification Modal ────────────────────────────────────── */}
      <Modal
        open={uploadOpen}
        onClose={() => { setUploadOpen(false); resetUpload(); }}
        title="Analyze Medical Document"
        subtitle="Supports lab reports, prescriptions, discharge summaries — PDF, image OCR, or pasted text"
        size="xl"
        footer={extraction ? (
          <>
            <Button variant="ghost" onClick={resetUpload} disabled={saving}>Start Over</Button>
            <Button
              onClick={handleSaveVerified}
              disabled={saving}
              leftIcon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isGroqAvailable() ? <Zap className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            >
              {saving ? 'Analysing…' : isGroqAvailable() ? 'Save & Analyse with Groq' : 'Save & Analyze'}
            </Button>
          </>
        ) : undefined}
      >
        {!extraction ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                <button onClick={() => setPasteMode(false)} className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${!pasteMode ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'}`}>
                  Upload File
                </button>
                <button onClick={() => setPasteMode(true)} className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${pasteMode ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'}`}>
                  Paste Text
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-[#64748B] font-medium flex items-center gap-1 mr-1">
                  <Languages className="w-3.5 h-3.5 text-[#2563EB]" /> OCR:
                </span>
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setOcrLang(l.code)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      ocrLang === l.code
                        ? 'bg-[#2563EB] text-white shadow-2xs'
                        : 'bg-white text-[#0F172A] border border-slate-200 hover:border-[#2563EB]/40'
                    }`}
                  >
                    <span>{l.flag}</span>
                    <span>{l.nativeName}</span>
                  </button>
                ))}
              </div>
            </div>

            {!pasteMode ? (
              <>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                    dragOver ? 'border-[#2563EB] bg-[#EFF6FF]/60' : 'border-slate-300 hover:border-[#2563EB]/60 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto mb-4">
                    <FileUp className="w-7 h-7" />
                  </div>
                  <p className="font-heading font-semibold text-[#0F172A] mb-1">Drop your file here or click to browse</p>
                  <p className="text-sm text-[#64748B]">Supports PDF, JPG, JPEG, PNG — Lab reports, Prescriptions, Discharge summaries</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
                  />
                </div>
                {processing && (
                  <div className="p-4 rounded-2xl bg-[#EFF6FF]/60 border border-[#DBEAFE] space-y-2.5 animate-fade-in">
                    <div className="flex items-center justify-between gap-2 text-sm text-[#0F172A]">
                      <span className="flex items-center gap-2 font-semibold min-w-0">
                        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB] flex-shrink-0" />
                        <span className="truncate">{progressLabel || `Processing ${uploadedFile?.name}…`}</span>
                      </span>
                      <span className="text-xs font-bold text-[#2563EB] flex-shrink-0">{uploadProgress}%</span>
                    </div>
                    <div className="h-2 bg-white rounded-full overflow-hidden border border-blue-100">
                      <div className="h-full bg-gradient-to-r from-[#2563EB] to-[#0EA5A4] rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-[#64748B]">Paste your document text below:</p>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => loadSample('lab')} className="text-xs text-[#2563EB] hover:underline font-semibold flex items-center gap-1 cursor-pointer">
                      <ClipboardPaste className="w-3.5 h-3.5" /> Lab Report
                    </button>
                    <button onClick={() => loadSample('rx')} className="text-xs text-[#0EA5A4] hover:underline font-semibold flex items-center gap-1 cursor-pointer">
                      <Pill className="w-3.5 h-3.5" /> Prescription
                    </button>
                    <button onClick={() => loadSample('rx_bilingual')} className="text-xs text-[#16A34A] hover:underline font-semibold flex items-center gap-1 cursor-pointer">
                      <Languages className="w-3.5 h-3.5" /> Bilingual Rx (हिन्दी/Eng)
                    </button>
                    <button onClick={() => loadSample('dc')} className="text-xs text-indigo-600 hover:underline font-semibold flex items-center gap-1 cursor-pointer">
                      <FileHeart className="w-3.5 h-3.5" /> Discharge
                    </button>
                  </div>
                </div>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste your lab report, prescription, or discharge summary text here..."
                  rows={10}
                  className="input-base font-mono text-sm"
                />
                <Button onClick={handlePaste} disabled={!pasteText.trim() || processing} leftIcon={processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}>
                  {processing ? 'Processing...' : 'Extract Data'}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-start gap-3 p-4 bg-[#F0FDFA] border border-[#CCFBF1] rounded-2xl">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className="text-sm font-bold text-[#0F172A]">
                    Extraction complete{extraction?.ocrUsed ? ' (OCR)' : ''}
                  </p>
                  {docMeta && (
                    <Badge variant="blue" icon={docMeta.icon}>{docMeta.label}</Badge>
                  )}
                </div>
                <p className="text-xs text-[#0F766E]">
                  {verifyResults.length} lab results · {verifyMedicines.length} medicines · {verifyDiagnoses.length} diagnoses extracted. Verify before saving.
                </p>
                {extraction?.ocrUsed && (
                  <p className="text-xs text-amber-700 mt-1 font-medium">OCR was used — verify all values against your original document.</p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Document Name</label>
                <input className="input-base" value={verifyMeta.title} onChange={(e) => setVerifyMeta({ ...verifyMeta, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Date</label>
                <input type="date" className="input-base" value={verifyMeta.date} onChange={(e) => setVerifyMeta({ ...verifyMeta, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Provider / Doctor</label>
                <input className="input-base" value={verifyMeta.provider} onChange={(e) => setVerifyMeta({ ...verifyMeta, provider: e.target.value })} />
              </div>
            </div>

            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {([
                { key: 'labs',      label: 'Lab Results',  count: tabCount.labs },
                { key: 'medicines', label: 'Medicines',    count: tabCount.medicines },
                { key: 'diagnoses', label: 'Diagnoses',    count: tabCount.diagnoses },
                { key: 'discharge', label: 'Discharge',    count: tabCount.discharge },
              ] as const).map(({ key, label, count }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === key ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'
                  }`}
                >
                  {label}
                  {count > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      activeTab === key ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-slate-200 text-[#64748B]'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === 'labs' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-heading font-semibold text-[#0F172A]">Lab Test Results</h4>
                  <Button size="sm" variant="outline" onClick={addManualResult}><Plus className="w-3.5 h-3.5 mr-1" />Add Result</Button>
                </div>
                {verifyResults.length === 0 ? (
                  <div className="p-6 bg-amber-50 rounded-xl text-center border border-amber-200/70">
                    <AlertCircle className="w-8 h-8 text-[#F59E0B] mx-auto mb-2" />
                    <p className="text-sm text-amber-800">No lab results extracted. Add manually or check another tab for medicines/diagnoses.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {verifyResults.map((r) => {
                      const sc = statusColor(r.status);
                      return (
                        <div key={r.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <input className="col-span-1 sm:col-span-3 px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Test name" value={r.testName} onChange={(e) => updateResult(r.id, 'testName', e.target.value)} />
                          <div className="col-span-1 sm:col-span-4 grid grid-cols-2 gap-2">
                            <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Value" value={r.value} onChange={(e) => updateResult(r.id, 'value', e.target.value)} />
                            <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Unit" value={r.unit} onChange={(e) => updateResult(r.id, 'unit', e.target.value)} />
                          </div>
                          <input className="col-span-1 sm:col-span-3 px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Reference range" value={r.referenceRange ?? ''} onChange={(e) => updateResult(r.id, 'referenceRange', e.target.value)} />
                          <div className="col-span-1 sm:col-span-2 flex items-center justify-between sm:justify-center gap-2">
                            <Badge variant={r.status === 'within_range' ? 'green' : r.status === 'outside_range' ? 'red' : 'amber'}>
                              <span className="text-[10px]">{sc.label.split(' ')[0]}</span>
                            </Badge>
                            <button onClick={() => removeResult(r.id)} className="text-[#EF4444] hover:text-red-700 p-1 cursor-pointer"><X className="w-4 h-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'medicines' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-heading font-semibold text-[#0F172A]">Medicines & Dosages</h4>
                  <Button size="sm" variant="outline" onClick={addManualMedicine}><Plus className="w-3.5 h-3.5 mr-1" />Add Medicine</Button>
                </div>
                <div className="p-3 bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl mb-3">
                  <p className="text-xs text-[#2563EB]"><Pill className="w-3.5 h-3.5 inline mr-1" />These medicines were extracted from the document. Verify all details — HealthPilot never prescribes medication.</p>
                </div>
                {verifyMedicines.length === 0 ? (
                  <div className="p-6 bg-slate-50 rounded-xl text-center">
                    <Pill className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-[#64748B]">No medicines detected. This may not be a prescription — try adding manually.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {verifyMedicines.map((m) => (
                      <div key={m.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                          <input className="col-span-1 sm:col-span-4 px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Medicine name" value={m.name} onChange={(e) => updateMedicine(m.id, 'name', e.target.value)} />
                          <div className="col-span-1 sm:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Dosage (e.g. 500mg)" value={m.dosage} onChange={(e) => updateMedicine(m.id, 'dosage', e.target.value)} />
                            <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Frequency" value={m.frequency} onChange={(e) => updateMedicine(m.id, 'frequency', e.target.value)} />
                            <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Duration" value={m.duration ?? ''} onChange={(e) => updateMedicine(m.id, 'duration', e.target.value)} />
                          </div>
                          <div className="col-span-1 sm:col-span-2 flex justify-end sm:justify-center pt-1">
                            <button onClick={() => removeMedicine(m.id)} className="text-[#EF4444] hover:text-red-700 p-1 cursor-pointer"><X className="w-4 h-4" /></button>
                          </div>
                        </div>
                        {m.instructions && <p className="text-xs text-[#64748B] italic px-1">{m.instructions}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'diagnoses' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-heading font-semibold text-[#0F172A]">Extracted Diagnoses</h4>
                  <Button size="sm" variant="outline" onClick={addManualDiagnosis}><Plus className="w-3.5 h-3.5 mr-1" />Add Diagnosis</Button>
                </div>
                {verifyDiagnoses.length === 0 ? (
                  <div className="p-6 bg-slate-50 rounded-xl text-center">
                    <Stethoscope className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-[#64748B]">No diagnoses detected. Check the document type or add manually.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {verifyDiagnoses.map((d) => (
                      <div key={d.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <input className="col-span-1 sm:col-span-5 px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="Diagnosis" value={d.text} onChange={(e) => updateDiagnosis(d.id, 'text', e.target.value)} />
                        <div className="col-span-1 sm:col-span-5 grid grid-cols-2 gap-2">
                          <input className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" placeholder="ICD Code" value={d.icdCode ?? ''} onChange={(e) => updateDiagnosis(d.id, 'icdCode', e.target.value)} />
                          <select className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 bg-white" value={d.type} onChange={(e) => updateDiagnosis(d.id, 'type', e.target.value)}>
                            <option value="primary">Primary</option>
                            <option value="secondary">Secondary</option>
                            <option value="differential">Differential</option>
                          </select>
                        </div>
                        <div className="col-span-1 sm:col-span-2 flex justify-end sm:justify-center">
                          <button onClick={() => removeDiagnosis(d.id)} className="text-[#EF4444] hover:text-red-700 p-1 cursor-pointer"><X className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'discharge' && (
              <div>
                <h4 className="font-heading font-semibold text-[#0F172A] mb-3">Discharge Summary Details</h4>
                {extraction?.dischargeSummary ? (
                  <div className="space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      {[
                        { label: 'Date of Admission', value: extraction.dischargeSummary.admissionDate },
                        { label: 'Date of Discharge', value: extraction.dischargeSummary.dischargeDate },
                        { label: 'Attending Physician', value: extraction.dischargeSummary.attendingPhysician },
                        { label: 'Ward / Department', value: extraction.dischargeSummary.ward },
                        { label: 'Follow-up Date', value: extraction.dischargeSummary.followUpDate },
                      ].map(({ label, value }) => (
                        <div key={label} className="p-3 bg-slate-50 rounded-xl">
                          <p className="text-xs text-[#64748B] mb-0.5">{label}</p>
                          <p className="text-sm font-medium text-[#0F172A]">{value || '—'}</p>
                        </div>
                      ))}
                    </div>
                    {extraction.dischargeSummary.admittingDiagnosis && (
                      <div className="p-3 bg-amber-50 rounded-xl">
                        <p className="text-xs text-amber-700 font-semibold mb-1">Admitting Diagnosis</p>
                        <p className="text-sm text-[#0F172A]">{extraction.dischargeSummary.admittingDiagnosis}</p>
                      </div>
                    )}
                    {extraction.dischargeSummary.dischargeDiagnosis && (
                      <div className="p-3 bg-red-50 rounded-xl">
                        <p className="text-xs text-[#EF4444] font-semibold mb-1">Discharge Diagnosis</p>
                        <p className="text-sm text-[#0F172A]">{extraction.dischargeSummary.dischargeDiagnosis}</p>
                      </div>
                    )}
                    {(extraction.dischargeSummary.procedures?.length ?? 0) > 0 && (
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <p className="text-xs text-[#64748B] font-semibold mb-1">Procedures</p>
                        <ul className="space-y-1">
                          {extraction.dischargeSummary.procedures!.map((proc, i) => (
                            <li key={i} className="text-sm text-[#0F172A] flex items-start gap-1.5">
                              <span className="text-[#0EA5A4] mt-0.5">•</span> {proc}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {extraction.dischargeSummary.followUpInstructions && (
                      <div className="p-3 bg-[#F0FDFA] rounded-xl">
                        <p className="text-xs text-[#0F766E] font-semibold mb-1">Follow-up Instructions</p>
                        <p className="text-sm text-[#0F172A]">{extraction.dischargeSummary.followUpInstructions}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 bg-slate-50 rounded-xl text-center">
                    <FileHeart className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-[#64748B]">No discharge summary data extracted. This document may not be a discharge summary.</p>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-[#64748B] flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Please verify all values match your original document before saving.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
