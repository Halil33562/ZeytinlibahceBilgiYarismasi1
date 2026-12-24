import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ShieldCheck } from 'lucide-react';
import { CSHARP_PATCHES, CSharpPatchItem } from '../data/csharpPatches';

export const PatchExportView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | CSharpPatchItem['category']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const visiblePatches = useMemo(() => {
    if (selectedCategory === 'all') return CSHARP_PATCHES;
    return CSHARP_PATCHES.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const handleCopy = async (patch: CSharpPatchItem) => {
    try {
      await navigator.clipboard.writeText(patch.code);
      setCopiedId(patch.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === patch.id ? null : curr));
      }, 2000);
    } catch {
      // fallback ignored
    }
  };

  const handleDownload = (patch: CSharpPatchItem) => {
    const crlfCode = patch.code.replace(/\r?\n/g, '\r\n');
    const blob = new Blob([crlfCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = patch.downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDownloadedId(patch.id);
    setTimeout(() => {
      setDownloadedId((curr) => (curr === patch.id ? null : curr));
    }, 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Istemci.csproj · MainWindow.xaml · TemaVeAyarServisi.cs · YarismaMotoruServisi.cs
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Projenize Birebir Uyumlu Hazır C# ve XAML Güncellemeleri
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            GitHub güvenlik kuralları gereği dışarıdan şifresiz doğrudan <span className="font-mono">git push</span>{' '}
            yapılamaz; ancak reponuzdaki gerçek dosyalara birebir uyumlu tüm güncel kodlar aşağıda hazırdır.
            İndirip proje klasörünüze bırakmanız yeterlidir.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0">
          {(
            [
              ['all', `Tümü (${CSHARP_PATCHES.length})`],
              ['Logo & Üst Bar', 'Logo & Üst Bar'],
              ['100 Kullanıcı Performans', '100 Kullanıcı'],
              ['GitHub Push', 'Push'],
            ] as ['all' | CSharpPatchItem['category'], string][]
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSelectedCategory(val)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === val
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Quick 3-step Apply Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">Uygulama Sırası (2 Dakika)</p>
          <p>
            1) <strong>Logo Stüdyosu</strong> sekmesinden <span className="font-mono">okul_logosu_seffaf.png</span>{' '}
            dosyasını indirip proje içindeki <span className="font-mono">Istemci\Varliklar\okul_logosu.png</span>{' '}
            üzerine kaydedin. 2) Aşağıdaki <span className="font-mono">Istemci.csproj</span> ve{' '}
            <span className="font-mono">MainWindow.xaml</span> dosyalarını indirip değiştirin. 3) En alttaki{' '}
            <span className="font-mono">dotnet build</span> + <span className="font-mono">git push</span> komutunu
            VS Code terminalinde çalıştırın.
          </p>
        </div>
      </div>

      {/* Patch Cards */}
      <div className="space-y-6">
        {visiblePatches.map((patch) => {
          const isCopied = copiedId === patch.id;
          const isDownloaded = downloadedId === patch.id;
          return (
            <section
              key={patch.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#1E3A8A]">{patch.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700">{patch.filePath}</span>
                    <span aria-hidden="true">·</span>
                    <span>{patch.modeLabel}</span>
                  </div>
                  <h2 className="mt-1 text-base font-bold text-slate-900">{patch.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-600">{patch.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(patch)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {isCopied ? 'Kopyalandı' : 'Kopyala'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(patch)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#172D6B] whitespace-nowrap cursor-pointer"
                  >
                    {isDownloaded ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    {isDownloaded ? 'İndirildi' : `${patch.downloadName} İndir`}
                  </button>
                </div>
              </div>

              <div className="bg-[#0F172A] p-5 overflow-x-auto">
                <pre className="font-mono text-xs leading-relaxed text-slate-100">
                  <code>{patch.code}</code>
                </pre>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
