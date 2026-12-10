import { useState } from 'react';
import {
  Activity, Menu, X, LogOut, Sparkles, ChevronDown, FolderOpen, FileText,
  PanelLeftClose, PanelLeftOpen, MessageSquare,
} from 'lucide-react';
import { navItems, type PageKey } from '@/config/navigation';
import { useRouter } from '@/context/RouterContext';
import { useApp } from '@/context/AppContext';
import { NavIcon } from '@/components/NavIcon';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/context/LanguageContext';
import { LANGUAGES, type TranslationKey } from '@/i18n/translations';

interface SidebarProps {
  onNavigate?: () => void;
  onGoHome?: () => void;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const NAV_GROUPS: { title: string; keys: PageKey[] }[] = [
  { title: 'Overview', keys: ['dashboard', 'copilot', 'insights'] },
  { title: 'Reports & Records', keys: ['reports', 'report-analysis', 'report-comparison', 'records', 'abha'] },
  { title: 'Care & Tracking', keys: ['timeline', 'medications', 'reminders', 'goals'] },
  { title: 'Account', keys: ['profile', 'settings', 'privacy'] },
];

export function Sidebar({ onNavigate, onGoHome, onClose, collapsed = false, onToggleCollapse }: SidebarProps) {
  const { page, navigate } = useRouter();
  const { state, dispatch, isDemo } = useApp();
  const { uiLang, setUiLang, T } = useLanguage();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const currentLang = LANGUAGES.find((l) => l.code === uiLang) ?? LANGUAGES[0];

  const getNavLabel = (item: (typeof navItems)[number]) => {
    const map: Record<string, TranslationKey> = {
      dashboard: 'nav.dashboard',
      copilot: 'nav.copilot',
      profile: 'nav.profile',
      records: 'nav.records',
      abha: 'nav.abha',
      reports: 'nav.reports',
      'report-analysis': 'nav.reportAnalysis',
      'report-comparison': 'nav.reportComparison',
      timeline: 'nav.timeline',
      medications: 'nav.medications',
      reminders: 'nav.reminders',
      goals: 'nav.goals',
      insights: 'nav.insights',
      settings: 'nav.settings',
      privacy: 'nav.privacy',
    };
    return map[item.key] ? T(map[item.key]) : item.label;
  };

  const handleNav = (key: PageKey) => {
    navigate(key);
    onNavigate?.();
  };

  const handleLogout = () => {
    onClose?.();
    dispatch({ type: 'LOGOUT' });
    onGoHome?.();
    try {
      localStorage.removeItem('healthpilot_last_user_id');
    } catch {
      // ignore
    }
    if (supabase) {
      supabase.auth.signOut().catch((err) => {
        console.warn('[Sidebar] SignOut background:', err);
      });
    }
  };

  return (
    <aside
      className={`flex flex-col h-full bg-white border-r border-slate-200/80 flex-shrink-0 transition-all duration-200 select-none ${
        collapsed ? 'w-[76px]' : 'w-full sm:w-[264px]'
      }`}
    >
      {/* Brand Header */}
      <div className={`flex items-center border-b border-slate-100 h-16 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <button
          onClick={onGoHome}
          className={`flex items-center gap-2.5 text-left rounded-xl p-1 hover:bg-slate-50 transition-colors cursor-pointer group ${
            collapsed ? 'justify-center' : 'flex-1 min-w-0'
          }`}
          title="HealthPilot AI — Go to Homepage"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center text-white shadow-sm shadow-blue-600/20 group-hover:scale-105 transition-transform flex-shrink-0">
            <Activity className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-[#0F172A] text-[15px] tracking-tight truncate">
                  HealthPilot
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] font-medium truncate">Personal Health Copilot</p>
            </div>
          )}
        </button>

        {onToggleCollapse && !collapsed && (
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer flex-shrink-0"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className="p-2 -mr-1 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
            title="Close menu"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {onToggleCollapse && collapsed && (
        <div className="px-2 pt-2.5 flex justify-center">
          <button
            onClick={onToggleCollapse}
            className="w-full py-2 rounded-xl text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors flex items-center justify-center cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Demo badge & Language Switcher (expanded) */}
      {!collapsed && (
        <div className="px-3 pt-3 flex items-center gap-2">
          {isDemo && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                Demo
              </span>
              {onGoHome && (
                <button
                  onClick={onGoHome}
                  className="text-[11px] text-[#2563EB] hover:text-[#1D4ED8] font-semibold bg-[#EFF6FF] hover:bg-blue-100 px-2 py-0.5 rounded-full transition-colors whitespace-nowrap cursor-pointer"
                  title="Return to Homepage"
                >
                  Home
                </button>
              )}
            </div>
          )}

          <div className="relative flex-1 min-w-0">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200/90 text-xs text-[#0F172A] hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer"
              title={T('common.language')}
            >
              <span className="flex items-center gap-1.5 truncate">
                <span>{currentLang.flag}</span>
                <span className="font-medium truncate">{currentLang.nativeName}</span>
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-[#64748B] transition-transform flex-shrink-0 ${langMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {langMenuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setLangMenuOpen(false)} />
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-card-lg z-30 py-1 overflow-hidden animate-fade-in">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setUiLang(l.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                        uiLang === l.code
                          ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                          : 'text-[#0F172A] hover:bg-slate-50'
                      }`}
                    >
                      <span>{l.flag}</span>
                      <span className="flex-1 truncate">{l.nativeName}</span>
                      <span className="text-[10px] text-[#64748B]">{l.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className={`flex-1 overflow-y-auto overflow-x-hidden py-3 ${collapsed ? 'px-2 space-y-1.5' : 'px-3 space-y-4'}`}>
        {NAV_GROUPS.map((group) => {
          const groupItems = group.keys
            .map((k) => navItems.find((i) => i.key === k))
            .filter((i): i is (typeof navItems)[number] => Boolean(i));

          return (
            <div key={group.title} className="space-y-0.5">
              {!collapsed && (
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]/80">
                  {group.title}
                </p>
              )}
              {groupItems.map((item) => {
                const isActive = page === item.key;
                const label = getNavLabel(item);
                return (
                  <button
                    key={item.key}
                    onClick={() => handleNav(item.key)}
                    title={collapsed ? label : undefined}
                    aria-label={label}
                    className={`w-full flex items-center rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer ${
                      collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold shadow-2xs border border-[#DBEAFE]'
                        : 'text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A] border border-transparent'
                    }`}
                  >
                    <NavIcon
                      name={item.icon}
                      className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${
                        isActive ? 'text-[#2563EB]' : 'text-[#64748B]'
                      }`}
                    />
                    {!collapsed && (
                      <>
                        <span className="truncate flex-1 text-left">{label}</span>
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User Profile & Sign Out */}
      <div className={`border-t border-slate-100 bg-slate-50/60 ${collapsed ? 'p-2 space-y-1.5' : 'p-3 space-y-2'}`}>
        <button
          onClick={() => handleNav('profile')}
          className={`w-full flex items-center rounded-xl bg-white border border-slate-200/80 shadow-2xs hover:border-[#2563EB]/40 hover:shadow-sm transition-all text-left group cursor-pointer ${
            collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2.5 py-2'
          }`}
          title={state.profile?.fullName ?? 'View & Edit Profile'}
        >
          <UserAvatar
            name={state.profile?.fullName ?? 'User'}
            avatarUrl={state.profile?.avatarUrl}
            size="sm"
            showStatus={true}
          />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors truncate">
                {state.profile?.fullName ?? 'User'}
              </p>
              <p className="text-[10px] text-[#64748B] truncate">{state.profile?.email ?? 'health@user.com'}</p>
            </div>
          )}
        </button>

        <button
          onClick={handleLogout}
          title={T('nav.signOut')}
          className={`w-full flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-[#64748B] hover:bg-red-50 hover:text-[#EF4444] transition-all duration-150 cursor-pointer ${
            collapsed ? 'p-2' : 'px-3 py-2'
          }`}
        >
          <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
          {!collapsed && <span>{T('nav.signOut')}</span>}
        </button>
      </div>
    </aside>
  );
}

export function MobileSidebar({ open, onClose, onGoHome }: { open: boolean; onClose: () => void; onGoHome?: () => void }) {
  if (!open) return null;
  return (
    <div className="lg:hidden fixed inset-0 z-50">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity" onClick={onClose} />
      <div className="fixed left-0 top-0 bottom-0 w-72 max-w-[85vw] h-full h-[100dvh] bg-white shadow-2xl z-10 animate-slide-in-right">
        <Sidebar onNavigate={onClose} onGoHome={() => { onClose(); onGoHome?.(); }} onClose={onClose} />
      </div>
    </div>
  );
}

export function MobileTopBar({ onMenuClick, onGoHome }: { onMenuClick: () => void; onGoHome?: () => void }) {
  const { uiLang, setUiLang } = useLanguage();
  const currentLang = LANGUAGES.find((l) => l.code === uiLang) ?? LANGUAGES[0];
  const [langOpen, setLangOpen] = useState(false);

  return (
    <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
      <button onClick={onGoHome} className="flex items-center gap-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#2563EB] to-[#0EA5A4] flex items-center justify-center shadow-xs">
          <Activity className="w-4 h-4 text-white stroke-[2.5]" />
        </div>
        <div className="flex items-center gap-1">
          <span className="font-heading font-extrabold text-[#0F172A] text-[15px]">HealthPilot</span>
          <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB]">AI</span>
        </div>
      </button>
      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setLangOpen(!langOpen)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs text-[#0F172A] bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span>{currentLang.flag}</span>
            <span className="text-[11px] font-semibold">{currentLang.name.substring(0, 3)}</span>
          </button>
          {langOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setLangOpen(false)} />
              <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-card-lg z-40 py-1 min-w-[148px] animate-fade-in">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setUiLang(l.code);
                      setLangOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left cursor-pointer ${
                      uiLang === l.code ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold' : 'text-[#0F172A] hover:bg-slate-50'
                    }`}
                  >
                    <span>{l.flag}</span>
                    <span>{l.nativeName}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <button onClick={onMenuClick} className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer" aria-label="Open navigation menu">
          <Menu className="w-5 h-5 text-[#0F172A]" />
        </button>
      </div>
    </div>
  );
}

export function MobileBottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { page, navigate } = useRouter();

  const tabs: { key: PageKey; label: string; icon: typeof Activity; isAi?: boolean }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: Activity },
    { key: 'reports', label: 'Reports', icon: FileText },
    { key: 'copilot', label: 'Assistant', icon: MessageSquare, isAi: true },
    { key: 'records', label: 'Records', icon: FolderOpen },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 py-1 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[max(0.35rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = page === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => navigate(tab.key)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer min-w-[56px] relative ${
                isActive ? 'text-[#2563EB] font-semibold' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <div className={`relative p-1.5 rounded-xl transition-colors ${isActive ? 'bg-[#EFF6FF]' : ''}`}>
                <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-[#2563EB] stroke-[2.25]' : 'text-[#64748B]'}`} />
                {tab.isAi && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#0EA5A4] ring-2 ring-white" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 leading-tight">{tab.label}</span>
            </button>
          );
        })}
        <button
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[#64748B] hover:text-[#0F172A] transition-all cursor-pointer min-w-[56px]"
          title="More options"
          aria-label="More navigation options"
        >
          <div className="p-1.5 rounded-xl">
            <Menu className="w-[18px] h-[18px] text-[#64748B]" />
          </div>
          <span className="text-[10px] mt-0.5 leading-tight">More</span>
        </button>
      </div>
    </nav>
  );
}
