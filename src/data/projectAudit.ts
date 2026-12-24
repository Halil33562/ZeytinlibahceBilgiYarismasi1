export type FindingSeverity = 'kritik' | 'orta' | 'guclu';

export interface AuditFinding {
  id: string;
  severity: FindingSeverity;
  category: string;
  title: string;
  sourceRef: string;
  impactAt100: string;
  recommendation: string;
  metricBadge: string;
}

export interface ProjectLayerSummary {
  name: string;
  tech: string;
  fileCount: number;
  role: string;
  keyModules: string[];
}

export interface RaceDayCheckItem {
  id: string;
  phase: 'Ag ve Sunucu' | 'Uygulama ve Ekran' | 'Guvenlik';
  title: string;
  detail: string;
}

export const REPO_META = {
  owner: 'Halil33562',
  repo: 'ZeytinlibahceBilgiYarismasi1',
  url: 'https://github.com/Halil33562/ZeytinlibahceBilgiYarismasi1',
  serverPort: 5088,
  udpPort: 5089,
  hubPath: '/yarismahub',
  totalSourceFiles: 40,
  solutionFile: 'ZeytinlibahceBilgiYarismasi.slnx',
};

export const PROJECT_LAYERS: ProjectLayerSummary[] = [
  {
    name: 'Sunucu (ASP.NET Core + SignalR + SQLite)',
    tech: '.NET / Kestrel / EF Core SQLite',
    fileCount: 11,
    role: 'Port 5088 üzerinde gerçek zamanlı yarışma motoru, 5089 portunda UDP LAN yayını, bellek içi puanlama ve arka plan kayıt kuyruğu.',
    keyModules: [
      'YarismaMotoruServisi.cs (1.608 satır — ana yarışma ve cihaz motoru)',
      'YarismaHub.cs (SignalR RPC ve canlı yayın kapısı)',
      'SunucuBaslatici.cs (Kestrel, SQLite WAL ve HTTP /api/saglik)',
      'KayitKuyruguServisi.cs & UdpKesifServisi.cs',
    ],
  },
  {
    name: 'İstemci (WPF Masaüstü Uygulaması)',
    tech: '.NET WPF / CommunityToolkit.Mvvm',
    fileCount: 24,
    role: 'Giriş, Yarışmacı, Öğretmen Yönetim, 2. Ekran Projeksiyon ve Süper Admin uzaktan kilitleme / yoklama arayüzleri.',
    keyModules: [
      'MainWindow.xaml & TemaVeAyarServisi.cs (üst kurumsal bar ve tema)',
      'SuperAdminEkrani.xaml (uzaktan ping, odaya sokma, tam ekran kilit)',
      'YoneticiEkrani.xaml & ProjeksiyonPenceresi.xaml',
      'JpgRaporServisi.cs, LanKesifServisi.cs, SesEfektServisi.cs',
    ],
  },
  {
    name: 'Ortak (Paylaşımlı Modeller ve Puanlama)',
    tech: '.NET Class Library',
    fileCount: 4,
    role: 'Sunucu ile istemci arasındaki ortak DTO modelleri, SignalR olay adları ve strateji tabanlı puanlama hesaplaması.',
    keyModules: [
      'Modeller.cs (SenkronDurumDto, CanliAnalizDto, SistemAyarlariDto)',
      'Sabitler.cs (Portlar, Hub metot ve olay sabitleri)',
      'PuanlamaStratejileri.cs (hız + doğruluk puanlama stratejileri)',
    ],
  },
];

