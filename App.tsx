import React, { useState, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Stethoscope, 
  FlaskConical, 
  FileText, 
  Mic, 
  Plus, 
  Send, 
  Upload, 
  AlertTriangle,
  Info,
  X,
  Languages,
  Loader2,
  StopCircle,
  User,
  Bell,
  Sparkles,
  Save
} from 'lucide-react';
import { AppView, Medication, ChatMessage, InteractionResult, LanguageCode, SUPPORTED_LANGUAGES, UserProfile } from './types';
import { MedicationCard } from './components/MedicationCard';
import { checkSymptoms, checkDrugInteractions, analyzeMedicalDocument, transcribeAudio, generateHealthAdvice } from './services/geminiService';
import { LiveSession } from './components/LiveSession';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import ReactMarkdown from 'react-markdown';

// Mock Initial Data
const INITIAL_MEDS: Medication[] = [
  { id: '1', name: 'Amoxicillin', dosage: '500mg', frequency: '3x Daily', time: '08:00', takenToday: true },
  { id: '2', name: 'Lisinopril', dosage: '10mg', frequency: 'Daily', time: '09:00', takenToday: false },
  { id: '3', name: 'Vitamin D3', dosage: '2000IU', frequency: 'Daily', time: '09:00', takenToday: false },
];

const COLORS = ['#10b981', '#e2e8f0'];

