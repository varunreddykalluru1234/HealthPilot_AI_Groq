import { useCallback, useMemo, useState } from 'react';
import {
  TrendingDown, TrendingUp, Minus, Calendar, FileText, Pill, Target, MessageSquare,
  Brain, Sparkles, Activity, Plus, BellRing, FileHeart, ArrowRight,
  Heart, Moon, Scale, CheckCircle2, ChevronRight, Edit2, User, Droplets,
  Upload, Clock, AlertTriangle, BarChart3, Lightbulb,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useRouter } from '@/context/RouterContext';
import { useToast } from '@/components/Toast';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { generateHealthSummary } from '@/services/aiService';
import { formatDate, relativeDate, statusColor, uid, nowISO } from '@/utils/helpers';
import type { HealthMeasurement, MeasurementType } from '@/types';
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Cell,
} from 'recharts';

const measurementTypes: { value: MeasurementType; label: string; unit: string; needsSecondary?: boolean }[] = [
  { value: 'weight', label: 'Weight', unit: 'kg' },
  { value: 'blood_pressure', label: 'Blood Pressure', unit: 'mmHg', needsSecondary: true },
  { value: 'heart_rate', label: 'Heart Rate', unit: 'bpm' },
  { value: 'sleep', label: 'Sleep', unit: 'hours' },
  { value: 'activity', label: 'Activity (steps)', unit: 'steps' },
  { value: 'water', label: 'Water Intake', unit: 'glasses' },
  { value: 'glucose', label: 'Blood Glucose', unit: 'mg/dL' },
  { value: 'temperature', label: 'Temperature', unit: '°C' },
];

