/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload } from 'lucide-react';
import { ICONS, CATEGORIES as INITIAL_CATEGORIES, TIPS, Category, Word } from './constants';
import { auth, db, storage } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Auth } from './Auth';
import { TherapistDashboard } from './TherapistDashboard';
import { VideoRecorder } from './VideoRecorder';

const DB_NAME = 'TkatAppDB';
const STORE_NAME = 'videos';

function openDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocalVideo(wordId: string, file: File | Blob) {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, wordId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.error('Failed to save to idb:', e);
  }
}

async function loadAllLocalVideos(): Promise<Record<string, string>> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      const valsReq = tx.objectStore(STORE_NAME).getAll();
      
      tx.oncomplete = () => {
        const vids: Record<string, string> = {};
        const keys = req.result as string[];
        const blobs = valsReq.result as Blob[];
        keys.forEach((k, i) => {
          if (blobs[i]) {
            vids[k] = URL.createObjectURL(blobs[i]);
          }
        });
        resolve(vids);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.error('Failed to load from idb:', e);
    return {};
  }
}

type Page = 'home' | 'learn' | 'progress' | 'tips' | 'parent' | 'autism' | 'speech_therapy' | 'analysis' | 'therapist' | 'live';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [showRecorder, setShowRecorder] = useState<{wordId: string} | null>(null);

  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [speechCatFilter, setSpeechCatFilter] = useState<string>('all');
  const [activeWord, setActiveWord] = useState<Word | null>(null);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [videoFinished, setVideoFinished] = useState(false);
  const [videoErrorWords, setVideoErrorWords] = useState<Set<string>>(new Set());
  const [practiceStep, setPracticeStep] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [stats, setStats] = useState({
    stars: 12,
    learnedWords: 8,
    accuracy: 75,
    streak: 3
  });
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [monitoringStatus, setMonitoringStatus] = useState<'normal' | 'medium' | 'high'>('normal');
  const [heartRate, setHeartRate] = useState(78);
  const [activityLevel, setActivityLevel] = useState(2);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [uploadedVideos, setUploadedVideos] = useState<Record<string, string>>({});
  const [loadingUpload, setLoadingUpload] = useState<string | null>(null);

  // Admin/Parent state
  const [newWord, setNewWord] = useState({
    ar: '',
    en: '',
    emoji: '',
    catId: INITIAL_CATEGORIES[0].id,
    lips: '',
    lipsEn: '',
    videoUrl: ''
  });

  useEffect(() => {
    // Load offline cached videos first
    loadAllLocalVideos().then(vids => {
      setUploadedVideos(prev => ({ ...prev, ...vids }));
    });

    let customVideosUnsubscribe: (() => void) | undefined;
    
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const docSnap = await getDoc(doc(db, 'users', u.uid));
          let queryId = u.uid;
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserRole(data.role);
            if (data.role === 'child' && data.parentId) {
              queryId = data.parentId;
            }
          } else {
            // Create a default user doc for new Google Login visitors
            await setDoc(doc(db, 'users', u.uid), {
              role: 'visitor',
              createdAt: Date.now(),
              email: u.email || ''
            });
            setUserRole('visitor');
          }

          // Fetch custom videos from global publicVideos collection
          const q = query(collection(db, 'publicVideos'));
          customVideosUnsubscribe = onSnapshot(q, (snapshot) => {
            const vids: Record<string, string> = {};
            snapshot.docs.forEach(d => {
              vids[d.data().wordId] = d.data().url;
            });
            setUploadedVideos(prev => ({ ...vids, ...prev }));
            // remove any error markers for these words
            setVideoErrorWords(prev => {
              const next = new Set(prev);
              snapshot.docs.forEach(d => next.delete(d.data().wordId));
              return next;
            });
          });
        } catch (e) {
          console.error(e);
        }
      } else {
        setUserRole(null);
        setUploadedVideos({});
        if (customVideosUnsubscribe) customVideosUnsubscribe();
      }
      setLoadingAuth(false);
    });
    return () => {
      unsubscribe();
      if (customVideosUnsubscribe) customVideosUnsubscribe();
    };
  }, []);

  const t = useCallback((ar: string, en: string) => (lang === 'ar' ? ar : en), [lang]);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
      utterance.rate = 0.8;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleRecord = () => {
    if (activeWord) {
      setShowRecorder({ wordId: activeWord.id });
    }
  };

  const handleCustomVideoUpload = async (file: File, wordId: string) => {
    if (!user) return;
    setLoadingUpload(wordId);
    try {
      // 1. Save locally so it's instantly available and survives refresh
      await saveLocalVideo(wordId, file);
      const localUrl = URL.createObjectURL(file);
      setUploadedVideos(prev => ({ ...prev, [wordId]: localUrl }));
      setVideoErrorWords(prev => {
        const next = new Set(prev);
        next.delete(wordId);
        return next;
      });

      // 2. Determine target user ID
      let targetUid = user.uid;
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.role === 'child' && data.parentId) {
          targetUid = data.parentId;
        }
      }

      // 3. Upload to Firebase Storage
      const storageRef = ref(storage, `customVideos/public/${wordId}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      // 4. Save metadata to Firestore inside public global collection
      await setDoc(doc(db, `publicVideos/${wordId}`), {
        wordId,
        url,
        createdAt: Date.now()
      });
    } catch (err) {
      console.error('Error uploading custom video:', err);
      // Optional: Inform the user that cloud upload failed but local is saved
      // alert('فشل رفع الفيديو لجميع الأجهزة، لكن تم حفظه على هذا الجهاز مؤقتاً.');
    } finally {
      setLoadingUpload(null);
    }
  };

  const handlePlayVideo = () => {
    if (!activeWord) return;
    
    setIsPlayingVideo(true);
    setVideoFinished(false);
    
    const hasError = videoErrorWords.has(activeWord.id);
    const videoSrc = uploadedVideos[activeWord.id] || activeWord.videoUrl;
    
    // Play real video if exists and hasn't errored (or if we have a locally uploaded video)
    if (videoSrc && (!hasError || uploadedVideos[activeWord.id])) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch((err) => {
          console.error("Video play blocked or failed:", err);
          setVideoErrorWords(prev => new Set(prev).add(activeWord.id));
          // Start simulation fallback
          setTimeout(() => {
            setIsPlayingVideo(false);
            setVideoFinished(true);
          }, 5000);
        });
      }
    } else {
      // Simulation timer
      setTimeout(() => {
        setIsPlayingVideo(false);
        setVideoFinished(true);
      }, 5000);
    }
  };

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const word: Word = {
      id: Date.now().toString(),
      ar: newWord.ar,
      en: newWord.en,
      emoji: newWord.emoji || '📝',
      age: 1,
      phonemes: newWord.ar.split('').filter(c => c !== ' '),
      lips: newWord.lips,
      lipsEn: newWord.lipsEn,
      videoUrl: newWord.videoUrl
    };

    setCategories(prev => prev.map(cat => 
      cat.id === newWord.catId 
        ? { ...cat, words: [...cat.words, word] }
        : cat
    ));

    setNewWord({
      ar: '',
      en: '',
      emoji: '',
      catId: INITIAL_CATEGORIES[0].id,
      lips: '',
      lipsEn: '',
      videoUrl: ''
    });
    
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const renderAnalysis = () => (
    <div className="px-4 pb-24 max-w-lg mx-auto space-y-6">
      <div className="flex items-center justify-between mb-4">
        <button 
          onClick={() => setCurrentPage('home')}
          className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-500"
        >
          <ICONS.ChevronLeft size={20} className={lang === 'ar' ? 'rotate-180' : ''} />
        </button>
        <div className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-2xl shadow-lg">
          <span className="font-black text-sm tracking-tight">Smart System</span>
          <div className="bg-white/20 px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1">
            <ICONS.Brain size={10} /> AI
          </div>
        </div>
        <div className="w-10" />
      </div>

      <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
        {/* Child Info */}
        <div className="p-6 border-b border-slate-50 flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600">
            <ICONS.User size={20} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('الطفل', 'Child')}</div>
            <div className="text-lg font-black text-slate-800">{t('أحمد', 'Ahmed')}</div>
          </div>
        </div>

        {/* Status Bar */}
        <div className="p-6 space-y-6">
          <motion.div 
            animate={{ 
              backgroundColor: monitoringStatus === 'normal' ? '#22c55e' : monitoringStatus === 'medium' ? '#f59e0b' : '#ef4444'
            }}
            className="p-4 rounded-2xl text-white flex items-center justify-between shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">
                {monitoringStatus === 'normal' ? <ICONS.CheckCircle2 size={16} /> : <div className="w-2 h-2 bg-white rounded-full animate-pulse" />}
              </div>
              <span className="font-black text-lg">
                {t('الحالة:', 'Status:')} {monitoringStatus === 'normal' ? t('طبيعي', 'Normal') : monitoringStatus === 'medium' ? t('متوسط', 'Medium') : t('مرتفع', 'High')}
              </span>
            </div>
          </motion.div>

          {/* Activity Level */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('مستوى النشاط:', 'Activity Level:')}</div>
              <div className={`text-xl font-black ${monitoringStatus === 'normal' ? 'text-green-600' : monitoringStatus === 'medium' ? 'text-amber-500' : 'text-red-600'}`}>
                {monitoringStatus === 'normal' ? t('منخفض', 'Low') : monitoringStatus === 'medium' ? t('متوسط', 'Medium') : t('مرتفع', 'High')}
              </div>
            </div>
            <div className="flex items-end gap-1 h-12">
              {[1, 2, 3, 4, 5].map((bar) => (
                <motion.div 
                  key={bar}
                  animate={{ 
                    height: isMonitoring ? `${20 + Math.random() * 80}%` : `${bar * 20}%`,
                    backgroundColor: monitoringStatus === 'normal' ? '#22c55e' : monitoringStatus === 'medium' ? '#f59e0b' : '#ef4444'
                  }}
                  transition={{ duration: 0.5, repeat: isMonitoring ? Infinity : 0, repeatType: 'reverse' }}
                  className="w-2 rounded-full opacity-40"
                  style={{ opacity: bar <= (monitoringStatus === 'normal' ? 2 : monitoringStatus === 'medium' ? 4 : 5) ? 1 : 0.2 }}
                />
              ))}
            </div>
          </div>

          {/* Heart Rate */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('نبضات القلب:', 'Heart Rate:')}</div>
              <div className="text-3xl font-black text-slate-800 flex items-baseline gap-1">
                {isMonitoring ? heartRate + Math.floor(Math.random() * 5) - 2 : heartRate}
                <span className="text-xs text-slate-400 font-bold uppercase">bpm</span>
              </div>
            </div>
            <motion.div 
              animate={{ scale: isMonitoring ? [1, 1.2, 1] : 1 }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="text-red-500"
            >
              <ICONS.HeartPulse size={40} fill="currentColor" />
            </motion.div>
          </div>

          {/* AI Analysis */}
          <div className="space-y-3">
            <div className={`p-4 rounded-2xl border-2 ${monitoringStatus === 'high' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ICONS.Brain size={18} />
                <span className="font-black text-sm uppercase tracking-wider">
                  {monitoringStatus === 'high' ? t('تحليل الذكاء الاصطناعي جاري...', 'AI Analysis Running...') : t('تحليل الذكاء الاصطناعي:', 'AI Analysis:')}
                </span>
              </div>
              <div className="text-sm font-bold leading-relaxed">
                {monitoringStatus === 'normal' ? t('الطفل هادئ ومركز.', 'Child is calm and focused.') : 
                 monitoringStatus === 'medium' ? t('تم رصد زيادة طفيفة في النشاط.', 'Slight increase detected.') : 
                 t('تم رصد نشاط مرتفع جداً!', 'High Activity Detected!')}
              </div>
            </div>

            {monitoringStatus === 'high' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-amber-50 border-2 border-amber-100 rounded-2xl text-amber-800"
              >
                <div className="text-xs font-black uppercase tracking-wider mb-1">{t('توصية:', 'Recommendation:')}</div>
                <div className="text-sm font-bold">{t('استخدم جهاز التهدئة أو خذ استراحة.', 'Use Calming Device or take a break.')}</div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
          <button 
            onClick={() => {
              setIsMonitoring(!isMonitoring);
              if (!isMonitoring) {
                // Simulate status changes
                setTimeout(() => setMonitoringStatus('medium'), 3000);
                setTimeout(() => setMonitoringStatus('high'), 6000);
                setTimeout(() => setMonitoringStatus('normal'), 10000);
              } else {
                setMonitoringStatus('normal');
              }
            }}
            className={`flex-1 py-4 rounded-2xl font-black text-white shadow-lg transition-all active:scale-95 ${isMonitoring ? 'bg-red-500 shadow-red-100' : 'bg-blue-600 shadow-blue-100'}`}
          >
            {isMonitoring ? t('إيقاف المراقبة', 'Stop Monitoring') : t('بدء المراقبة', 'Start Monitoring')}
          </button>
          <button className="px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl font-black text-slate-600 text-sm hover:bg-slate-50 transition-colors">
            {t('عرض التقرير', 'View Report')}
          </button>
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center justify-center gap-2">
          Powered by <span className="text-blue-600">AI Smart System</span>
        </div>
      </div>
    </div>
  );

  const renderLive = () => (
    <div className="px-4 space-y-12 pb-24">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-24 h-24 bg-[#EBEBFA] text-[#5B5FC7] rounded-[30px] mb-6 shadow-sm border-2 border-[#D1D1F0]">
          <ICONS.Cast size={40} className="animate-pulse" />
        </div>
        <h2 className="text-4xl font-black text-slate-800 font-display">{t('البث المباشر', 'Live Broadcast')}</h2>
        <p className="text-slate-500 max-w-2xl mx-auto font-bold text-lg">
          {t('انضم الآن إلى جلسة البث المباشر مع أخصائي النطق والتخاطب عبر تطبيق مايكروسوفت تيمز.', 'Join the live broadcast session now with a speech therapist via Microsoft Teams.')}
        </p>
      </div>
      
      <div className="max-w-xl mx-auto bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 text-center flex flex-col items-center">
        <h3 className="text-xl font-bold text-slate-800 mb-6">{t('دخول الاجتماع', 'Enter Meeting')}</h3>
        <a 
          href="https://teams.microsoft.com/" 
          target="_blank" 
          rel="noopener noreferrer"
          className="bg-[#5B5FC7] text-white px-8 py-4 rounded-xl font-bold hover:bg-[#464EB8] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#5B5FC7]/30 hover:scale-[1.02] w-full max-w-sm"
        >
          <ICONS.Video size={20} />
          {t('انضمام للاتصال', 'Join Call')}
        </a>
      </div>
    </div>
  );

  const renderAutism = () => (
    <div className="px-4 space-y-12 pb-24">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black text-slate-800 font-display">{t('التوحد: فهم شامل للاضطراب', 'Autism: A Comprehensive Understanding')}</h2>
        <p className="text-slate-500 max-w-2xl mx-auto font-bold">
          {t('اضطراب طيف التوحد (ASD) هو حالة عصبية تطورية تؤثر على كيفية إدراك الفرد للعالم وتفاعله مع الآخرين.', 'Autism Spectrum Disorder (ASD) is a neurodevelopmental condition that affects how individuals perceive the world and interact with others.')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-blue-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
              <ICONS.Info size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('ما هو التوحد؟', 'What is Autism?')}</h3>
          </div>
          <p className="text-slate-600 leading-relaxed font-bold">
            {t('يتميز التوحد بمجالين رئيسيين من الأعراض: صعوبات في التواصل والتفاعل الاجتماعي، وأنماط سلوكية وأنشطة واهتمامات محدودة ومتكررة. يُسمى "طيفاً" لأن أعراضه تتفاوت تفاوتاً كبيراً من شخص لآخر.', 'Autism is characterized by two main areas: difficulties in social communication and interaction, and restricted, repetitive patterns of behavior, activities, or interests. It is called a "spectrum" because symptoms vary greatly from person to person.')}
          </p>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-purple-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
              <ICONS.LayoutGrid size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('الأعراض الشائعة', 'Common Symptoms')}</h3>
          </div>
          <ul className="space-y-3">
            {[
              t('صعوبة في تكوين علاقات صداقة', 'Difficulty forming friendships'),
              t('ضعف في التواصل البصري', 'Weak eye contact'),
              t('تأخر في تطور اللغة أو غياب الكلام', 'Delayed language development or absence of speech'),
              t('حركات جسدية متكررة (مثل رفرفة اليدين)', 'Repetitive body movements (e.g., hand flapping)'),
              t('الإصرار على الروتين والمقاومة للتغيير', 'Insistence on routine and resistance to change'),
              t('حساسية مفرطة تجاه المحفزات الحسية', 'Hypersensitivity to sensory stimuli')
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-600 font-bold">
                <div className="w-2 h-2 bg-purple-400 rounded-full" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-amber-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
              <ICONS.Star size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('الأسباب والعوامل', 'Causes & Factors')}</h3>
          </div>
          <p className="text-slate-600 leading-relaxed font-bold">
            {t('لا يوجد سبب واحد للتوحد، بل هو نتيجة لتشابك معقد بين عوامل جينية وبيئية متعددة. تلعب الجينات دوراً محورياً، حيث يرتبط التوحد بأكثر من 100 جين مختلف. كما أن عوامل ما قبل الولادة والتطور العصبي المبكر قد تساهم في ذلك.', 'There is no single cause for autism; it is the result of a complex interplay between multiple genetic and environmental factors. Genetics play a pivotal role, with autism linked to over 100 different genes. Prenatal factors and early neurodevelopment may also contribute.')}
          </p>
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
            <p className="text-amber-700 text-sm font-black">
              {t('⚠️ حقيقة علمية: لا توجد علاقة مثبتة بين اللقاحات والتوحد.', '⚠️ Scientific Fact: There is no proven link between vaccines and autism.')}
            </p>
          </div>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-green-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600">
              <ICONS.CheckCircle2 size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('التشخيص والكشف المبكر', 'Diagnosis & Early Detection')}</h3>
          </div>
          <p className="text-slate-600 leading-relaxed font-bold">
            {t('يُعد التشخيص المبكر من أهم العوامل المؤثرة على مسار حياة الطفل. يبدأ المسار عادة بملاحظات الوالدين، يتبعها فحص أولي من قبل طبيب الأطفال، ثم تقييم شامل من فريق متعدد التخصصات.', 'Early diagnosis is one of the most important factors affecting a child\'s life path. The process usually begins with parental observations, followed by an initial screening by a pediatrician, then a comprehensive evaluation by a multidisciplinary team.')}
          </p>
        </section>
      </div>
    </div>
  );

  const renderSpeechTherapy = () => {
    let allWords = categories.flatMap(cat => cat.words).filter(w => w.videoUrl || w.lips);
    if (speechCatFilter !== 'all') {
      const selectedCat = categories.find(c => c.id === speechCatFilter);
      if (selectedCat) {
        allWords = selectedCat.words.filter(w => w.videoUrl || w.lips);
      }
    }

    return (
    <div className="px-4 space-y-12 pb-24 max-w-7xl mx-auto">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black text-slate-800 font-display">{t('التخاطب: دليل شامل للآباء والمعالجين', 'Speech Therapy: A Comprehensive Guide')}</h2>
        <p className="text-slate-500 max-w-2xl mx-auto font-bold">
          {t('يُعد التواصل اللغوي والتخاطب من أبرز التحديات التي يواجهها أطفال التوحد، والتدخل المبكر هو المفتاح لتحسين المهارات.', 'Language communication and speech are among the most prominent challenges faced by children with autism, and early intervention is the key to improving skills.')}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <button
          onClick={() => setSpeechCatFilter('all')}
          className={`px-6 py-3 rounded-full font-bold text-sm transition-colors shadow-sm ${speechCatFilter === 'all' ? 'bg-orange-500 text-white' : 'bg-white text-slate-600 hover:bg-orange-50'}`}
        >
          {t('الكل', 'All')}
        </button>
        {categories.map(cat => {
          const Icon = ICONS[cat.icon as keyof typeof ICONS];
          return (
            <button
              key={cat.id}
              onClick={() => setSpeechCatFilter(cat.id)}
              className={`px-6 py-3 rounded-full font-bold text-sm transition-colors shadow-sm flex items-center gap-2 ${speechCatFilter === cat.id ? 'bg-orange-500 text-white' : 'bg-white text-slate-600 hover:bg-orange-50'}`}
            >
              {Icon && <Icon size={16} />}
              {t(cat.ar, cat.en)}
            </button>
          )
        })}
      </div>

      {/* Video Gallery Section */}
      <section className="bg-white p-6 md:p-10 rounded-[40px] shadow-sm border-2 border-orange-50 space-y-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-orange-100 rounded-3xl flex items-center justify-center text-orange-600 shadow-inner">
              <ICONS.Play size={32} fill="currentColor" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-800 font-display">{t('مكتبة مقاطع النطق', 'Pronunciation Library')}</h3>
              <p className="text-slate-500 font-bold max-w-md">{t('شاهد الطريقة الصحيحة لنطق الكلمات أو أضف مقاطعك الخاصة لتخصيص التجربة للطفل.', 'Watch the correct way to pronounce words or add your own clips to customize the experience.')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {allWords.map(word => {
            const hasVideo = uploadedVideos[word.id] || word.videoUrl;
            const isError = videoErrorWords.has(word.id);
            const videoSrc = uploadedVideos[word.id] || word.videoUrl;
            const isValidVideo = hasVideo && (!isError || uploadedVideos[word.id]);

            return (
              <div key={word.id} className="bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col items-center hover:border-orange-200 transition-colors group">
                <div className="flex items-center gap-3 w-full mb-4 px-2">
                  <span className="text-3xl">{word.emoji}</span>
                  <div className="flex-1">
                    <h4 className="font-black text-slate-800 text-lg font-display">{t(word.ar, word.en)}</h4>
                    <p className="text-[10px] text-slate-400 font-bold truncate max-w-[150px]">{t(word.lips, word.lipsEn)}</p>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-2xl w-full aspect-video overflow-hidden relative flex items-center justify-center mb-4 shadow-sm group-hover:shadow-md transition-shadow">
                  {isValidVideo ? (
                    <video
                      src={videoSrc}
                      controls
                      preload="metadata"
                      controlsList="nodownload pwa noplaybackrate"
                      className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                      onError={() => {
                        setVideoErrorWords(prev => new Set(prev).add(word.id));
                      }}
                    />
                  ) : (
                    <div className="text-center text-white/50 p-4 absolute inset-0 flex flex-col items-center justify-center bg-slate-800">
                      <ICONS.Play size={32} className="mx-auto mb-2 opacity-50" />
                      <p className="text-xs font-bold">{t('المقطع غير متوفر', 'Video missing')}</p>
                    </div>
                  )}
                </div>
                
                <div className="flex w-full gap-2 font-bold text-xs mt-auto">
                  <label className="flex-1 bg-white border-2 border-slate-200 text-slate-600 hover:border-orange-400 hover:text-orange-600 py-2.5 rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1">
                    <Upload size={14} />
                    {loadingUpload === word.id ? t('جاري...', 'Wait...') : t('إرفاق مقطع', 'Upload')}
                    <input 
                      type="file" 
                      accept="video/*" 
                      className="hidden" 
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          await handleCustomVideoUpload(file, word.id);
                        }
                      }} 
                      disabled={loadingUpload === word.id}
                    />
                  </label>
                  <button
                    onClick={() => setShowRecorder({ wordId: word.id })}
                    className="flex-1 bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-1 font-bold"
                  >
                    <ICONS.Video size={14} />
                    {t('تسجيل للتقييم', 'Record for evaluation')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-blue-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
              <ICONS.Mic size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('أهمية التدخل المبكر', 'Importance of Early Intervention')}</h3>
          </div>
          <p className="text-slate-600 leading-relaxed font-bold">
            {t('تُعد السنوات من الولادة حتى سن السادسة "النافذة الذهبية" لتطوير مهارات اللغة. خلال هذه الفترة يبلغ الدماغ ذروة مرونته العصبية، مما يسهل تشكيل وبناء مسارات عصبية جديدة استجابة للتدريب.', 'The years from birth to age six are the "golden window" for developing language skills. During this period, the brain reaches its peak neuroplasticity, making it easier to form and build new neural pathways in response to training.')}
          </p>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-indigo-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
              <ICONS.BookOpen size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('استراتيجيات تحسين التواصل', 'Communication Strategies')}</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { t: t('التوسيع اللغوي', 'Language Expansion'), d: t('الاستجابة بكلمات أكثر من الطفل', 'Responding with more words than the child') },
              { t: t('التعليق الموازي', 'Parallel Talk'), d: t('وصف ما يفعله الطفل لحظة بلحظة', 'Describing what the child is doing moment by moment') },
              { t: t('الوقت الطبيعي', 'Naturalistic Teaching'), d: t('التدريب خلال الأنشطة المفضلة', 'Training during favorite activities') },
              { t: t('نمذجة الكلام', 'Speech Modeling'), d: t('تقديم نماذج لغوية صحيحة', 'Providing correct linguistic models') }
            ].map((strategy, i) => (
              <div key={i} className="bg-indigo-50 p-4 rounded-2xl">
                <h4 className="font-black text-indigo-700 text-sm mb-1">{strategy.t}</h4>
                <p className="text-indigo-600 text-xs font-bold">{strategy.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-teal-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-teal-100 rounded-2xl flex items-center justify-center text-teal-600">
              <ICONS.Settings size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('التقنيات المساعدة', 'Assistive Technologies')}</h3>
          </div>
          <p className="text-slate-600 leading-relaxed font-bold">
            {t('شهد العقد الأخير ثورة تكنولوجية في دعم التخاطب، تشمل أجهزة توليد الكلام (SGD)، تطبيقات التواصل البديل (PECS)، الواقع الافتراضي (VR) للتدريب على المواقف الاجتماعية، والذكاء الاصطناعي لتحليل نمط الكلام.', 'The last decade has seen a technological revolution in speech support, including speech-generating devices (SGD), alternative communication apps (PECS), virtual reality (VR) for social situation training, and AI for speech pattern analysis.')}
          </p>
        </section>

        <section className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-red-50 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
              <ICONS.RotateCcw size={24} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 font-display">{t('تحديات التخاطب', 'Speech Challenges')}</h3>
          </div>
          <ul className="space-y-3">
            {[
              t('نوبات الغضب والإحباط اللغوي', 'Tantrums and linguistic frustration'),
              t('عدم تعميم المهارات المكتسبة', 'Lack of generalization of acquired skills'),
              t('التراجع المفاجئ في اللغة', 'Sudden regression in language'),
              t('التعب والمقاومة للجلسات', 'Fatigue and resistance to sessions')
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-600 font-bold">
                <div className="w-2 h-2 bg-red-400 rounded-full" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

  const renderHome = () => (
    <div className="space-y-8 pb-24">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 p-6 md:p-12 rounded-[40px] text-center relative overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <span className="inline-flex items-center gap-2 bg-white border-2 border-slate-100 text-slate-700 px-4 py-1.5 rounded-full text-xs md:text-sm font-bold mb-6 shadow-sm">
            <ICONS.Puzzle size={16} style={{ fill: 'url(#puzzle-gradient)' }} stroke="none" /> {t('منصة تعليم النطق للتوحد', 'Autism Speech Platform')}
          </span>
          <h1 className="text-3xl md:text-6xl font-black text-slate-900 mb-4 font-display leading-tight">
            {t('كل طفل قادر على ', 'Every child can ')}
            <span className="text-blue-600">{t('التواصل', 'Communicate')}</span>
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto mb-8 text-base md:text-xl leading-relaxed">
            {t('رحلة ممتعة لتعلم نطق الكلمات مع الصور والأصوات ومقاطع الفيديو التفاعلية', 'A fun journey to learn word pronunciation with pictures, sounds, and interactive video clips')}
          </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 flex-wrap">
            <button 
              onClick={() => setCurrentPage('learn')}
              className="bg-blue-600 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg shadow-blue-200 hover:scale-105 transition-transform flex items-center gap-2"
            >
              <ICONS.Zap size={20} fill="currentColor" /> {t('ابدأ التعلم', 'Start Learning')}
            </button>
            <a 
              href="https://teams.microsoft.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#5B5FC7] text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-[#464EB8] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 animate-pulse"
            >
              <ICONS.Cast size={20} fill="currentColor" /> {t('البث المباشر', 'Live Broadcast')}
            </a>
            <button 
              onClick={() => setCurrentPage('speech_therapy')}
              className="bg-white border-2 border-orange-200 text-orange-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-orange-50 transition-colors flex items-center justify-center gap-2"
            >
              <ICONS.Play size={20} fill="currentColor" /> {t('مقاطع النطق', 'Pronunciation Videos')}
            </button>
            <button 
              onClick={() => setCurrentPage('parent')}
              className="bg-white border-2 border-slate-200 text-slate-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
            >
              <ICONS.Users size={20} /> {t('قسم الأهل', 'Parent Section')}
            </button>
            <button 
              onClick={() => setCurrentPage('therapist')}
              className="bg-white border-2 border-purple-200 text-purple-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-purple-50 transition-colors flex items-center justify-center gap-2"
            >
              <ICONS.Monitor size={20} /> {t('الأخصائي', 'Therapist')}
            </button>
          </div>
        </motion.div>
      </section>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-4">
        {[
          { label: t('كلمة تعلمتها', 'Words Learned'), value: stats.learnedWords, icon: ICONS.BookOpen, color: 'text-blue-600', bgColor: 'bg-blue-50' },
          { label: t('نجمة', 'Stars'), value: stats.stars, icon: ICONS.Star, color: 'text-amber-500', bgColor: 'bg-amber-50' },
          { label: t('متوسط الدقة', 'Avg Accuracy'), value: `${stats.accuracy}%`, icon: ICONS.Trophy, color: 'text-green-600', bgColor: 'bg-green-50' },
          { label: t('أيام متتالية', 'Day Streak'), value: stats.streak, icon: ICONS.Flame, color: 'text-orange-600', bgColor: 'bg-orange-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className={`w-12 h-12 ${stat.bgColor} rounded-xl flex items-center justify-center ${stat.color}`}>
              <stat.icon size={24} fill={stat.icon === ICONS.Star ? "currentColor" : "none"} />
            </div>
            <div>
              <div className={`text-xl font-black ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-slate-500 font-bold">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Categories Grid */}
      <section className="px-4">
        <h2 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
          <ICONS.LayoutGrid size={24} className="text-blue-600" />
          {t('اختر فئة للبدء', 'Choose a Category')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <motion.div
              key={cat.id}
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setSelectedCategory(cat);
                setCurrentPage('learn');
              }}
              className={`cursor-pointer rounded-3xl p-6 text-center transition-shadow hover:shadow-xl border-2 border-transparent hover:border-blue-400 card-gradient-${cat.color}`}
            >
              <div className="flex justify-center mb-4">
                {(() => {
                  const Icon = ICONS[cat.icon];
                  return <Icon size={48} className="text-slate-800" />;
                })()}
              </div>
              <h3 className="font-black text-slate-800 text-lg mb-1 font-display">{t(cat.ar, cat.en)}</h3>
              <p className="text-xs font-bold text-slate-500">{cat.words.length} {t('كلمات', 'words')}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderLearn = () => {
    if (selectedCategory) {
      return (
        <div className="space-y-6 pb-24">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-4 mb-8">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSelectedCategory(null)}
                className="w-12 h-12 bg-white border-2 border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-400 transition-all shadow-sm"
              >
                <ICONS.ChevronLeft size={24} className={lang === 'ar' ? 'rotate-180' : ''} />
              </button>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 card-gradient-${selectedCategory.color} rounded-2xl flex items-center justify-center text-slate-800 shadow-sm`}>
                  {(() => {
                    const Icon = ICONS[selectedCategory.icon];
                    return <Icon size={24} />;
                  })()}
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 font-display">{t(selectedCategory.ar, selectedCategory.en)}</h2>
                  <p className="text-sm text-slate-500 font-bold">{selectedCategory.words.length} {t('كلمات متاحة للتعلم', 'words available to learn')}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-black">
              <ICONS.Info size={16} />
              {t('اختر كلمة للبدء بالتدريب', 'Choose a word to start practice')}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 px-4">
            {selectedCategory.words.map((word) => (
              <motion.div
                key={word.id}
                whileHover={{ y: -5 }}
                onClick={() => {
                  setActiveWord(word);
                  setPracticeStep(1);
                }}
                className="bg-white p-6 rounded-3xl shadow-sm border-2 border-slate-100 hover:border-blue-400 cursor-pointer text-center group relative overflow-hidden"
              >
                {/* Video Badge */}
                {(word.videoUrl || uploadedVideos[word.id]) && (!videoErrorWords.has(word.id) || uploadedVideos[word.id]) && (
                  <motion.div 
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute top-3 right-3 bg-orange-50 text-orange-600 px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 border border-orange-100 shadow-sm"
                  >
                    <ICONS.Play size={10} fill="currentColor" />
                    {t('فيديو', 'VIDEO')}
                  </motion.div>
                )}

                <span className="text-6xl block mb-4 group-hover:scale-110 transition-transform">{word.emoji}</span>
                <h4 className="text-xl font-black text-slate-800 mb-1 font-display">{t(word.ar, word.en)}</h4>
                <div className="flex justify-center gap-2 mt-4">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      speak(t(word.ar, word.en));
                    }}
                    className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
                  >
                    <ICONS.Volume2 size={18} />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveWord(word);
                      setPracticeStep(3);
                    }}
                    className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100"
                  >
                    <ICONS.Mic size={18} />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveWord(word);
                      setPracticeStep(2);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-orange-50 text-orange-600 rounded-xl hover:bg-orange-100 transition-all border border-orange-100 group/btn relative"
                  >
                    <ICONS.Play size={16} fill="currentColor" />
                    <span className="text-[10px] font-black uppercase tracking-tighter">{t('كيف أنطق؟', 'HOW TO?') }</span>
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-orange-500 rounded-full animate-ping"></span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="px-4 pb-24">
        <h2 className="text-2xl font-black text-slate-800 mb-8 font-display">{t('اختر فئة للتعلم', 'Choose a Category')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const Icon = ICONS[cat.icon];
            return (
              <div
                key={cat.id}
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-3xl p-8 text-center card-gradient-${cat.color} hover:scale-105 transition-transform`}
              >
                <div className="flex justify-center mb-4">
                  <Icon size={64} className="text-slate-800" />
                </div>
                <h3 className="font-black text-slate-800 text-xl font-display">{t(cat.ar, cat.en)}</h3>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderProgress = () => (
    <div className="px-4 space-y-8 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black text-slate-800 font-display">{t('تقدم طفلي', 'My Child\'s Progress')}</h2>
        <div className="flex gap-2">
          <div className="bg-amber-100 text-amber-700 px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2">
            <ICONS.Trophy size={16} />
            {t('المستوى 2', 'Level 2')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
          <h3 className="text-xl font-black text-slate-800 mb-6">{t('النشاط الأسبوعي', 'Weekly Activity')}</h3>
          <div className="h-48 md:h-64 flex items-end justify-between gap-1 md:gap-2 px-2 md:px-4">
            {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <motion.div 
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  className={`w-full rounded-t-xl ${i === 3 ? 'bg-blue-600' : 'bg-blue-100'}`}
                />
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  {t(['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][i], ['S', 'M', 'T', 'W', 'T', 'F', 'S'][i])}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
            <h3 className="text-xl font-black text-slate-800 mb-4">{t('أحدث الإنجازات', 'Recent Achievements')}</h3>
            <div className="space-y-4">
              {[
                { t: t('نطق "تفاحة" بوضوح', 'Pronounced "Apple" clearly'), d: t('منذ ساعتين', '2h ago'), i: '🍎' },
                { t: t('أكمل فئة الطعام', 'Completed Food category'), d: t('أمس', 'Yesterday'), i: '✅' },
                { t: t('5 أيام متتالية', '5 Day Streak'), d: t('منذ يومين', '2d ago'), i: '🔥' },
              ].map((ach, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-2xl">{ach.i}</span>
                  <div>
                    <div className="text-sm font-black text-slate-800">{ach.t}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">{ach.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
        <h3 className="text-xl font-black text-slate-800 mb-6">{t('إتقان الكلمات حسب الفئة', 'Word Mastery by Category')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map(cat => {
            const progress = Math.floor(Math.random() * 100);
            const Icon = ICONS[cat.icon];
            return (
              <div key={cat.id} className="p-4 border-2 border-slate-50 rounded-3xl flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-800">
                  <Icon size={24} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-black text-slate-700">{t(cat.ar, cat.en)}</span>
                    <span className="text-xs font-bold text-blue-600">{progress}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  const renderParent = () => (
    <div className="px-4 space-y-8 pb-24">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-slate-800 font-display">{t('لوحة تحكم الأهل', 'Parent Dashboard')}</h2>
          <p className="text-slate-500 font-bold">{t('إدارة المحتوى ومتابعة التطور', 'Manage content and track progress')}</p>
        </div>
        <div className="bg-blue-100 text-blue-700 px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 shadow-sm">
          <ICONS.User size={20} />
          {t('أنت القائد 👑', 'You are the Leader 👑')}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add New Word Form */}
        <section className="lg:col-span-2 bg-white p-6 md:p-10 rounded-[40px] shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <ICONS.PlusCircle size={24} className="text-blue-600" />
              {t('إضافة كلمة جديدة', 'Add New Word')}
            </h3>
          </div>
          <form onSubmit={handleAddWord} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 px-1">{t('الكلمة بالعربية', 'Arabic Word')}</label>
                <input 
                  required
                  value={newWord.ar}
                  onChange={e => setNewWord({...newWord, ar: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all"
                  placeholder="مثال: تفاحة"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 px-1">{t('الكلمة بالإنجليزية', 'English Word')}</label>
                <input 
                  required
                  value={newWord.en}
                  onChange={e => setNewWord({...newWord, en: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all"
                  placeholder="Example: Apple"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 px-1">{t('الرمز التعبيري', 'Emoji')}</label>
                <input 
                  value={newWord.emoji}
                  onChange={e => setNewWord({...newWord, emoji: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all text-center text-2xl"
                  placeholder="🍎"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-bold text-slate-600 px-1">{t('الفئة', 'Category')}</label>
                <select 
                  value={newWord.catId}
                  onChange={e => setNewWord({...newWord, catId: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all appearance-none"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{t(cat.ar, cat.en)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 px-1">{t('وصف حركة الشفاه (عربي)', 'Lip Movement (Arabic)')}</label>
                  <textarea 
                    value={newWord.lips}
                    onChange={e => setNewWord({...newWord, lips: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all h-24 resize-none"
                    placeholder="مثال: افتح فمك واسعاً ثم أغلقه ببطء..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-600 px-1">{t('وصف حركة الشفاه (إنجليزي)', 'Lip Movement (English)')}</label>
                  <textarea 
                    value={newWord.lipsEn}
                    onChange={e => setNewWord({...newWord, lipsEn: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all h-24 resize-none"
                    placeholder="Example: Open your mouth wide then close slowly..."
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600 px-1">{t('رابط فيديو توضيحي (اختياري)', 'Video URL (Optional)')}</label>
                <input 
                  value={newWord.videoUrl}
                  onChange={e => setNewWord({...newWord, videoUrl: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-400 outline-none transition-all"
                  placeholder="https://example.com/video.mp4"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xl shadow-lg shadow-blue-200 hover:bg-blue-700 hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              {t('حفظ الكلمة في القائمة', 'Save Word to List')}
            </button>
          </form>
        </section>

        {/* Sidebar Info */}
        <aside className="space-y-8">
          <div className="bg-white p-6 md:p-8 rounded-[40px] shadow-sm border border-slate-100 max-h-[600px] overflow-y-auto custom-scrollbar">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2 sticky top-0 bg-white pb-2">
              <ICONS.LayoutGrid size={24} className="text-blue-600" />
              {t('إدارة الكلمات الحالية', 'Manage Existing Words')}
            </h3>
            <div className="space-y-4">
              {categories.map(cat => (
                <div key={cat.id} className="space-y-2">
                  <div className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <span>{cat.icon}</span>
                    {t(cat.ar, cat.en)}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {cat.words.map(word => (
                      <div key={word.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl group hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{word.emoji}</span>
                          <span className="text-sm font-bold text-slate-700">{t(word.ar, word.en)}</span>
                        </div>
                        <button 
                          onClick={() => {
                            setCategories(prev => prev.map(c => 
                              c.id === cat.id 
                                ? { ...c, words: c.words.filter(w => w.id !== word.id) }
                                : c
                            ));
                          }}
                          className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
              <ICONS.TrendingUp size={24} className="text-blue-600" />
              {t('ملخص سريع', 'Quick Summary')}
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-3xl">
                <div className="text-2xl font-black text-blue-600">85%</div>
                <div className="text-xs font-bold text-blue-400 uppercase tracking-wider">{t('معدل الاستجابة', 'Response Rate')}</div>
              </div>
              <div className="p-4 bg-green-50 rounded-3xl">
                <div className="text-2xl font-black text-green-600">12</div>
                <div className="text-xs font-bold text-green-400 uppercase tracking-wider">{t('كلمة جديدة هذا الأسبوع', 'New Words This Week')}</div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 rounded-[40px] text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-black mb-3 flex items-center gap-2">
                <ICONS.Lightbulb size={24} />
                {t('نصيحة تربوية', 'Educational Tip')}
              </h3>
              <p className="opacity-90 leading-relaxed font-medium">
                {t('استخدم "النمذجة" دائماً. انطق الكلمة ببطء أمام الطفل واجعله يرى حركة شفتيك بوضوح قبل أن يطلب منه التقليد.', 'Always use "Modeling". Pronounce the word slowly in front of the child and let them see your lip movements clearly before asking them to imitate.')}
              </p>
            </div>
            <div className="absolute -bottom-4 -right-4 opacity-10 rotate-12">
              <ICONS.Heart size={120} />
            </div>
          </div>

          {/* WhatsApp Consultation Button */}
          <a 
            href="https://wa.me/966509267449?text=ارغب%20بحجز%20موعد%20استشارت" 
            target="_blank" 
            rel="noopener noreferrer"
            className="block bg-[#25D366] hover:bg-[#128C7E] text-white p-8 rounded-[40px] shadow-xl transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <ICONS.MessageCircle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-black">{t('استشارة مختص', 'Specialist Consultation')}</h3>
                <p className="text-sm opacity-90 font-bold">{t('تواصل معنا عبر واتساب', 'Contact us via WhatsApp')}</p>
              </div>
            </div>
          </a>

          {/* Credits Section */}
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 text-center space-y-4">
            <div className="flex justify-center mb-2">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-md border border-slate-50">
                <ICONS.Puzzle size={36} style={{ fill: 'url(#puzzle-gradient)' }} stroke="none" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('فكرة وإشراف', 'Idea & Supervision')}</div>
              <div className="text-lg font-black text-slate-800">{t('بتول المطيري', 'Batoul Al-Mutairi')}</div>
            </div>
            <div className="h-px bg-slate-50 w-1/2 mx-auto"></div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('تطوير وبرمجة', 'Development')}</div>
              <div className="text-md font-black text-slate-700">zx7xxx</div>
              <div className="text-xs font-bold text-blue-500">g6787@hotmail.com</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-500 font-bold">{t('جاري التحميل...', 'Loading...')}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onSuccess={() => {}} />;
  }

  const navItems = [
    { id: 'home', label: t('الرئيسية', 'Home'), icon: ICONS.Home },
    { id: 'learn', label: t('تعلّم', 'Learn'), icon: ICONS.BookOpen },
    { id: 'autism', label: t('التوحد', 'Autism'), icon: ICONS.Info },
    { id: 'speech_therapy', label: t('التخاطب', 'Speech'), icon: ICONS.Mic },
    { id: 'progress', label: t('التقدم', 'Progress'), icon: ICONS.TrendingUp },
    { id: 'parent', label: t('الأهل', 'Parent'), icon: ICONS.User },
    { id: 'therapist', label: t('الأخصائي', 'Therapist'), icon: ICONS.Users },
    { id: 'tips', label: t('نصائح', 'Tips'), icon: ICONS.Lightbulb },
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {showRecorder && (
        <VideoRecorder
          wordId={showRecorder.wordId}
          onClose={() => setShowRecorder(null)}
          onSuccess={() => {
            setShowRecorder(null);
            setPracticeStep(4);
            setStats(prev => ({
              ...prev,
              stars: prev.stars + 3,
              learnedWords: prev.learnedWords + 1
            }));
          }}
        />
      )}
      {/* Global SVG Gradients */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="puzzle-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FF4B2B" />
            <stop offset="50%" stopColor="#FFD200" />
            <stop offset="100%" stopColor="#48BB78" />
          </linearGradient>
        </defs>
      </svg>

      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentPage('home')}>
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100">
            <ICONS.Puzzle size={28} style={{ fill: 'url(#puzzle-gradient)' }} stroke="none" />
          </div>
          <span className="text-2xl font-black text-slate-900 font-display tracking-tight">
            {t('تخاطب', 'Takhatub')}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-2xl overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id as Page)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold transition-all whitespace-nowrap ${
                currentPage === item.id 
                ? 'bg-white text-blue-600 shadow-md scale-105' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              <item.icon size={20} strokeWidth={2.5} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setLang(l => l === 'ar' ? 'en' : 'ar')}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-colors uppercase text-xs"
          >
            {lang === 'ar' ? 'EN' : 'AR'}
          </button>
          
          <button
            onClick={() => signOut(auth)}
            className="w-10 h-10 rounded-xl bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors flex items-center justify-center"
            title="تسجيل الخروج"
          >
            <ICONS.LogOut size={16} />
          </button>
          
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-full text-amber-600 font-black">
            <ICONS.Star size={18} fill="currentColor" />
            <span>{stats.stars}</span>
          </div>
        </div>
      </div>
    </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto pt-4 md:pt-8 px-4 md:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage + (selectedCategory?.id || '')}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentPage === 'home' && renderHome()}
            {currentPage === 'live' && renderLive()}
            {currentPage === 'learn' && renderLearn()}
            {currentPage === 'autism' && renderAutism()}
            {currentPage === 'speech_therapy' && renderSpeechTherapy()}
            {currentPage === 'analysis' && renderAnalysis()}
            {currentPage === 'progress' && renderProgress()}
            {currentPage === 'parent' && renderParent()}
            {currentPage === 'therapist' && <TherapistDashboard />}
            {currentPage === 'tips' && (
              <div className="px-4 space-y-8 pb-24">
                <h2 className="text-3xl font-black text-slate-800 font-display">{t('نصائح للأهل والمعالجين', 'Tips for Parents & Therapists')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {TIPS.map((tip, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-white p-6 rounded-3xl shadow-sm border-t-8"
                      style={{ borderTopColor: tip.color }}
                    >
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: `${tip.color}20`, color: tip.color }}>
                        {(() => {
                          const Icon = ICONS[tip.icon as keyof typeof ICONS];
                          return <Icon size={24} />;
                        })()}
                      </div>
                      <h3 className="text-xl font-black text-slate-800 mb-2 font-display">{t(tip.ar.t, tip.en.t)}</h3>
                      <p className="text-slate-600 leading-relaxed">{t(tip.ar.b, tip.en.b)}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-2 py-3 flex justify-start items-center shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50 overflow-x-auto no-scrollbar gap-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentPage(item.id as Page)}
            className={`flex flex-col items-center gap-1 min-w-[64px] px-2 transition-all ${
              currentPage === item.id ? 'text-blue-600 scale-110' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <item.icon size={22} strokeWidth={currentPage === item.id ? 2.5 : 2} />
            <span className={`text-[9px] font-black uppercase tracking-tighter ${currentPage === item.id ? 'opacity-100' : 'opacity-70'}`}>
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Practice Modal */}
      <AnimatePresence>
        {activeWord && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveWord(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-[40px] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 flex items-center justify-between border-b border-slate-50">
                <div className="flex items-center gap-4">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map(step => (
                      <div 
                        key={step} 
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                          practiceStep >= step ? 'w-8 bg-blue-600' : 'w-4 bg-slate-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <button 
                  onClick={() => setActiveWord(null)}
                  className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-slate-200 transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-8 text-center overflow-y-auto flex-1 custom-scrollbar">
                <AnimatePresence mode="wait">
                  {practiceStep === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-6"
                    >
                      <span className="text-8xl block animate-bounce">{activeWord.emoji}</span>
                      <h2 className="text-4xl font-black text-slate-900 font-display">{t(activeWord.ar, activeWord.en)}</h2>
                      <p className="text-blue-600 font-bold">{t('👂 استمع جيداً للكلمة', '👂 Listen carefully to the word')}</p>
                      <div className="flex justify-center py-8">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          onClick={() => speak(t(activeWord.ar, activeWord.en))}
                          className="w-28 h-28 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-2xl shadow-blue-200 border-8 border-blue-100"
                        >
                          <ICONS.Volume2 size={56} strokeWidth={2.5} />
                        </motion.button>
                      </div>
                      <button 
                        onClick={() => setPracticeStep(2)}
                        className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg"
                      >
                        {t('التالي ▶', 'Next ▶')}
                      </button>
                    </motion.div>
                  )}

                  {practiceStep === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-6"
                    >
                      <div className="bg-orange-50 border-2 border-orange-100 rounded-3xl p-6 relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <span className="text-4xl">👄</span>
                            <h3 className="text-xl font-black text-orange-800">{t('دليل حركة الشفاه', 'Lip Movement Guide')}</h3>
                          </div>
                          <div className="bg-orange-200/50 px-3 py-1 rounded-full text-[10px] font-black text-orange-700 uppercase tracking-wider">
                            {t('تعليمي', 'EDUCATIONAL')}
                          </div>
                        </div>
                        
                        {/* Video Player Simulation or Real Video */}
                        <div 
                          onClick={handlePlayVideo}
                          className="aspect-video bg-slate-900 rounded-3xl mb-6 flex items-center justify-center relative group overflow-hidden shadow-2xl border-4 border-white cursor-pointer"
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10"></div>
                          
                          {(uploadedVideos[activeWord.id] || activeWord.videoUrl) && (!videoErrorWords.has(activeWord.id) || uploadedVideos[activeWord.id]) ? (
                            <video
                              key={uploadedVideos[activeWord.id] || activeWord.videoUrl}
                              ref={videoRef}
                              src={uploadedVideos[activeWord.id] || activeWord.videoUrl}
                              className="absolute inset-0 w-full h-full object-cover"
                              playsInline
                              onError={() => {
                                setVideoErrorWords(prev => new Set(prev).add(activeWord.id));
                              }}
                              onPlay={() => {
                                setIsPlayingVideo(true);
                                setVideoFinished(false);
                              }}
                              onEnded={() => {
                                setIsPlayingVideo(false);
                                setVideoFinished(true);
                              }}
                            />
                          ) : (
                            <div className="absolute inset-0 w-full h-full bg-slate-800 flex items-center justify-center">
                              <motion.img 
                                animate={isPlayingVideo ? { scale: [1, 1.05, 1], filter: ['brightness(0.6)', 'brightness(0.8)', 'brightness(0.6)'] } : {}}
                                transition={{ duration: 2, repeat: Infinity }}
                                src={`https://picsum.photos/seed/${selectedCategory?.id || 'lips'}/600/337`} 
                                alt="Category placeholder" 
                                className="absolute inset-0 w-full h-full object-cover opacity-30"
                                referrerPolicy="no-referrer"
                              />
                              <div className="z-10 text-center text-white/50 flex flex-col items-center">
                                <span className="text-6xl mb-2 opacity-80 animate-pulse">{activeWord.emoji}</span>
                                <span className="text-sm font-bold uppercase tracking-widest">{t('محاكاة النطق', 'Speech Simulation')}</span>
                                <label 
                                  className={`mt-6 ${loadingUpload === activeWord.id ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-white/20'} bg-white/10 text-white px-4 py-2 rounded-xl text-xs font-bold backdrop-blur-md transition-colors flex items-center gap-2 border border-white/20`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Upload size={14} />
                                  {loadingUpload === activeWord.id ? t('جاري الرفع...', 'Uploading...') : t('إرفاق مقطع للمحاكاة', 'Upload custom video')}
                                  <input 
                                    type="file" 
                                    accept="video/*" 
                                    className="hidden" 
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        await handleCustomVideoUpload(file, activeWord.id);
                                      }
                                    }} 
                                    disabled={loadingUpload === activeWord.id}
                                  />
                                </label>
                              </div>
                            </div>
                          )}
                          
                          {!isPlayingVideo && !videoFinished && (
                            <motion.div 
                              whileHover={{ scale: 1.1 }}
                              className="w-20 h-20 bg-white/20 backdrop-blur-xl border-2 border-white/30 rounded-full flex items-center justify-center text-white relative z-20 shadow-2xl"
                            >
                              <ICONS.Play size={40} fill="currentColor" />
                            </motion.div>
                          )}

                          {videoFinished && !isPlayingVideo && (
                            <motion.div 
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="w-20 h-20 bg-white/20 backdrop-blur-xl border-2 border-white/30 rounded-full flex items-center justify-center text-white relative z-20 shadow-2xl"
                            >
                              <ICONS.RotateCcw size={40} />
                            </motion.div>
                          )}

                          {/* Video Controls Overlay */}
                          <div className="absolute bottom-0 left-0 right-0 p-6 z-20 flex items-center gap-4">
                            <div className="h-2 flex-1 bg-white/20 rounded-full overflow-hidden backdrop-blur-md">
                              <motion.div 
                                initial={{ width: '0%' }}
                                animate={isPlayingVideo ? { width: '100%' } : { width: videoFinished ? '100%' : '0%' }}
                                transition={isPlayingVideo ? { duration: 5, ease: "linear" } : { duration: 0 }}
                                className="h-full bg-gradient-to-r from-blue-400 to-blue-600 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                              />
                            </div>
                            <span className="text-xs font-black text-white drop-shadow-md">0:05</span>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 border border-orange-200/50">
                            <p className="text-orange-900 font-bold text-lg leading-relaxed text-right">
                              {activeWord.lips}
                            </p>
                            <div className="h-px bg-orange-200/30 my-3"></div>
                            <p className="text-orange-700/80 font-medium text-sm leading-relaxed italic">
                              {activeWord.lipsEn}
                            </p>
                          </div>

                          <div className="flex flex-wrap justify-center gap-3">
                            {activeWord.phonemes.map((p, i) => (
                              <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.15 }}
                                className="bg-white border-b-4 border-blue-200 text-blue-600 px-5 py-3 rounded-2xl font-black text-3xl shadow-md flex flex-col items-center"
                              >
                                <span className="text-xs text-slate-400 mb-1 uppercase tracking-tighter">{t('صوت', 'SOUND')}</span>
                                {p}
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setPracticeStep(3)}
                        className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-blue-200"
                      >
                        {t('جاهز للتجربة! 🎤', 'Ready to try! 🎤')}
                      </button>
                    </motion.div>
                  )}

                  {practiceStep === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-8"
                    >
                      <div className="space-y-2">
                        <h3 className="text-2xl font-black text-slate-800">{t('دورك الآن!', 'Your Turn!') }</h3>
                        <p className="text-slate-500 font-bold">{t('اضغط وتحدث بوضوح', 'Press and speak clearly')}</p>
                      </div>

                      <div className="flex flex-col items-center gap-4">
                        <motion.button
                          animate={isRecording ? { scale: [1, 1.2, 1], transition: { repeat: Infinity } } : {}}
                          onClick={handleRecord}
                          className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-colors ${
                            isRecording ? 'bg-red-500 shadow-red-200' : 'bg-blue-600 shadow-blue-200'
                          }`}
                        >
                          <ICONS.Mic size={56} className="text-white" />
                        </motion.button>
                        {isRecording && (
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map(i => (
                              <motion.div
                                key={i}
                                animate={{ height: [10, 30, 10] }}
                                transition={{ repeat: Infinity, delay: i * 0.1 }}
                                className="w-1.5 bg-red-400 rounded-full"
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <button 
                        onClick={() => setPracticeStep(1)}
                        className="text-blue-600 font-bold hover:underline"
                      >
                        {t('← استمع مرة أخرى', '← Listen again')}
                      </button>
                    </motion.div>
                  )}

                  {practiceStep === 4 && (
                    <motion.div
                      key="step4"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-6"
                    >
                      <div className="bg-green-50 border-2 border-green-100 rounded-[40px] p-10">
                        <div className="text-6xl mb-4">🎉</div>
                        <h2 className="text-3xl font-black text-green-700 mb-2">{t('أحسنت!', 'Well Done!')}</h2>
                        <div className="flex justify-center gap-2 text-amber-500 text-4xl mb-6">
                          <ICONS.Star fill="currentColor" />
                          <ICONS.Star fill="currentColor" />
                          <ICONS.Star fill="currentColor" />
                        </div>
                        <div className="text-4xl font-black text-slate-800 mb-2">95%</div>
                        <p className="text-slate-500 font-bold">{t('نطق ممتاز جداً!', 'Excellent pronunciation!')}</p>
                      </div>

                      <div className="flex gap-4">
                        <button 
                          onClick={() => setPracticeStep(3)}
                          className="flex-1 bg-slate-100 text-slate-700 py-4 rounded-2xl font-bold"
                        >
                          {t('🔄 إعادة', '🔄 Retry')}
                        </button>
                        <button 
                          onClick={() => setActiveWord(null)}
                          className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-200"
                        >
                          {t('رائع! التالي ▶', 'Great! Next ▶')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating WhatsApp Button */}
      <motion.a
        initial={{ scale: 0, opacity: 0 }}
        animate={{ 
          scale: [1, 1.1, 1],
          opacity: 1 
        }}
        transition={{
          scale: {
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          },
          opacity: { duration: 0.3 }
        }}
        whileHover={{ scale: 1.2 }}
        whileTap={{ scale: 0.9 }}
        href="https://wa.me/966509267449?text=ارغب%20بحجز%20موعد%20استشارت"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-24 right-6 z-[120] bg-[#25D366] text-white p-4 rounded-full shadow-2xl flex items-center justify-center group"
        title={t('طلب استشارة وتقييم حالة', 'Request consultation and case evaluation')}
      >
        <ICONS.MessageCircle size={32} />
        <span className="absolute right-full mr-3 bg-white text-slate-800 px-4 py-2 rounded-xl text-sm font-black shadow-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-slate-100">
          {t('طلب استشارة وتقييم حالة', 'Request consultation and case evaluation')}
        </span>
      </motion.a>

      {/* Success Notification */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[110] bg-green-600 text-white px-8 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-3"
          >
            <ICONS.CheckCircle2 size={24} />
            {t('تمت العملية بنجاح! ✨', 'Operation successful! ✨')}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
