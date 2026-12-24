import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  PROJECT_LAYERS,
  RACE_DAY_CHECKLIST,
  REPO_META,
} from '../data/projectAudit';

const CHECKLIST_STORAGE_KEY = 'zmtal_raceday_checklist_v1';

export const ProjectSummaryView: React.FC = () => {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completedCount = checkedIds.length;
  const totalCount = RACE_DAY_CHECKLIST.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {REPO_META.owner}/{REPO_META.repo} · {REPO_META.totalSourceFiles} Kaynak Dosyası Tarandı
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Proje Özeti ve 100 Kişilik Yarışma Günü Planı
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            <span className="font-mono text-slate-800">{REPO_META.solutionFile}</span> çözümünün katmanlı
            özeti, ağ portları ve 100 öğrenciyle sorunsuz kullanım için sahada uygulanacak hazırlık adımları.
          </p>
        </div>

        <a
          href={`${REPO_META.url}/settings`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          Repo Ayarları (Private Yap)
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm text-amber-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">
            İnceleme tamamlandı — reponuzu tekrar Private (Gizli) yapmayı unutmayın
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
            Proje kodları ve logolar başarıyla tarandı. <span className="font-mono">Ortak/Sabitler.cs</span>{' '}
            dosyasında varsayılan yönetici şifresi ve süper admin kodu bulunduğu için görselleri indirdikten
            sonra GitHub Settings → Danger Zone → Make private adımıyla repoyu gizliye alabilirsiniz.
          </p>
        </div>
      </div>

      {/* Architecture Layers Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">Taranan 3 Katmanlı Proje Yapısı</h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            TCP {REPO_META.serverPort} · UDP {REPO_META.udpPort} · {REPO_META.hubPath}
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {PROJECT_LAYERS.map((layer) => (
            <div key={layer.name} className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h3 className="text-sm font-bold text-slate-900">{layer.name}</h3>
                <p className="mt-1 text-xs text-slate-500 font-mono">
                  {layer.tech} · {layer.fileCount} dosya
                </p>
              </div>
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold text-slate-500 mb-1">Görev</p>
                <p className="text-sm text-slate-700 leading-relaxed">{layer.role}</p>
              </div>
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold text-slate-500 mb-1">Temel Modüller</p>
                <ul className="space-y-1 text-xs text-slate-700">
                  {layer.keyModules.map((mod) => (
                    <li key={mod} className="font-mono text-[11px] leading-snug text-slate-700">
                      • {mod}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 100-User Race-Day Operational Checklist */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              100 Kullanıcıyla Yarışma Günü Hazırlık Kontrol Listesi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Tamamlanan: {completedCount} / {totalCount} adım
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCheckedIds([])}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Listeyi Sıfırla
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          {RACE_DAY_CHECKLIST.map((item) => {
            const isDone = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    isDone
                      ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                      : 'border-slate-300 bg-white text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span>{item.phase}</span>
                    {isDone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">Tamamlandı</span>
                      </>
                    )}
                  </div>
                  <p
                    className={`text-sm font-semibold ${
                      isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