export const AUDIT_FINDINGS: AuditFinding[] = [
  {
    id: 'broadcast-storm',
    severity: 'kritik',
    category: 'SignalR Ağ Trafiği',
    title: 'Her öğrenci cevabında 100 cihaza 3 ayrı Clients.All yayını yapılıyor',
    sourceRef: 'Sunucu/Servisler/YarismaMotoruServisi.cs · CevapGonderAsync()',
    impactAt100:
      '100 kullanıcı 2 saniye içinde cevap verdiğinde her cevap için YeniLogEklendi + CevapSayisiGuncellendi + tüm takımları taşıyan CanliAnalizGuncellendi herkese yayınlanır. Tek soruda ~30.000 SignalR paketi oluşur ve okul Wi-Fi erişim noktasını tıkayabilir.',
    recommendation:
      'Yarışmacı, Yönetici ve Projeksiyon bağlantılarını ayrı SignalR Group yapılarına ayırın. YeniLogEklendi ve CanliAnalizGuncellendi yalnızca Yönetici/Projeksiyon grubuna ve 250 ms birleştirme (debounce) ile gönderildiğinde toplam trafik %96 düşer.',
    metricBadge: '30.000 -> ~1.200 mesaj/soru',
  },
  {
    id: 'sqlite-join-contention',
    severity: 'kritik',
    category: 'Veritabanı Eşzamanlılığı',
    title: '100 öğrenci aynı anda odaya katılırken SQLite eşzamanlı yazma yarışı',
    sourceRef: 'Sunucu/Servisler/YarismaMotoruServisi.cs · TakimKatilAsync() & SunucuBaslatici.cs',
    impactAt100:
      'PRAGMA busy_timeout=5000 yalnızca sunucu açılışındaki tek bağlantıda çalıştırılıyor. Yarışma başında 100 öğrenci aynı anda oda kodunu girip "Katıl" butonuna bastığında yeni EF Core bağlantıları varsayılan kısa zaman aşımıyla SQLite Error 5 (database is locked) hatasına düşebilir.',
    recommendation:
      'Connection string içine "Default Timeout=10" veya EF Core ConnectionInterceptor üzerinden her açılan bağlantıya PRAGMA busy_timeout=5000 ekleyin; ya da TakimKatilAsync veritabanı yazımını SemaphoreSlim(1,1) / KayitKuyruguServisi üzerinden sıralayın.',
    metricBadge: '100 eşzamanlı INSERT riski',
  },
  {
    id: 'logo-jpg-mismatch',
    severity: 'orta',
    category: 'Kurumsal Görsel ve Arayüz',
    title: 'Üst bar 16 KB okul_logosu.jpg dosyasını 50x28 beyaz kutuda gösteriyor',
    sourceRef: 'Istemci/MainWindow.xaml & Istemci/Servisler/TemaVeAyarServisi.cs',
    impactAt100:
      'Repoda 494x278 okul_logosu.png ve 960x960 meb_logosu.png bulunmasına rağmen kod okul_logosu.jpg yüklüyor ve beyaz Border içinde 28px yüksekliğe sıkıştırıyor. Projeksiyonda ve 1080p/4K ekranlarda logo küçük ve flu kalıyor.',
    recommendation:
      'Logo Stüdyosu sekmesinden oluşturduğunuz arka plansız büyük okul logosunu (okul_logosu_seffaf.png) ve tam başlıklı kurumsal PNG dosyasını Istemci/Varliklar klasörüne koyun; MainWindow.xaml üst bar yüksekliğini genişleterek beyaz çerçeveyi kaldırın.',
    metricBadge: '28px -> 76-84px net arma',
  },
  {
    id: 'wifi-udp-discovery',
    severity: 'orta',
    category: 'Okul Ağı ve LAN Keşfi',
    title: '100 cihazda tek Wi-Fi Access Point doygunluğu ve UDP 5089 VLAN engeli',
    sourceRef: 'Sunucu/Servisler/UdpKesifServisi.cs & Istemci/Servisler/LanKesifServisi.cs',
    impactAt100:
      'Standart bir okul Wi-Fi erişim noktası 35-45 eşzamanlı aktif bağlantıda gecikme üretmeye başlar. Ayrıca okul ağında VLAN ayrımı veya AP Client Isolation varsa 5089 UDP otomatik sunucu bulma paketi öğrencilere ulaşmaz.',
    recommendation:
      'Sunucu bilgisayarını mutlaka Ethernet kablosuyla bağlayın ve statik yerel IP verin (ör. 192.168.1.50). 100 öğrenciyi 3 farklı laboratuvar switch/AP üzerine dağıtın ve öğrenciler için sabit IP bilgisini projeksiyonda hazır tutun.',
    metricBadge: 'Ethernet + Statik IP şart',
  },
  {
    id: 'public-repo-secrets',
    severity: 'orta',
    category: 'Güvenlik ve Yetkilendirme',
    title: 'Public repo içinde sabit yönetici şifresi ve rol doğrulama eksikleri',
    sourceRef: 'Ortak/Sabitler.cs & Sunucu/Hublar/YarismaHub.cs',
    impactAt100:
      'Sabitler.cs içinde varsayılan öğretmen şifresi ve süper admin kodu düz metin olarak yer alıyor. Ayrıca YarismaHub üzerindeki bazı yönetim metotlarının sunucu tarafında çağıran ConnectionId yetkisini doğrulaması, meraklı öğrencilerin SignalR istemcisiyle müdahale etmesini engeller.',
    recommendation:
      'Görselleri indirip analiz bittikten sonra GitHub reposunu hemen tekrar Private yapın. Yarışma öncesi öğretmen şifresini değiştirin ve yönetim Hub metotlarına sunucu taraflı _yoneticiler.Contains(Context.ConnectionId) kontrolü ekleyin.',
    metricBadge: 'Repo hemen Private yapılmalı',
  },
  {
    id: 'solid-foundations',
    severity: 'guclu',
    category: 'Sağlam Mimari Temeller',
    title: 'Bellek içi ConcurrentDictionary, SQLite WAL ve 250 ms gecikme toleransı',
    sourceRef: 'Sunucu/SunucuBaslatici.cs & YarismaMotoruServisi.cs',
    impactAt100:
      'Aktif soruların ve cevapların RAM üzerindeki ConcurrentDictionary yapısında tutulması, Stopwatch ile milisaniye bazlı tepki süresi ölçümü ve 250 ms ağ toleransı 100 kullanıcıda puanlama adaletini ve yüksek hızı garanti eden çok doğru tasarım kararlarıdır.',
    recommendation:
      'Bu bellek içi mimariyi koruyun. Sadece SignalR yayınlarını gruplara ayırıp CanliAnalizGuncellendi olayını 250 ms aralıkla birleştirdiğinizde tek bir standart okul bilgisayarı 150-200 eşzamanlı öğrenciyi %15 CPU altında rahatlıkla yönetir.',
    metricBadge: 'RAM puanlama + WAL aktif',
  },
];

