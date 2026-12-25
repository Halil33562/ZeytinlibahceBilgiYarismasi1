export type BgRemoveMode = 'flood-fill' | 'global-white' | 'none';
export type MebStyle = 'white-circle' | 'transparent-red' | 'white-mono';
export type BannerLayout = 'horizontal-bar' | 'formal-header' | 'school-only';
export type PreviewBackdrop = 'navy' | 'checkerboard' | 'light';
export type BannerTheme = 'navy-gold' | 'olive-navy' | 'meb-crimson';

export interface LogoStudioConfig {
  bgRemoveMode: BgRemoveMode;
  threshold: number; // 180 - 252
  feather: number; // 0 - 30
  autoCrop: boolean;
  upscaleSharpen: boolean;
  mebStyle: MebStyle;
  showMeb: boolean;
  layout: BannerLayout;
  logoHeight: number; // 56 - 128
  mebSize: number; // 48 - 116
  topLabel: string;
  schoolTitle: string;
  subtitle: string;
  showSubtitle: boolean;
  backdrop: PreviewBackdrop;
  exportScale: 2 | 3;
  includeBannerInExe: boolean;
  bannerTheme: BannerTheme;
  bannerEventText: string;
  bannerHeightPx: number;
}

export const DEFAULT_LOGO_CONFIG: LogoStudioConfig = {
  bgRemoveMode: 'flood-fill',
  threshold: 232,
  feather: 14,
  autoCrop: true,
  upscaleSharpen: true,
  mebStyle: 'white-circle',
  showMeb: true,
  layout: 'horizontal-bar',
  logoHeight: 82,
  mebSize: 78,
  topLabel: 'T.C. MİLLÎ EĞİTİM BAKANLIĞI',
  schoolTitle: 'ZEYTİNLİBAHÇE TİCARET MESLEKİ VE TEKNİK ANADOLU LİSESİ',
  subtitle: 'Gerçek Zamanlı Bilgi Yarışması Sistemi',
  showSubtitle: false,
  backdrop: 'navy',
  exportScale: 3,
  includeBannerInExe: true,
  bannerTheme: 'navy-gold',
  bannerEventText: 'GERÇEK ZAMANLI BİLGİ YARIŞMASI · MERSİN',
  bannerHeightPx: 92,
};

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isNearWhite(r: number, g: number, b: number, a: number, threshold: number): boolean {
  if (a < 15) return true;
  const minChannel = Math.min(r, g, b);
  const maxChannel = Math.max(r, g, b);
  const saturation = maxChannel - minChannel;
  return minChannel >= threshold && saturation <= 38;
}

/**
 * Removes the outer white background from okul_logosu.png using edge-seeded BFS flood-fill
 * so the white inner crest (ZTL / 1943 / MERSİN) stays sharp and readable on dark surfaces.
 */
