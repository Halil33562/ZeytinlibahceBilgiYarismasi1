import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import {
  AUDIT_FINDINGS,
  FindingSeverity,
  calculateLoadSimulation,
} from '../data/projectAudit';

export const StressAnalysisView: React.FC = () => {
  const [users, setUsers] = useState(100);
  const [burstSeconds, setBurstSeconds] = useState(2);
  const [questions, setQuestions] = useState(15);
  const [severityFilter, setSeverityFilter] = useState<'all' | FindingSeverity>('all');

  const sim = useMemo(
    () => calculateLoadSimulation(users, burstSeconds, questions),
    [users, burstSeconds, questions]
  );

  const filteredFindings = useMemo(() => {
    if (severityFilter === 'all') return AUDIT_FINDINGS;
    return AUDIT_FINDINGS.filter((f) => f.severity === severityFilter);
  }, [severityFilter]);

  const maxMsgs = Math.max(sim.currentMsgsPerQuestion, 1);
  const optimizedBarPct = Math.max(
    4,
    Math.round((sim.optimizedMsgsPerQuestion / maxMsgs) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-slate-500">
          YarismaMotoruServisi.cs · SunucuBaslatici.cs · YarismaHub.cs Gerçek Kod Analizi
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          100 Kullanıcı Stres Analizi ve Darboğaz Simülatörü
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Repodaki gerçek <span className="font-mono text-slate-800">CevapGonderAsync</span> ve{' '}
          <span className="font-mono text-slate-800">TakimKatilAsync</span> akışlarına göre 100 eşzamanlı
          öğrenci cihazında oluşacak SignalR mesaj fırtınasını, SQLite yazma risklerini ve okul ağı davranışını
          inceleyin.
        </p>
      </div>

      {/* Interactive Simulator Controls + 4-Column Metric Strip */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 gap-6 border-b border-slate-200 bg-slate-50 p-6 md:grid-cols-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700">Eşzamanlı Yarışmacı Sayısı</span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#1E3A8A]">
                {users} cihaz
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={200}
              step={5}
              value={users}
              onChange={(e) => setUsers(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500">
              <span>10</span>
              <span>100 (Hedef)</span>
              <span>200</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700">Aynı Anda Cevaplama Süresi</span>
              <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                {burstSeconds} sn
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={burstSeconds}
              onChange={(e) => setBurstSeconds(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500">
              <span>1 sn (Yoğun)</span>
              <span>5 sn</span>
              <span>10 sn</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700">Yarışmadaki Soru Sayısı</span>
              <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                {questions} soru
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={40}
              step={5}
              value={questions}
              onChange={(e) => setQuestions(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500">
              <span>5 soru</span>
              <span>20 soru</span>
              <span>40 soru</span>
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Mevcut Kod · Soru Başı Mesaj</p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
              {sim.currentMsgsPerQuestion.toLocaleString('tr-TR')}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {sim.currentMsgsPerSec.toLocaleString('tr-TR')} mesaj/sn · {sim.currentPayloadMbPerQuestion} MB/soru
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Optimize Edilirse · Soru Başı</p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
              {sim.optimizedMsgsPerQuestion.toLocaleString('tr-TR')}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {sim.optimizedMsgsPerSec.toLocaleString('tr-TR')} mesaj/sn · {sim.optimizedPayloadMbPerQuestion} MB/soru
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Ağ Trafiği Tasarrufu</p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1E3A8A]">
              %{sim.trafficReductionPct}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              SignalR Grup + 250 ms birleştirme
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Mevcut Kodla Yarışma Riski</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                sim.riskLevel === 'Yuksek'
                  ? 'text-red-700'
                  : sim.riskLevel === 'Orta'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
              }`}
            >
              {sim.riskLevel === 'Yuksek'
                ? 'Yüksek Risk'
                : sim.riskLevel === 'Orta'
                  ? 'Orta Risk'
                  : 'Düşük Risk'}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              Toplam {(sim.currentMsgsPerQuestion * questions).toLocaleString('tr-TR')} mesaj / yarışma
            </p>
          </div>
        </div>

        {/* Visual Bar Comparison */}
        <div className="border-t border-slate-200 p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Mevcut Mimari (Clients.All × 3 Yayın / Her Cevap)
              </span>
              <span className="font-mono tabular-nums font-semibold text-red-700">
                {sim.currentMsgsPerQuestion.toLocaleString('tr-TR')} mesaj / soru
              </span>
            </div>
            <div className="h-3 w-full rounded bg-slate-100 overflow-hidden">
              <div className="h-full w-full bg-red-600 transition-all duration-200" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Önerilen Mimari (Yönetici/Projeksiyon Grubu + 250 ms Debounce)
              </span>
              <span className="font-mono tabular-nums font-semibold text-emerald-700">
                {sim.optimizedMsgsPerQuestion.toLocaleString('tr-TR')} mesaj / soru
              </span>
            </div>
            <div className="h-3 w-full rounded bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-200"
                style={{ width: `${optimizedBarPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Findings List with Filter */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Koddan Tespit Edilen Bulgular ve 100 Kullanıcı Önerileri
          </h2>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['all', `Tümü (${AUDIT_FINDINGS.length})`],
                ['kritik', 'Kritik (2)'],
                ['orta', 'Orta (3)'],
                ['guclu', 'Güçlü Yanlar (1)'],
              ] as ['all' | FindingSeverity, string][]
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSeverityFilter(val)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredFindings.map((item) => {
            const Icon =
              item.severity === 'kritik'
                ? AlertTriangle
                : item.severity === 'orta'
                  ? Info
                  : CheckCircle2;

            const severityColor =
              item.severity === 'kritik'
                ? 'text-red-700'
                : item.severity === 'orta'
                  ? 'text-amber-700'
                  : 'text-emerald-700';

            const severityLabel =
              item.severity === 'kritik'
                ? 'Kritik Darboğaz'
                : item.severity === 'orta'
                  ? 'Önemli İyileştirme'
                  : 'Sağlam Mimari';

            return (
              <div key={item.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${severityColor}`}>
                      <Icon className="h-4 w-4 shrink-0" />
                      {severityLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-600 font-medium">{item.category}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">{item.sourceRef}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {item.metricBadge}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>

                <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      100 Kullanıcıda Ne Olur?
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">{item.impactAt100}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      Ne Yapılmalı?
                    </p>
                    <p className="text-sm leading-relaxed text-slate-900">{item.recommendation}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
