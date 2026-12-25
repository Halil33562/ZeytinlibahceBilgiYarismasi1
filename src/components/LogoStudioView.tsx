import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, RotateCcw, SlidersHorizontal, Upload, Zap } from 'lucide-react';
import {
  BannerLayout,
  BannerTheme,
  BgRemoveMode,
  LogoStudioConfig,
  MebStyle,
  PreviewBackdrop,
  downloadCanvasAsPng,
  loadImage,
  processMebLogoCanvas,
  processSchoolLogoCanvas,
  renderInstitutionalBannerCanvas,
  renderWideBannerCanvas,
} from '../utils/logoProcessor';
import { downloadAutoUpdatePs1 } from '../utils/installerScript';

interface LogoStudioViewProps {
  config: LogoStudioConfig;
  onChange: (next: LogoStudioConfig) => void;
  onReset: () => void;
  onRegisterExport: (fn: () => void) => void;
}

export const LogoStudioView: React.FC<LogoStudioViewProps> = ({
  config,
  onChange,
  onReset,
  onRegisterExport,
}) => {
  const [schoolImg, setSchoolImg] = useState<HTMLImageElement | null>(null);
  const [mebImg, setMebImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);
  const [customSchoolSrc, setCustomSchoolSrc] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cleanLogoPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const wideBannerPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    const schoolPath = customSchoolSrc || '/assets/varliklar/okul_logosu.png';
    Promise.all([
      loadImage(schoolPath),
      loadImage('/assets/varliklar/meb_logosu.png'),
    ])
      .then(([sImg, mImg]) => {
        if (!active) return;
        setSchoolImg(sImg);
        setMebImg(mImg);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Okul veya MEB logosu yüklenemedi. Aşağıdan kendi logonuzu yükleyebilirsiniz.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [customSchoolSrc]);

  const cleanedSchoolCanvas = useMemo(() => {
    if (!schoolImg) return null;
    return processSchoolLogoCanvas(schoolImg, {
      mode: config.bgRemoveMode,
      threshold: config.threshold,
      feather: config.feather,
      autoCrop: config.autoCrop,
    });
  }, [schoolImg, config.bgRemoveMode, config.threshold, config.feather, config.autoCrop]);

  const renderedBannerCanvas = useMemo(() => {
    if (!cleanedSchoolCanvas) return null;
    const fill =
      config.backdrop === 'navy'
        ? '#0F172A'
        : config.backdrop === 'light'
          ? '#FFFFFF'
          : 'transparent';
    return renderInstitutionalBannerCanvas(cleanedSchoolCanvas, mebImg, config, fill);
  }, [cleanedSchoolCanvas, mebImg, config]);

  // Draw live institutional banner onto visible preview canvas
  useEffect(() => {
    const dest = previewCanvasRef.current;
    if (!dest || !renderedBannerCanvas) return;
    dest.width = renderedBannerCanvas.width;
    dest.height = renderedBannerCanvas.height;
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(renderedBannerCanvas, 0, 0);
  }, [renderedBannerCanvas]);

  const wideBannerCanvas = useMemo(() => {
    if (!cleanedSchoolCanvas) return null;
    return renderWideBannerCanvas(cleanedSchoolCanvas, mebImg, config);
  }, [cleanedSchoolCanvas, mebImg, config]);

  // Draw isolated cleaned school logo onto comparison preview canvas
  useEffect(() => {
    const dest = cleanLogoPreviewRef.current;
    if (!dest || !cleanedSchoolCanvas) return;
    dest.width = cleanedSchoolCanvas.width;
    dest.height = cleanedSchoolCanvas.height;
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(cleanedSchoolCanvas, 0, 0);
  }, [cleanedSchoolCanvas]);

  // Draw wide institutional banner preview
  useEffect(() => {
    const dest = wideBannerPreviewRef.current;
    if (!dest || !wideBannerCanvas) return;
    dest.width = wideBannerCanvas.width;
    dest.height = wideBannerCanvas.height;
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(wideBannerCanvas, 0, 0);
  }, [wideBannerCanvas]);

  const markDownloaded = (key: string) => {
    setDownloadedKey(key);
    setTimeout(() => {
      setDownloadedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const handleExportTransparentHeader = () => {
    if (!cleanedSchoolCanvas) return;
    const canvas = renderInstitutionalBannerCanvas(cleanedSchoolCanvas, mebImg, config, 'transparent');
    downloadCanvasAsPng(canvas, 'kurumsal_baslik_seffaf.png');
    markDownloaded('header-transparent');
  };

  const handleExportNavyHeader = () => {
    if (!cleanedSchoolCanvas) return;
    const canvas = renderInstitutionalBannerCanvas(cleanedSchoolCanvas, mebImg, config, '#0F172A');
    downloadCanvasAsPng(canvas, 'kurumsal_ust_bar_lacivert.png');
    markDownloaded('header-navy');
  };

  const handleExportCleanSchoolLogo = () => {
    if (!cleanedSchoolCanvas) return;
    const scale = config.exportScale;
    const targetH = 360 * (scale === 3 ? 1.5 : 1);
    const ratio = cleanedSchoolCanvas.width / Math.max(1, cleanedSchoolCanvas.height);
    const targetW = Math.round(targetH * ratio);
    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = Math.round(targetH);
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cleanedSchoolCanvas, 0, 0, targetW, Math.round(targetH));
    }
    downloadCanvasAsPng(out, 'okul_logosu_seffaf.png');
    markDownloaded('school-only');
  };

  const handleExportMebLogo = () => {
    if (!mebImg) return;
    const size = config.exportScale === 3 ? 960 : 640;
    const out = processMebLogoCanvas(mebImg, config.mebStyle, size);
    downloadCanvasAsPng(out, 'meb_logosu_net.png');
    markDownloaded('meb-only');
  };

  const handleExportWideBanner = () => {
    if (!wideBannerCanvas) return;
    downloadCanvasAsPng(wideBannerCanvas, 'kurumsal_banner.png');
    markDownloaded('wide-banner');
  };

  const handleDownloadAutoUpdater = () => {
    if (!cleanedSchoolCanvas) return;
    downloadAutoUpdatePs1({
      cleanedSchoolCanvas,
      wideBannerCanvas,
      includeBannerInExe: config.includeBannerInExe,
      bannerHeightPx: config.bannerHeightPx,
      schoolTitle: config.schoolTitle,
      topLabel: config.topLabel,
    });
    markDownloaded('auto-updater');
  };

  const handleCopyRunCmd = async () => {
    try {
      await navigator.clipboard.writeText('powershell -ExecutionPolicy Bypass -File .\\herseyi_guncelle.ps1');
      markDownloaded('run-cmd');
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    onRegisterExport(handleDownloadAutoUpdater);
  });

  const handleCustomLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomSchoolSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const update = <K extends keyof LogoStudioConfig>(key: K, value: LogoStudioConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const outputPixelDims = renderedBannerCanvas
    ? `${renderedBannerCanvas.width} × ${renderedBannerCanvas.height} px`
    : '—';

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Istemci/Varliklar · Gerçek okul_logosu.png ve meb_logosu.png
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Arka Plansız Büyük Logo ve Kurumsal Başlık Stüdyosu
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Repodaki okul armasının dışındaki beyaz arka planı silip büyüterek resmi MEB logosu ve tam kurum adıyla
            birleştirin. Çıktıları doğrudan yüksek çözünürlüklü şeffaf PNG olarak indirebilirsiniz.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleCustomLogoUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Farklı Logo Yükle
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomSchoolSrc(null);
              onReset();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sıfırla
          </button>
        </div>
      </div>

      {/* One-Click Auto-Updater Strip */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#1E3A8A]">
            Tek Dosya Otomatik Güncelleyici · Kodla Uğraşmadan TekExe Oluştur
          </p>
          <p className="text-sm font-bold text-slate-900">
            Şeffaf okul logosunu, MEB logosunu, tam okul adını ve yeni TekExe\Istemci.exe dosyasını tek seferde kur
          </p>
          <p className="text-xs text-slate-600">
            1) Sağdaki butonla <span className="font-mono font-semibold text-slate-800">herseyi_guncelle.ps1</span>{' '}
            dosyasını indirip <span className="font-mono">ZeytinlibahceBilgiYarismasi</span> klasörüne bırak. 2) VS
            Code terminalinde alttaki tek satırı çalıştır — yeni <span className="font-mono">Istemci.exe</span>{' '}
            otomatik derlenip açılır.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadAutoUpdater}
            disabled={!cleanedSchoolCanvas}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'auto-updater' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {downloadedKey === 'auto-updater'
              ? 'herseyi_guncelle.ps1 İndirildi'
              : 'herseyi_guncelle.ps1 İndir'}
          </button>

          <button
            type="button"
            onClick={handleCopyRunCmd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'run-cmd' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {downloadedKey === 'run-cmd' ? 'Komut Kopyalandı' : 'Çalıştırma Komutunu Kopyala'}
          </button>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Canlı Kurumsal Önizleme</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{outputPixelDims}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{config.exportScale}x Retina PNG</span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-1">
            {(
              [
                ['navy', 'Lacivert Üst Bar'],
                ['checkerboard', 'Şeffaf Dama'],
                ['light', 'Açık Zemin'],
              ] as [PreviewBackdrop, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => update('backdrop', value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.backdrop === value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`flex min-h-[210px] items-center justify-center p-6 sm:p-8 overflow-x-auto ${
            config.backdrop === 'navy'
              ? 'bg-[#0F172A]'
              : config.backdrop === 'checkerboard'
                ? 'checkerboard-surface'
                : 'bg-white'
          }`}
        >
          {loading ? (
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <ImageIcon className="h-5 w-5 animate-pulse" />
              <span>Repodaki okul ve MEB logoları işleniyor...</span>
            </div>
          ) : loadError ? (
            <p className="text-sm text-red-500">{loadError}</p>
          ) : (
            <canvas
              ref={previewCanvasRef}
              className="max-w-full h-auto"
              style={{
                maxHeight: config.layout === 'formal-header' ? '260px' : '150px',
              }}
            />
          )}
        </div>

        {/* Direct Download Action Strip */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={handleExportTransparentHeader}
            disabled={!cleanedSchoolCanvas}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#172D6B] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'header-transparent' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadedKey === 'header-transparent'
              ? 'İndirildi'
              : 'Şeffaf Tam Başlık PNG'}
          </button>

          <button
            type="button"
            onClick={handleExportNavyHeader}
            disabled={!cleanedSchoolCanvas}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'header-navy' ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadedKey === 'header-navy' ? 'İndirildi' : 'Lacivert Üst Bar PNG'}
          </button>

          <button
            type="button"
            onClick={handleExportCleanSchoolLogo}
            disabled={!cleanedSchoolCanvas}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'school-only' ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadedKey === 'school-only' ? 'İndirildi' : 'Sadece Şeffaf Okul Logosu'}
          </button>

          <button
            type="button"
            onClick={handleExportMebLogo}
            disabled={!mebImg}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {downloadedKey === 'meb-only' ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloadedKey === 'meb-only' ? 'İndirildi' : 'Net MEB Logosu PNG'}
          </button>
        </div>
      </div>

      {/* Extra Wide Institutional Banner Studio */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">Ekstra Geniş Kurumsal Banner</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {wideBannerCanvas ? `${wideBannerCanvas.width} × ${wideBannerCanvas.height} px` : '—'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Sol MEB · Orta Tam Okul Adı · Sağ Okul Arması</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer mr-2">
              <input
                type="checkbox"
                checked={config.includeBannerInExe}
                onChange={(e) => update('includeBannerInExe', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#16A34A]"
              />
              Uygulamaya (herseyi_guncelle.ps1) Dahil Et
            </label>

            <button
              type="button"
              onClick={handleExportWideBanner}
              disabled={!wideBannerCanvas}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#172D6B] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {downloadedKey === 'wide-banner' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloadedKey === 'wide-banner' ? 'Banner İndirildi' : 'Geniş Banner PNG İndir'}
            </button>
          </div>
        </div>

        <div className="bg-[#0B1324] p-4 sm:p-5 overflow-x-auto">
          <canvas
            ref={wideBannerPreviewRef}
            className="w-full h-auto rounded border border-slate-700/60"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banner Alt Etkinlik Yazısı
            </label>
            <input
              type="text"
              value={config.bannerEventText}
              onChange={(e) => update('bannerEventText', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banner Renk Teması
            </label>
            <div className="flex gap-1 rounded-lg bg-slate-200/80 p-1">
              {(
                [
                  ['navy-gold', 'Lacivert & Altın'],
                  ['olive-navy', 'Zeytin & Lacivert'],
                  ['meb-crimson', 'MEB Kırmızı'],
                ] as [BannerTheme, string][]
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => update('bannerTheme', val)}
                  className={`flex-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    config.bannerTheme === val
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700">Uygulama İçi Yükseklik</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {config.bannerHeightPx} px
              </span>
            </div>
            <input
              type="range"
              min={68}
              max={132}
              value={config.bannerHeightPx}
              onChange={(e) => update('bannerHeightPx', Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Controls + Before/After Comparison Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Fine-Tuning Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">
              Logo, MEB Mührü ve Başlık Ayarları
            </h2>
          </div>

          {/* Layout & MEB Style */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Görsel Düzeni
              </label>
              <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    ['horizontal-bar', 'Yatay Üst Bar'],
                    ['formal-header', 'Resmi Giriş'],
                    ['school-only', 'Sadece Arma'],
                  ] as [BannerLayout, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => update('layout', val)}
                    className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      config.layout === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                MEB Logosu Görünümü
              </label>
              <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    ['white-circle', 'Beyaz Mühür'],
                    ['transparent-red', 'Şeffaf Kırmızı'],
                    ['white-mono', 'Beyaz'],
                  ] as [MebStyle, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => update('mebStyle', val)}
                    className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      config.mebStyle === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Background Removal Mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Okul Logosu Arka Plan Silme Yöntemi
            </label>
            <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['flood-fill', 'Dış Beyazı Sil (Arma İçi Korunur)'],
                  ['global-white', 'Tüm Beyazları Sil'],
                  ['none', 'Orijinal (Dokunma)'],
                ] as [BgRemoveMode, string][]
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => update('bgRemoveMode', val)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    config.bgRemoveMode === val
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Okul Logosu Yüksekliği</span>
                <span className="font-mono tabular-nums text-slate-900 font-semibold">
                  {config.logoHeight} px
                </span>
              </div>
              <input
                type="range"
                min={52}
                max={124}
                value={config.logoHeight}
                onChange={(e) => update('logoHeight', Number(e.target.value))}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">MEB Logosu Boyutu</span>
                <span className="font-mono tabular-nums text-slate-900 font-semibold">
                  {config.mebSize} px
                </span>
              </div>
              <input
                type="range"
                min={48}
                max={116}
                value={config.mebSize}
                onChange={(e) => update('mebSize', Number(e.target.value))}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Beyaz Algılama Eşiği</span>
                <span className="font-mono tabular-nums text-slate-900 font-semibold">
                  {config.threshold}
                </span>
              </div>
              <input
                type="range"
                min={185}
                max={250}
                value={config.threshold}
                onChange={(e) => update('threshold', Number(e.target.value))}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Kenar Yumuşatma</span>
                <span className="font-mono tabular-nums text-slate-900 font-semibold">
                  {config.feather}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={28}
                value={config.feather}
                onChange={(e) => update('feather', Number(e.target.value))}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
            </div>
          </div>

          {/* Text Inputs */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Üst Resmi İbare
                </label>
                <input
                  type="text"
                  value={config.topLabel}
                  onChange={(e) => update('topLabel', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Dışa Aktarma Kalitesi
                </label>
                <div className="flex gap-1.5 rounded-lg bg-slate-100 p-1">
                  {([2, 3] as (2 | 3)[]).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => update('exportScale', scale)}
                      className={`flex-1 rounded-md py-1.5 text-xs font-mono font-medium transition-colors cursor-pointer ${
                        config.exportScale === scale
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {scale}x Yüksek DPI
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Okulun Tam Adı
              </label>
              <input
                type="text"
                value={config.schoolTitle}
                onChange={(e) => update('schoolTitle', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showMeb}
                  onChange={(e) => update('showMeb', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
                />
                MEB Logosunu Göster
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoCrop}
                  onChange={(e) => update('autoCrop', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
                />
                Boş Kenarları Otomatik Kırp
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showSubtitle}
                  onChange={(e) => update('showSubtitle', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
                />
                Alt Başlık Ekle
              </label>
            </div>

            {config.showSubtitle && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alt Başlık Metni
                </label>
                <input
                  type="text"
                  value={config.subtitle}
                  onChange={(e) => update('subtitle', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Before vs After School Logo Comparison */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
              Öncesi ve Sonrası Karşılaştırması
            </h2>

            <div className="mt-5 space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-medium text-slate-700">Mevcut WPF Görünümü</span>
                  <span className="font-mono tabular-nums">50×28 px · Beyaz kutulu JPG</span>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-[#0F172A] px-4 py-3.5">
                  <div className="rounded bg-white px-1 py-0.5 shrink-0">
                    <img
                      src={customSchoolSrc || '/assets/varliklar/okul_logosu.png'}
                      alt="Eski küçük okul logosu"
                      referrerPolicy="no-referrer"
                      className="h-7 w-[50px] object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-white truncate">
                    ZEYTİNLİBAHÇE TİCARET MTAL
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-medium text-slate-900">Arka Plansız Temizlenmiş Okul Arması</span>
                  <span className="font-mono tabular-nums">
                    {cleanedSchoolCanvas
                      ? `${cleanedSchoolCanvas.width}×${cleanedSchoolCanvas.height} px`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-center rounded-lg checkerboard-surface border border-slate-200 p-5">
                  <canvas
                    ref={cleanLogoPreviewRef}
                    className="max-h-28 w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-900">Neden bu yöntem daha net?</p>
            <p>
              Kodunuz şu an <span className="font-mono text-slate-800">okul_logosu.jpg</span> (16 KB) dosyasını
              beyaz kutuda küçültüyor. Üstteki butonlardan indirdiğiniz şeffaf PNG dosyalarını doğrudan{' '}
              <span className="font-mono text-slate-800">Istemci/Varliklar</span> klasörüne koyduğunuzda hem
              projeksiyonda hem 1080p/4K ekranlarda piksellenme olmadan görünür.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
