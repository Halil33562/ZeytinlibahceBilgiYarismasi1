import { useEffect, useRef, useState } from 'react';
import { Activity, Download, FileCode2, Image as ImageIcon, TerminalSquare } from 'lucide-react';
import { LogoStudioView } from './components/LogoStudioView';
import { PatchExportView } from './components/PatchExportView';
import { ProjectSummaryView } from './components/ProjectSummaryView';
import { StressAnalysisView } from './components/StressAnalysisView';
import { DEFAULT_LOGO_CONFIG, LogoStudioConfig } from './utils/logoProcessor';

type ActiveSection = 'logo-studio' | 'stress-analysis' | 'project-summary' | 'patch-export';

const LOGO_STORAGE_KEY = 'zmtal_logo_studio_config_v1';

const NAV_ITEMS: { id: ActiveSection; index: string; label: string; icon: typeof ImageIcon }[] = [
  { id: 'logo-studio', index: '01.', label: 'Logo ve Başlık Stüdyosu', icon: ImageIcon },
  { id: 'stress-analysis', index: '02.', label: '100 Kullanıcı Stres Analizi', icon: Activity },
  { id: 'project-summary', index: '03.', label: 'Proje Özeti ve Plan', icon: FileCode2 },
  { id: 'patch-export', index: '04.', label: 'Hazır C# & XAML Kodları', icon: TerminalSquare },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('logo-studio');
  const [logoConfig, setLogoConfig] = useState<LogoStudioConfig>(() => {
    try {
      const saved = localStorage.getItem(LOGO_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_LOGO_CONFIG, ...(JSON.parse(saved) as Partial<LogoStudioConfig>) };
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_LOGO_CONFIG;
  });

  const exportTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, JSON.stringify(logoConfig));
    } catch {
      // ignore storage quota
    }
  }, [logoConfig]);

  const currentBreadcrumb =
    activeSection === 'logo-studio'
      ? 'Logo ve Başlık Stüdyosu'
      : activeSection === 'stress-analysis'
        ? '100 Kullanıcı Stres Analizi'
        : activeSection === 'project-summary'
          ? 'Proje Özeti ve Plan'
          : 'Hazır C# & XAML Kodları';

  const handlePrimaryExportClick = () => {
    if (activeSection !== 'logo-studio') {
      setActiveSection('logo-studio');
      setTimeout(() => {
        exportTriggerRef.current?.();
      }, 120);
      return;
    }
    exportTriggerRef.current?.();
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b border-slate-200">
            <span className="block text-sm font-extrabold tracking-tight text-slate-900">
              Zeytinlibahçe Ticaret MTAL
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">
              Bilgi Yarışması Analiz &amp; Görsel
            </span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto" aria-label="Ana menü">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>
                    {item.index} {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-slate-200 p-5 text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700">Taranan Repo</p>
          <p className="font-mono text-[11px] truncate">Halil33562/ZeytinlibahceBilgiYarismasi1</p>
          <p className="text-[11px]">Port 5088 · SignalR · SQLite WAL</p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-6 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
              ZeytinlibahceBilgiYarismasi1
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate text-slate-600">{currentBreadcrumb}</span>
          </div>

          <button
            type="button"
            onClick={handlePrimaryExportClick}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#172D6B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Şeffaf Başlık PNG İndir
          </button>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-8">
          {activeSection === 'logo-studio' && (
            <LogoStudioView
              config={logoConfig}
              onChange={setLogoConfig}
              onReset={() => setLogoConfig(DEFAULT_LOGO_CONFIG)}
              onRegisterExport={(fn) => {
                exportTriggerRef.current = fn;
              }}
            />
          )}

          {activeSection === 'stress-analysis' && <StressAnalysisView />}

          {activeSection === 'project-summary' && <ProjectSummaryView />}

          {activeSection === 'patch-export' && <PatchExportView />}
        </main>
      </div>
    </div>
  );
}
