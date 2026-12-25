import { CSHARP_PATCHES } from '../data/csharpPatches';

function getPatchCode(id: string): string {
  return CSHARP_PATCHES.find((p) => p.id === id)?.code ?? '';
}

function escapeHereString(text: string): string {
  return text.replace(/^'@/gm, " '@");
}

function injectBannerIntoCsproj(csproj: string): string {
  if (csproj.includes('kurumsal_banner.png')) return csproj;
  return csproj.replace(
    '<Resource Include="Varliklar\\meb_logosu.png" />',
    '<Resource Include="Varliklar\\meb_logosu.png" />\n    <Resource Include="Varliklar\\kurumsal_banner.png" />'
  );
}

function injectBannerIntoMainWindow(mainWindowXaml: string, bannerHeightPx: number): string {
  const safeH = Math.max(64, Math.min(140, Math.round(bannerHeightPx)));
  // Add a clean RowDefinition at top of Grid and dock the institutional banner above the navigation bar
  return mainWindowXaml
    .replace(
      `<Grid.RowDefinitions>\n            <RowDefinition Height="Auto" />\n            <RowDefinition Height="*" />\n            <RowDefinition Height="Auto" />\n        </Grid.RowDefinitions>`,
      `<Grid.RowDefinitions>\n            <RowDefinition Height="Auto" />\n            <RowDefinition Height="Auto" />\n            <RowDefinition Height="*" />\n            <RowDefinition Height="Auto" />\n        </Grid.RowDefinitions>\n\n        <!-- Kurumsal Geniş Banner (MEB + Okul Arması + Tam Kurum Adı) -->\n        <Border Grid.Row="0" Background="#0B1324" Visibility="{Binding UstBarGorunur, Converter={StaticResource BoolVis}}">\n            <Image Source="pack://application:,,,/Varliklar/kurumsal_banner.png"\n                   MaxHeight="${safeH}"\n                   Stretch="Uniform"\n                   HorizontalAlignment="Center"\n                   RenderOptions.BitmapScalingMode="HighQuality" />\n        </Border>`
    )
    .replace('<Border Grid.Row="0" Background="{DynamicResource LacivertFirca}"', '<Border Grid.Row="1" Background="{DynamicResource LacivertFirca}"')
    .replace('<ContentControl Grid.Row="1" Content="{Binding AktifGorunum}" />', '<ContentControl Grid.Row="2" Content="{Binding AktifGorunum}" />')
    .replace('<Border Grid.Row="2" Padding="18,4,20,8"', '<Border Grid.Row="3" Padding="18,4,20,8"');
}

export interface AutoUpdateOptions {
  cleanedSchoolCanvas: HTMLCanvasElement;
  wideBannerCanvas: HTMLCanvasElement | null;
  includeBannerInExe: boolean;
  bannerHeightPx: number;
  schoolTitle: string;
  topLabel: string;
}

/**
 * Generates a self-contained UTF-8 (with BOM) PowerShell script that:
 * 1. Writes the cleaned transparent school logo PNG into Istemci\Varliklar\okul_logosu.png
 * 2. Optionally writes Istemci\Varliklar\kurumsal_banner.png and mounts it in MainWindow.xaml
 * 3. Updates Istemci\Istemci.csproj and Istemci\MainWindow.xaml
 * 4. Patches Istemci\Servisler\TemaVeAyarServisi.cs (UTF-8 safe)
 * 5. Stops any running Istemci.exe and publishes fresh TekExe\Istemci.exe
 * 6. Launches the new TekExe\Istemci.exe automatically
 */
export function buildAutoUpdatePs1Script(opts: AutoUpdateOptions): string {
  const { cleanedSchoolCanvas, wideBannerCanvas, includeBannerInExe, bannerHeightPx, schoolTitle, topLabel } = opts;

  const targetH = 420;
  const ratio = cleanedSchoolCanvas.width / Math.max(1, cleanedSchoolCanvas.height);
  const targetW = Math.round(targetH * ratio);
  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cleanedSchoolCanvas, 0, 0, targetW, targetH);
  }
  const base64Logo = (out.toDataURL('image/png').split(',')[1]) || '';

  const withBanner = Boolean(includeBannerInExe && wideBannerCanvas);
  const base64Banner = withBanner && wideBannerCanvas
    ? (wideBannerCanvas.toDataURL('image/png').split(',')[1] || '')
    : '';

  let csprojCode = getPatchCode('istemci-csproj');
  let rawMainWindow = getPatchCode('main-window-xaml')
    .replace('T.C. MİLLÎ EĞİTİM BAKANLIĞI', topLabel.trim() || 'T.C. MİLLÎ EĞİTİM BAKANLIĞI');

  if (withBanner) {
    csprojCode = injectBannerIntoCsproj(csprojCode);
    rawMainWindow = injectBannerIntoMainWindow(rawMainWindow, bannerHeightPx);
  }

  csprojCode = escapeHereString(csprojCode);
  const mainWindowCode = escapeHereString(rawMainWindow);
  const safeSchoolTitle = (
    schoolTitle.trim() || 'ZEYTİNLİBAHÇE TİCARET MESLEKİ VE TEKNİK ANADOLU LİSESİ'
  ).replace(/'/g, "''");

  const lines = [
    '$ErrorActionPreference = "Stop"',
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
    '',
    '$root = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }',
    'Set-Location $root',
    '',
    'if (-not (Test-Path "Istemci\\Istemci.csproj")) {',
    '    Write-Host "HATA: Bu dosyayi ZeytinlibahceBilgiYarismasi ana klasorune (istemci_baslat.bat yanina) koyup calistirin!" -ForegroundColor Red',
    '    exit 1',
    '}',
    '',
    'Write-Host "1/6 Acik Istemci.exe varsa kapatiliyor..." -ForegroundColor Cyan',
    'Get-Process -Name "Istemci" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue',
    'Start-Sleep -Milliseconds 400',
    '',
    'Write-Host "2/6 Arka plansiz buyuk okul logosu (okul_logosu.png) yaziliyor..." -ForegroundColor Cyan',
    `$logoBase64 = '${base64Logo}'`,
    '[System.IO.File]::WriteAllBytes((Join-Path $root "Istemci\\Varliklar\\okul_logosu.png"), [Convert]::FromBase64String($logoBase64))',
  ];

  if (withBanner) {
    lines.push(
      'Write-Host "2b/6 Kurumsal genis banner (kurumsal_banner.png) yaziliyor..." -ForegroundColor Cyan',
      `$bannerBase64 = '${base64Banner}'`,
      '[System.IO.File]::WriteAllBytes((Join-Path $root "Istemci\\Varliklar\\kurumsal_banner.png"), [Convert]::FromBase64String($bannerBase64))'
    );
  }

  lines.push(
    '',
    'Write-Host "3/6 Istemci.csproj guncelleniyor (MEB + okul logosu + banner gomuluyor)..." -ForegroundColor Cyan',
    "$csprojContent = @'",
    csprojCode,
    "'@",
    '$utf8NoBom = New-Object System.Text.UTF8Encoding($false)',
    '[System.IO.File]::WriteAllText((Join-Path $root "Istemci\\Istemci.csproj"), $csprojContent, $utf8NoBom)',
    '',
    'Write-Host "4/6 MainWindow.xaml ust bar ve banner guncelleniyor..." -ForegroundColor Cyan',
    "$xamlContent = @'",
    mainWindowCode,
    "'@",
    '[System.IO.File]::WriteAllText((Join-Path $root "Istemci\\MainWindow.xaml"), $xamlContent, $utf8NoBom)',
    '',
    'Write-Host "5/6 TemaVeAyarServisi.cs ve ProjeksiyonPenceresi.xaml guncelleniyor..." -ForegroundColor Cyan',
    '$temaPath = Join-Path $root "Istemci\\Servisler\\TemaVeAyarServisi.cs"',
    'if (Test-Path $temaPath) {',
    '    $temaCode = [System.IO.File]::ReadAllText($temaPath, [System.Text.Encoding]::UTF8)',
    '    $temaCode = $temaCode.Replace("Varliklar/okul_logosu.jpg", "Varliklar/okul_logosu.png")',
    `    $temaCode = $temaCode.Replace("ZEYTİNLİBAHÇE TİCARET MTAL", '${safeSchoolTitle}')`,
    `    $temaCode = $temaCode.Replace("ZeytinliBahçe Ticaret MTAL", '${safeSchoolTitle}')`,
    '    [System.IO.File]::WriteAllText($temaPath, $temaCode, $utf8NoBom)',
    '}',
    '$projPath = Join-Path $root "Istemci\\Gorunumler\\ProjeksiyonPenceresi.xaml"',
    'if (Test-Path $projPath) {',
    '    $projCode = [System.IO.File]::ReadAllText($projPath, [System.Text.Encoding]::UTF8)',
    '    $eskiLogoBlok = \'<Border Grid.Column="0" Background="White" CornerRadius="8" Padding="6,4" Margin="0,0,16,0" VerticalAlignment="Center"\'',
    '    if ($projCode.Contains($eskiLogoBlok)) {',
    '        $projCode = $projCode.Replace(\'Background="{DynamicResource LacivertFirca}" CornerRadius="{DynamicResource DinamikKartKose}" Padding="20,12"\', \'Background="#0F172A" BorderBrush="#D9A441" BorderThickness="0,2,0,2" CornerRadius="{DynamicResource DinamikKartKose}" Padding="26,18"\')',
    '        $projCode = $projCode.Replace(\'<Image Source="{Binding Tema.LogoKaynagi}" Width="84" Height="52" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality" />\', \'<Image Source="{Binding Tema.LogoKaynagi}" Height="82" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality" />\')',
    '        $projCode = $projCode.Replace(\'Foreground="#A7F3D0" FontSize="13.5" FontWeight="Bold"\', \'Foreground="#FCD34D" FontSize="16" FontWeight="ExtraBold"\')',
    '        $projCode = $projCode.Replace(\'FontSize="20" FontWeight="Bold"\', \'FontSize="25" FontWeight="ExtraBold"\')',
    '        $projCode = $projCode.Replace(\' · Canlı Projeksiyon\', \'\')',
    '        [System.IO.File]::WriteAllText($projPath, $projCode, $utf8NoBom)',
    '    }',
    '}',
    '$okulTemaPath = Join-Path $root "Istemci\\Temalar\\OkulTemasi.xaml"',
    'if (Test-Path $okulTemaPath) {',
    '    $otCode = [System.IO.File]::ReadAllText($okulTemaPath, [System.Text.Encoding]::UTF8)',
    '    $otCode = $otCode.Replace(\'Key="IcerikMaksGenislik">880<\', \'Key="IcerikMaksGenislik">1040<\')',
    '    $otCode = $otCode.Replace(\'Key="SoruMetinBoyutu">20<\', \'Key="SoruMetinBoyutu">24<\')',
    '    $otCode = $otCode.Replace(\'Key="SecenekMetinBoyutu">15<\', \'Key="SecenekMetinBoyutu">18.5<\')',
    '    [System.IO.File]::WriteAllText($okulTemaPath, $otCode, $utf8NoBom)',
    '}',
    '',
    'Write-Host "6/6 Yeni TekExe\\Istemci.exe derleniyor (yaklasik 30-90 saniye surebilir)..." -ForegroundColor Yellow',
    'dotnet publish Istemci/Istemci.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o TekExe',
    '',
    'if ($LASTEXITCODE -eq 0) {',
    '    Write-Host ""',
    '    Write-Host "TAMAMLANDI! Yeni MEB + okul logolu ve kurumsal bannerli TekExe\\Istemci.exe hazir!" -ForegroundColor Green',
    '    Write-Host "NOT: Eski veritabani eski kisa adi tutuyorsa Gizli Admin panelinden Fabrika Ayarlarina Dondur tusuna bas." -ForegroundColor Yellow',
    '    $exePath = Join-Path $root "TekExe\\Istemci.exe"',
    '    if (Test-Path $exePath) {',
    '        Start-Process $exePath',
    '    }',
    '} else {',
    '    Write-Host "Derleme sirasinda hata olustu. Yukaridaki kirmizi satiri kontrol edin." -ForegroundColor Red',
    '}',
    ''
  );

  return '\uFEFF' + lines.join('\r\n');
}

export function downloadAutoUpdatePs1(opts: AutoUpdateOptions): void {
  const scriptContent = buildAutoUpdatePs1Script(opts);
  const blob = new Blob([scriptContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'herseyi_guncelle.ps1';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
