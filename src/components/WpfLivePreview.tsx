import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Monitor, Pause, Play, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  DEFAULT_LOGO_CONFIG,
  LogoStudioConfig,
  loadImage,
  processMebLogoCanvas,
  processSchoolLogoCanvas,
  renderWideBannerCanvas,
} from '../utils/logoProcessor';
import { downloadAutoUpdatePs1 } from '../utils/installerScript';

export type WpfScreenId = 'giris' | 'yarismaci' | 'yonetici' | 'superadmin' | 'projeksiyon';

type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

interface QuizQuestion {
  id: number;
  text: string;
  imageName?: string;
  options: { A: string; B: string; C: string; D: string; E?: string };
  correct: OptionKey;
  durationSec: number;
  points: number;
}

interface QuestionResultCell {
  status: 'correct' | 'wrong' | 'blank';
  points: number;
}

interface TeamState {
  rank: number;
  name: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  answered: boolean;
  pickedOption: OptionKey | null;
  time: string;
  questionHistory: Record<number, QuestionResultCell>;
}

interface ThemePreset {
  id: string;
  label: string;
  primary: string;
  hover: string;
  softBg: string;
}

const THEME_PRESETS: ThemePreset[] = [
  { id: 'yesil', label: 'Okul Yeşili', primary: '#2E6F40', hover: '#235732', softBg: '#ECFDF5' },
  { id: 'mavi', label: 'Kurumsal Mavi', primary: '#1D63D5', hover: '#1E40AF', softBg: '#EFF6FF' },
  { id: 'bordo', label: 'Klasik Bordo', primary: '#8F1D21', hover: '#701518', softBg: '#FEF2F2' },
  { id: 'mor', label: 'Modern Mor', primary: '#6D28D9', hover: '#5B21B6', softBg: '#F5F3FF' },
  { id: 'kehribar', label: 'Kehribar', primary: '#D97706', hover: '#B45309', softBg: '#FFFBEB' },
];

const INITIAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    text: 'Zeytinlibahçe Ticaret Mesleki ve Teknik Anadolu Lisesi hangi yıl kurulmuştur?',
    options: { A: '1938', B: '1943', C: '1951', D: '1960', E: '' },
    correct: 'B',
    durationSec: 20,
    points: 100,
  },
  {
    id: 2,
    text: 'Türkiye Cumhuriyeti Millî Eğitim Bakanlığı hangi yıl kurulmuştur?',
    options: { A: '1920', B: '1923', C: '1926', D: '1931', E: '' },
    correct: 'A',
    durationSec: 20,
    points: 100,
  },
  {
    id: 3,
    text: 'Muhasebede işletmenin varlıklarını ve kaynaklarını belirli bir tarihte gösteren temel mali tablo hangisidir?',
    options: { A: 'Gelir Tablosu', B: 'Mizan', C: 'Bilanço', D: 'Yevmiye Defteri', E: '' },
    correct: 'C',
    durationSec: 25,
    points: 100,
  },
];

const SAMPLE_DEVICES = [
  { name: 'BIL3-11', ip: '127.0.0.1', screen: 'Yönetici / Admin Paneli', team: '', ping: 1, lastSeen: '10:42:18' },
  { name: 'LAB1-PC01', ip: '192.168.1.21', screen: 'Yarışmacı Ekranı', team: '11-A BİLİŞİM', ping: 3, lastSeen: '10:42:17' },
  { name: 'LAB1-PC02', ip: '192.168.1.22', screen: 'Yarışmacı Ekranı', team: '11-B MUHASEBE', ping: 4, lastSeen: '10:42:17' },
  { name: 'LAB1-PC03', ip: '192.168.1.23', screen: 'Yarışmacı Ekranı', team: '10-C TİCARET', ping: 2, lastSeen: '10:42:16' },
];

const INITIAL_TEAMS: TeamState[] = [
  {
    rank: 1,
    name: '11-A BİLİŞİM',
    score: 340,
    correctCount: 3,
    wrongCount: 0,
    blankCount: 0,
    answered: true,
    pickedOption: 'B',
    time: '2,4 sn',
    questionHistory: {
      1: { status: 'correct', points: 115 },
      2: { status: 'correct', points: 110 },
      3: { status: 'correct', points: 115 },
    },
  },
  {
    rank: 2,
    name: '11-B MUHASEBE',
    score: 215,
    correctCount: 2,
    wrongCount: 1,
    blankCount: 0,
    answered: true,
    pickedOption: 'B',
    time: '3,1 sn',
    questionHistory: {
      1: { status: 'correct', points: 105 },
      2: { status: 'wrong', points: 0 },
      3: { status: 'correct', points: 110 },
    },
  },
  {
    rank: 3,
    name: '10-C TİCARET',
    score: 200,
    correctCount: 2,
    wrongCount: 1,
    blankCount: 0,
    answered: true,
    pickedOption: 'C',
    time: '4,0 sn',
    questionHistory: {
      1: { status: 'wrong', points: 0 },
      2: { status: 'correct', points: 100 },
      3: { status: 'correct', points: 100 },
    },
  },
  {
    rank: 4,
    name: '12-A YAZILIM',
    score: 100,
    correctCount: 1,
    wrongCount: 1,
    blankCount: 1,
    answered: false,
    pickedOption: null,
    time: '—',
    questionHistory: {
      1: { status: 'blank', points: 0 },
      2: { status: 'correct', points: 100 },
      3: { status: 'wrong', points: 0 },
    },
  },
];

const UNIFIED_BANNER_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(-55deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 48px), linear-gradient(90deg, #0B1324 0%, #16284C 50%, #0B1324 100%)',
};