// UI Translations
const TRANSLATIONS = {
  en: {
    dashboard: "Dashboard",
    symptoms: "Symptom Check",
    interactions: "Drug Interactions",
    documents: "Analyze Docs",
    live: "Live Consultant",
    profile: "Profile",
    greeting: "Hello",
    remaining: "medications remaining today",
    symptomPlaceholder: "Describe your symptoms...",
    checkInteractions: "Check Interactions",
    analyze: "Analyze",
    upload: "Upload Medical Document",
    start: "Start Conversation",
    listening: "Listening...",
    uploadPrompt: "Take a picture of your lab results, prescription, or doctor's note.",
    todaySchedule: "Today's Schedule",
    adherence: "Adherence Today",
    addMed: "Add Medication",
    saveProfile: "Save Profile",
    getAdvice: "Get AI Health Advice",
    adviceTitle: "AI Health Plan & Advice",
    name: "Full Name",
    age: "Age",
    conditions: "Chronic Conditions",
    allergies: "Allergies",
    medName: "Medication Name",
    medDosage: "Dosage (e.g. 500mg)",
    medTime: "Time (e.g. 14:00)",
    save: "Save",
    cancel: "Cancel",
    notificationsOn: "Notifications Enabled",
    notificationsOff: "Enable Notifications"
  },
  uz: {
    dashboard: "Boshqaruv",
    symptoms: "Belgilarni Tekshirish",
    interactions: "Dorilar Ta'siri",
    documents: "Hujjat Tahlili",
    live: "Jonli Maslahat",
    profile: "Profil",
    greeting: "Salom",
    remaining: "ta dori qoldi bugun",
    symptomPlaceholder: "Belgilarni tasvirlang...",
    checkInteractions: "Tekshirish",
    analyze: "Tahlil qilish",
    upload: "Tibbiy hujjatni yuklash",
    start: "Suhbatni boshlash",
    listening: "Eshitilyapti...",
    uploadPrompt: "Laboratoriya natijalari, retsept yoki shifokor xulosasini rasmga olib yuklang.",
    todaySchedule: "Bugungi jadval",
    adherence: "Bugungi ko'rsatkich",
    addMed: "Dori qo'shish",
    saveProfile: "Profilni saqlash",
    getAdvice: "AI Maslahat olish",
    adviceTitle: "AI Sog'liqni Saqlash Rejasi",
    name: "Ism Familiya",
    age: "Yosh",
    conditions: "Surunkali kasalliklar",
    allergies: "Allergiyalar",
    medName: "Dori nomi",
    medDosage: "Doza (msl. 500mg)",
    medTime: "Vaqt (msl. 14:00)",
    save: "Saqlash",
    cancel: "Bekor qilish",
    notificationsOn: "Xabarnoma yoqilgan",
    notificationsOff: "Xabarnomani yoqish"
  },
  ru: {
    dashboard: "Дашборд",
    symptoms: "Симптомы",
    interactions: "Взаимодействие",
    documents: "Документы",
    live: "Живая Консультация",
    profile: "Профиль",
    greeting: "Привет",
    remaining: "лекарств осталось",
    symptomPlaceholder: "Опишите симптомы...",
    checkInteractions: "Проверить",
    analyze: "Анализировать",
    upload: "Загрузить документ",
    start: "Начать разговор",
    listening: "Слушаю...",
    uploadPrompt: "Сфотографируйте результаты анализов, рецепт или заключение врача.",
    todaySchedule: "Расписание на сегодня",
    adherence: "Соблюдение режима",
    addMed: "Добавить лекарство",
    saveProfile: "Сохранить профиль",
    getAdvice: "Получить совет ИИ",
    adviceTitle: "План здоровья от ИИ",
    name: "ФИО",
    age: "Возраст",
    conditions: "Хронические заболевания",
    allergies: "Аллергии",
    medName: "Название лекарства",
    medDosage: "Дозировка",
    medTime: "Время",
    save: "Сохранить",
    cancel: "Отмена",
    notificationsOn: "Уведомления включены",
    notificationsOff: "Включить уведомления"
  },
  tr: {
    dashboard: "Panel",
    symptoms: "Belirti Kontrolü",
    interactions: "İlaç Etkileşimi",
    documents: "Belgeler",
    live: "Canlı Danışman",
    profile: "Profil",
    greeting: "Merhaba",
    remaining: "ilaç kaldı",
    symptomPlaceholder: "Belirtileri tarif edin...",
    checkInteractions: "Kontrol Et",
    analyze: "Analiz Et",
    upload: "Tıbbi Belge Yükle",
    start: "Konuşmayı Başlat",
    listening: "Dinliyor...",
    uploadPrompt: "Laboratuvar sonuçlarının, reçetenin veya doktor notunun fotoğrafını çekin.",
    todaySchedule: "Bugünkü Program",
    adherence: "Bugünkü Uyum",
    addMed: "İlaç Ekle",
    saveProfile: "Profili Kaydet",
    getAdvice: "Yapay Zeka Tavsiyesi",
    adviceTitle: "Yapay Zeka Sağlık Planı",
    name: "Ad Soyad",
    age: "Yaş",
    conditions: "Kronik Rahatsızlıklar",
    allergies: "Alerjiler",
    medName: "İlaç Adı",
    medDosage: "Dozaj",
    medTime: "Zaman",
    save: "Kaydet",
    cancel: "İptal",
    notificationsOn: "Bildirimler Açık",
    notificationsOff: "Bildirimleri Aç"
  },
  ar: { dashboard: "لوحة القيادة", symptoms: "فحص الأعراض", interactions: "تفاعلات الدواء", documents: "تحليل المستندات", live: "مستشار مباشر", profile: "الملف الشخصي", greeting: "مرحباً", remaining: "الأدوية المتبقية", symptomPlaceholder: "صف أعراضك...", checkInteractions: "تحقق", analyze: "تحليل", upload: "تحميل مستند طبي", start: "ابدأ المحادثة", listening: "يستمع...", uploadPrompt: "التقط صورة لنتائج المختبر أو الوصفة الطبية أو ملاحظة الطبيب.", todaySchedule: "جدول اليوم", adherence: "الالتزام اليوم", addMed: "إضافة دواء", saveProfile: "حفظ الملف الشخصي", getAdvice: "نصيحة الذكاء الاصطناعي", adviceTitle: "خطة الصحة الذكية", name: "الاسم الكامل", age: "العمر", conditions: "الأمراض المزمنة", allergies: "الحساسية", medName: "اسم الدواء", medDosage: "الجرعة", medTime: "الوقت", save: "حفظ", cancel: "إلغاء", notificationsOn: "الإشعارات مفعلة", notificationsOff: "تفعيل الإشعارات" },
  de: { dashboard: "Dashboard", symptoms: "Symptome", interactions: "Wechselwirkungen", documents: "Dokumente", live: "Live-Berater", profile: "Profil", greeting: "Hallo", remaining: "Medikamente übrig", symptomPlaceholder: "Beschreiben Sie Ihre Symptome...", checkInteractions: "Prüfen", analyze: "Analysieren", upload: "Dokument hochladen", start: "Gespräch beginnen", listening: "Zuhören...", uploadPrompt: "Machen Sie ein Foto Ihrer Laborergebnisse, Ihres Rezepts oder Ihrer ärztlichen Notiz.", todaySchedule: "Heutiger Zeitplan", adherence: "Einhaltung heute", addMed: "Medikament hinzufügen", saveProfile: "Profil speichern", getAdvice: "KI-Rat einholen", adviceTitle: "KI-Gesundheitsplan", name: "Vollständiger Name", age: "Alter", conditions: "Chronische Erkrankungen", allergies: "Allergien", medName: "Medikamentenname", medDosage: "Dosierung", medTime: "Zeit", save: "Speichern", cancel: "Abbrechen", notificationsOn: "Benachrichtigungen an", notificationsOff: "Benachrichtigungen einschalten" },
  es: { dashboard: "Panel", symptoms: "Síntomas", interactions: "Interacciones", documents: "Documentos", live: "Consultor en vivo", profile: "Perfil", greeting: "Hola", remaining: "medicamentos restantes", symptomPlaceholder: "Describa sus síntomas...", checkInteractions: "Comprobar", analyze: "Analizar", upload: "Subir documento", start: "Iniciar conversación", listening: "Escuchando...", uploadPrompt: "Tome una foto de sus resultados de laboratorio, receta o nota del médico.", todaySchedule: "Horario de hoy", adherence: "Cumplimiento hoy", addMed: "Añadir medicamento", saveProfile: "Guardar perfil", getAdvice: "Obtener consejo IA", adviceTitle: "Plan de salud IA", name: "Nombre completo", age: "Edad", conditions: "Enfermedades crónicas", allergies: "Alergias", medName: "Nombre del medicamento", medDosage: "Dosis", medTime: "Hora", save: "Guardar", cancel: "Cancelar", notificationsOn: "Notificaciones activadas", notificationsOff: "Activar notificaciones" },
  zh: { dashboard: "仪表板", symptoms: "症状检查", interactions: "药物相互作用", documents: "文档分析", live: "实时咨询", profile: "个人资料", greeting: "你好", remaining: "今日剩余药物", symptomPlaceholder: "描述您的症状...", checkInteractions: "检查", analyze: "分析", upload: "上传医疗文件", start: "开始对话", listening: "聆听中...", uploadPrompt: "拍下您的化验单、处方或医生证明。", todaySchedule: "今日日程", adherence: "今日依从性", addMed: "添加药物", saveProfile: "保存资料", getAdvice: "获取AI建议", adviceTitle: "AI健康计划", name: "全名", age: "年龄", conditions: "慢性疾病", allergies: "过敏", medName: "药物名称", medDosage: "剂量", medTime: "时间", save: "保存", cancel: "取消", notificationsOn: "通知已开启", notificationsOff: "开启通知" },
};

