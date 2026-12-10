import { Activity, ArrowRight, Sparkles, ShieldCheck, Brain, FileText, Clock, Target, MessageSquare, FolderOpen, BarChart3, CheckCircle2, Stethoscope } from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreDemo: () => void;
  onGoToApp?: () => void;
}

export function LandingPage({ onGetStarted, onExploreDemo, onGoToApp }: LandingPageProps) {
  const { state, dispatch } = useApp();

  const handleDemo = () => {
    dispatch({ type: 'LOGIN', mode: 'demo' });
    onExploreDemo();
  };

  const steps = [
    { num: '01', title: 'Add Your Health Information', desc: 'Enter your basic health details, vitals, conditions, and lifestyle information.' },
    { num: '02', title: 'Upload or Organize Records', desc: 'Upload medical reports, lab results, prescriptions, and other health documents.' },
    { num: '03', title: 'Let AI Understand Your Information', desc: 'Our AI analyzes your actual data — extracting, validating, and explaining your results.' },
    { num: '04', title: 'Get Personalized Insights', desc: 'Receive data-driven insights, trend analysis, and questions to discuss with your doctor.' },
    { num: '05', title: 'Manage Your Healthcare Journey', desc: 'Track medications, set reminders, monitor goals, and visualize your health timeline.' },
  ];

  const capabilities = [
    { icon: MessageSquare, title: 'AI Health Copilot', desc: 'Ask questions about your health data and get explanations in plain language.' },
    { icon: FolderOpen, title: 'Health Record Organization', desc: 'Organize medical reports, prescriptions, lab results, and doctor notes in one place.' },
    { icon: FileText, title: 'Medical Report Understanding', desc: 'AI explains your lab results, highlights out-of-range values, and suggests questions for your doctor.' },
    { icon: Clock, title: 'Health Timeline', desc: 'See your complete healthcare journey in chronological order.' },
    { icon: BarChart3, title: 'Personalized Insights', desc: 'Data-driven insights based on your actual health information, not generic advice.' },
    { icon: Target, title: 'Goals & Reminders', desc: 'Set health goals, track progress, and never miss a medication or appointment.' },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-navy-800">
      {/* Navigation Header */}
      <nav className="sticky top-0 left-0 right-0 z-50 backdrop-blur-md bg-white/90 border-b border-slate-200/70 px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center shadow-sm shadow-blue-600/20">
              <Activity className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading font-extrabold text-[#0F172A] text-lg tracking-tight">HealthPilot</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">AI</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            {state.isAuthenticated && onGoToApp && (
              <button
                onClick={onGoToApp}
                className="text-xs sm:text-sm font-semibold px-3.5 py-1.5 bg-[#2563EB] text-white rounded-xl hover:bg-[#1D4ED8] transition-colors shadow-sm cursor-pointer"
              >
                Go to Dashboard
              </button>
            )}
            <button
              onClick={onGetStarted}
              className="text-sm font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors px-3 py-1.5 cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={handleDemo}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#0F172A] hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:bg-[#EFF6FF]/40 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0EA5A4]" />
              Explore Demo
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-14 sm:pt-20 pb-20 px-4 sm:px-6 overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-white to-white">
        <div className="absolute top-12 right-0 w-96 h-96 bg-[#2563EB]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-36 left-0 w-72 h-72 bg-[#0EA5A4]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] mb-6">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                <span className="text-xs sm:text-sm font-semibold text-[#2563EB]">AI-Powered Personal Health Copilot</span>
              </div>
              <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-extrabold text-[#0F172A] leading-[1.12] tracking-tight">
                Your Health,
                <br />
                <span className="gradient-text-teal">Understood. Organized.</span>
                <br />
                <span className="text-[#0F172A]">Managed.</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                A clinical-grade personal health copilot that transforms scattered lab reports, prescriptions, and vitals into clear, actionable intelligence.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3.5">
                <button
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#2563EB] text-white rounded-xl font-semibold hover:bg-[#1D4ED8] transition-all shadow-md shadow-blue-600/20 cursor-pointer text-base active:scale-[0.985]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
                <button
                  onClick={handleDemo}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white border border-slate-200 text-[#0F172A] rounded-xl font-semibold hover:border-[#0EA5A4]/50 hover:text-[#0F766E] transition-all shadow-sm hover:shadow cursor-pointer text-base active:scale-[0.985]"
                >
                  <Sparkles className="w-4 h-4 text-[#0EA5A4]" />
                  <span>Explore Live Demo</span>
                </button>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="relative min-w-0">
              <div className="bg-white rounded-3xl shadow-card-lg border border-slate-200/80 p-6 transition-all duration-300 hover:shadow-2xl">
                <div className="flex items-center justify-between mb-5 pb-3.5 border-b border-slate-100">
                  <div>
                    <p className="text-[11px] font-bold text-[#2563EB] uppercase tracking-wider">HealthPilot AI Overview</p>
                    <h3 className="font-heading font-bold text-[#0F172A] text-lg">Biometric Health Dashboard</h3>
                  </div>
                  <div className="px-2.5 py-1 bg-[#F0FDFA] border border-[#CCFBF1] rounded-full text-xs font-semibold text-[#0F766E] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#0EA5A4]" />
                    AI Active
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {[
                    { label: 'Weight', value: '64.5 kg', note: 'Normal' },
                    { label: 'Blood Pressure', value: '118/76', note: 'Optimal' },
                    { label: 'Sleep Score', value: '7.8h', note: 'Restful' },
                  ].map((c) => (
                    <div key={c.label} className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200/70">
                      <p className="text-[11px] font-semibold text-[#64748B]">{c.label}</p>
                      <p className="font-heading font-extrabold text-[#0F172A] text-base mt-0.5">{c.value}</p>
                      <p className="text-[10px] font-semibold text-[#16A34A] mt-0.5">● {c.note}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-gradient-to-br from-[#EFF6FF] to-[#F0FDFA] rounded-2xl p-4 mb-4 border border-[#DBEAFE]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Brain className="w-4 h-4 text-[#2563EB]" />
                    <p className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">AI Clinical Insights Summary</p>
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    "Your cardiovascular vitals are in optimal balance. Lab panel biomarkers and scheduled medications are indexed and ready for your next doctor checkup."
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                    <span>Prescriptions & lab reports organized</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                    <CheckCircle2 className="w-4 h-4 text-[#0EA5A4]" />
                    <span>ABDM / ABHA Digital Records linked</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-[#F8FAFC] border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl font-bold text-[#0F172A]">How It Works</h2>
            <p className="mt-3 text-[#64748B]">Five simple steps to take control of your health information</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
            {steps.map((step) => (
              <div key={step.num} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card hover:shadow-card-hover hover:border-[#2563EB]/30 transition-all">
                <div className="text-2xl font-black gradient-text-teal mb-2">{step.num}</div>
                <h3 className="font-heading font-bold text-[#0F172A] mb-2 text-base">{step.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl font-bold text-[#0F172A]">Core Capabilities</h2>
            <p className="mt-3 text-[#64748B]">Everything you need to manage your healthcare journey</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {capabilities.map((cap) => (
              <div key={cap.title} className="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-card hover:shadow-card-hover hover:border-[#2563EB]/40 transition-all">
                <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-4 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                  <cap.icon className="w-6 h-6" />
                </div>
                <h3 className="font-heading font-bold text-[#0F172A] mb-2 text-base">{cap.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="py-20 px-6 bg-[#0F172A] text-white">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-600/20">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-heading text-3xl font-bold mb-4">Trust & Safety</h2>
          <p className="text-slate-300 leading-relaxed max-w-2xl mx-auto mb-8 text-sm">
            HealthPilot AI helps you understand and organize your health information. It does not replace professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional for medical decisions.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 mt-8 text-left">
            <div className="bg-slate-800/80 rounded-xl p-5 border border-slate-700/80">
              <Stethoscope className="w-6 h-6 text-[#0EA5A4] mb-2" />
              <p className="text-xs text-slate-200 font-medium">Not a replacement for professional medical advice</p>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-5 border border-slate-700/80">
              <ShieldCheck className="w-6 h-6 text-[#2563EB] mb-2" />
              <p className="text-xs text-slate-200 font-medium">You control your data — review, export, or delete anytime</p>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-5 border border-slate-700/80">
              <Brain className="w-6 h-6 text-[#0EA5A4] mb-2" />
              <p className="text-xs text-slate-200 font-medium">AI explanations based on your actual data, not guesses</p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-3xl font-bold text-navy-900 mb-4">Take Control of Your Health Information</h2>
          <p className="text-navy-500 mb-8 text-sm">Start your journey with HealthPilot AI today, or explore our demo to see it in action.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#2563EB] text-white rounded-xl font-semibold hover:bg-[#1D4ED8] transition-all shadow-md shadow-blue-600/20 cursor-pointer"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={handleDemo}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white border border-slate-200 text-[#0F172A] rounded-xl font-semibold hover:border-[#0EA5A4]/50 hover:text-[#0F766E] transition-all shadow-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#0EA5A4]" />
              Explore Demo
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading font-bold text-navy-800 text-sm">HealthPilot AI</span>
          </div>
          <p className="text-xs text-navy-400 text-center sm:text-right">
            HealthPilot AI provides health information and organization tools. It does not replace professional medical advice, diagnosis, or treatment.
          </p>
        </div>
      </footer>
    </div>
  );
}
