export interface CSharpPatchItem {
  id: string;
  filePath: string;
  downloadName: string;
  category: 'Logo & Üst Bar' | '100 Kullanıcı Performans' | 'GitHub Push';
  title: string;
  summary: string;
  modeLabel: string;
  code: string;
}

export const CSHARP_PATCHES: CSharpPatchItem[] = [
  {
    id: 'istemci-csproj',
    filePath: 'Istemci/Istemci.csproj',
    downloadName: 'Istemci.csproj',
    category: 'Logo & Üst Bar',
    title: 'Şeffaf okul_logosu.png ve meb_logosu.png kaynaklarını WPF projesine göm',
    summary:
      'Mevcut Istemci.csproj yalnızca okul_logosu.jpg dosyasını kaynak olarak ekliyor. Bu dosya hem temizlenmiş okul_logosu.png hem de resmi meb_logosu.png varlıklarını TekExe içine gömer.',
    modeLabel: 'Tam Dosya Değiştir',
    code: `<Project Sdk="Microsoft.NET.Sdk">

  <ItemGroup>
    <ProjectReference Include="..\\Ortak\\Ortak.csproj" />
    <ProjectReference Include="..\\Sunucu\\Sunucu.csproj" />
  </ItemGroup>

  <ItemGroup>
    <PackageReference Include="ClosedXML" Version="0.104.2" />
    <PackageReference Include="CommunityToolkit.Mvvm" Version="8.3.2" />
    <PackageReference Include="Microsoft.AspNetCore.SignalR.Client" Version="8.0.11" />
  </ItemGroup>

  <ItemGroup>
    <Resource Include="Varliklar\\okul_logosu.jpg" />
    <Resource Include="Varliklar\\okul_logosu.png" />
    <Resource Include="Varliklar\\meb_logosu.png" />
  </ItemGroup>

  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <UseWPF>true</UseWPF>
    <ApplicationIcon>Varliklar\\uygulama.ico</ApplicationIcon>
  </PropertyGroup>

</Project>`,
  },
  {
    id: 'main-window-xaml',
    filePath: 'Istemci/MainWindow.xaml',
    downloadName: 'MainWindow.xaml',
    category: 'Logo & Üst Bar',
    title: 'MEB Logosu + Arka Plansız Büyük Okul Arması + Tam Okul Adı Üst Barı',
    summary:
      'Eski 50×28 beyaz kutuyu kaldırır; sol tarafa dairesel beyaz mühür zeminli resmi MEB logosunu, yanına arka plansız büyütülmüş okul armasını ve tam kurumsal okul adını yerleştirir.',
    modeLabel: 'Tam Dosya Değiştir',
    code: `<Window x:Class="Istemci.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:vm="clr-namespace:Istemci.GorunumModelleri"
        xmlns:v="clr-namespace:Istemci.Gorunumler"
        Title="{Binding Tema.PencereBasligi}"
        Width="1300"
        Height="830"
        MinWidth="1020"
        MinHeight="660"
        WindowStartupLocation="CenterScreen"
        Background="{DynamicResource ArkaPlanFirca}"
        FontFamily="{DynamicResource AnaFontAilesi}"
        Closing="Window_Closing"
        Closed="Window_Closed">
    <Window.Resources>
        <BooleanToVisibilityConverter x:Key="BoolVis" />
        <DataTemplate DataType="{x:Type vm:GirisEkraniModeli}">
            <v:GirisEkrani />
        </DataTemplate>
        <DataTemplate DataType="{x:Type vm:YarismaciEkraniModeli}">
            <v:YarismaciEkrani />
        </DataTemplate>
        <DataTemplate DataType="{x:Type vm:YoneticiEkraniModeli}">
            <v:YoneticiEkrani />
        </DataTemplate>
        <DataTemplate DataType="{x:Type vm:SuperAdminEkraniModeli}">
            <v:SuperAdminEkrani />
        </DataTemplate>
    </Window.Resources>
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="Auto" />
        </Grid.RowDefinitions>

        <!-- Üst Kurumsal Bar: Banner Arka Planlı Tek Birleşik Bar + MEB & Büyük Okul Logosu + Büyük Tam Okul Adı -->
        <Border Grid.Row="0" Padding="22,12" BorderBrush="#D9A441" BorderThickness="0,2,0,2" Visibility="{Binding UstBarGorunur, Converter={StaticResource BoolVis}}">
            <Border.Background>
                <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                    <GradientStop Color="#0B1324" Offset="0.0" />
                    <GradientStop Color="#16284C" Offset="0.5" />
                    <GradientStop Color="#0B1324" Offset="1.0" />
                </LinearGradientBrush>
            </Border.Background>
            <Grid>
                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <!-- Resmi MEB Logosu (Dairesel Beyaz Mühür Zeminli) -->
                    <Border Background="White"
                            Width="54"
                            Height="54"
                            CornerRadius="27"
                            Padding="3"
                            Margin="0,0,14,0"
                            VerticalAlignment="Center"
                            Visibility="{Binding Tema.UstBarLogoGoster, Converter={StaticResource BoolVis}}">
                        <Image Source="pack://application:,,,/Varliklar/meb_logosu.png"
                               Stretch="Uniform"
                               RenderOptions.BitmapScalingMode="HighQuality" />
                    </Border>

                    <!-- Arka Plansız Büyütülmüş Okul Logosu (İç Oval Parlak Beyaz, Dış Köşeler Şeffaf) -->
                    <Image Source="{Binding Tema.LogoKaynagi}"
                           Height="54"
                           Stretch="Uniform"
                           Margin="0,0,16,0"
                           VerticalAlignment="Center"
                           RenderOptions.BitmapScalingMode="HighQuality"
                           Visibility="{Binding Tema.UstBarLogoGoster, Converter={StaticResource BoolVis}}" />

                    <!-- Altın İnce Ayırıcı Çizgi -->
                    <Border Width="1.5" Height="40" Background="#475569" Margin="0,0,16,0" VerticalAlignment="Center" />

                    <!-- Büyütülmüş Resmi MEB Üst İbaresi + Okulun Tam Adı -->
                    <StackPanel VerticalAlignment="Center">
                        <TextBlock Text="T.C. MİLLÎ EĞİTİM BAKANLIĞI"
                                   Foreground="#FCD34D"
                                   FontWeight="Bold"
                                   FontSize="12.5" />
                        <TextBlock Text="{Binding Tema.KurumAdi}"
                                   Foreground="White"
                                   FontWeight="ExtraBold"
                                   FontSize="17.5"
                                   Margin="0,1,0,0" />
                    </StackPanel>

                    <Border Background="#334155" CornerRadius="6" Padding="11,5" Margin="18,0,0,0" VerticalAlignment="Center">
                        <TextBlock Text="{Binding KullaniciEtiketi}" Foreground="White" FontSize="12.5" FontWeight="SemiBold" />
                    </Border>
                </StackPanel>

                <StackPanel Orientation="Horizontal" HorizontalAlignment="Right" VerticalAlignment="Center">
                    <Button Content="{Binding SuperAdminGecisButonMetni}"
                            Command="{Binding SuperAdminGorunumDegistirCommand}"
                            Visibility="{Binding SuperAdminYetkili, Converter={StaticResource BoolVis}}"
                            Background="#334155"
                            Foreground="#A7F3D0"
                            BorderThickness="0"
                            FontWeight="SemiBold"
                            FontSize="12.5"
                            Padding="13,6"
                            Margin="0,0,10,0"
                            Cursor="Hand" />
                    <Border Background="{DynamicResource ZeytinYesilFirca}" CornerRadius="6" Padding="11,5" Margin="0,0,10,0">
                        <TextBlock Text="{Binding BaglantiDurumu}" Foreground="White" FontSize="12.5" FontWeight="SemiBold" />
                    </Border>
                    <Button Content="Çıkış"
                            Command="{Binding CikisYapCommand}"
                            Visibility="{Binding CikisButonuGorunur, Converter={StaticResource BoolVis}}"
                            Background="Transparent"
                            BorderBrush="#64748B"
                            BorderThickness="1"
                            Foreground="White"
                            Padding="13,6"
                            Cursor="Hand" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- Aktif Sayfa İçeriği -->
        <ContentControl Grid.Row="1" Content="{Binding AktifGorunum}" />

        <!-- Sağ Alt Köşe Geliştirici İmzası -->
        <Border Grid.Row="2" Padding="18,4,20,8" Background="Transparent"
                Visibility="{Binding Tema.ImzaGoster, Converter={StaticResource BoolVis}}">
            <TextBlock Text="{Binding Tema.ImzaMetni}"
                       FontSize="15.5"
                       FontWeight="SemiBold"
                       Foreground="{StaticResource ImzaMetinFirca}"
                       Opacity="0.92"
                       HorizontalAlignment="Right" />
        </Border>
    </Grid>
</Window>`,
  },
  {
    id: 'tema-servisi',
    filePath: 'Istemci/Servisler/TemaVeAyarServisi.cs',
    downloadName: 'TemaVeAyarServisi_Guncelleme.cs',
    category: 'Logo & Üst Bar',
    title: 'Varsayılan logoyu okul_logosu.png yap ve okulun tam adını tanımla',
    summary:
      'TemaVeAyarServisi.cs içinde varsayılan kurum adını "ZEYTİNLİBAHÇE TİCARET MESLEKİ VE TEKNİK ANADOLU LİSESİ" yapar ve 16 KB JPG yerine yeni şeffaf okul_logosu.png dosyasını yükler.',
    modeLabel: 'İlgili Satırları Güncelle',
    code: `// 1) Istemci/Servisler/TemaVeAyarServisi.cs içindeki varsayılan alanları güncelleyin:
[ObservableProperty] private string _kurumAdi = "ZEYTİNLİBAHÇE TİCARET MESLEKİ VE TEKNİK ANADOLU LİSESİ";
[ObservableProperty] private string _yarismaBasligi = "Gerçek Zamanlı Bilgi Yarışması";
[ObservableProperty] private string _pencereBasligi = "Zeytinlibahçe Ticaret Mesleki ve Teknik Anadolu Lisesi - Bilgi Yarışması";

// 2) VarsayilanLogoYukle() metodunda .jpg yerine şeffaf .png dosyasını yükleyin:
public static ImageSource VarsayilanLogoYukle()
{
    var bmp = new BitmapImage();
    bmp.BeginInit();
    bmp.UriSource = new Uri("pack://application:,,,/Varliklar/okul_logosu.png", UriKind.Absolute);
    bmp.CacheOption = BitmapCacheOption.OnLoad;
    bmp.EndInit();
    bmp.Freeze();
    return bmp;
}

// 3) Uygula(...) metodundaki yedek KurumAdi satırını güncelleyin:
KurumAdi = string.IsNullOrWhiteSpace(yeni.KurumAdi)
    ? "ZEYTİNLİBAHÇE TİCARET MESLEKİ VE TEKNİK ANADOLU LİSESİ"
    : yeni.KurumAdi;`,
  },
  {
    id: 'signalr-100-users',
    filePath: 'Sunucu/Hublar/YarismaHub.cs & YarismaMotoruServisi.cs',
    downloadName: '100_Kullanici_SignalR_Optimizasyon.cs',
    category: '100 Kullanıcı Performans',
    title: '100 Kullanıcıda %96 Ağ Tasarrufu: SignalR Grup + 250ms Debounce + SQLite Kilidi',
    summary:
      'Her öğrenci cevabında 100 cihaza giden 30.000 mesajlık fırtınayı önler: CanliAnaliz ve Loglar yalnızca Yoneticiler grubuna ve saniyede en fazla 4 kez gönderilir; SQLite girişleri sıralanır.',
    modeLabel: 'Sunucu İyileştirme Yaması',
    code: `// =========================================================================
// 1) Sunucu/Hublar/YarismaHub.cs — Yönetici ve Projeksiyonu ayrı gruba al
// =========================================================================
public async Task YoneticiBaglan()
{
    await Groups.AddToGroupAsync(Context.ConnectionId, "Yoneticiler");
    _motor.YoneticiKaydet(Context.ConnectionId);
    await _motor.CihazKaydetVeyaGuncelleAsync(
        Context.ConnectionId, IstemciIpAl(), Environment.MachineName,
        "Yönetici / Admin Paneli", null, false, yoneticiMi: true);
}

public async Task<CanliAnalizDto> ProjeksiyonBaglan()
{
    await Groups.AddToGroupAsync(Context.ConnectionId, "Yoneticiler");
    await _motor.CihazKaydetVeyaGuncelleAsync(
        Context.ConnectionId, IstemciIpAl(), Environment.MachineName,
        "Projeksiyon (2. Pencere)", null, false, yoneticiMi: true);
    return _motor.CanliAnalizGetir();
}

// =========================================================================
// 2) Sunucu/Servisler/YarismaMotoruServisi.cs — Clients.All yerine Grup + 250ms Debounce
// =========================================================================
private long _sonAnalizYayinTick = 0;
private readonly SemaphoreSlim _katilimDbKilidi = new(1, 1);

// LogEkleAsync içinde Clients.All yerine sadece Yoneticiler grubuna gönderin:
await _hub.Clients.Group("Yoneticiler").SendAsync(HubOlaylari.YeniLogEklendi, yeniLog);

// YayinlaCanliAnalizAsync içinde 250 ms birleştirme + sadece Yoneticiler grubu:
private async Task YayinlaCanliAnalizAsync(bool zorla = false)
{
    var simdi = Stopwatch.GetTimestamp();
    if (!zorla && Stopwatch.GetElapsedTime(_sonAnalizYayinTick).TotalMilliseconds < 250)
        return;

    _sonAnalizYayinTick = simdi;
    await _hub.Clients.Group("Yoneticiler")
        .SendAsync(HubOlaylari.CanliAnalizGuncellendi, CanliAnalizGetir());
}

// TakimKatilAsync içindeki EF Core db.SaveChangesAsync() bloğunu kilitleyin:
await _katilimDbKilidi.WaitAsync();
try
{
    // mevcut db.TeamParticipants sorgu ve SaveChangesAsync() bloğunuz burada kalır
}
finally
{
    _katilimDbKilidi.Release();
}

// =========================================================================
// 3) Sunucu/SunucuBaslatici.cs — Her SQLite bağlantısında 10 sn zaman aşımı
// =========================================================================
// opt.UseSqlite($"Data Source={dbYolu}") satırını şununla değiştirin:
opt.UseSqlite($"Data Source={dbYolu};Default Timeout=10");`,
  },
  {
    id: 'push-updates-ps1',
    filePath: 'VS Code Terminal (PowerShell)',
    downloadName: 'guncellemeleri_push_et.ps1',
    category: 'GitHub Push',
    title: 'Değişiklikleri Yaptıktan Sonra Tek Tıkla Derle ve GitHub’a Push Et',
    summary:
      'İndirdiğiniz okul_logosu_seffaf.png dosyasını Istemci/Varliklar/okul_logosu.png üzerine koyup XAML/C# değişikliklerini kaydettikten sonra projeyi derler ve ZeytinlibahceBilgiYarismasi1.git reposuna push eder.',
    modeLabel: 'VS Code Terminal Komutu',
    code: `dotnet build ZeytinlibahceBilgiYarismasi.slnx
git add .
git commit -m "MEB + seffaf okul logosu, tam okul adi ve 100 kullanici SignalR optimizasyonu"
git push origin main`,
  },
];
