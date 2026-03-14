import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Droplet, Mail, Lock, User, Phone, Share2 } from 'lucide-react';

export const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'donor' | 'hospital'>('donor');
  const [referralInput, setReferralInput] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        await updateProfile(user, { displayName: name });
        
        // Handle referral if provided
        if (referralInput.trim()) {
          const q = query(collection(db, 'users'), where('referralCode', '==', referralInput.trim().toUpperCase()));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const referrerDoc = snap.docs[0];
            const referrerData = referrerDoc.data();
            await updateDoc(doc(db, 'users', referrerDoc.id), {
              tokens: (referrerData.tokens || 0) + 25
            });
          }
        }

        // Initialize profile
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          name,
          email,
          role,
          tokens: 50, // Signup bonus
          referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
          referredBy: referralInput.trim().toUpperCase() || null,
          isDonor: role === 'donor',
          bloodType: 'O+', // Default
          createdAt: new Date().toISOString()
        });
      }
      navigate(role === 'hospital' ? '/hospital/dashboard' : '/register');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100"
      >
        <div className="text-center mb-8">
          <div className="inline-flex p-4 bg-red-50 rounded-2xl mb-4">
            <Droplet className="w-8 h-8 text-red-600 fill-red-600" />
          </div>
          <h2 className="text-3xl font-bold text-stone-900">{isLogin ? 'Welcome Back' : 'Join BloodLink'}</h2>
          <p className="text-stone-500 mt-2">{isLogin ? 'Save lives by donating blood' : 'Start your journey as a life saver'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Full Name / Hospital Name"
                  className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-2 p-1 bg-stone-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setRole('donor')}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${role === 'donor' ? 'bg-white text-red-600 shadow-sm' : 'text-stone-500'}`}
                >
                  Donor
                </button>
                <button
                  type="button"
                  onClick={() => setRole('hospital')}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${role === 'hospital' ? 'bg-white text-red-600 shadow-sm' : 'text-stone-50'}`}
                >
                  Hospital
                </button>
              </div>
              <div className="relative">
                <Share2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Referral Code (Optional)"
                  className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all uppercase"
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value)}
                />
              </div>
            </>
          )}
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="email"
              placeholder="Email Address"
              className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="password"
              placeholder="Password"
              className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            className="w-full bg-red-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-red-700 transition-all shadow-lg hover:shadow-red-200 active:scale-95"
          >
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-stone-600 hover:text-red-600 font-medium transition-colors"
          >
            {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