export default function App() {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>('uz');
  
  // Data State
  const [medications, setMedications] = useState<Medication[]>(INITIAL_MEDS);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '',
    age: '',
    conditions: '',
    allergies: ''
  });

  // Feature States
  const [messages, setMessages] = useState<ChatMessage[]>([{role: 'model', text: 'Hello! I am Darmon AI. Describe your symptoms, and I will try to help.'}]);
  const [inputSymptom, setInputSymptom] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [interactionDrugs, setInteractionDrugs] = useState<string[]>(['', '']);
  const [interactionResult, setInteractionResult] = useState<string | null>(null);
  const [checkingInteraction, setCheckingInteraction] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docAnalysis, setDocAnalysis] = useState<string | null>(null);
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  
  // Health Advice State
  const [healthAdvice, setHealthAdvice] = useState<string | null>(null);
  const [gettingAdvice, setGettingAdvice] = useState(false);

  // Add Medication Modal State
  const [showAddMed, setShowAddMed] = useState(false);
  const [newMed, setNewMed] = useState({ name: '', dosage: '', time: '' });

  // Notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[selectedLanguage];

  // --- Effects ---
  
  // Notification Timer
  useEffect(() => {
    if (!notificationsEnabled) return;

    const checkReminders = setInterval(() => {
      const now = new Date();
      const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
      
      medications.forEach(med => {
        if (!med.takenToday && med.time === currentTime) {
          new Notification("Darmon AI Reminder", {
            body: `Time to take ${med.name} (${med.dosage})`,
            icon: "/icon.png" // Placeholder
          });
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(checkReminders);
  }, [medications, notificationsEnabled]);

  // Request Notification Permissions
  const requestNotificationPermission = () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications");
    } else {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          setNotificationsEnabled(true);
        }
      });
    }
  };

  // --- Handlers ---

  const toggleMedication = (id: string) => {
    setMedications(meds => meds.map(m => 
      m.id === id ? { ...m, takenToday: !m.takenToday } : m
    ));
  };

  const handleAddMedication = () => {
    if (!newMed.name || !newMed.time) return;
    const med: Medication = {
      id: Date.now().toString(),
      name: newMed.name,
      dosage: newMed.dosage,
      time: newMed.time,
      frequency: 'Daily',
      takenToday: false
    };
    setMedications(prev => [...prev, med]);
    setNewMed({ name: '', dosage: '', time: '' });
    setShowAddMed(false);
  };

  const handleGetHealthAdvice = async () => {
    setGettingAdvice(true);
    const advice = await generateHealthAdvice(userProfile, medications, selectedLanguage);
    setHealthAdvice(advice);
    setGettingAdvice(false);
  };

  const handleSymptomSubmit = async () => {
    if (!inputSymptom.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', text: inputSymptom };
    setMessages(prev => [...prev, userMsg]);
    setInputSymptom('');
    setIsTyping(true);

    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);

    const response = await checkSymptoms(userMsg.text, messages.map(m => `${m.role}: ${m.text}`), selectedLanguage);
    
    setIsTyping(false);
    setMessages(prev => [...prev, { role: 'model', text: response }]);
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsTyping(true);
          const text = await transcribeAudio(base64Audio, audioBlob.type, selectedLanguage);
          if (text) {
             setInputSymptom(prev => prev + (prev ? " " : "") + text);
          }
          setIsTyping(false);
        };
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (e) {
      console.error("Mic error", e);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleInteractionCheck = async () => {
    const drugsToCheck = interactionDrugs.filter(d => d.trim().length > 0);
    if (drugsToCheck.length < 2) return;
    setCheckingInteraction(true);
    try {
      const result = await checkDrugInteractions(drugsToCheck, selectedLanguage);
      setInteractionResult(result);
    } catch (e) {
      setInteractionResult("Failed to check interactions.");
    }
    setCheckingInteraction(false);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setDocFile(e.target.files[0]);
      setDocAnalysis(null);
    }
  };

  const handleDocAnalyze = async () => {
    if (!docFile) return;
    setAnalyzingDoc(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const result = await analyzeMedicalDocument(base64String, docFile.type, selectedLanguage);
        setDocAnalysis(result);
        setAnalyzingDoc(false);
      };
      reader.readAsDataURL(docFile);
    } catch (e) {
      setDocAnalysis("Error analyzing document.");
      setAnalyzingDoc(false);
    }
  };

  // --- Render Functions ---

  const renderDashboard = () => {
    const takenCount = medications.filter(m => m.takenToday).length;
    const totalCount = medications.length;
    const percentage = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 100;
    const data = [
      { name: 'Taken', value: takenCount },
      { name: 'Remaining', value: totalCount - takenCount },
    ];

    return (
      <div className="space-y-6 animate-fade-in relative">
        <header className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t.greeting}, {userProfile.name || 'User'}</h1>
            <p className="text-slate-500">{totalCount - takenCount} {t.remaining}.</p>
          </div>
          <div className="flex gap-2">
            <button 
               onClick={requestNotificationPermission}
               className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${notificationsEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
            >
              <Bell size={18} />
              <span className="text-sm font-medium">{notificationsEnabled ? t.notificationsOn : t.notificationsOff}</span>
            </button>
            <button 
              onClick={() => setShowAddMed(true)}
              className="bg-emerald-600 text-white px-4 py-2 rounded-full hover:bg-emerald-700 transition shadow-lg shadow-emerald-200 flex items-center gap-2"
            >
              <Plus size={20} />
              <span className="hidden md:inline">{t.addMed}</span>
            </button>
          </div>
        </header>

        {healthAdvice && (
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-100 mb-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3 text-emerald-800">
               <Sparkles size={20} />
               <h3 className="font-bold text-lg">{t.adviceTitle}</h3>
            </div>
             <div className="prose prose-emerald prose-sm max-w-none">
                <ReactMarkdown>{healthAdvice}</ReactMarkdown>
             </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Adherence Chart */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">{t.adherence}</h3>
            <div className="h-40 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-slate-800">{percentage}%</span>
              </div>
            </div>
          </div>

          {/* Meds List */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">{t.todaySchedule}</h3>
            {medications.length === 0 && <p className="text-slate-400 text-sm italic p-4">No medications added.</p>}
            {medications.map(med => (
              <MedicationCard key={med.id} med={med} onToggle={toggleMedication} />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderProfile = () => (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
       <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-4 mb-6">
             <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                <User size={32} />
             </div>
             <h2 className="text-2xl font-bold text-slate-900">{t.profile}</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.name}</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  value={userProfile.name}
                  onChange={e => setUserProfile({...userProfile, name: e.target.value})}
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.age}</label>
                <input 
                  type="number" 
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  value={userProfile.age}
                  onChange={e => setUserProfile({...userProfile, age: e.target.value})}
                />
             </div>
             <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.conditions}</label>
                <textarea 
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none h-24"
                  value={userProfile.conditions}
                  onChange={e => setUserProfile({...userProfile, conditions: e.target.value})}
                  placeholder="e.g. Diabetes, Hypertension"
                />
             </div>
             <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.allergies}</label>
                <textarea 
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none h-24"
                  value={userProfile.allergies}
                  onChange={e => setUserProfile({...userProfile, allergies: e.target.value})}
                  placeholder="e.g. Penicillin, Peanuts"
                />
             </div>
          </div>
          
          <div className="mt-8 flex justify-end gap-4">
             <button 
               onClick={handleGetHealthAdvice}
               disabled={gettingAdvice}
               className="px-6 py-3 rounded-lg border border-emerald-600 text-emerald-600 font-medium hover:bg-emerald-50 flex items-center gap-2"
             >
                {gettingAdvice ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
                {t.getAdvice}
             </button>
             <button 
               className="px-6 py-3 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 flex items-center gap-2 shadow-lg shadow-emerald-200"
               onClick={() => setView(AppView.DASHBOARD)}
             >
                <Save size={20} />
                {t.saveProfile}
             </button>
          </div>
       </div>

       {healthAdvice && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
             <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
               <Sparkles className="text-emerald-500" /> 
               {t.adviceTitle}
             </h3>
             <div className="prose prose-emerald max-w-none">
                <ReactMarkdown>{healthAdvice}</ReactMarkdown>
             </div>
          </div>
       )}
    </div>
  );

  const renderSymptoms = () => (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl ${
              msg.role === 'user' 
                ? 'bg-emerald-600 text-white rounded-br-none' 
                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
            }`}>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown>
                  {msg.text}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
             <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-bl-none shadow-sm flex gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
             </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="p-4 bg-white border-t border-slate-200">
        <div className="flex gap-2">
          {/* Voice Record Button */}
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
              isRecording ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
          </button>
          
          <input
            type="text"
            className="flex-1 border border-slate-300 rounded-full px-6 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder={t.symptomPlaceholder}
            value={inputSymptom}
            onChange={(e) => setInputSymptom(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSymptomSubmit()}
          />
          <button 
            onClick={handleSymptomSubmit}
            className="bg-emerald-600 text-white w-12 h-12 rounded-full flex items-center justify-center hover:bg-emerald-700 transition"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );

  const renderInteractions = () => (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FlaskConical className="text-rose-500" />
          {t.interactions}
        </h2>
        <div className="space-y-4">
          {interactionDrugs.map((drug, idx) => (
            <div key={idx} className="flex gap-2">
              <input 
                type="text"
                placeholder={`Medication ${idx + 1}`}
                className="flex-1 p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-rose-200 focus:border-rose-400 outline-none"
                value={drug}
                onChange={(e) => {
                  const newDrugs = [...interactionDrugs];
                  newDrugs[idx] = e.target.value;
                  setInteractionDrugs(newDrugs);
                }}
              />
              {interactionDrugs.length > 2 && (
                <button onClick={() => setInteractionDrugs(d => d.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-500">
                  <X size={20} />
                </button>
              )}
            </div>
          ))}
          <button 
            onClick={() => setInteractionDrugs(prev => [...prev, ''])}
            className="text-sm text-emerald-600 font-medium hover:underline flex items-center gap-1"
          >
            <Plus size={16} /> {t.addMed}
          </button>

          <button
            onClick={handleInteractionCheck}
            disabled={checkingInteraction || interactionDrugs.filter(d => d.trim()).length < 2}
            className="w-full bg-rose-600 text-white py-3 rounded-lg font-semibold hover:bg-rose-700 disabled:opacity-50 transition mt-4"
          >
            {checkingInteraction ? 'Analyzing...' : t.checkInteractions}
          </button>
        </div>
      </div>

      {interactionResult && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 animate-fade-in">
          <h3 className="font-semibold text-lg mb-2">Analysis Result</h3>
          <div className="prose prose-rose prose-sm max-w-none">
            <ReactMarkdown>{interactionResult}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );

  const renderDocuments = () => (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center">
        <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600">
          <Upload size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">{t.upload}</h2>
        <p className="text-slate-500 mb-6">{t.uploadPrompt}</p>
        
        <label className="block">
          <span className="sr-only">Choose file</span>
          <input 
            type="file" 
            accept="image/*"
            onChange={handleDocUpload}
            className="block w-full text-sm text-slate-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-full file:border-0
              file:text-sm file:font-semibold
              file:bg-amber-50 file:text-amber-700
              hover:file:bg-amber-100
            "
          />
        </label>

        {docFile && (
          <div className="mt-6 flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200 text-left">
             <span className="text-sm font-medium truncate max-w-[200px]">{docFile.name}</span>
             <button 
              onClick={handleDocAnalyze}
              disabled={analyzingDoc}
              className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-amber-700 disabled:opacity-50"
             >
               {analyzingDoc ? 'Analyzing...' : t.analyze}
             </button>
          </div>
        )}
      </div>

      {docAnalysis && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 animate-fade-in">
          <div className="flex items-start gap-3">
            <FileText className="text-amber-600 shrink-0 mt-1" />
            <div className="prose prose-amber prose-sm max-w-none">
              <ReactMarkdown>{docAnalysis}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const SidebarItem = ({ view: item_view, icon: Icon, label }: { view: AppView, icon: any, label: string }) => (
    <button 
      onClick={() => setView(item_view)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition font-medium ${
        view === item_view 
          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200' 
          : 'text-slate-500 hover:bg-slate-100'
      }`}
    >
      <Icon size={20} />
      <span className="hidden md:inline">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row max-w-7xl mx-auto">
      {/* Sidebar Navigation */}
      <aside className="md:w-64 bg-white border-r border-slate-100 flex-shrink-0 flex flex-col h-auto md:h-screen sticky top-0 z-10">
        <div className="p-6 flex items-center gap-3 text-emerald-600">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold">D</div>
          <span className="font-bold text-xl tracking-tight text-slate-900">Darmon AI</span>
        </div>
        
        {/* Language Selector in Sidebar */}
        <div className="px-4 mb-4">
          <div className="relative">
            <Languages className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <select 
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value as LanguageCode)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block pl-9 p-2.5 appearance-none cursor-pointer hover:bg-slate-100 transition"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 pb-4 overflow-x-auto md:overflow-visible flex md:flex-col">
          <SidebarItem view={AppView.DASHBOARD} icon={LayoutDashboard} label={t.dashboard} />
          <SidebarItem view={AppView.PROFILE} icon={User} label={t.profile} />
          <SidebarItem view={AppView.SYMPTOMS} icon={Stethoscope} label={t.symptoms} />
          <SidebarItem view={AppView.INTERACTIONS} icon={FlaskConical} label={t.interactions} />
          <SidebarItem view={AppView.DOCUMENTS} icon={FileText} label={t.documents} />
          <div className="pt-4 mt-auto hidden md:block border-t border-slate-100">
             <SidebarItem view={AppView.LIVE_CONSULT} icon={Mic} label={t.live} />
          </div>
          {/* Mobile only icon for Live */}
          <button 
             onClick={() => setView(AppView.LIVE_CONSULT)}
             className={`md:hidden flex items-center gap-3 px-4 py-3 rounded-xl transition font-medium whitespace-nowrap ${
              view === AppView.LIVE_CONSULT ? 'bg-emerald-600 text-white' : 'text-slate-500'
             }`}
          >
            <Mic size={20} />
            <span>Live</span>
          </button>
        </nav>

        <div className="p-4 hidden md:block">
          <div className="bg-emerald-50 p-4 rounded-xl">
            <h4 className="text-sm font-bold text-emerald-900 mb-1 flex items-center gap-2"><Info size={14} /> Disclaimer</h4>
            <p className="text-xs text-emerald-700 leading-relaxed">
              Darmon AI provides information, not medical advice.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 overflow-x-hidden relative">
        {view === AppView.DASHBOARD && renderDashboard()}
        {view === AppView.PROFILE && renderProfile()}
        {view === AppView.SYMPTOMS && renderSymptoms()}
        {view === AppView.INTERACTIONS && renderInteractions()}
        {view === AppView.DOCUMENTS && renderDocuments()}
        {view === AppView.LIVE_CONSULT && <LiveSession language={selectedLanguage} />}

        {/* Add Medication Modal */}
        {showAddMed && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
               <h3 className="text-xl font-bold mb-4">{t.addMed}</h3>
               <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{t.medName}</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={newMed.name}
                      onChange={e => setNewMed({...newMed, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{t.medDosage}</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={newMed.dosage}
                      onChange={e => setNewMed({...newMed, dosage: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{t.medTime}</label>
                    <input 
                      type="time" 
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={newMed.time}
                      onChange={e => setNewMed({...newMed, time: e.target.value})}
                    />
                  </div>
               </div>
               <div className="flex gap-3 mt-6 justify-end">
                  <button onClick={() => setShowAddMed(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium">{t.cancel}</button>
                  <button onClick={handleAddMedication} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700">{t.save}</button>
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}