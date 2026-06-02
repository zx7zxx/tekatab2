import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ICONS } from './constants';

interface AuthProps {
  onSuccess: () => void;
}

export function Auth({ onSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const email = username.includes('@') ? username : `${username}@tkatb.com`;
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      // Give them therapist role by default so they can manage kids
      await setDoc(doc(db, 'users', cred.user.uid), {
        name: username,
        email: email,
        role: 'therapist',
        createdAt: Date.now()
      });
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'حدث خطأ في إنشاء الحساب.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const email = username.includes('@') ? username : `${username}@tkatb.com`;
      await signInWithEmailAndPassword(auth, email, password);
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'حدث خطأ في تسجيل الدخول. تأكد من اسم المستخدم وكلمة المرور.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      const userRef = doc(db, 'users', result.user.uid);
      const userDoc = await getDoc(userRef);
      if (!userDoc.exists()) {
        await setDoc(userRef, {
          name: result.user.displayName || result.user.email,
          email: result.user.email,
          role: 'therapist',
          createdAt: Date.now()
        });
      }
      
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'حدث خطأ في تسجيل الدخول بواسطة قوقل.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white p-8 rounded-[40px] shadow-sm border-2 border-slate-100 max-w-sm w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-3xl mx-auto flex items-center justify-center text-blue-600 mb-4">
            <ICONS.Puzzle size={32} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 font-display">تسجيل الدخول</h2>
          <p className="text-slate-500 font-bold mt-2">مرحباً بك في تطبيق تخاطب</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-6 text-sm font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={isLogin ? handleEmailAuth : handleSignUp} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">اسم المستخدم أو البريد الإلكتروني</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 font-bold focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
              placeholder="اسم المستخدم أو البريد الإلكتروني"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 font-bold focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-2xl transition-colors disabled:opacity-50"
          >
            {isLoading ? 'جاري التحميل...' : (isLogin ? 'دخول' : 'إنشاء حساب جديد')}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button 
            type="button" 
            onClick={() => setIsLogin(!isLogin)} 
            className="text-sm text-blue-600 font-bold hover:underline"
          >
            {isLogin ? 'ليس لديك حساب؟ إنشاء حساب' : 'لديك حساب؟ تسجيل الدخول'}
          </button>
        </div>

        <div className="my-6 flex items-center gap-4">
          <div className="flex-1 h-0.5 bg-slate-100"></div>
          <span className="text-slate-400 font-bold text-sm">أو</span>
          <div className="flex-1 h-0.5 bg-slate-100"></div>
        </div>

        <button
          onClick={handleGoogleAuth}
          disabled={isLoading}
          className="w-full bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-700 font-bold py-3 rounded-2xl transition-colors flex items-center justify-center gap-3"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
          google تسجيل الدخول
        </button>
      </div>
    </div>
  );
}
