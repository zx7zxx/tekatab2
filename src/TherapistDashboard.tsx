import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { collection, doc, setDoc, getDocs, query, where, orderBy, onSnapshot, deleteDoc } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { ICONS, CATEGORIES } from './constants';

const secondaryApp = initializeApp(firebaseConfig, "Secondary");
const secondaryAuth = getAuth(secondaryApp);

export function TherapistDashboard() {
  const [children, setChildren] = useState<any[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [childProgress, setChildProgress] = useState<any[]>([]);

  useEffect(() => {
    // Show all users for testing purpose
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChildren(docs);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedChild) {
      setChildProgress([]);
      return;
    }
    const q = query(
      collection(db, `users/${selectedChild}/progress`),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChildProgress(docs);
    });
    return () => unsubscribe();
  }, [selectedChild]);

  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setError('');
    setSuccess('');

    try {
      if (!newUsername || !newPassword || !newName) {
        throw new Error('يرجى تعبئة كافة الحقول بالبيانات.');
      }
      const email = newUsername.includes('@') ? newUsername : `${newUsername}@tkatb.com`;
      
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, newPassword);
      await signOut(secondaryAuth); // Sign out of the secondary app
      
      const newUserId = userCredential.user.uid;
      
      // Save profile in Firestore
      await setDoc(doc(db, 'users', newUserId), {
        name: newName,
        email: email,
        role: 'child',
        parentId: auth.currentUser?.uid,
        createdAt: Date.now()
      });

      setSuccess('تم إنشاء حساب الطفل بنجاح');
      setNewUsername('');
      setNewPassword('');
      setNewName('');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'فشل في إنشاء الحساب');
    } finally {
      setIsCreating(false);
    }
  };

  const updateStatus = async (childId: string, progressId: string, status: string) => {
    try {
      await setDoc(doc(db, `users/${childId}/progress/${progressId}`), { status }, { merge: true });
    } catch(err) {
      console.error("Failed to update status", err);
    }
  };

  const deleteProgress = async (childId: string, progressId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المقطع؟')) {
      try {
        await deleteDoc(doc(db, `users/${childId}/progress/${progressId}`));
      } catch(err) {
        console.error("Failed to delete progress", err);
      }
    }
  };

  const getWordDetails = (wordId: string) => {
    for (const cat of CATEGORIES) {
      const word = cat.words.find(w => w.id === wordId);
      if (word) return word;
    }
    return null;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 pb-24" dir="rtl">
      <div>
        <h2 className="text-3xl font-black text-slate-800 font-display flex items-center gap-3">
          <ICONS.Users className="text-blue-500" />
          متابعة الأخصائي
        </h2>
        <p className="text-slate-500 font-bold mt-2">إدارة حسابات الأطفال ومتابعة إنجازاتهم</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Children List and Creation */}
        <div className="col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm">
            <h3 className="font-bold text-lg mb-4">إنشاء حساب لطفل</h3>
            {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
            {success && <div className="text-green-500 text-sm mb-4">{success}</div>}
            <form onSubmit={handleCreateChild} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">الاسم</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-sm font-bold" required />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">اسم المستخدم (للتسجيل)</label>
                <input type="text" value={newUsername} onChange={e => setNewUsername(e.target.value)} placeholder="اسم المستخدم" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-sm font-bold" required />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">كلمة المرور</label>
                <input type="text" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-3 py-2 text-sm font-bold" required />
              </div>
              <button disabled={isCreating} className="w-full bg-blue-600 text-white font-bold py-2 rounded-xl hover:bg-blue-700">
                {isCreating ? 'جاري الإنشاء...' : 'إضافة طفل'}
              </button>
            </form>
          </div>

          <div className="bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm">
            <h3 className="font-bold text-lg mb-4">قائمة الأطفال</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
              {children.length === 0 && <p className="text-sm text-slate-400">لا يوجد أطفال مضافين</p>}
              {children.map(child => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChild(child.id)}
                  className={`w-full text-right p-3 rounded-2xl border-2 transition-colors flex items-center justify-between ${selectedChild === child.id ? 'border-blue-500 bg-blue-50' : 'border-slate-100 hover:border-slate-200'}`}
                >
                  <span className="font-bold text-slate-700">{child.name}</span>
                  <ICONS.ChevronLeft size={16} className={selectedChild === child.id ? 'text-blue-500' : 'text-slate-300'} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Progress List */}
        <div className="col-span-2">
          {selectedChild ? (
            <div className="bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm min-h-[500px]">
              <h3 className="font-bold text-xl mb-6">المقاطع المسجلة والمتابعة</h3>
              <div className="space-y-4">
                {childProgress.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 font-bold">لا توجد تسجيلات بعد لهذا الطفل</div>
                ) : (
                  childProgress.map(progress => {
                    const word = getWordDetails(progress.wordId);
                    return (
                      <div key={progress.id} className="border-2 border-slate-100 rounded-2xl p-4 flex flex-col md:flex-row gap-6">
                        {progress.videoUrl && (
                          <div className="w-full md:w-48 aspect-video bg-black rounded-xl overflow-hidden shrink-0">
                            <video src={progress.videoUrl} controls className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-3xl">{word?.emoji}</span>
                              <h4 className="font-black text-lg text-slate-800">{word?.ar || progress.wordId}</h4>
                            </div>
                            <span className="text-xs font-bold text-slate-400">
                              {new Date(progress.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => updateStatus(selectedChild, progress.id, 'approved')}
                              className={`px-4 py-1.5 rounded-lg text-sm font-bold border-2 transition-colors ${progress.status === 'approved' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-white border-slate-200 text-slate-600 hover:border-green-400'}`}
                            >
                              قبول النطق
                            </button>
                            <button 
                              onClick={() => updateStatus(selectedChild, progress.id, 'rejected')}
                              className={`px-4 py-1.5 rounded-lg text-sm font-bold border-2 transition-colors ${progress.status === 'rejected' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-white border-slate-200 text-slate-600 hover:border-red-400'}`}
                            >
                              يحتاج تدريب
                            </button>
                            <button
                              onClick={() => deleteProgress(selectedChild, progress.id)}
                              className="px-4 py-1.5 rounded-lg text-sm font-bold border-2 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-500 transition-colors"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 p-6 rounded-3xl border-2 border-slate-100 border-dashed h-full flex flex-col items-center justify-center text-slate-400 min-h-[500px]">
              <ICONS.User size={48} className="mb-4 opacity-50" />
              <p className="font-bold">اختر طفلاً لعرض إنجازاته</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