export function processSchoolLogoCanvas(
  img: HTMLImageElement,
  options: {
    mode: BgRemoveMode;
    threshold: number;
    feather: number;
    autoCrop: boolean;
  }
): HTMLCanvasElement {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  if (options.mode === 'flood-fill') {
    const visited = new Uint8Array(w * h);
    const removed = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (x: number, y: number) => {
      const idx = y * w + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (isNearWhite(data[p], data[p + 1], data[p + 2], data[p + 3], options.threshold)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      tryEnqueue(0, y);
      tryEnqueue(w - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      removed[idx] = 1;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) tryEnqueue(x - 1, y);
      if (x < w - 1) tryEnqueue(x + 1, y);
      if (y > 0) tryEnqueue(x, y - 1);
      if (y < h - 1) tryEnqueue(x, y + 1);
    }

    for (let i = 0; i < w * h; i++) {
      if (removed[i]) {
        data[i * 4 + 3] = 0;
      }
    }

    // Soften 1-2px fringe around removed background for clean anti-aliased oval edge
    if (options.feather > 0) {
      const softLimit = Math.max(120, options.threshold - options.feather * 2);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (removed[idx]) continue;
          const touchesRemoved =
            removed[idx - 1] ||
            removed[idx + 1] ||
            removed[idx - w] ||
            removed[idx + w];
          if (!touchesRemoved) continue;

          const p = idx * 4;
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          const sat = Math.max(data[p], data[p + 1], data[p + 2]) - Math.min(data[p], data[p + 1], data[p + 2]);
          if (lum > softLimit && sat < 55) {
            const ratio = Math.max(0, Math.min(1, (options.threshold - lum) / Math.max(1, options.threshold - softLimit)));
            data[p + 3] = Math.round(data[p + 3] * ratio);
          }
        }
      }
    }
  } else if (options.mode === 'global-white') {
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      const minC = Math.min(data[p], data[p + 1], data[p + 2]);
      const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
      if (minC >= options.threshold && maxC - minC <= 36) {
        data[p + 3] = 0;
      } else if (options.feather > 0 && minC >= options.threshold - options.feather * 2 && maxC - minC <= 45) {
        const span = Math.max(1, options.feather * 2);
        const factor = (options.threshold - minC) / span;
        data[p + 3] = Math.round(data[p + 3] * Math.max(0, Math.min(1, factor)));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (!options.autoCrop) {
    return work;
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return work;

  const pad = 4;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';

    // Paint a crisp pure-white oval inside the crest's gold ring so ZTL / 1943 / MERSİN
    // stay 100% bright & legible on dark navy headers while the 4 outer corners remain transparent.
    if (options.mode === 'flood-fill') {
      cctx.save();
      cctx.beginPath();
      cctx.ellipse(sw / 2, sh / 2, sw * 0.455, sh * 0.445, 0, 0, Math.PI * 2);
      cctx.fillStyle = '#FFFFFF';
      cctx.fill();
      cctx.restore();
    }

    cctx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return cropped;
}

/**
 * Prepares MEB logo in requested official presentation style.
 */
export function processMebLogoCanvas(
  img: HTMLImageElement,
  style: MebStyle,
  targetSize: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (style === 'white-circle') {
    const pad = Math.round(targetSize * 0.05);
    ctx.save();
    ctx.beginPath();
    ctx.arc(targetSize / 2, targetSize / 2, targetSize / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.drawImage(img, pad, pad, targetSize - pad * 2, targetSize - pad * 2);
    return canvas;
  }

  ctx.drawImage(img, 0, 0, targetSize, targetSize);

  if (style === 'white-mono') {
    const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 10) {
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

/**
 * Renders the full institutional header banner (MEB + transparent enlarged school logo + full school title)
 * onto a high-DPI canvas for direct PNG download.
 */
export function renderInstitutionalBannerCanvas(
  schoolCanvas: HTMLCanvasElement,
  mebImg: HTMLImageElement | null,
  config: LogoStudioConfig,
  backgroundFill: 'transparent' | '#0F172A' | '#FFFFFF'
): HTMLCanvasElement {
  const scale = config.exportScale;
  const schoolAspect = schoolCanvas.width / Math.max(1, schoolCanvas.height);

  if (config.layout === 'school-only') {
    const pad = 16;
    const drawH = Math.round(config.logoHeight * 2.2);
    const drawW = Math.round(drawH * schoolAspect);
    const canvas = document.createElement('canvas');
    canvas.width = (drawW + pad * 2) * scale;
    canvas.height = (drawH + pad * 2) * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.scale(scale, scale);
    if (backgroundFill !== 'transparent') {
      ctx.fillStyle = backgroundFill;
      ctx.fillRect(0, 0, drawW + pad * 2, drawH + pad * 2);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(schoolCanvas, pad, pad, drawW, drawH);
    return canvas;
  }

  const isLightText = backgroundFill !== '#FFFFFF';
  const primaryText = isLightText ? '#FFFFFF' : '#0F172A';
  const secondaryText = isLightText ? '#CBD5E1' : '#475569';
  const accentText = isLightText ? '#FCD34D' : '#991B1B';
  const dividerColor = isLightText ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.16)';

  const padX = 28;
  const padY = 18;
  const logoH = config.logoHeight;
  const schoolW = Math.round(logoH * schoolAspect);
  const mebS = config.showMeb && mebImg ? config.mebSize : 0;

  // Measure text widths
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  const titleFont = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const topFont = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  const subFont = '500 13px "Public Sans", system-ui, sans-serif';

  let textBlockW = 620;
  if (mctx) {
    mctx.font = titleFont;
    const w1 = mctx.measureText(config.schoolTitle).width;
    mctx.font = topFont;
    const w2 = mctx.measureText(config.topLabel).width;
    mctx.font = subFont;
    const w3 = config.showSubtitle ? mctx.measureText(config.subtitle).width : 0;
    textBlockW = Math.ceil(Math.max(w1, w2, w3)) + 12;
  }

  if (config.layout === 'formal-header') {
    const contentW = Math.max(textBlockW + 40, (mebS > 0 ? mebS + 28 : 0) + schoolW + 40);
    const topRowH = Math.max(logoH, mebS);
    const totalW = contentW + padX * 2;
    const totalH = padY * 2 + topRowH + 18 + 20 + 30 + (config.showSubtitle ? 22 : 0);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(totalW * scale);
    canvas.height = Math.round(totalH * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (backgroundFill !== 'transparent') {
      ctx.fillStyle = backgroundFill;
      ctx.fillRect(0, 0, totalW, totalH);
    }

    const logosGap = 24;
    const logosTotalW = (mebS > 0 ? mebS + logosGap : 0) + schoolW;
    let curX = (totalW - logosTotalW) / 2;
    const centerY = padY + topRowH / 2;

    if (mebS > 0 && mebImg) {
      const mebCanvas = processMebLogoCanvas(mebImg, config.mebStyle, Math.round(mebS * scale));
      ctx.drawImage(mebCanvas, curX, centerY - mebS / 2, mebS, mebS);
      curX += mebS + logosGap / 2;

      ctx.strokeStyle = dividerColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(curX, centerY - topRowH * 0.36);
      ctx.lineTo(curX, centerY + topRowH * 0.36);
      ctx.stroke();

      curX += logosGap / 2;
    }

    ctx.drawImage(schoolCanvas, curX, centerY - logoH / 2, schoolW, logoH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let textY = padY + topRowH + 16;

    if (config.topLabel.trim()) {
      ctx.font = topFont;
      ctx.fillStyle = accentText;
      ctx.fillText(config.topLabel, totalW / 2, textY);
      textY += 20;
    }

    ctx.font = titleFont;
    ctx.fillStyle = primaryText;
    ctx.fillText(config.schoolTitle, totalW / 2, textY);
    textY += 30;

    if (config.showSubtitle && config.subtitle.trim()) {
      ctx.font = subFont;
      ctx.fillStyle = secondaryText;
      ctx.fillText(config.subtitle, totalW / 2, textY);
    }

    return canvas;
  }

  // Horizontal institutional header bar (ready for WPF MainWindow top bar)
  const gapAfterMeb = mebS > 0 ? 16 : 0;
  const gapAfterSchool = 22;
  const totalW = padX * 2 + mebS + gapAfterMeb + schoolW + gapAfterSchool + textBlockW;
  const totalH = Math.max(logoH, mebS, 68) + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (backgroundFill !== 'transparent') {
    ctx.fillStyle = backgroundFill;
    ctx.fillRect(0, 0, totalW, totalH);
  }

  let cursorX = padX;
  const midY = totalH / 2;

  if (mebS > 0 && mebImg) {
    const mebCanvas = processMebLogoCanvas(mebImg, config.mebStyle, Math.round(mebS * scale));
    ctx.drawImage(mebCanvas, cursorX, midY - mebS / 2, mebS, mebS);
    cursorX += mebS + gapAfterMeb;
  }

  ctx.drawImage(schoolCanvas, cursorX, midY - logoH / 2, schoolW, logoH);
  cursorX += schoolW + 14;

  // Vertical crisp divider
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cursorX, midY - Math.min(28, logoH * 0.35));
  ctx.lineTo(cursorX, midY + Math.min(28, logoH * 0.35));
  ctx.stroke();

  cursorX += 14;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const linesCount =
    (config.topLabel.trim() ? 1 : 0) + 1 + (config.showSubtitle && config.subtitle.trim() ? 1 : 0);

  let yPos = midY;
  if (linesCount === 2) {
    yPos = midY - 12;
  } else if (linesCount === 3) {
    yPos = midY - 21;
  }

  if (config.topLabel.trim()) {
    ctx.font = topFont;
    ctx.fillStyle = accentText;
    ctx.fillText(config.topLabel, cursorX, yPos);
    yPos += 22;
  }

  ctx.font = titleFont;
  ctx.fillStyle = primaryText;
  ctx.fillText(config.schoolTitle, cursorX, yPos);
  yPos += 22;

  if (config.showSubtitle && config.subtitle.trim()) {
    ctx.font = subFont;
    ctx.fillStyle = secondaryText;
    ctx.fillText(config.subtitle, cursorX, yPos);
  }

  return canvas;
}

export function renderWideBannerCanvas(
  schoolCanvas: HTMLCanvasElement,
  mebImg: HTMLImageElement | null,
  config: LogoStudioConfig
): HTMLCanvasElement {
  const scale = config.exportScale;
  const width = 1440;
  const height = 180;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Background palette by theme
  const grad = ctx.createLinearGradient(0, 0, width, height);
  let accentGold = '#F59E0B';
  let topLineColor = '#FCD34D';
  let subLineColor = '#CBD5E1';

  if (config.bannerTheme === 'olive-navy') {
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.5, '#14332A');
    grad.addColorStop(1, '#0F172A');
    accentGold = '#D97706';
    topLineColor = '#A7F3D0';
    subLineColor = '#E2E8F0';
  } else if (config.bannerTheme === 'meb-crimson') {
    grad.addColorStop(0, '#18181B');
    grad.addColorStop(0.5, '#7F1D1D');
    grad.addColorStop(1, '#18181B');
    accentGold = '#FBBF24';
    topLineColor = '#FDE68A';
    subLineColor = '#F1F5F9';
  } else {
    // navy-gold (default institutional MEB/school palette)
    grad.addColorStop(0, '#0B1324');
    grad.addColorStop(0.5, '#16284C');
    grad.addColorStop(1, '#0B1324');
    accentGold = '#D9A441';
    topLineColor = '#FCD34D';
    subLineColor = '#CBD5E1';
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural geometric accent lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 220; x < width - 220; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 40, height);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp top & bottom gold trim hairlines
  ctx.fillStyle = accentGold;
  ctx.fillRect(0, 0, width, 3);
  ctx.fillRect(0, height - 3, width, 3);

  // Left: Official MEB circular seal
  const mebSize = 114;
  if (mebImg) {
    const mebCanvas = processMebLogoCanvas(mebImg, config.mebStyle, mebSize * scale);
    ctx.drawImage(mebCanvas, 52, (height - mebSize) / 2, mebSize, mebSize);
  }

  // Right: Enlarged transparent school oval crest
  const schoolAspect = schoolCanvas.width / Math.max(1, schoolCanvas.height);
  const schoolH = 118;
  const schoolW = Math.round(schoolH * schoolAspect);
  ctx.drawImage(schoolCanvas, width - 52 - schoolW, (height - schoolH) / 2, schoolW, schoolH);

  // Center: 3-line institutional typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const centerX = width / 2;

  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = topLineColor;
  ctx.fillText(config.topLabel || 'T.C. MİLLÎ EĞİTİM BAKANLIĞI', centerX, 50);

  // Fit school title cleanly within center safe zone
  const safeMaxW = width - 480;
  let titleSize = 27;
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  while (titleSize > 17 && ctx.measureText(config.schoolTitle).width > safeMaxW) {
    titleSize -= 1;
    ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(config.schoolTitle, centerX, 92);

  // Subtle decorative hairline between school title & event text
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centerX - 140, 117);
  ctx.lineTo(centerX + 140, 117);
  ctx.stroke();

  ctx.font = '600 14px "Public Sans", system-ui, sans-serif';
  ctx.fillStyle = subLineColor;
  ctx.fillText(
    config.bannerEventText.trim() || 'GERÇEK ZAMANLI BİLGİ YARIŞMASI · MERSİN',
    centerX,
    138
  );

  return canvas;
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
