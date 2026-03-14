import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { UserProfile, BloodRequest } from '../types';
import { motion } from 'motion/react';
import { Award, Calendar, Droplet, Clock, Share2, TrendingUp, Heart } from 'lucide-react';
import { format, addDays, differenceInDays } from 'date-fns';
import { aiService } from '../services/aiService';
import { seedFakeRequests } from '../services/seedData';

export const Dashboard: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [prediction, setPrediction] = useState<string>('Analyzing demand...');
  const [recoveryTips, setRecoveryTips] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!auth.currentUser) return;
      
      await seedFakeRequests(auth.currentUser.uid); // Seed data if empty
      
      const docSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (docSnap.exists()) {
        const p = docSnap.data() as UserProfile;
        setProfile(p);
        
        // AI Prediction
        const requestsSnap = await getDocs(query(collection(db, 'requests'), orderBy('createdAt', 'desc'), limit(10)));
        const recentRequests = requestsSnap.docs.map(d => d.data());
        if (recentRequests.length > 0) {
          const pred = await aiService.predictDemand(recentRequests);
          setPrediction(pred);
        } else {
          setPrediction('Not enough data for prediction yet.');
        }

        // AI Recovery Tips if donated recently
        if (p.lastDonationDate) {
          const tips = await aiService.getRecoveryTips({
            age: p.age || 25,
            weight: p.weight || 60,
            bloodType: p.bloodType
          });
          setRecoveryTips(tips);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div className="text-center py-12">Loading your dashboard...</div>;
  if (!profile) return <div className="text-center py-12">Please complete your profile first.</div>;

  const nextEligibleDate = profile.lastDonationDate 
    ? addDays(new Date(profile.lastDonationDate), 90) 
    : null;
  const daysToWait = nextEligibleDate ? differenceInDays(nextEligibleDate, new Date()) : 0;
  const isEligible = !nextEligibleDate || daysToWait <= 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Token Balance */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-gradient-to-br from-red-600 to-red-700 p-6 rounded-3xl text-white shadow-xl"
        >
          <div className="flex justify-between items-start mb-4">
            <Award className="w-10 h-10 opacity-80" />
            <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-1 rounded">Rewards</span>
          </div>
          <h3 className="text-4xl font-black">{profile.tokens}</h3>
          <p className="text-red-100 font-medium">Available Tokens</p>
        </motion.div>

        {/* Eligibility Status */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-3xl border border-stone-100 shadow-md"
        >
          <div className="flex justify-between items-start mb-4">
            <Droplet className={`w-10 h-10 ${isEligible ? 'text-green-500' : 'text-red-500'}`} />
            <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded ${isEligible ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {isEligible ? 'Eligible' : 'Cooldown'}
            </span>
          </div>
          <h3 className="text-2xl font-bold text-stone-900">
            {isEligible ? 'Ready to Donate' : `Wait ${daysToWait} Days`}
          </h3>
          <p className="text-stone-500 text-sm mt-1">
            {nextEligibleDate ? `Next eligible: ${format(nextEligibleDate, 'dd/MM/yyyy')}` : 'You can donate anytime!'}
          </p>
        </motion.div>

        {/* Referral Code */}
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-3xl border border-stone-100 shadow-md"
        >
          <div className="flex justify-between items-start mb-4">
            <Share2 className="w-10 h-10 text-blue-500" />
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-1 rounded">Referral</span>
          </div>
          <h3 className="text-2xl font-mono font-bold text-stone-900">{profile.referralCode}</h3>
          <p className="text-stone-500 text-sm mt-1">Share code to earn 25 tokens!</p>
        </motion.div>
      </div>

      {/* AI Demand Prediction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-stone-900 text-white p-8 rounded-3xl shadow-2xl relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-red-500" />
              <span className="text-sm font-bold uppercase tracking-widest text-stone-400">AI Demand Predictor</span>
            </div>
            <p className="text-2xl font-medium leading-relaxed italic">
              "{prediction}"
            </p>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 blur-3xl rounded-full -mr-32 -mt-32"></div>
        </div>

        {recoveryTips && (
          <div className="bg-red-50 p-8 rounded-3xl border border-red-100 shadow-md relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <Heart className="w-5 h-5 text-red-600" />
                <span className="text-sm font-bold uppercase tracking-widest text-red-700">AI Recovery Advisor</span>
              </div>
              <p className="text-stone-800 text-sm leading-relaxed whitespace-pre-wrap">
                {recoveryTips}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-md">
          <h4 className="text-xl font-bold mb-4">Recent Activity</h4>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-stone-50 rounded-2xl">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold">Signup Bonus</p>
                <p className="text-sm text-stone-500">+50 Tokens</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-md">
          <h4 className="text-xl font-bold mb-4">Health Profile</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-stone-50 rounded-2xl">
              <p className="text-xs text-stone-500 uppercase font-bold">Blood Type</p>
              <p className="text-2xl font-bold text-red-600">{profile.bloodType}</p>
            </div>
            <div className="p-4 bg-stone-50 rounded-2xl">
              <p className="text-xs text-stone-500 uppercase font-bold">Weight</p>
              <p className="text-2xl font-bold text-stone-900">{profile.weight} kg</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