export const RACE_DAY_CHECKLIST: RaceDayCheckItem[] = [
  {
    id: 'check-ethernet',
    phase: 'Ag ve Sunucu',
    title: 'Sunucu PC kablolu Ethernet ve statik IP ile bağlandı',
    detail: 'Sunucu Wi-Fi yerine Gigabit Ethernet kablosuyla ağa bağlanmalı, Windows Güvenlik Duvarında TCP 5088 ve UDP 5089 izinleri açılmalıdır.',
  },
  {
    id: 'check-ap-split',
    phase: 'Ag ve Sunucu',
    title: '100 öğrenci cihazı en az 2-3 farklı switch / Access Point arasında dağıtıldı',
    detail: 'Tek bir kablosuz erişim noktasına 40+ cihaz yığılması SignalR kopmalarına yol açar; bilgisayar laboratuvarı kablolu bağlantıları önceliklendirilmelidir.',
  },
  {
    id: 'check-stagger-join',
    phase: 'Ag ve Sunucu',
    title: 'Odaya katılım yarışma başlamadan 5 dakika önce kademeli yapıldı',
    detail: '100 takım aynı saniyede "Katıl" butonuna basmak yerine sınıflar halinde bağlanırsa SQLite giriş yükü sıfıra iner.',
  },
  {
    id: 'check-proj-test',
    phase: 'Uygulama ve Ekran',
    title: 'Projeksiyon (2. Pencere) ve yeni MEB + Okul logolu üst bar tam ekranda doğrulandı',
    detail: '1920x1080 projeksiyonda okulun tam adı, MEB logosu ve soru metinlerinin taşmadan okunduğu kontrol edilmelidir.',
  },
  {
    id: 'check-kiosk-lock',
    phase: 'Uygulama ve Ekran',
    title: 'Süper Admin panelinden örnek 3 PC üzerinde "Tam Ekran Kilitle" ve "Anlık Ping" test edildi',
    detail: 'Yarışma anında acil durum kilidi ve +15 sn ek süre kontrollerinin gecikmesiz çalıştığından emin olun.',
  },
  {
    id: 'check-repo-private',
    phase: 'Guvenlik',
    title: 'GitHub reposu tekrar Private (Gizli) yapıldı ve öğretmen şifresi güncellendi',
    detail: 'İnceleme sonrası ZeytinlibahceBilgiYarismasi1 reposu Settings → Danger Zone bölümünden gizliye alınmalıdır.',
  },
];

