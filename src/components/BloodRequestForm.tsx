import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BloodType, UrgencyLevel } from '../types';
import { Droplet, Hospital, MapPin, AlertCircle, Send } from 'lucide-react';

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const BloodRequestForm: React.FC = () => {
  const [bloodType, setBloodType] = useState<BloodType>('O+');
  const [units, setUnits] = useState('1');
  const [hospitalName, setHospitalName] = useState('');
  const [address, setAddress] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState<{lat: number, lng: number}>({ lat: 17.3850, lng: 78.4867 });
  const [locating, setLocating] = useState(false);
  const navigate = useNavigate();

  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      navigate('/auth');
      return;
    }
    setLoading(true);

    try {
      await addDoc(collection(db, 'requests'), {
        requesterId: auth.currentUser.uid,
        bloodType,
        units: parseInt(units),
        hospitalName,
        location: {
          address,
          lat: coords.lat,
          lng: coords.lng
        },
        urgency,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      navigate('/requests');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100"
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-red-50 rounded-2xl">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-stone-900">Request Blood</h2>
            <p className="text-stone-500">Submit an urgent request for blood donation.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-stone-700 flex items-center gap-2">
                <Droplet className="w-4 h-4 text-red-500" /> Blood Type Needed
              </label>
              <select
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodType)}
              >
                {BLOOD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-stone-700">Units Required</label>
              <input
                type="number"
                min="1"
                max="10"
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-stone-700 flex items-center gap-2">
              <Hospital className="w-4 h-4 text-red-500" /> Hospital Name
            </label>
            <input
              type="text"
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="e.g. Apollo Hospital"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-semibold text-stone-700 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-500" /> Hospital Location
              </label>
              <button
                type="button"
                onClick={handleGetLocation}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
              >
                {locating ? 'Locating...' : 'Use My Current Location'}
              </button>
            </div>
            <input
              type="text"
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full address"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-stone-700">Urgency Level</label>
            <div className="flex gap-4">
              {(['normal', 'critical'] as UrgencyLevel[]).map(level => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setUrgency(level)}
                  className={`flex-1 py-3 rounded-xl font-semibold border transition-all ${
                    urgency === level 
                      ? 'bg-red-600 text-white border-red-600 shadow-md' 
                      : 'bg-white text-stone-600 border-stone-200 hover:border-red-300'
                  }`}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-red-700 transition-all shadow-lg flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Submitting...' : (
              <>
                <Send className="w-5 h-5" />
                Post Request
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
