import { useState, type ReactNode } from 'react';
import { Upload, Sparkles, ChevronRight } from 'lucide-react';
import { Sidebar, MobileSidebar, MobileTopBar, MobileBottomNav } from '@/components/layout/Sidebar';
import { useRouter } from '@/context/RouterContext';
import { useApp } from '@/context/AppContext';
import { navItems } from '@/config/navigation';
import { UserAvatar } from '@/components/ui/UserAvatar';

interface AppLayoutProps {
  children: ReactNode;
  onGoHome?: () => void;
}

const SIDEBAR_COLLAPSED_KEY = 'hp-sidebar-collapsed';

export function AppLayout({ children, onGoHome }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const { page, navigate } = useRouter();
  const { state, isDemo } = useApp();

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const currentNav = navItems.find((item) => item.key === page);

  return (
    <div className="flex w-full max-w-full h-screen h-[100dvh] overflow-hidden bg-[#F8FAFC]">
      {/* Collapsible Desktop Sidebar */}
      <div className="hidden lg:block flex-shrink-0">
        <Sidebar
          onGoHome={onGoHome}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />
      </div>

      {/* Mobile Drawer */}
      <MobileSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onGoHome={onGoHome} />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
        <MobileTopBar onMenuClick={() => setSidebarOpen(true)} onGoHome={onGoHome} />

        {/* Desktop SaaS Top Header Bar */}
        <header className="hidden lg:flex items-center justify-between h-16 px-6 lg:px-8 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex-shrink-0 z-20">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] min-w-0">
            <button
              onClick={() => navigate('dashboard')}
              className="hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              HealthPilot AI
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
            <span className="font-semibold text-[#0F172A] truncate">
              {currentNav?.label ?? 'Dashboard'}
            </span>
            {isDemo && (
              <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                Demo Workspace
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            {page !== 'reports' && (
              <button
                onClick={() => navigate('reports')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:bg-[#EFF6FF]/50 transition-all cursor-pointer active:scale-[0.985]"
              >
                <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                Upload Report
              </button>
            )}
            {page !== 'copilot' && (
              <button
                onClick={() => navigate('copilot')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-all shadow-xs shadow-blue-600/20 cursor-pointer active:scale-[0.985]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ask AI Assistant
              </button>
            )}
            <button
              onClick={() => navigate('profile')}
              className="ml-1 flex items-center gap-2 p-1 pr-2.5 rounded-full border border-slate-200/80 bg-white hover:border-[#2563EB]/40 transition-all cursor-pointer"
              title="Open Health Profile"
            >
              <UserAvatar
                name={state.profile?.fullName ?? 'User'}
                avatarUrl={state.profile?.avatarUrl}
                size="sm"
                showStatus={true}
              />
              <span className="text-xs font-semibold text-[#0F172A] max-w-[110px] truncate">
                {state.profile?.fullName?.split(' ')[0] ?? 'Profile'}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-24 lg:pb-6">
          <div key={page} className="w-full min-w-0 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 animate-fade-in">
            {children}
          </div>
        </main>

        <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />
      </div>
    </div>
  );
}