export function DashboardPage() {
  const { state, dispatch, isDemo } = useApp();
  const { navigate, navigateWithParams } = useRouter();
  const { showToast } = useToast();
  const [measModalOpen, setMeasModalOpen] = useState(false);
  const [measForm, setMeasForm] = useState({
    type: 'weight' as MeasurementType,
    value: '',
    secondaryValue: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const handleSaveMeasurement = () => {
    const valueNum = parseFloat(measForm.value);
    if (isNaN(valueNum)) {
      showToast('Please enter a valid value.', 'error');
      return;
    }
    const config = measurementTypes.find((t) => t.value === measForm.type)!;
    const measurement: HealthMeasurement = {
      id: uid('meas-'),
      type: measForm.type,
      value: valueNum,
      unit: config.unit,
      secondaryValue: config.needsSecondary && measForm.secondaryValue ? parseFloat(measForm.secondaryValue) : undefined,
      secondaryUnit: config.needsSecondary ? config.unit : undefined,
      date: new Date(measForm.date).toISOString(),
      source: 'user',
      sourceLabel: 'Manual entry',
      notes: measForm.notes || undefined,
      createdAt: nowISO(),
    };
    dispatch({ type: 'ADD_MEASUREMENT', measurement });
    showToast('Measurement recorded.', 'success');
    setMeasModalOpen(false);
    setMeasForm({ type: 'weight', value: '', secondaryValue: '', date: new Date().toISOString().split('T')[0], notes: '' });
  };

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const summary = useMemo(() => generateHealthSummary({
    profile: state.profile,
    measurements: state.measurements,
    reports: state.reports,
    medications: state.medications,
    reminders: state.reminders,
    goals: state.goals,
    isDemo,
  }), [state.profile, state.measurements, state.reports, state.medications, state.reminders, state.goals, isDemo]);

  const latestByType = useCallback((type: string): HealthMeasurement | null => {
    const items = state.measurements
      .filter((m) => m.type === type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    if (items.length > 0) return items[0];

    const profile = state.profile;
    if (!profile) return null;
    const date = profile.updatedAt || profile.createdAt || new Date().toISOString();

    if (type === 'weight' && profile.weight) {
      return { id: 'prof-meas-weight', type: 'weight', value: profile.weight, unit: 'kg', date, source: 'user', sourceLabel: 'Health Profile', createdAt: date };
    }
    if (type === 'blood_pressure' && (profile.bloodPressureSystolic || profile.bloodPressureDiastolic)) {
      return {
        id: 'prof-meas-bp', type: 'blood_pressure', value: profile.bloodPressureSystolic ?? 120,
        secondaryValue: profile.bloodPressureDiastolic ?? 80, unit: 'mmHg', secondaryUnit: 'mmHg', date,
        source: 'user', sourceLabel: 'Health Profile', createdAt: date,
      };
    }
    if (type === 'heart_rate' && profile.heartRate) {
      return { id: 'prof-meas-hr', type: 'heart_rate', value: profile.heartRate, unit: 'bpm', date, source: 'user', sourceLabel: 'Health Profile', createdAt: date };
    }
    if (type === 'sleep' && profile.sleepHours) {
      return { id: 'prof-meas-sleep', type: 'sleep', value: profile.sleepHours, unit: 'hours', date, source: 'user', sourceLabel: 'Health Profile', createdAt: date };
    }
    return null;
  }, [state.measurements, state.profile]);

  const getTrend = useCallback((type: string): { direction: 'up' | 'down' | 'flat'; value: string } | null => {
    const items = state.measurements
      .filter((m) => m.type === type)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    if (items.length < 2) return null;
    const prev = items[items.length - 2].value;
    const latest = items[items.length - 1].value;
    const diff = latest - prev;
    if (Math.abs(diff) < 0.01) return { direction: 'flat', value: '0' };
    return { direction: diff > 0 ? 'up' : 'down', value: `${Math.abs(diff).toFixed(1)}` };
  }, [state.measurements]);

  const bmiInfo = useMemo(() => {
    if (!state.profile?.height || !state.profile?.weight) return null;
    const hM = state.profile.height / 100;
    const bmiVal = parseFloat((state.profile.weight / (hM * hM)).toFixed(1));
    let category = 'Normal weight';
    if (bmiVal < 18.5) category = 'Underweight';
    else if (bmiVal >= 25 && bmiVal < 30) category = 'Overweight';
    else if (bmiVal >= 30) category = 'Obesity';
    return { value: `${bmiVal} kg/m²`, category };
  }, [state.profile?.height, state.profile?.weight]);

  const vitalCards = useMemo(() => {
    const prof = state.profile;
    const latestBP = latestByType('blood_pressure');
    const latestHR = latestByType('heart_rate');
    const latestWeight = latestByType('weight');
    const latestSleep = latestByType('sleep');

    const bpVal = prof?.bloodPressureSystolic && prof?.bloodPressureDiastolic
      ? `${prof.bloodPressureSystolic}/${prof.bloodPressureDiastolic} mmHg`
      : latestBP?.secondaryValue
      ? `${latestBP.value}/${latestBP.secondaryValue} mmHg`
      : null;

    const hrVal = prof?.heartRate
      ? `${prof.heartRate} bpm`
      : latestHR?.value
      ? `${latestHR.value} bpm`
      : null;

    const weightVal = prof?.weight
      ? `${prof.weight} kg`
      : latestWeight?.value
      ? `${latestWeight.value} kg`
      : null;

    const sleepVal = prof?.sleepHours
      ? `${prof.sleepHours} hrs/night`
      : latestSleep?.value
      ? `${latestSleep.value} hrs`
      : null;

    return [
      { id: 'blood_pressure', label: 'Blood Pressure', icon: Heart, color: 'text-[#EF4444] bg-red-50 border-red-100', value: bpVal, subtext: 'Systolic / Diastolic', trend: getTrend('blood_pressure') },
      { id: 'heart_rate', label: 'Heart Rate', icon: Activity, color: 'text-[#F59E0B] bg-amber-50 border-amber-100', value: hrVal, subtext: 'Resting pulse', trend: getTrend('heart_rate') },
      { id: 'weight', label: 'Weight', icon: Scale, color: 'text-[#0EA5A4] bg-[#F0FDFA] border-[#CCFBF1]', value: weightVal, subtext: 'Body weight', trend: getTrend('weight') },
      { id: 'height', label: 'Height', icon: User, color: 'text-[#2563EB] bg-[#EFF6FF] border-[#DBEAFE]', value: prof?.height ? `${prof.height} cm` : null, subtext: 'Body stature', trend: null },
      { id: 'bmi', label: 'BMI Index', icon: Sparkles, color: 'text-[#16A34A] bg-green-50 border-green-100', value: bmiInfo?.value || null, subtext: bmiInfo?.category || 'Body Mass Index', trend: null },
      { id: 'blood_group', label: 'Blood Group', icon: Heart, color: 'text-rose-600 bg-rose-50 border-rose-100', value: prof?.bloodGroup || null, subtext: 'ABO / Rh typing', trend: null },
      { id: 'sleep', label: 'Sleep Duration', icon: Moon, color: 'text-indigo-600 bg-indigo-50 border-indigo-100', value: sleepVal, subtext: 'Nightly rest', trend: getTrend('sleep') },
      { id: 'water', label: 'Hydration', icon: Droplets, color: 'text-[#0EA5A4] bg-cyan-50 border-cyan-100', value: prof?.waterIntake ? `${prof.waterIntake} glasses/day` : null, subtext: 'Daily intake goal', trend: null },
    ];
  }, [state.profile, bmiInfo, latestByType, getTrend]);

  const todayDate = new Date().toISOString().split('T')[0];
  const pendingReminders = state.reminders.filter((r) => !r.completed).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const todayReminders = pendingReminders.filter((r) => r.date.split('T')[0] === todayDate);
  const upcomingReminders = pendingReminders.filter((r) => r.date.split('T')[0] !== todayDate).slice(0, 4);

  const recentReports = [...state.reports].sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime()).slice(0, 4);
  const analyzedReportsCount = state.reports.filter((r) => r.status === 'analyzed').length;
  const totalOutOfRange = state.reports.reduce((acc, r) => acc + r.results.filter((res) => res.status === 'outside_range').length, 0);
  const recentTimeline = [...state.timeline].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  const topInsights = [...state.insights]
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.priority] - order[b.priority];
    })
    .slice(0, 3);

  const avgGoalProgress = state.goals.length
    ? Math.round(state.goals.reduce((sum, g) => sum + g.progress, 0) / state.goals.length)
    : 0;

  const goalsChartData = state.goals.map((g) => ({
    name: g.name.length > 18 ? `${g.name.slice(0, 16)}…` : g.name,
    progress: g.progress,
  }));

  const reportMarkerData = useMemo(() => {
    let within = 0;
    let review = 0;
    let outside = 0;
    for (const r of state.reports) {
      for (const res of r.results) {
        if (res.status === 'within_range') within++;
        else if (res.status === 'outside_range') outside++;
        else review++;
      }
    }
    return [
      { label: 'Within Range', count: within, color: '#16A34A' },
      { label: 'Needs Review', count: review, color: '#F59E0B' },
      { label: 'Outside Range', count: outside, color: '#EF4444' },
    ];
  }, [state.reports]);

  const weightData = useMemo(() => {
    const list = state.measurements.filter((m) => m.type === 'weight');
    if (list.length === 0 && state.profile?.weight) {
      return [{ date: formatDate(state.profile.updatedAt || new Date().toISOString(), { month: 'short', day: 'numeric' }), value: state.profile.weight }];
    }
    return list
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((m) => ({ date: formatDate(m.date, { month: 'short', day: 'numeric' }), value: m.value }));
  }, [state.measurements, state.profile?.weight, state.profile?.updatedAt]);

  const bpData = useMemo(() => {
    const list = state.measurements.filter((m) => m.type === 'blood_pressure');
    if (list.length === 0 && (state.profile?.bloodPressureSystolic || state.profile?.bloodPressureDiastolic)) {
      return [{
        date: formatDate(state.profile.updatedAt || new Date().toISOString(), { month: 'short', day: 'numeric' }),
        systolic: state.profile.bloodPressureSystolic ?? 120,
        diastolic: state.profile.bloodPressureDiastolic ?? 80,
      }];
    }
    return list
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((m) => ({ date: formatDate(m.date, { month: 'short', day: 'numeric' }), systolic: m.value, diastolic: m.secondaryValue }));
  }, [state.measurements, state.profile?.bloodPressureSystolic, state.profile?.bloodPressureDiastolic, state.profile?.updatedAt]);

  const sleepData = useMemo(() => {
    const list = state.measurements.filter((m) => m.type === 'sleep');
    if (list.length === 0 && state.profile?.sleepHours) {
      return [{ date: formatDate(state.profile.updatedAt || new Date().toISOString(), { month: 'short', day: 'numeric' }), value: state.profile.sleepHours }];
    }
    return list
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((m) => ({ date: formatDate(m.date, { month: 'short', day: 'numeric' }), value: m.value }));
  }, [state.measurements, state.profile?.sleepHours, state.profile?.updatedAt]);

  const activityData = state.measurements
    .filter((m) => m.type === 'activity')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((m) => ({ date: formatDate(m.date, { month: 'short', day: 'numeric' }), value: m.value }));

  const medAdherence = state.medications.length
    ? Math.round(state.medications.reduce((s, m) => s + m.adherence, 0) / state.medications.length)
    : null;

  const TrendPill = ({ trend }: { trend: { direction: 'up' | 'down' | 'flat'; value: string } | null }) => {
    if (!trend) return null;
    const Icon = trend.direction === 'up' ? TrendingUp : trend.direction === 'down' ? TrendingDown : Minus;
    const tone = trend.direction === 'up' ? 'text-[#0EA5A4]' : trend.direction === 'down' ? 'text-[#2563EB]' : 'text-[#64748B]';
    return (
      <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${tone}`}>
        <Icon className="w-3 h-3" />
        {trend.value !== '0' ? trend.value : 'Steady'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Personalized Welcome Hero ───────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-[#2563EB]/8 to-[#0EA5A4]/8 pointer-events-none blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <button
              onClick={() => navigate('profile')}
              className="cursor-pointer hover:opacity-90 transition-opacity flex-shrink-0"
              title="Open Health Profile"
            >
              <UserAvatar
                name={state.profile?.fullName ?? 'User'}
                avatarUrl={state.profile?.avatarUrl}
                size="lg"
                showStatus={true}
              />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                  {greeting}, {state.profile?.fullName?.split(' ')[0] ?? 'there'}
                </h1>
                {isDemo && (
                  <Badge variant="amber" icon={<Sparkles className="w-3 h-3 text-[#F59E0B]" />}>
                    Demo Profile
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#64748B] font-medium">
                Your centralized clinical summary, diagnostic reports, and real-time health progress
              </p>

              {state.profile && (
                <div className="flex flex-wrap items-center gap-1.5 pt-3">
                  {state.profile.age && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200/70 text-[11px] font-semibold text-[#0F172A]">
                      {state.profile.age} yrs
                    </span>
                  )}
                  {state.profile.gender && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200/70 text-[11px] font-semibold text-[#0F172A]">
                      {state.profile.gender}
                    </span>
                  )}
                  {state.profile.bloodGroup && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-red-50 border border-red-200/80 text-[11px] font-bold text-[#EF4444]">
                      Blood {state.profile.bloodGroup}
                    </span>
                  )}
                  {state.profile.weight && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1] text-[11px] font-bold text-[#0F766E]">
                      {state.profile.weight} kg
                    </span>
                  )}
                  {state.profile.bloodPressureSystolic && state.profile.bloodPressureDiastolic && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[11px] font-bold text-[#2563EB]">
                      BP {state.profile.bloodPressureSystolic}/{state.profile.bloodPressureDiastolic}
                    </span>
                  )}
                  {state.profile.heartRate && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-200/80 text-[11px] font-bold text-amber-700">
                      HR {state.profile.heartRate} bpm
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <Button size="sm" leftIcon={<Upload className="w-4 h-4" />} onClick={() => navigate('reports')}>
              Upload Report
            </Button>
            <Button size="sm" variant="outline" leftIcon={<Plus className="w-4 h-4 text-[#0EA5A4]" />} onClick={() => setMeasModalOpen(true)}>
              Log Metric
            </Button>
            <Button size="sm" variant="outline" leftIcon={<Edit2 className="w-3.5 h-3.5" />} onClick={() => navigate('profile')}>
              Edit Profile
            </Button>
          </div>
        </div>
      </div>

      {/* ── Health Overview KPI Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card hover onClick={() => navigate('reports')} className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            {totalOutOfRange > 0 ? (
              <Badge variant="amber">{totalOutOfRange} flagged</Badge>
            ) : (
              <Badge variant="green">Up to date</Badge>
            )}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Reports Analyzed</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-heading text-2xl font-extrabold text-[#0F172A]">{analyzedReportsCount}</span>
            <span className="text-xs text-[#64748B]">of {state.reports.length} total</span>
          </div>
        </Card>

        <Card hover onClick={() => navigate('medications')} className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0EA5A4] border border-[#CCFBF1] flex items-center justify-center">
              <Pill className="w-5 h-5" />
            </div>
            <Badge variant={medAdherence !== null && medAdherence >= 80 ? 'green' : 'blue'}>
              {state.medications.length} active
            </Badge>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Medication Adherence</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-heading text-2xl font-extrabold text-[#0F172A]">
              {medAdherence !== null ? `${medAdherence}%` : '—'}
            </span>
            <span className="text-xs text-[#64748B]">
              {state.medications.length ? 'schedule consistency' : 'no meds logged'}
            </span>
          </div>
        </Card>

        <Card hover onClick={() => navigate('reminders')} className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#F59E0B] border border-amber-200/70 flex items-center justify-center">
              <BellRing className="w-5 h-5" />
            </div>
            <Badge variant={todayReminders.length > 0 ? 'amber' : 'slate'}>
              {todayReminders.length} due today
            </Badge>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Appointments & Tasks</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-heading text-2xl font-extrabold text-[#0F172A]">{pendingReminders.length}</span>
            <span className="text-xs text-[#64748B]">upcoming reminders</span>
          </div>
        </Card>

        <Card hover onClick={() => navigate('goals')} className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 text-[#16A34A] border border-green-200/70 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <Badge variant="teal">{state.goals.length} goals</Badge>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Goal Progress</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-heading text-2xl font-extrabold text-[#0F172A]">{avgGoalProgress}%</span>
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2563EB] to-[#0EA5A4] rounded-full transition-all duration-500"
                style={{ width: `${avgGoalProgress}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* ── AI Clinical Synthesis & Insights ────────────────────────────────── */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 overflow-hidden bg-gradient-to-br from-[#EFF6FF]/60 via-white to-[#F0FDFA]/60 border-blue-200/70">
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center flex-shrink-0 shadow-sm shadow-blue-600/20">
                <Brain className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-heading font-bold text-[#0F172A] text-base sm:text-lg">AI Clinical Synthesis</h2>
                    <Badge variant="blue" icon={<Sparkles className="w-3 h-3" />}>Groq AI</Badge>
                  </div>
                  <button
                    onClick={() => navigate('copilot')}
                    className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer"
                  >
                    Open Assistant <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">{summary.content}</p>
                {summary.basedOnData.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#64748B] mr-1">Context:</span>
                    {summary.basedOnData.map((s, i) => (
                      <span key={i} className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[#0F172A] text-[11px] font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5 min-w-0">
          <CardHeader
            title="AI Health Insights"
            subtitle="Prioritized signals from your data"
            icon={<Lightbulb className="w-4 h-4" />}
            action={
              <button onClick={() => navigate('insights')} className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer">
                View all
              </button>
            }
          />
          <CardBody className="space-y-2.5">
            {topInsights.length === 0 ? (
              <EmptyState title="No insights yet" description="Add vitals or reports to unlock personalized AI insights." />
            ) : (
              topInsights.map((ins) => (
                <button
                  key={ins.id}
                  onClick={() => navigate('insights')}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-[#EFF6FF]/50 hover:border-blue-200/70 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#2563EB] truncate">{ins.title}</span>
                    <Badge variant={ins.priority === 'high' ? 'red' : ins.priority === 'medium' ? 'amber' : 'teal'}>
                      {ins.priority}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">{ins.explanation}</p>
                </button>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      {/* ── Health Metrics Overview Grid ────────────────────────────────────── */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-heading font-bold text-[#0F172A] text-base sm:text-lg">Health Metrics Overview</h2>
            <Badge variant="teal">Synced with Profile</Badge>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMeasModalOpen(true)}
              className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Record Measurement
            </button>
            <button
              onClick={() => navigate('profile')}
              className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A] flex items-center gap-1 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" /> Edit in Profile
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {vitalCards.map((card) => (
            <Card
              key={card.id}
              hover
              onClick={() => navigate('profile')}
              className="p-4 group"
              title={`Click to edit ${card.label} in Health Profile`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider truncate">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl border ${card.color} flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0`}>
                  <card.icon className="w-4 h-4" />
                </div>
              </div>
              {card.value ? (
                <>
                  <p className="font-heading font-extrabold text-[#0F172A] text-lg leading-tight tracking-tight truncate">
                    {card.value}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-[#64748B] font-medium truncate">{card.subtext}</span>
                    <TrendPill trend={card.trend} />
                  </div>
                </>
              ) : (
                <div>
                  <p className="text-xs text-slate-400 mt-1">Not recorded</p>
                  <p className="text-[11px] text-[#2563EB] font-semibold mt-2.5 group-hover:underline flex items-center gap-1">
                    Add in Profile <ArrowRight className="w-3 h-3" />
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>

      {/* ── Recent Medical Reports, Recent Activity, Appointments & Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Recent Medical Reports */}
        <Card className="lg:col-span-1 min-w-0">
          <CardHeader
            title="Recent Medical Reports"
            icon={<FileText className="w-4 h-4" />}
            action={
              <button onClick={() => navigate('reports')} className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer">
                View all
              </button>
            }
          />
          <CardBody className="space-y-2.5">
            {recentReports.length === 0 ? (
              <EmptyState
                title="No reports yet"
                description="Upload a lab report or prescription for AI analysis."
                action={<Button size="sm" onClick={() => navigate('reports')}>Upload Report</Button>}
              />
            ) : (
              recentReports.map((rep) => {
                const flagged = rep.results.filter((r) => r.status === 'outside_range').length;
                return (
                  <button
                    key={rep.id}
                    onClick={() => navigateWithParams('report-analysis', { reportId: rep.id })}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200/70 transition-all text-left cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2563EB] truncate">{rep.title}</p>
                      <p className="text-xs text-[#64748B] truncate">{formatDate(rep.reportDate)}{rep.provider ? ` · ${rep.provider}` : ''}</p>
                    </div>
                    {flagged > 0 ? (
                      <Badge variant="red" icon={<AlertTriangle className="w-3 h-3" />}>{flagged}</Badge>
                    ) : (
                      <Badge variant={rep.status === 'analyzed' ? 'green' : 'blue'}>{statusColor(rep.status).label}</Badge>
                    )}
                  </button>
                );
              })
            )}
          </CardBody>
        </Card>

        {/* Recent Health Activities */}
        <Card className="lg:col-span-1 min-w-0">
          <CardHeader
            title="Recent Health Activities"
            icon={<Clock className="w-4 h-4" />}
            action={
              <button onClick={() => navigate('timeline')} className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer">
                Timeline
              </button>
            }
          />
          <CardBody className="space-y-2.5">
            {recentTimeline.length === 0 ? (
              <EmptyState title="No recent activity" description="Activities appear as you record vitals, medications, and reports." />
            ) : (
              recentTimeline.map((ev) => (
                <div key={ev.id} className="flex items-start gap-3 py-2 px-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-[#0EA5A4] mt-2 flex-shrink-0 ring-4 ring-[#F0FDFA]" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A] line-clamp-2">{ev.description}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">{relativeDate(ev.date)} · {ev.category}</p>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        {/* Appointments & Quick Actions */}
        <Card className="lg:col-span-1 min-w-0">
          <CardHeader
            title="Appointments & Actions"
            icon={<Calendar className="w-4 h-4" />}
            action={
              <button onClick={() => navigate('reminders')} className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer">
                Manage
              </button>
            }
          />
          <CardBody className="space-y-4">
            {todayReminders.length > 0 || upcomingReminders.length > 0 ? (
              <div className="space-y-1.5">
                {[...todayReminders, ...upcomingReminders].slice(0, 3).map((r) => (
                  <div key={r.id} className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${r.type === 'medication' ? 'bg-[#0EA5A4]' : r.type === 'appointment' ? 'bg-[#2563EB]' : 'bg-[#F59E0B]'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">{r.title}</p>
                      <p className="text-[11px] text-[#64748B]">{relativeDate(r.date)}{r.time ? ` · ${r.time}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] bg-slate-50 rounded-xl p-3">No upcoming appointments or reminders scheduled.</p>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2">Quick Actions</p>
              <button onClick={() => navigate('copilot')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#EFF6FF] transition-colors text-left cursor-pointer group">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center flex-shrink-0"><MessageSquare className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0F172A] group-hover:text-[#2563EB]">Ask AI Health Assistant</p>
                  <p className="text-[11px] text-[#64748B] truncate">Analyze records & ask questions</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB]" />
              </button>
              <button onClick={() => navigate('reports')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F0FDFA] transition-colors text-left cursor-pointer group">
                <div className="w-8 h-8 rounded-lg bg-[#F0FDFA] text-[#0EA5A4] flex items-center justify-center flex-shrink-0"><Upload className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0F172A] group-hover:text-[#0F766E]">Analyze Medical Report</p>
                  <p className="text-[11px] text-[#64748B] truncate">PDF, image OCR, or text extraction</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#0EA5A4]" />
              </button>
              <button onClick={() => navigate('report-comparison')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer group">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center flex-shrink-0"><BarChart3 className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0F172A]">Compare Reports</p>
                  <p className="text-[11px] text-[#64748B] truncate">Track lab marker changes over time</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ── Health Progress & Analytics (Recharts) ──────────────────────────── */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="font-heading font-bold text-[#0F172A] text-base sm:text-lg">Health Analytics & Progress</h2>
            <p className="text-xs text-[#64748B]">Interactive Recharts visualizations across your vitals, goals, and lab markers</p>
          </div>
          <Button size="sm" variant="outline" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setMeasModalOpen(true)}>
            Add Reading
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Weight */}
          <Card className="min-w-0">
            <CardHeader title="Weight Over Time" subtitle="Body weight progression (kg)" icon={<Scale className="w-4 h-4" />} />
            <CardBody>
              {weightData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <AreaChart data={weightData}>
                    <defs>
                      <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }} />
                    <Area type="monotone" dataKey="value" stroke="#2563EB" strokeWidth={2.5} fill="url(#weightFill)" dot={{ r: 4, fill: '#2563EB', strokeWidth: 2, stroke: '#fff' }} name="Weight (kg)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="Not enough data to show a trend" description="Add at least two weight readings to visualize your progress." />
              )}
            </CardBody>
          </Card>

          {/* Blood Pressure */}
          <Card className="min-w-0">
            <CardHeader title="Blood Pressure Over Time" subtitle="Systolic & Diastolic (mmHg)" icon={<Heart className="w-4 h-4" />} />
            <CardBody>
              {bpData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <LineChart data={bpData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }} />
                    <Line type="monotone" dataKey="systolic" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4, fill: '#2563EB' }} name="Systolic" />
                    <Line type="monotone" dataKey="diastolic" stroke="#0EA5A4" strokeWidth={2.5} dot={{ r: 4, fill: '#0EA5A4' }} name="Diastolic" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="Not enough data to show a trend" description="Add blood pressure readings over time to view trends." />
              )}
            </CardBody>
          </Card>

          {/* Sleep */}
          <Card className="min-w-0">
            <CardHeader title="Sleep Over Time" subtitle="Nightly rest duration (hours)" icon={<Moon className="w-4 h-4" />} />
            <CardBody>
              {sleepData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <AreaChart data={sleepData}>
                    <defs>
                      <linearGradient id="sleepFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0EA5A4" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#0EA5A4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }} />
                    <Area type="monotone" dataKey="value" stroke="#0EA5A4" strokeWidth={2.5} fill="url(#sleepFill)" dot={{ r: 4, fill: '#0EA5A4', strokeWidth: 2, stroke: '#fff' }} name="Hours" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="Not enough data to show a trend" description="Add sleep measurements over time to see a trend chart." />
              )}
            </CardBody>
          </Card>

          {/* Activity & Goals Progress */}
          <Card className="min-w-0">
            <CardHeader
              title={activityData.length >= 2 ? 'Daily Activity Over Time' : 'Health Goals Progress'}
              subtitle={activityData.length >= 2 ? 'Steps recorded per day' : 'Completion % across active goals'}
              icon={<BarChart3 className="w-4 h-4" />}
            />
            <CardBody>
              {activityData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={activityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }} />
                    <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} name="Steps" />
                  </BarChart>
                </ResponsiveContainer>
              ) : goalsChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={goalsChartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#0F172A' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                    <Bar dataKey="progress" fill="#0EA5A4" radius={[0, 6, 6, 0]} name="Progress %" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="No activity or goal data yet" description="Log activity readings or create health goals to see progress charts." />
              )}
            </CardBody>
          </Card>

          {/* Report Biomarkers Summary (shows when reports have lab values) */}
          {reportMarkerData.some((d) => d.count > 0) && (
            <Card className="min-w-0 md:col-span-2">
              <CardHeader
                title="Medical Report Biomarker Distribution"
                subtitle={`Across ${state.reports.length} uploaded report(s)`}
                icon={<FileText className="w-4 h-4" />}
                action={
                  <Button size="sm" variant="outline" onClick={() => navigate('reports')}>
                    View Reports
                  </Button>
                }
              />
              <CardBody>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={reportMarkerData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#0F172A' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} name="Lab Values">
                      {reportMarkerData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      {/* ── ABDM / ABHA Digital Health Identity Card ────────────────────────── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#EFF6FF]/70 via-white to-[#F0FDFA]/70 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-card">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
            <FileHeart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">ABDM / ABHA Digital Health Identity</span>
              {state.abhaConnection?.isConnected ? (
                <Badge variant="green" icon={<CheckCircle2 className="w-3 h-3" />}>Verified Linked</Badge>
              ) : (
                <Badge variant="slate">Not Connected</Badge>
              )}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              {state.abhaConnection?.isConnected
                ? `Linked ABHA ID: ${state.abhaConnection.abhaId} • ${state.importedAbhaRecordIds?.length || 0} ABDM records imported • FHIR R4 Ready`
                : 'Connect your simulated ABHA account to test ABDM health records and export standard FHIR R4 JSON.'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('abha')}
          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          className="self-end sm:self-auto flex-shrink-0"
        >
          {state.abhaConnection?.isConnected ? 'Manage ABHA' : 'Connect ABHA'}
        </Button>
      </div>

      {/* ── Record Measurement Modal ────────────────────────────────────────── */}
      <Modal
        open={measModalOpen}
        onClose={() => setMeasModalOpen(false)}
        title="Record Measurement"
        subtitle="Log a new health measurement to track your trends over time"
        footer={
          <>
            <Button variant="ghost" onClick={() => setMeasModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveMeasurement}>Save Measurement</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Measurement type"
            value={measForm.type}
            onChange={(e) => setMeasForm({ ...measForm, type: e.target.value as MeasurementType, value: '', secondaryValue: '' })}
            options={measurementTypes.map((t) => ({ value: t.value, label: t.label }))}
          />
          {measurementTypes.find((t) => t.value === measForm.type)?.needsSecondary ? (
            <div className="grid grid-cols-2 gap-4">
              <Input label="Systolic value" type="number" placeholder="120" value={measForm.value} onChange={(e) => setMeasForm({ ...measForm, value: e.target.value })} />
              <Input label="Diastolic value" type="number" placeholder="80" value={measForm.secondaryValue} onChange={(e) => setMeasForm({ ...measForm, secondaryValue: e.target.value })} />
            </div>
          ) : (
            <Input label="Value" type="number" placeholder="0" value={measForm.value} onChange={(e) => setMeasForm({ ...measForm, value: e.target.value })} />
          )}
          <Input label="Date" type="date" value={measForm.date} onChange={(e) => setMeasForm({ ...measForm, date: e.target.value })} />
          <Input label="Notes (optional)" placeholder="e.g., Measured after morning walk" value={measForm.notes} onChange={(e) => setMeasForm({ ...measForm, notes: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