export const WpfLivePreview: React.FC = () => {
  const [activeScreen, setActiveScreen] = useState<WpfScreenId>('projeksiyon');
  const [girisMode, setGirisMode] = useState<'yarismaci' | 'yonetici'>('yarismaci');
  const [superAdminTab, setSuperAdminTab] = useState<1 | 2 | 3>(1);
  const [yoneticiTab, setYoneticiTab] = useState<1 | 2 | 3 | 4>(1);
  const [projeksiyonTab, setProjeksiyonTab] = useState<1 | 2>(2);

  // Room & Quiz state shared across Teacher, Contestant & Projection screens
  const [roomCode, setRoomCode] = useState<string>('SD594');
  const [questions, setQuestions] = useState<QuizQuestion[]>(INITIAL_QUESTIONS);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [roundPhase, setRoundPhase] = useState<'idle' | 'open' | 'ended'>('open');
  const [secondsLeft, setSecondsLeft] = useState<number>(18);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);
  const [teams, setTeams] = useState<TeamState[]>(INITIAL_TEAMS);

  // Tab 1: Soru Ekle / Düzenle form state
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [newQText, setNewQText] = useState('');
  const [newImageName, setNewImageName] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newOptE, setNewOptE] = useState('');
  const [newCorrect, setNewCorrect] = useState<OptionKey>('A');
  const [newDuration, setNewDuration] = useState<number>(20);
  const [newPoints, setNewPoints] = useState<number>(100);
  const [questionNotice, setQuestionNotice] = useState<string | null>(null);

  // Tab 4: Görünüm ve Yazı Boyutu (Punto) — wired LIVE to Contestant & Projection!
  const [activeTheme, setActiveTheme] = useState<ThemePreset>(THEME_PRESETS[0]);
  const [selectedFont, setSelectedFont] = useState<string>('Segoe UI');
  const [quizTitle, setQuizTitle] = useState<string>('Gerçek Zamanlı Bilgi Yarışması');
  const [defaultDuration, setDefaultDuration] = useState<number>(20);
  const [defaultPoints, setDefaultPoints] = useState<number>(100);
  const [speedBonusEnabled, setSpeedBonusEnabled] = useState<boolean>(true);
  const [allowOptionChange, setAllowOptionChange] = useState<boolean>(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(true);

  const [projQuestionPt, setProjQuestionPt] = useState<number>(28);
  const [projTeamCardPt, setProjTeamCardPt] = useState<number>(18);
  const [projTablePt, setProjTablePt] = useState<number>(15);
  const [studentQuestionPt, setStudentQuestionPt] = useState<number>(23); // +3pt boosted default
  const [studentOptionPt, setStudentOptionPt] = useState<number>(19); // +3pt boosted default
  const [appearanceSavedNotice, setAppearanceSavedNotice] = useState<string | null>(null);

  // Contestant screen state
  const [selectedOption, setSelectedOption] = useState<OptionKey | null>('B');
  const [answerSubmitted, setAnswerSubmitted] = useState<boolean>(false);

  const [selectedDevice, setSelectedDevice] = useState<string>('LAB1-PC03');
  const [config, setConfig] = useState<LogoStudioConfig>({
    ...DEFAULT_LOGO_CONFIG,
    includeBannerInExe: false,
  });

  const [schoolImg, setSchoolImg] = useState<HTMLImageElement | null>(null);
  const [mebImg, setMebImg] = useState<HTMLImageElement | null>(null);
  const [schoolDataUrl, setSchoolDataUrl] = useState<string>('/assets/varliklar/okul_logosu.png');
  const [mebDataUrl, setMebDataUrl] = useState<string>('/assets/varliklar/meb_logosu.png');
  const [downloaded, setDownloaded] = useState(false);

  const pingCounterRef = useRef(0);
  const [lastPingLabel, setLastPingLabel] = useState('Ağdaki Açık Cihaz: 4');

  const currentQuestion = questions[activeQuestionIdx] ?? questions[0];

  // Live countdown tick for Projection / Contestant demo
  useEffect(() => {
    if (roundPhase !== 'open' || !timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRoundPhase('ended');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [roundPhase, timerRunning]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      loadImage('/assets/varliklar/okul_logosu.png'),
      loadImage('/assets/varliklar/meb_logosu.png'),
    ]).then(([sImg, mImg]) => {
      if (!mounted) return;
      setSchoolImg(sImg);
      setMebImg(mImg);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const cleanedSchoolCanvas = useMemo(() => {
    if (!schoolImg) return null;
    return processSchoolLogoCanvas(schoolImg, {
      mode: config.bgRemoveMode,
      threshold: config.threshold,
      feather: config.feather,
      autoCrop: config.autoCrop,
    });
  }, [schoolImg, config.bgRemoveMode, config.threshold, config.feather, config.autoCrop]);

  const wideBannerCanvas = useMemo(() => {
    if (!cleanedSchoolCanvas) return null;
    return renderWideBannerCanvas(cleanedSchoolCanvas, mebImg, config);
  }, [cleanedSchoolCanvas, mebImg, config]);

  useEffect(() => {
    if (cleanedSchoolCanvas) {
      setSchoolDataUrl(cleanedSchoolCanvas.toDataURL('image/png'));
    }
  }, [cleanedSchoolCanvas]);

  useEffect(() => {
    if (mebImg) {
      const mc = processMebLogoCanvas(mebImg, config.mebStyle, 256);
      setMebDataUrl(mc.toDataURL('image/png'));
    }
  }, [mebImg, config.mebStyle]);

  const handleDownloadUpdater = () => {
    if (!cleanedSchoolCanvas) return;
    downloadAutoUpdatePs1({
      cleanedSchoolCanvas,
      wideBannerCanvas,
      includeBannerInExe: config.includeBannerInExe,
      bannerHeightPx: config.bannerHeightPx,
      schoolTitle: config.schoolTitle,
      topLabel: config.topLabel,
    });
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2200);
  };

  const handleStartRound = () => {
    setRoundPhase('open');
    setSecondsLeft(currentQuestion.durationSec);
    setTimerRunning(true);
    setAnswerSubmitted(false);
  };

  const handleEndRound = () => {
    setRoundPhase('ended');
    setSecondsLeft(0);
    setTimerRunning(false);
  };

  const handleNextQuestion = () => {
    const nextIdx = (activeQuestionIdx + 1) % questions.length;
    setActiveQuestionIdx(nextIdx);
    setRoundPhase('open');
    setSecondsLeft(questions[nextIdx].durationSec);
    setTimerRunning(true);
    setAnswerSubmitted(false);
  };

  const handleCreateNewRoom = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setRoomCode(code);
    setRoundPhase('idle');
    setSecondsLeft(0);
    setTimerRunning(false);
  };

  const handleClearQuestionForm = () => {
    setEditingQuestionId(null);
    setNewQText('');
    setNewImageName('');
    setNewOptA('');
    setNewOptB('');
    setNewOptC('');
    setNewOptD('');
    setNewOptE('');
    setNewCorrect('A');
    setNewDuration(defaultDuration);
    setNewPoints(defaultPoints);
  };

  const handleEditQuestion = (q: QuizQuestion) => {
    setEditingQuestionId(q.id);
    setNewQText(q.text);
    setNewImageName(q.imageName ?? '');
    setNewOptA(q.options.A);
    setNewOptB(q.options.B);
    setNewOptC(q.options.C);
    setNewOptD(q.options.D);
    setNewOptE(q.options.E ?? '');
    setNewCorrect(q.correct);
    setNewDuration(q.durationSec);
    setNewPoints(q.points);
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim() || !newOptA.trim() || !newOptB.trim() || !newOptC.trim() || !newOptD.trim()) {
      setQuestionNotice('Lütfen soru metnini ve en az A-B-C-D şıklarını doldurun.');
      return;
    }
    const payload: QuizQuestion = {
      id: editingQuestionId ?? Date.now(),
      text: newQText.trim(),
      imageName: newImageName.trim() || undefined,
      options: {
        A: newOptA.trim(),
        B: newOptB.trim(),
        C: newOptC.trim(),
        D: newOptD.trim(),
        E: newOptE.trim() || undefined,
      },
      correct: newCorrect,
      durationSec: Math.max(5, Math.min(180, newDuration)),
      points: Math.max(10, newPoints),
    };

    if (editingQuestionId !== null) {
      setQuestions((prev) => prev.map((q) => (q.id === editingQuestionId ? payload : q)));
      setQuestionNotice('Soru güncellendi.');
    } else {
      setQuestions((prev) => [...prev, payload]);
      setQuestionNotice('Soru kaydedildi ve listeye eklendi.');
    }
    handleClearQuestionForm();
    setTimeout(() => setQuestionNotice(null), 3200);
  };

  const handleDeleteQuestion = (id: number) => {
    if (questions.length <= 1) return;
    if (editingQuestionId === id) {
      handleClearQuestionForm();
    }
    setQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      if (activeQuestionIdx >= next.length) {
        setActiveQuestionIdx(Math.max(0, next.length - 1));
      }
      return next;
    });
  };

  const handleContestantSubmit = () => {
    if (!selectedOption) return;
    setAnswerSubmitted(true);
    setTeams((prev) =>
      prev.map((t, idx) =>
        idx === 0
          ? { ...t, answered: true, pickedOption: selectedOption, time: '1,9 sn' }
          : t
      )
    );
  };

  const handleResetFontSizes = () => {
    setProjQuestionPt(28);
    setProjTeamCardPt(18);
    setProjTablePt(15);
    setStudentQuestionPt(23);
    setStudentOptionPt(19);
    setAppearanceSavedNotice('Varsayılan yazı boyutları geri yüklendi.');
    setTimeout(() => setAppearanceSavedNotice(null), 2600);
  };

  const roleBadgeText =
    activeScreen === 'superadmin'
      ? 'Halil Türkan - Gizli Admin Paneli'
      : activeScreen === 'yonetici'
        ? 'Öğretmen Yönetim Paneli'
        : `11-A BİLİŞİM · Oda: ${roomCode}`;

  const isProjectionWindow = activeScreen === 'projeksiyon';
  const answeredCount = teams.filter((t) => t.answered).length;
  const timerPct = Math.max(0, Math.min(100, Math.round((secondsLeft / Math.max(1, currentQuestion.durationSec)) * 100)));
  const activeOptionKeys: OptionKey[] = currentQuestion.options.E?.trim()
    ? ['A', 'B', 'C', 'D', 'E']
    : ['A', 'B', 'C', 'D'];
  const sortedTeams = useMemo(() => [...teams].sort((a, b) => b.score - a.score), [teams]);
  const optionCounts = useMemo(() => {
    const counts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    teams.forEach((t) => {
      if (t.pickedOption) counts[t.pickedOption] += 1;
    });
    return counts;
  }, [teams]);

  return (
    <div className="min-h-screen bg-[#E2E8F0] flex flex-col">
      {/* Compact Preview Control Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-slate-300 bg-white px-5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="h-4 w-4 text-[#1E293B] shrink-0" />
          <span className="text-xs font-bold text-[#1E293B] whitespace-nowrap shrink-0">
            C# WPF Canlı Önizleme
          </span>
        </div>

        <nav className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto" aria-label="WPF Ekranları">
          {(
            [
              ['giris', 'Giriş Ekranı'],
              ['superadmin', 'Gizli Admin Paneli'],
              ['yonetici', 'Öğretmen Paneli'],
              ['yarismaci', 'Yarışmacı Ekranı'],
              ['projeksiyon', 'Projeksiyon (2. Pencere)'],
            ] as [WpfScreenId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveScreen(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === id
                  ? 'bg-[#1E293B] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleDownloadUpdater}
          disabled={!cleanedSchoolCanvas}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E6F40] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#235732] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {downloaded ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {downloaded ? 'İndirildi' : 'C# Güncelleyici İndir'}
        </button>
      </header>

      {/* Authentic WPF Desktop Window Frame */}
      <main className="flex-1 p-4 lg:p-6 flex items-stretch justify-center">
        <div className="w-full max-w-[1380px] rounded-lg border border-slate-300 bg-[#F8FAFC] shadow-lg overflow-hidden flex flex-col min-h-[780px] relative">
          {/* Windows Titlebar */}
          <div className="flex items-center justify-between bg-white px-3.5 py-1.5 border-b border-slate-200 select-none z-10">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={schoolDataUrl}
                alt="Uygulama ikonu"
                referrerPolicy="no-referrer"
                className="h-4 w-auto object-contain shrink-0"
              />
              <span className="text-[11px] font-medium text-slate-700 truncate">
                {isProjectionWindow
                  ? 'Projeksiyon Ekranı - Canlı Yarışma ve Analiz'
                  : `${config.schoolTitle} - Bilgi Yarışması`}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
              <span>─</span>
              <span>□</span>
              <span>✕</span>
            </div>
          </div>

          {/* MainWindow.xaml UNIFIED Banner-Background Top Bar */}
          {activeScreen !== 'giris' && !isProjectionWindow && (
            <div
              style={UNIFIED_BANNER_BG_STYLE}
              className="px-6 py-3.5 border-y-2 border-[#D9A441] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={mebDataUrl}
                  alt="T.C. MEB Logosu"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 shrink-0 object-contain"
                />

                <img
                  src={schoolDataUrl}
                  alt="Zeytinlibahçe Ticaret MTAL Logosu"
                  referrerPolicy="no-referrer"
                  className="h-14 w-auto shrink-0 object-contain"
                />

                <div className="h-10 w-px bg-slate-500/70 shrink-0" />

                <div className="min-w-0">
                  <div className="text-xs font-bold tracking-wider text-[#FCD34D] leading-tight">
                    {config.topLabel}
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-white leading-tight tracking-tight truncate">
                    {config.schoolTitle}
                  </div>
                </div>

                <span className="hidden xl:inline-block rounded-md bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0">
                  {roleBadgeText}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeScreen === 'superadmin' && (
                  <button
                    type="button"
                    onClick={() => setActiveScreen('yonetici')}
                    className="rounded-md bg-[#334155] px-3.5 py-2 text-xs font-semibold text-[#A7F3D0] hover:bg-slate-600 whitespace-nowrap cursor-pointer"
                  >
                    Öğretmen Paneline Geç
                  </button>
                )}
                {activeScreen === 'yonetici' && (
                  <button
                    type="button"
                    onClick={() => setActiveScreen('superadmin')}
                    className="rounded-md bg-[#334155] px-3.5 py-2 text-xs font-semibold text-[#A7F3D0] hover:bg-slate-600 whitespace-nowrap cursor-pointer"
                  >
                    Gizli Admin Paneline Dön
                  </button>
                )}
                <span className="rounded-md bg-[#2E6F40] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap">
                  Bağlı
                </span>
                <button
                  type="button"
                  onClick={() => setActiveScreen('giris')}
                  className="rounded-md border border-slate-400/70 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  Çıkış
                </button>
              </div>
            </div>
          )}

          {/* Active WPF Screen Content */}
          <div className="flex-1 p-5 overflow-y-auto flex flex-col relative">
            {/* 1. GİRİŞ EKRANI (Approved as-is!) */}
            {activeScreen === 'giris' && (
              <div className="flex-1 flex items-center justify-center py-6">
                <div className="w-full max-w-[560px] rounded-xl border border-[#E2E8F0] bg-white overflow-hidden shadow-xs">
                  <div style={UNIFIED_BANNER_BG_STYLE} className="px-6 py-6 border-b-2 border-[#D9A441] text-center">
                    <div className="flex items-center justify-center gap-5 mb-3">
                      <img
                        src={mebDataUrl}
                        alt="MEB Logosu"
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 object-contain"
                      />
                      <div className="h-12 w-px bg-white/25" />
                      <img
                        src={schoolDataUrl}
                        alt="Okul Logosu"
                        referrerPolicy="no-referrer"
                        className="h-20 w-auto object-contain"
                      />
                    </div>
                    <p className="text-xs font-bold tracking-wider text-[#FCD34D]">
                      {config.topLabel}
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold text-white leading-snug">
                      {config.schoolTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">Gerçek Zamanlı Bilgi Yarışması</p>
                  </div>

                  <div className="p-7">
                    <div className="grid grid-cols-2 gap-2.5 mb-5">
                      <button
                        type="button"
                        onClick={() => setGirisMode('yarismaci')}
                        className={`rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          girisMode === 'yarismaci'
                            ? 'bg-[#2E6F40] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        Takım (Yarışmacı) Girişi
                      </button>
                      <button
                        type="button"
                        onClick={() => setGirisMode('yonetici')}
                        className={`rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          girisMode === 'yonetici'
                            ? 'bg-[#1E293B] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        Yönetici Girişi
                      </button>
                    </div>

                    {girisMode === 'yarismaci' ? (
                      <div className="space-y-3">
                        <div className="rounded-md border border-[#E2E8F0] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#2E6F40]">
                          Sunucu yerel ağda otomatik bulundu (192.168.1.50:5088)
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#1E293B] mb-1">Takım Adı</label>
                          <input
                            type="text"
                            defaultValue="11-A BİLİŞİM"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#1E293B] mb-1">Oda Kodu</label>
                          <input
                            type="text"
                            defaultValue="UAZR1"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveScreen('yarismaci')}
                          className="w-full rounded-lg bg-[#2E6F40] py-2.5 text-xs font-semibold text-white hover:bg-[#235732] cursor-pointer"
                        >
                          Yarışmaya Katıl
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                            Öğretmen / Gizli Admin Şifresi
                          </label>
                          <input
                            type="password"
                            defaultValue="ogretmen1!"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveScreen('yonetici')}
                            className="rounded-lg bg-[#2E6F40] py-2.5 text-xs font-semibold text-white hover:bg-[#235732] cursor-pointer"
                          >
                            Öğretmen Panelini Aç
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveScreen('superadmin')}
                            className="rounded-lg bg-[#1E293B] py-2.5 text-xs font-semibold text-white hover:bg-[#334155] cursor-pointer"
                          >
                            Gizli Admin Paneli
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. GİZLİ SÜPER ADMİN PANELİ */}
            {activeScreen === 'superadmin' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="rounded bg-[#1E293B] px-2.5 py-1 font-bold text-white">
                        HALİL TÜRKAN - GİZLİ ADMİN PANELİ
                      </span>
                      <span className="font-semibold text-slate-700">Oda: UAZR1</span>
                      <span className="font-semibold text-[#2E6F40]">{lastPingLabel}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      Ağdaki tüm açık bilgisayarları buradan anlık izleyebilir, odaya sokabilir ve tüm ekranları canlı
                      değiştirebilirsiniz.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfig({ ...DEFAULT_LOGO_CONFIG, includeBannerInExe: false })}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Fabrika Ayarlarına Döndür
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pingCounterRef.current += 1;
                        setLastPingLabel(`Tüm Cihazlara Uygulandı (#${pingCounterRef.current})`);
                      }}
                      className="rounded-lg bg-[#2E6F40] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#235732] cursor-pointer"
                    >
                      Tüm Açık Bilgisayarlara Anlık Uygula
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScreen('yonetici')}
                      className="rounded-lg bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#334155] cursor-pointer"
                    >
                      Öğretmen Paneline Geç →
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 border-b border-slate-200">
                  {(
                    [
                      [1, '1. Anlık Bağlantı Kontrol & Bilgisayarları Yönet'],
                      [2, '2. Sürüklenebilir Tasarım & Özelleştirme'],
                      [3, '3. Sistem Logları (Canlı Kayıtlar)'],
                    ] as [1 | 2 | 3, string][]
                  ).map(([tab, label]) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSuperAdminTab(tab)}
                      className={`rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                        superAdminTab === tab
                          ? 'border-slate-300 bg-white text-[#1E293B]'
                          : 'border-transparent bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {superAdminTab === 1 && (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 lg:col-span-7">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-[#1E293B]">
                          Ağdaki Açık Bilgisayarlar (Anlık Bağlantı Kontrolü)
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setLastPingLabel('Anlık Ping Tamamlandı · Ort: 2,5 ms')}
                            className="rounded-md bg-[#2E6F40] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#235732] cursor-pointer"
                          >
                            Anlık Ping / Yoklama Yap
                          </button>
                          <button
                            type="button"
                            onClick={() => setLastPingLabel('Liste Yenilendi · 4 Cihaz')}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Yenile
                          </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto border border-slate-200 rounded-md">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Bilgisayar Adı</th>
                              <th className="px-3 py-2 font-semibold">IP Adresi</th>
                              <th className="px-3 py-2 font-semibold">Açık Ekran</th>
                              <th className="px-3 py-2 font-semibold">Takım Adı</th>
                              <th className="px-3 py-2 font-semibold text-right">Ping (ms)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {SAMPLE_DEVICES.map((d) => (
                              <tr
                                key={d.name}
                                onClick={() => setSelectedDevice(d.name)}
                                className={`cursor-pointer ${
                                  selectedDevice === d.name ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="px-3 py-2 font-semibold text-slate-900">{d.name}</td>
                                <td className="px-3 py-2 font-mono text-slate-600">{d.ip}</td>
                                <td className="px-3 py-2 text-slate-700">{d.screen}</td>
                                <td className="px-3 py-2 text-slate-700">{d.team || '—'}</td>
                                <td className="px-3 py-2 font-mono text-right tabular-nums text-[#2E6F40] font-semibold">
                                  {d.ping}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 lg:col-span-5 space-y-4">
                      <h3 className="text-sm font-bold text-[#1E293B]">Uzaktan Bilgisayar Kontrolü</h3>

                      <div className="rounded-lg border border-slate-200 p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-slate-800">
                          1) Seçili Bilgisayara Takım Adı Ver ve Odaya Al ({selectedDevice})
                        </p>
                        <input
                          type="text"
                          placeholder="Takım adı yazın..."
                          className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="flex-1 rounded bg-[#2E6F40] py-1.5 text-xs font-semibold text-white hover:bg-[#235732] cursor-pointer"
                          >
                            Seçili PC'yi Odaya Sok
                          </button>
                          <button
                            type="button"
                            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Girişe Döndür
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 p-3.5 space-y-2">
                        <p className="text-xs font-bold text-slate-800">
                          2) Öğrenci Bilgisayarlarını Tam Ekran Kilitle
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            className="rounded bg-[#1E293B] py-1.5 text-xs font-semibold text-white hover:bg-[#334155] cursor-pointer"
                          >
                            Tam Ekran Kilitle
                          </button>
                          <button
                            type="button"
                            className="rounded border border-slate-300 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Kilidi Kaldır
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {superAdminTab === 2 && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4">
                    <h3 className="text-sm font-bold text-[#1E293B]">
                      Kurumsal Üst Bar ve Okul Adı Canlı Düzenleyici
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Üst Resmi İbare</label>
                        <input
                          type="text"
                          value={config.topLabel}
                          onChange={(e) => setConfig((p) => ({ ...p, topLabel: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Okulun Tam Adı</label>
                        <input
                          type="text"
                          value={config.schoolTitle}
                          onChange={(e) => setConfig((p) => ({ ...p, schoolTitle: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {superAdminTab === 3 && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 font-mono text-xs text-slate-700 space-y-1.5">
                    <div>[10:42:18] SİSTEM · Sunucu 5088 portunda SQLite WAL moduyla aktif.</div>
                    <div>[10:42:17] BAĞLANTI · LAB1-PC01 (11-A BİLİŞİM) odaya katıldı.</div>
                    <div>[10:42:17] BAĞLANTI · LAB1-PC02 (11-B MUHASEBE) odaya katıldı.</div>
                    <div>[10:42:15] TEMA · Birleşik banner arka planlı üst bar ve net okul arması yüklendi.</div>
                  </div>
                )}
              </div>
            )}

            {/* 3. ÖĞRETMEN YÖNETİM PANELİ — GERÇEK EXE İLE BİREBİR 4 SEKME */}
            {activeScreen === 'yonetici' && (
              <div className="flex-1 flex flex-col gap-3" style={{ fontFamily: `${selectedFont}, sans-serif` }}>
                {/* WPF TabControl Header Strip */}
                <div className="flex flex-wrap items-end gap-0.5 border-b border-slate-300">
                  {(
                    [
                      [1, '1. Soruları Hazırla'],
                      [2, '2. Yarışmayı Başlat ve Yönet'],
                      [3, '3. Sonuçlar ve Rapor'],
                      [4, '4. Görünüm ve Yazı Boyutu (Punto)'],
                    ] as [1 | 2 | 3 | 4, string][]
                  ).map(([tabId, label]) => {
                    const active = yoneticiTab === tabId;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setYoneticiTab(tabId)}
                        className={`px-4 py-2 text-xs font-semibold border border-b-0 rounded-t-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white border-slate-300 text-[#0F172A] -mb-px pb-2.5 z-10'
                            : 'bg-[#E2E8F0] border-slate-300 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* SEKME 1: 1. Soruları Hazırla */}
                {yoneticiTab === 1 && (
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[600px]">
                    {/* Sol Kart: Soru Ekle / Düzenle */}
                    <form
                      onSubmit={handleAddQuestion}
                      className="lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col gap-2.5 overflow-y-auto max-h-[660px]"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          {editingQuestionId !== null ? 'Soruyu Düzenle' : 'Soru Ekle / Düzenle'}
                        </h3>
                        {editingQuestionId !== null && (
                          <span className="text-[11px] font-semibold text-amber-700">Düzenleme Modu</span>
                        )}
                      </div>

                      {questionNotice && (
                        <div
                          className="rounded-lg border px-3 py-2 text-xs font-semibold"
                          style={{
                            borderColor: `${activeTheme.primary}44`,
                            backgroundColor: activeTheme.softBg,
                            color: activeTheme.primary,
                          }}
                        >
                          {questionNotice}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Soru Metni</label>
                        <textarea
                          rows={3}
                          value={newQText}
                          onChange={(e) => setNewQText(e.target.value)}
                          placeholder="Soru metnini buraya yazın..."
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Resim Ekle (İsteğe Bağlı)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly
                            value={newImageName || 'Resim seçilmedi'}
                            className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs text-slate-500"
                          />
                          <label className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                            Resim Seç
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setNewImageName(file.name);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setNewImageName('')}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            Temizle
                          </button>
                        </div>
                      </div>

                      {(
                        [
                          ['A Şıkkı', newOptA, setNewOptA],
                          ['B Şıkkı', newOptB, setNewOptB],
                          ['C Şıkkı', newOptC, setNewOptC],
                          ['D Şıkkı', newOptD, setNewOptD],
                          ['E Şıkkı', newOptE, setNewOptE],
                        ] as [string, string, React.Dispatch<React.SetStateAction<string>>][]
                      ).map(([label, value, setter]) => (
                        <div key={label}>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
                          <input
                            type="text"
                            value={value}
                            onChange={(e) => setter(e.target.value)}
                            placeholder={label === 'E Şıkkı' ? 'İsteğe bağlı 5. şık' : ''}
                            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                          />
                        </div>
                      ))}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Doğru Şık</label>
                          <select
                            value={newCorrect}
                            onChange={(e) => setNewCorrect(e.target.value as OptionKey)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                          >
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                            <option value="E">E</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Süre (sn)</label>
                          <input
                            type="number"
                            min={5}
                            max={180}
                            value={newDuration}
                            onChange={(e) => setNewDuration(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Puan</label>
                          <input
                            type="number"
                            min={10}
                            step={10}
                            value={newPoints}
                            onChange={(e) => setNewPoints(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-mono tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          style={{ backgroundColor: activeTheme.primary }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {editingQuestionId !== null ? 'Değişiklikleri Kaydet' : 'Soruyu Kaydet'}
                        </button>
                        <button
                          type="button"
                          onClick={handleClearQuestionForm}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          Formu Temizle
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setQuestionNotice('Örnek Excel şablonu masaüstüne indirilecek (.xlsx).');
                            setTimeout(() => setQuestionNotice(null), 2600);
                          }}
                          className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Örnek Excel İndir
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQuestionNotice('Excel (.xlsx) dosyasından toplu soru aktarımı EXE üzerinde aktiftir.');
                            setTimeout(() => setQuestionNotice(null), 2600);
                          }}
                          className="rounded-lg bg-[#1E293B] py-2 text-xs font-semibold text-white hover:bg-[#334155] cursor-pointer"
                        >
                          Excel&apos;den Soru Yükle
                        </button>
                      </div>
                    </form>

                    {/* Sağ Kart: Eklenen Sorular Listesi */}
                    <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          Eklenen Sorular Listesi ({questions.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setQuestionNotice('Soru listesi sunucudan yenilendi.');
                            setTimeout(() => setQuestionNotice(null), 2000);
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Listeyi Yenile
                        </button>
                      </div>

                      <div className="space-y-2.5 overflow-y-auto max-h-[580px] pr-1">
                        {questions.map((q, idx) => {
                          const isActive = idx === activeQuestionIdx;
                          const opts = q.options.E?.trim()
                            ? (['A', 'B', 'C', 'D', 'E'] as OptionKey[])
                            : (['A', 'B', 'C', 'D'] as OptionKey[]);
                          return (
                            <div
                              key={q.id}
                              className="rounded-lg border p-3.5 space-y-2 transition-colors"
                              style={{
                                borderColor: isActive ? activeTheme.primary : '#E2E8F0',
                                backgroundColor: isActive ? activeTheme.softBg : '#F8FAFC',
                              }}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#0F172A] leading-snug">
                                    <span className="font-mono text-slate-500 mr-1.5">Soru {idx + 1}.</span>
                                    {q.text}
                                  </p>
                                  {q.imageName && (
                                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                      Görsel: {q.imageName}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleEditQuestion(q)}
                                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Düzenle
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveQuestionIdx(idx);
                                      setSecondsLeft(q.durationSec);
                                    }}
                                    style={{
                                      backgroundColor: isActive ? activeTheme.primary : '#1E293B',
                                    }}
                                    className="rounded px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                                  >
                                    {isActive ? 'Aktif Soru' : 'Seç'}
                                  </button>
                                  {questions.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteQuestion(q.id)}
                                      className="rounded border border-slate-300 bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                                      title="Soruyu Sil"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                                {opts.map((letter) => (
                                  <div
                                    key={letter}
                                    className={`rounded border px-2 py-1 truncate ${
                                      q.correct === letter
                                        ? 'border-emerald-300 bg-white font-bold text-emerald-800'
                                        : 'border-slate-200 bg-white text-slate-600'
                                    }`}
                                  >
                                    {letter}) {q.options[letter]}
                                  </div>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-slate-600">
                                <span className="font-bold" style={{ color: activeTheme.primary }}>
                                  Doğru: {q.correct}
                                </span>
                                <span>·</span>
                                <span>Süre: {q.durationSec} sn</span>
                                <span>·</span>
                                <span>Puan: {q.points}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* SEKME 2: 2. Yarışmayı Başlat ve Yönet */}
                {yoneticiTab === 2 && (
                  <div className="flex-1 flex flex-col gap-4">
                    {/* Üst Oda ve Tur Kontrol Barı */}
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className="rounded-lg px-3.5 py-2 font-mono text-sm font-extrabold tracking-wide"
                            style={{ backgroundColor: activeTheme.softBg, color: activeTheme.primary }}
                          >
                            ODA KODU: {roomCode}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 tabular-nums">
                            İşaretleyen: {answeredCount} / {teams.length} Takım
                          </span>
                          <span className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 font-mono tabular-nums">
                            Kalan Süre: {secondsLeft} sn
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setProjeksiyonTab(1);
                            setActiveScreen('projeksiyon');
                          }}
                          className="rounded-lg bg-[#1E293B] px-4 py-2 text-xs font-bold text-white hover:bg-[#334155] cursor-pointer"
                        >
                          Projeksiyon Ekranını Aç (2. Ekran)
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0F172A]">
                            {roundPhase === 'idle'
                              ? 'Henüz soru başlatılmadı.'
                              : roundPhase === 'open'
                                ? `Soru ${activeQuestionIdx + 1} / ${questions.length} aktif · Takımlar cevaplıyor (${secondsLeft} sn)`
                                : `Soru ${activeQuestionIdx + 1} / ${questions.length} tamamlandı · Doğru Şık: ${currentQuestion.correct}`}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            1) Oda kodunu takımlarla paylaşın. &nbsp;2) Sağ üstten Projeksiyon Ekranını açın. &nbsp;3) Soruyu Başlat&apos;a tıklayın.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCreateNewRoom}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Yeni Oda Aç
                          </button>
                          <button
                            type="button"
                            onClick={handleStartRound}
                            style={{ backgroundColor: activeTheme.primary }}
                            className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                          >
                            Soruyu Başlat
                          </button>
                          <button
                            type="button"
                            onClick={handleEndRound}
                            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Süreyi Bitir
                          </button>
                          <button
                            type="button"
                            onClick={handleNextQuestion}
                            style={{ backgroundColor: activeTheme.primary }}
                            className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                          >
                            Sonraki Soruya Geç
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleEndRound();
                              setYoneticiTab(3);
                            }}
                            className="rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Yarışmayı Bitir
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Alt 2 Sütun: Odaya Katılan Takımlar + Son Tur Şık Dağılımı & Ağdaki Bağlı Bilgisayarlar */}
                    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* Sol: Odaya Katılan Takımlar */}
                      <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-[#0F172A]">Odaya Katılan Takımlar</h3>
                          <span className="text-xs font-semibold text-slate-500">
                            Toplam {teams.length} Takım Bağlı
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {teams.map((t) => {
                            const isCorrect = roundPhase === 'ended' && t.pickedOption === currentQuestion.correct;
                            const isWrong =
                              roundPhase === 'ended' && t.pickedOption !== null && t.pickedOption !== currentQuestion.correct;
                            return (
                              <div
                                key={t.name}
                                className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 ${
                                  isCorrect
                                    ? 'border-emerald-300 bg-emerald-50/60'
                                    : isWrong
                                      ? 'border-red-200 bg-red-50/50'
                                      : t.answered
                                        ? 'border-blue-200 bg-blue-50/40'
                                        : 'border-slate-200 bg-[#F8FAFC]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-extrabold text-[#0F172A] truncate">
                                    #{t.rank} {t.name}
                                  </p>
                                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                                    {roundPhase === 'ended'
                                      ? t.pickedOption
                                        ? `İşaretledi: ${t.pickedOption} (${isCorrect ? 'Doğru' : 'Yanlış'}) · ${t.time}`
                                        : 'Boş Bıraktı'
                                      : t.answered
                                        ? `Cevap Gönderdi (${t.pickedOption}) · ${t.time}`
                                        : 'Cevap Bekleniyor...'}
                                  </p>
                                </div>
                                <span
                                  className="font-mono text-sm font-extrabold tabular-nums shrink-0"
                                  style={{ color: activeTheme.primary }}
                                >
                                  {t.score} p
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Sağ: Son Tur Şık Dağılımı + Ağdaki Bağlı Bilgisayarlar */}
                      <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-4">
                        <div className="space-y-2.5">
                          <h3 className="text-sm font-bold text-[#0F172A]">Son Tur Şık Dağılımı</h3>
                          <div className="space-y-1.5">
                            {activeOptionKeys.map((letter) => {
                              const count = optionCounts[letter];
                              const pct = teams.length > 0 ? Math.round((count / teams.length) * 100) : 0;
                              const isCorrect = currentQuestion.correct === letter;
                              return (
                                <div key={letter} className="flex items-center gap-2 text-xs">
                                  <span
                                    className={`w-6 text-center font-mono font-bold ${
                                      isCorrect ? 'text-emerald-700' : 'text-slate-700'
                                    }`}
                                  >
                                    {letter}
                                  </span>
                                  <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all"
                                      style={{
                                        width: `${pct}%`,
                                        backgroundColor: isCorrect ? activeTheme.primary : '#64748B',
                                      }}
                                    />
                                  </div>
                                  <span className="w-12 text-right font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                                    {count} ({pct}%)
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col gap-2 pt-2 border-t border-slate-200">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[#0F172A]">Ağdaki Bağlı Bilgisayarlar</h4>
                            <button
                              type="button"
                              onClick={() => {
                                pingCounterRef.current += 1;
                                setLastPingLabel(`Yoklama OK (#${pingCounterRef.current})`);
                              }}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Yokla
                            </button>
                          </div>

                          <div className="flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] divide-y divide-slate-200 overflow-y-auto max-h-[260px]">
                            {SAMPLE_DEVICES.map((d) => (
                              <div key={d.name} className="px-3 py-2.5 flex items-center justify-between gap-2 bg-white">
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#0F172A] truncate">{d.name}</p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {d.ip} · {d.team || d.screen}
                                  </p>
                                </div>
                                <span
                                  className="font-mono text-[11px] font-bold tabular-nums shrink-0"
                                  style={{ color: activeTheme.primary }}
                                >
                                  {d.ping} ms
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SEKME 3: 3. Sonuçlar ve Rapor */}
                {yoneticiTab === 3 && (
                  <div className="flex-1 flex flex-col gap-4">
                    {/* Üst Podyum + Rapor Butonları */}
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-[300px]">
                        {[0, 1, 2].map((idx) => {
                          const team = sortedTeams[idx];
                          return (
                            <div
                              key={idx}
                              className="rounded-lg border px-4 py-3"
                              style={{
                                borderColor: idx === 0 ? `${activeTheme.primary}44` : '#E2E8F0',
                                backgroundColor: idx === 0 ? activeTheme.softBg : '#F8FAFC',
                              }}
                            >
                              <p
                                className="text-[11px] font-extrabold tracking-wide"
                                style={{ color: idx === 0 ? activeTheme.primary : '#475569' }}
                              >
                                {idx + 1}. TAKIM
                              </p>
                              <p className="mt-1 text-sm font-extrabold text-[#0F172A] truncate">
                                {team ? `${team.name} · ${team.score} p` : '-'}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setProjeksiyonTab(2);
                            setActiveScreen('projeksiyon');
                          }}
                          className="rounded-lg bg-[#1E293B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#334155] cursor-pointer"
                        >
                          2. Pencerede Analiz Aç
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Yenile
                        </button>
                        <button
                          type="button"
                          style={{ backgroundColor: activeTheme.primary }}
                          className="rounded-lg px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                        >
                          Excel Raporu İndir
                        </button>
                        <button
                          type="button"
                          className="rounded-lg bg-[#1E293B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#334155] cursor-pointer"
                        >
                          JPG Sonuç Tablosu İndir
                        </button>
                      </div>
                    </div>

                    {/* Alt 2 Tablo: Genel Takım Sıralaması + Soru Bazlı Başarı Oranları */}
                    <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-3">
                        <h3 className="text-sm font-bold text-[#0F172A]">Genel Takım Sıralaması</h3>
                        <div className="flex-1 rounded-md border border-slate-200 overflow-hidden bg-[#F1F5F9]">
                          <table className="w-full text-left text-xs bg-white">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                              <tr>
                                <th className="px-3 py-2 font-semibold">Takım Adı</th>
                                <th className="px-3 py-2 font-semibold text-center">Doğru</th>
                                <th className="px-3 py-2 font-semibold text-center">Yanlış</th>
                                <th className="px-3 py-2 font-semibold text-center">Boş</th>
                                <th className="px-3 py-2 font-semibold text-right">Puan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {sortedTeams.map((t) => (
                                <tr key={t.name} className="hover:bg-slate-50">
                                  <td className="px-3 py-2.5 font-bold text-slate-900">{t.name}</td>
                                  <td className="px-3 py-2.5 text-center font-mono text-emerald-700 font-semibold">
                                    {t.correctCount}
                                  </td>
                                  <td className="px-3 py-2.5 text-center font-mono text-red-600 font-semibold">
                                    {t.wrongCount}
                                  </td>
                                  <td className="px-3 py-2.5 text-center font-mono text-slate-500">{t.blankCount}</td>
                                  <td
                                    className="px-3 py-2.5 text-right font-mono font-extrabold tabular-nums"
                                    style={{ color: activeTheme.primary }}
                                  >
                                    {t.score}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-3">
                        <h3 className="text-sm font-bold text-[#0F172A]">Soru Bazlı Başarı Oranları</h3>
                        <div className="flex-1 rounded-md border border-slate-200 overflow-hidden bg-[#F1F5F9]">
                          <table className="w-full text-left text-xs bg-white">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                              <tr>
                                <th className="px-3 py-2 font-semibold w-12">Tur</th>
                                <th className="px-3 py-2 font-semibold">Soru</th>
                                <th className="px-3 py-2 font-semibold text-center w-16">Doğru</th>
                                <th className="px-3 py-2 font-semibold text-right w-20">Başarı %</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {questions.map((q, idx) => {
                                const correctTeams = idx === activeQuestionIdx
                                  ? teams.filter((t) => t.pickedOption === q.correct).length
                                  : Math.max(1, teams.length - (idx % 2) - 1);
                                const rate = Math.round((correctTeams / Math.max(1, teams.length)) * 100);
                                return (
                                  <tr key={q.id} className="hover:bg-slate-50">
                                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-600">#{idx + 1}</td>
                                    <td className="px-3 py-2.5 text-slate-800 max-w-[280px] truncate">{q.text}</td>
                                    <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-800">
                                      {correctTeams}/{teams.length}
                                    </td>
                                    <td
                                      className="px-3 py-2.5 text-right font-mono font-extrabold tabular-nums"
                                      style={{ color: activeTheme.primary }}
                                    >
                                      %{rate}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SEKME 4: 4. Görünüm ve Yazı Boyutu (Punto) */}
                {yoneticiTab === 4 && (
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Sol: Tema Rengi, Yazı Tipi ve Yarışma Ayarları */}
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
                      <h3 className="text-sm font-bold text-[#0F172A]">Tema Rengi, Yazı Tipi ve Yarışma Ayarları</h3>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Hazır Renk Teması Seçin
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {THEME_PRESETS.map((preset) => {
                            const selected = activeTheme.id === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setActiveTheme(preset)}
                                style={{ backgroundColor: preset.primary }}
                                className={`rounded-md px-3.5 py-2 text-xs font-bold text-white cursor-pointer transition-transform ${
                                  selected ? 'ring-2 ring-offset-2 ring-slate-800' : 'opacity-90 hover:opacity-100'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Yazı Tipi (Font)</label>
                        <select
                          value={selectedFont}
                          onChange={(e) => setSelectedFont(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-slate-900"
                        >
                          <option value="Segoe UI">Segoe UI</option>
                          <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                          <option value="Calibri">Calibri</option>
                          <option value="Arial">Arial</option>
                          <option value="Tahoma">Tahoma</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Yarışma Başlığı</label>
                        <input
                          type="text"
                          value={quizTitle}
                          onChange={(e) => setQuizTitle(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs text-slate-900"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Varsayılan Soru Süresi (sn)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={180}
                            value={defaultDuration}
                            onChange={(e) => setDefaultDuration(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Varsayılan Soru Puanı
                          </label>
                          <input
                            type="number"
                            min={10}
                            step={10}
                            value={defaultPoints}
                            onChange={(e) => setDefaultPoints(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-mono tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-1">
                        <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={speedBonusEnabled}
                            onChange={(e) => setSpeedBonusEnabled(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#2E6F40]"
                          />
                          Hızlı doğru cevap veren takımlara ek hız puanı ver
                        </label>
                        <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allowOptionChange}
                            onChange={(e) => setAllowOptionChange(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#2E6F40]"
                          />
                          Soru süresi bitmeden yarışmacılar şık değiştirebilsin
                        </label>
                        <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={soundEffectsEnabled}
                            onChange={(e) => setSoundEffectsEnabled(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#2E6F40]"
                          />
                          Başlangıç/Bitiş Zil Sesi ve Geri Sayım Gerilim Melodisi çal
                        </label>
                      </div>
                    </div>

                    {/* Sağ: Ekran ve Projeksiyon Yazı Boyutları (Punto / pt) */}
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5">
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        Ekran ve Projeksiyon Yazı Boyutları (Punto / pt)
                      </h3>

                      {appearanceSavedNotice && (
                        <div
                          className="rounded-lg border px-3 py-2 text-xs font-semibold"
                          style={{
                            borderColor: `${activeTheme.primary}44`,
                            backgroundColor: activeTheme.softBg,
                            color: activeTheme.primary,
                          }}
                        >
                          {appearanceSavedNotice}
                        </div>
                      )}

                      <div className="space-y-4">
                        {(
                          [
                            ['Projeksiyon Soru Yazı Boyutu', projQuestionPt, setProjQuestionPt, 18, 48],
                            ['Projeksiyon Takım Kartı Boyutu', projTeamCardPt, setProjTeamCardPt, 13, 30],
                            ['Projeksiyon Analiz Tablosu Boyutu', projTablePt, setProjTablePt, 12, 26],
                            ['Öğrenci Ekranı Soru Boyutu', studentQuestionPt, setStudentQuestionPt, 16, 36],
                            ['Öğrenci Ekranı Şık Boyutu', studentOptionPt, setStudentOptionPt, 13, 28],
                          ] as [string, number, React.Dispatch<React.SetStateAction<number>>, number, number][]
                        ).map(([label, val, setter, min, max]) => (
                          <div key={label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800">{label}</span>
                              <span
                                className="font-mono font-extrabold tabular-nums"
                                style={{ color: activeTheme.primary }}
                              >
                                {val} pt
                              </span>
                            </div>
                            <input
                              type="range"
                              min={min}
                              max={max}
                              value={val}
                              onChange={(e) => setter(Number(e.target.value))}
                              className="w-full accent-[#2E6F40] cursor-pointer"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAppearanceSavedNotice(
                              'Ayarlar kaydedildi ve Yarışmacı + Projeksiyon ekranlarına canlı uygulandı!'
                            );
                            setTimeout(() => setAppearanceSavedNotice(null), 2800);
                          }}
                          style={{ backgroundColor: activeTheme.primary }}
                          className="flex-1 rounded-lg py-2.5 text-xs font-bold text-white hover:opacity-95 cursor-pointer"
                        >
                          Ayarları Kaydet ve Açık Ekranlara Uygula
                        </button>
                        <button
                          type="button"
                          onClick={handleResetFontSizes}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          Varsayılan Boyutlar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. YARIŞMACI EKRANI (+3pt Büyütülmüş Kartlar & Punto Ayarlarına Canlı Bağlı!) */}
            {activeScreen === 'yarismaci' && (
              <div
                className="flex-1 flex items-center justify-center py-4"
                style={{ fontFamily: `${selectedFont}, sans-serif` }}
              >
                <div className="w-full max-w-[980px] rounded-2xl border-2 border-[#CBD5E1] bg-white p-9 sm:p-10 space-y-7 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <span className="text-base font-extrabold text-[#1E293B]">
                      Soru {activeQuestionIdx + 1} / {questions.length} · {currentQuestion.points} Puan
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-500">Kalan Süre</span>
                      <span
                        className="rounded-lg border px-4 py-1.5 font-mono text-2xl font-extrabold tabular-nums"
                        style={{
                          backgroundColor: activeTheme.softBg,
                          borderColor: `${activeTheme.primary}44`,
                          color: activeTheme.primary,
                        }}
                      >
                        00:{String(secondsLeft).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  <h2
                    className="font-extrabold text-[#0F172A] leading-snug"
                    style={{ fontSize: `${Math.round(studentQuestionPt * 1.15)}px` }}
                  >
                    {currentQuestion.text}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeOptionKeys.map((letter) => {
                      const isPicked = selectedOption === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => {
                            if (answerSubmitted && !allowOptionChange) return;
                            setSelectedOption(letter);
                            setAnswerSubmitted(false);
                          }}
                          style={
                            isPicked
                              ? { borderColor: activeTheme.primary, backgroundColor: activeTheme.softBg }
                              : undefined
                          }
                          className={`flex items-center gap-4 rounded-xl border-2 px-6 py-5 text-left font-bold transition-colors cursor-pointer ${
                            isPicked
                              ? 'text-[#1E293B]'
                              : 'border-slate-200 bg-[#F8FAFC] text-slate-800 hover:border-slate-300 hover:bg-white'
                          }`}
                        >
                          <span
                            style={{ backgroundColor: isPicked ? activeTheme.primary : '#1E293B' }}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg font-extrabold text-white"
                          >
                            {letter}
                          </span>
                          <span
                            className="leading-snug"
                            style={{ fontSize: `${studentOptionPt}px` }}
                          >
                            {currentQuestion.options[letter]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200">
                    <span className="text-base font-semibold text-slate-600">
                      {answerSubmitted
                        ? `Cevabınız (${selectedOption} şıkkı) sunucuya kaydedildi.`
                        : selectedOption
                          ? `Seçili şık: ${selectedOption}`
                          : 'Lütfen bir şık seçin'}
                    </span>
                    <button
                      type="button"
                      onClick={handleContestantSubmit}
                      disabled={!selectedOption}
                      style={{ backgroundColor: activeTheme.primary }}
                      className="rounded-xl px-8 py-3.5 text-base font-extrabold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
                    >
                      {answerSubmitted ? 'Cevap Gönderildi ✓' : 'Cevabı Gönder'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 5. PROJEKSİYON EKRANI — TUR AÇIKKEN DEV GERİ SAYIM + GİZLİ SORU / TUR BİTİNCE SORU + TAKIM SEÇİMLERİ */}
            {isProjectionWindow && (
              <div
                className="flex-1 flex flex-col gap-4 relative"
                style={{ fontFamily: `${selectedFont}, sans-serif` }}
              >
                {/* Subtle centered school logo watermark */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={schoolDataUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-[420px] max-w-[60%] opacity-[0.06] select-none"
                  />
                </div>

                {/* Symmetrical Institutional Projection Banner (School Crest Left · Enlarged Title & Quiz Name Center · Enlarged MEB Logo Right) */}
                <div
                  style={UNIFIED_BANNER_BG_STYLE}
                  className="relative z-10 rounded-xl border-2 border-[#D9A441] px-7 py-5 grid grid-cols-1 md:grid-cols-[150px_1fr_150px] items-center gap-5"
                >
                  {/* Left: Enlarged School Crest */}
                  <div className="flex items-center justify-center md:justify-start">
                    <img
                      src={schoolDataUrl}
                      alt="Okul Logosu"
                      referrerPolicy="no-referrer"
                      className="h-20 sm:h-24 w-auto object-contain shrink-0"
                    />
                  </div>

                  {/* Center: +3-4pt Enlarged Official Title & Clear Competition Name */}
                  <div className="text-center min-w-0 px-2">
                    <p className="text-[15px] font-extrabold tracking-[0.14em] text-[#FCD34D] leading-snug">
                      {config.topLabel}
                    </p>
                    <h1 className="mt-1 text-[24px] lg:text-[26px] font-extrabold text-white leading-tight tracking-tight">
                      {config.schoolTitle}
                    </h1>
                    <p className="mt-2 inline-block rounded-md bg-white/10 border border-[#D9A441]/40 px-4 py-1 text-[17px] font-extrabold tracking-wide text-[#FEF08A]">
                      {quizTitle}
                    </p>
                  </div>

                  {/* Right: Symmetrically Enlarged MEB Logo */}
                  <div className="flex items-center justify-center md:justify-end">
                    <img
                      src={mebDataUrl}
                      alt="MEB Logosu"
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 sm:h-24 sm:w-24 object-contain shrink-0"
                    />
                  </div>
                </div>

                {/* Clean Stage Control Bar (Room Code + Live Phase Switcher + Leaderboard Toggle) */}
                <div className="relative z-10 rounded-xl border border-[#CBD5E1] bg-white/95 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold tracking-wider text-slate-500">ODA KODU</span>
                    <span className="rounded-lg bg-[#0F172A] px-4 py-1 font-mono text-xl font-extrabold tracking-widest text-[#FACC15]">
                      {roomCode}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 p-1">
                      <button
                        type="button"
                        onClick={handleStartRound}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          roundPhase === 'open'
                            ? 'bg-[#F59E0B] text-[#0F172A]'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Soru Açık (Sayaç)
                      </button>
                      <button
                        type="button"
                        onClick={handleEndRound}
                        style={roundPhase === 'ended' ? { backgroundColor: activeTheme.primary } : undefined}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          roundPhase === 'ended' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Soru Bitti (Sonuç)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setProjeksiyonTab(projeksiyonTab === 1 ? 2 : 1)}
                      style={{ backgroundColor: activeTheme.primary }}
                      className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 whitespace-nowrap cursor-pointer"
                    >
                      {projeksiyonTab === 1 ? 'Liderlik Tablosu' : 'Canlı Tur Ekranı'}
                    </button>
                  </div>
                </div>

                {/* Bright, Airy Main Projection Card */}
                <div className="relative z-10 flex-1 rounded-xl border border-[#E2E8F0] bg-white/95 p-7 flex flex-col justify-between shadow-xs gap-6">
                  {projeksiyonTab === 1 ? (
                    <>
                      {/* Top Status Row */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
                        <span className="text-base font-extrabold text-[#1E293B]">
                          {roundPhase === 'open'
                            ? `Soru ${activeQuestionIdx + 1} / ${questions.length} · Takımlar Cevaplıyor (Soru Kopya Koruması İçin Gizli)`
                            : roundPhase === 'idle'
                              ? `Oda Hazır (${roomCode}) · Öğretmen Soruyu Başlatmayı Bekliyor`
                              : `Soru ${activeQuestionIdx + 1} / ${questions.length} · Süre Doldu · Doğru Cevap: ${currentQuestion.correct} Şıkkı`}
                        </span>
                        <div className="flex items-center gap-3">
                          {roundPhase === 'open' && (
                            <button
                              type="button"
                              onClick={() => setTimerRunning((r) => !r)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                              {timerRunning ? 'Duraklat' : 'Devam Et'}
                            </button>
                          )}
                          <span
                            className="font-mono text-sm font-bold tabular-nums"
                            style={{ color: activeTheme.primary }}
                          >
                            Cevaplayan: {answeredCount} / {teams.length} Takım
                          </span>
                        </div>
                      </div>

                      {/* CENTER STAGE: Giant Countdown while Round is Open — OR Revealed Question & Correct Answer after Round Ends */}
                      {roundPhase !== 'ended' ? (
                        <div className="py-6 flex flex-col items-center justify-center text-center space-y-5">
                          <div className="rounded-2xl bg-[#0F172A] border-4 border-[#F59E0B] px-16 py-8 shadow-md min-w-[340px]">
                            <p className="text-xs font-extrabold tracking-[0.22em] text-[#FDE68A] mb-2">
                              {roundPhase === 'idle' ? 'BAŞLAMAYA HAZIR' : 'KALAN SÜRE'}
                            </p>
                            <div className="font-mono text-[108px] leading-none font-extrabold tabular-nums text-[#FACC15]">
                              {secondsLeft}
                              <span className="text-3xl font-bold text-[#FDE68A] ml-2">sn</span>
                            </div>
                          </div>

                          <div className="w-full max-w-xl space-y-2">
                            <div className="h-3.5 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full transition-all duration-500"
                                style={{ width: `${timerPct}%`, backgroundColor: activeTheme.primary }}
                              />
                            </div>
                            <p className="text-sm font-semibold text-slate-600">
                              Süre tamamlandığında soru, şıklar ve takımların işaretlediği cevaplar ekranda açılacaktır.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="py-3 text-center">
                          <h2
                            className="font-extrabold text-[#0F172A] max-w-4xl mx-auto leading-snug"
                            style={{ fontSize: `${projQuestionPt}px` }}
                          >
                            {currentQuestion.text}
                          </h2>
                          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-3xl mx-auto text-left">
                            {activeOptionKeys.map((letter) => {
                              const isCorrect = currentQuestion.correct === letter;
                              return (
                                <div
                                  key={letter}
                                  className={`flex items-center justify-between gap-3 rounded-xl border-2 px-5 py-3.5 ${
                                    isCorrect
                                      ? 'border-[#16A34A] bg-[#ECFDF5]'
                                      : 'border-slate-200 bg-[#F8FAFC]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <span
                                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base font-extrabold text-white ${
                                        isCorrect ? 'bg-[#16A34A]' : 'bg-[#1E293B]'
                                      }`}
                                    >
                                      {letter}
                                    </span>
                                    <span className="text-lg font-bold text-[#1E293B] truncate">
                                      {currentQuestion.options[letter]}
                                    </span>
                                  </div>
                                  {isCorrect && (
                                    <span className="text-xs font-extrabold text-[#16A34A] whitespace-nowrap shrink-0">
                                      ✓ DOĞRU CEVAP
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* BOTTOM TEAM CARDS (Minimal & Large: Team Name Only · Question Points · Simple Option + Doğru/Yanlış) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-slate-200">
                        {teams.map((t) => {
                          const isCorrectPick =
                            roundPhase === 'ended' && t.pickedOption === currentQuestion.correct;
                          const isWrongPick =
                            roundPhase === 'ended' &&
                            t.pickedOption !== null &&
                            t.pickedOption !== currentQuestion.correct;
                          const questionEarnedPoints = isCorrectPick ? currentQuestion.points : 0;

                          const cardClasses =
                            roundPhase !== 'ended'
                              ? t.answered
                                ? 'border-[#2563EB] bg-blue-50/70'
                                : 'border-amber-300 bg-amber-50/60'
                              : isCorrectPick
                                ? 'border-[#16A34A] bg-[#ECFDF5]'
                                : isWrongPick
                                  ? 'border-red-300 bg-red-50/70'
                                  : 'border-slate-300 bg-slate-50';

                          return (
                            <div
                              key={t.name}
                              className={`rounded-xl border-2 px-5 py-4.5 flex flex-col justify-between gap-3.5 transition-colors ${cardClasses}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p
                                  className="font-extrabold text-[#0F172A] truncate leading-tight"
                                  style={{ fontSize: `${Math.max(17, projTeamCardPt + 1)}px` }}
                                >
                                  {t.name}
                                </p>
                                <span
                                  className={`font-mono font-extrabold tabular-nums shrink-0 leading-none ${
                                    roundPhase !== 'ended'
                                      ? 'text-slate-400'
                                      : isCorrectPick
                                        ? 'text-[#15803D]'
                                        : isWrongPick
                                          ? 'text-[#DC2626]'
                                          : 'text-slate-500'
                                  }`}
                                  style={{ fontSize: `${Math.max(22, projTeamCardPt + 5)}px` }}
                                >
                                  {roundPhase === 'ended'
                                    ? isCorrectPick
                                      ? `+${questionEarnedPoints}`
                                      : '0'
                                    : '—'}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 min-h-[36px]">
                                {roundPhase !== 'ended' ? (
                                  <span
                                    className={`text-base font-extrabold ${
                                      t.answered ? 'text-[#1D4ED8]' : 'text-amber-700'
                                    }`}
                                  >
                                    {t.answered ? 'Cevapladı' : 'Bekleniyor'}
                                  </span>
                                ) : t.pickedOption ? (
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-lg font-extrabold text-white ${
                                        isCorrectPick ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                                      }`}
                                    >
                                      {t.pickedOption}
                                    </span>
                                    <span
                                      className={`text-lg font-extrabold ${
                                        isCorrectPick ? 'text-[#15803D]' : 'text-[#DC2626]'
                                      }`}
                                    >
                                      {isCorrectPick ? 'Doğru ✓' : 'Yanlış ✕'}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-lg font-extrabold text-slate-500">Boş</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between gap-6">
                      {/* Üst Bölüm: Soru Bazlı Puan Matrisi (Yeşil Doğru / Kırmızı Yanlış, # Yok) */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-xl font-extrabold text-[#0F172A]">Soru Bazlı Puan Tablosu</h2>
                          <div className="flex items-center gap-4 text-xs font-bold">
                            <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                              <span className="h-3 w-3 rounded-sm bg-[#16A34A]" /> Doğru
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                              <span className="h-3 w-3 rounded-sm bg-[#DC2626]" /> Yanlış / Boş
                            </span>
                          </div>
                        </div>

                        <div
                          className="overflow-x-auto rounded-xl border-2 border-slate-200 bg-white"
                          style={{ fontSize: `${Math.max(15, projTablePt)}px` }}
                        >
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#0F172A] text-white">
                                <th className="px-5 py-3.5 font-extrabold tracking-wide">Takım</th>
                                {questions.map((q, idx) => (
                                  <th
                                    key={q.id}
                                    className="px-4 py-3.5 text-center font-extrabold tracking-wide whitespace-nowrap"
                                  >
                                    Soru {idx + 1}
                                  </th>
                                ))}
                                <th className="px-5 py-3.5 text-right font-extrabold tracking-wide whitespace-nowrap">
                                  Toplam
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {sortedTeams.map((t) => (
                                <tr key={t.name} className="hover:bg-slate-50/80 transition-colors">
                                  <td className="px-5 py-3.5 font-extrabold text-[#0F172A] whitespace-nowrap">
                                    {t.name}
                                  </td>
                                  {questions.map((q) => {
                                    const cell = t.questionHistory[q.id];
                                    const isCorrect = cell?.status === 'correct';
                                    const isWrongOrBlank = cell && cell.status !== 'correct';
                                    return (
                                      <td key={q.id} className="px-3 py-2.5 text-center">
                                        {isCorrect ? (
                                          <span className="inline-flex min-w-[74px] items-center justify-center rounded-lg border-2 border-[#16A34A] bg-[#DCFCE7] px-3 py-1.5 font-mono font-extrabold tabular-nums text-[#15803D]">
                                            +{cell.points}
                                          </span>
                                        ) : isWrongOrBlank ? (
                                          <span className="inline-flex min-w-[74px] items-center justify-center rounded-lg border-2 border-[#DC2626] bg-[#FEE2E2] px-3 py-1.5 font-mono font-extrabold tabular-nums text-[#B91C1C]">
                                            0
                                          </span>
                                        ) : (
                                          <span className="inline-flex min-w-[74px] items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono font-bold text-slate-400">
                                            —
                                          </span>
                                        )}
                                      </td>
                                    );
                                  })}
                                  <td
                                    className="px-5 py-3.5 text-right font-mono text-lg font-extrabold tabular-nums whitespace-nowrap"
                                    style={{ color: activeTheme.primary }}
                                  >
                                    {t.score} p
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Alt Bölüm: 2 - 1 - 3 Şeklinde Kürsü Sıralaması (3 Kutu) */}
                      <div className="pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end max-w-4xl mx-auto">
                          {/* SOL KUTU: 2. TAKIM */}
                          <div className="order-2 md:order-1 rounded-2xl border-2 border-slate-300 bg-gradient-to-b from-slate-50 to-slate-100 px-6 py-5 text-center shadow-xs min-h-[146px] flex flex-col justify-center">
                            <span className="mx-auto inline-flex items-center justify-center rounded-lg bg-slate-600 px-3.5 py-1 text-sm font-extrabold text-white">
                              2. SIRADA
                            </span>
                            <p className="mt-3 text-xl font-extrabold text-[#0F172A] truncate">
                              {sortedTeams[1]?.name ?? '—'}
                            </p>
                            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-slate-700">
                              {sortedTeams[1] ? `${sortedTeams[1].score} Puan` : '—'}
                            </p>
                          </div>

                          {/* ORTA KUTU: 1. TAKIM (En Yüksek Şampiyon Kutusu) */}
                          <div className="order-1 md:order-2 rounded-2xl border-2 border-[#D9A441] bg-gradient-to-b from-[#FEF9C3] via-[#ECFDF5] to-white px-6 py-7 text-center shadow-md min-h-[184px] flex flex-col justify-center">
                            <span className="mx-auto inline-flex items-center justify-center rounded-lg bg-[#D9A441] px-4 py-1.5 text-base font-extrabold text-[#0F172A]">
                              1. ŞAMPİYON
                            </span>
                            <p className="mt-3.5 text-2xl font-extrabold text-[#0F172A] truncate">
                              {sortedTeams[0]?.name ?? '—'}
                            </p>
                            <p
                              className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums"
                              style={{ color: activeTheme.primary }}
                            >
                              {sortedTeams[0] ? `${sortedTeams[0].score} Puan` : '—'}
                            </p>
                          </div>

                          {/* SAĞ KUTU: 3. TAKIM */}
                          <div className="order-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 to-orange-50/70 px-6 py-4 text-center shadow-xs min-h-[126px] flex flex-col justify-center">
                            <span className="mx-auto inline-flex items-center justify-center rounded-lg bg-amber-700 px-3.5 py-1 text-sm font-extrabold text-white">
                              3. SIRADA
                            </span>
                            <p className="mt-2.5 text-lg font-extrabold text-[#0F172A] truncate">
                              {sortedTeams[2]?.name ?? '—'}
                            </p>
                            <p className="mt-1 font-mono text-xl font-extrabold tabular-nums text-amber-800">
                              {sortedTeams[2] ? `${sortedTeams[2].score} Puan` : '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right-aligned Developer Signature matching MainWindow.xaml */}
          <div className="px-5 py-2 text-right text-[16px] font-semibold text-[#64748B] bg-transparent relative z-10">
            Developed by Halil Türkan
          </div>
        </div>
      </main>
    </div>
  );
};