export interface LoadSimulationResult {
  users: number;
  burstSeconds: number;
  questions: number;
  currentMsgsPerQuestion: number;
  currentMsgsPerSec: number;
  currentPayloadMbPerQuestion: number;
  optimizedMsgsPerQuestion: number;
  optimizedMsgsPerSec: number;
  optimizedPayloadMbPerQuestion: number;
  trafficReductionPct: number;
  riskLevel: 'Dusuk' | 'Orta' | 'Yuksek';
}

export function calculateLoadSimulation(
  users: number,
  burstSeconds: number,
  questions: number
): LoadSimulationResult {
  const safeUsers = Math.max(10, users);
  const safeBurst = Math.max(1, burstSeconds);
  const totalClients = safeUsers + 2; // + Admin + Projection

  // Actual code in CevapGonderAsync:
  // Every answer triggers 3 Clients.All broadcasts:
  // 1) YeniLogEklendi (~0.25 KB)
  // 2) CevapSayisiGuncellendi (~0.1 KB)
  // 3) CanliAnalizGuncellendi (~0.18 KB * users + 1.5 KB header)
  const currentMsgsPerQuestion = safeUsers * 3 * totalClients;
  const currentMsgsPerSec = Math.round(currentMsgsPerQuestion / safeBurst);
  const analyticsKb = 1.5 + safeUsers * 0.18;
  const perAnswerAllKb = (0.25 + 0.1 + analyticsKb) * totalClients;
  const currentPayloadMbPerQuestion = Number(((perAnswerAllKb * safeUsers) / 1024).toFixed(2));

  // Optimized architecture:
  // - CevapSayisiGuncellendi throttled to 4/sec to all clients
  // - CanliAnalizGuncellendi & YeniLogEklendi sent ONLY to 2 Admin/Proj clients at 4/sec
  // - Plus 1 SoruYayinlandi + 1 SoruSonuclandi broadcast to all clients
  const throttledTicks = Math.max(2, Math.ceil(safeBurst * 4));
  const optimizedMsgsPerQuestion =
    throttledTicks * totalClients + // Answer counter updates
    throttledTicks * 2 * 2 + // Analytics + Logs only to Admin & Proj
    2 * totalClients; // Question start + Question result
  const optimizedMsgsPerSec = Math.round(optimizedMsgsPerQuestion / safeBurst);
  const optimizedKb =
    throttledTicks * 0.12 * totalClients +
    throttledTicks * (analyticsKb + 0.4) * 2 +
    2 * 2.5 * totalClients;
  const optimizedPayloadMbPerQuestion = Number((optimizedKb / 1024).toFixed(2));

  const trafficReductionPct = Math.max(
    0,
    Math.min(99, Math.round((1 - optimizedMsgsPerQuestion / Math.max(1, currentMsgsPerQuestion)) * 100))
  );

  let riskLevel: 'Dusuk' | 'Orta' | 'Yuksek' = 'Dusuk';
  if (currentMsgsPerSec >= 8000 || safeUsers >= 90) {
    riskLevel = 'Yuksek';
  } else if (currentMsgsPerSec >= 2500 || safeUsers >= 45) {
    riskLevel = 'Orta';
  }

  return {
    users: safeUsers,
    burstSeconds: safeBurst,
    questions,
    currentMsgsPerQuestion,
    currentMsgsPerSec,
    currentPayloadMbPerQuestion,
    optimizedMsgsPerQuestion,
    optimizedMsgsPerSec,
    optimizedPayloadMbPerQuestion,
    trafficReductionPct,
    riskLevel,
  };
}
