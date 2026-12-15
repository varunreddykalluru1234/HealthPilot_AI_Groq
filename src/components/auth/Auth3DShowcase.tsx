import { useState, type MouseEvent } from 'react';
import { Activity, Brain, Heart, ShieldCheck, Sparkles } from 'lucide-react';

/**
 * Interactive 3D perspective showcase for the authentication page left panel.
 * Uses CSS 3D transforms and pointer-driven parallax with zero extra dependencies.
 */
export function Auth3DShowcase() {
  const [tilt, setTilt] = useState({ x: -6, y: 8 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((-py * 16).toFixed(2)),
      y: Number((px * 18).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: -6, y: 8 });
  };

  return (
    <div className="hidden lg:flex lg:w-1/2 bg-[#0F172A] relative overflow-hidden select-none">
      {/* Ambient Background Glows & Subtle Perspective Grid */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -right-16 w-[440px] h-[440px] bg-[#2563EB]/25 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-16 w-[380px] h-[380px] bg-[#0EA5A4]/20 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.6) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
            maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 80%)',
          }}
        />
      </div>

      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative z-10 flex flex-col justify-between w-full p-10 xl:p-12 text-white"
      >
        {/* Brand Logo */}
        <div className="flex items-center">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Activity className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading font-bold text-lg tracking-tight">HealthPilot</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white/10 text-[#0EA5A4] border border-white/15">
                AI
              </span>
            </div>
          </div>
        </div>

        {/* Center 3D Perspective Stage */}
        <div className="my-6 flex flex-col items-center">
          <div
            className="w-full max-w-[430px] relative"
            style={{ perspective: '1200px' }}
          >
            <div
              className="relative transition-transform duration-300 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              }}
            >
              {/* Back Depth Glow Plate */}
              <div
                className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-[#2563EB]/30 via-[#0EA5A4]/20 to-transparent blur-xl opacity-80"
                style={{ transform: 'translateZ(-30px)' }}
              />

              {/* Main 3D Glass Card */}
              <div
                className="relative rounded-3xl bg-gradient-to-br from-slate-800/90 via-slate-900/90 to-slate-950/95 border border-white/15 p-5 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-float"
                style={{ transform: 'translateZ(20px)', transformStyle: 'preserve-3d' }}
              >
                {/* Top Card Header */}
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center shadow-sm">
                      <Brain className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">HealthPilot Telemetry</p>
                      <p className="text-[10px] text-slate-400">Real-time Biometric Index</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 text-[10px] font-semibold text-blue-300 flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    Synced
                  </span>
                </div>

                {/* 3D Raised Vital Tiles */}
                <div className="grid grid-cols-3 gap-2.5" style={{ transform: 'translateZ(18px)' }}>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-slate-400 font-medium">Heart Rate</span>
                      <Heart className="w-3 h-3 text-rose-400" />
                    </div>
                    <p className="font-heading text-base font-extrabold text-white">72 <span className="text-[10px] font-normal text-slate-400">bpm</span></p>
                    <p className="text-[9px] text-[#4ADE80] font-semibold mt-0.5">● Resting Normal</p>
                  </div>

                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-slate-400 font-medium">BP</span>
                      <Activity className="w-3 h-3 text-[#0EA5A4]" />
                    </div>
                    <p className="font-heading text-base font-extrabold text-white">118/76</p>
                    <p className="text-[9px] text-[#2DD4BF] font-semibold mt-0.5">● Optimal</p>
                  </div>

                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-slate-400 font-medium">Wellness</span>
                      <ShieldCheck className="w-3 h-3 text-blue-400" />
                    </div>
                    <p className="font-heading text-base font-extrabold text-white">94<span className="text-[10px] font-normal text-slate-400">/100</span></p>
                    <p className="text-[9px] text-blue-300 font-semibold mt-0.5">● +4% this mo</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Headline & Feature Pills */}
        <div className="space-y-4">
          <div>
            <h2 className="font-heading text-3xl xl:text-4xl font-bold leading-tight mb-2.5">
              Your Health,{' '}
              <span className="bg-gradient-to-r from-blue-400 to-teal-300 bg-clip-text text-transparent">
                Understood. Organized.
              </span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed max-w-md">
              Bring lab reports, prescriptions, and vitals together into one unified personal health workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              'AI-powered report analysis',
              'Track your health journey',
              'Personalized insights',
            ].map((f) => (
              <span
                key={f}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs text-slate-200 font-medium"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#0EA5A4]" />
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
