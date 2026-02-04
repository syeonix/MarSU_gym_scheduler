import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Plus, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  CheckCircle, 
  ChevronLeft, 
  ChevronRight,
  Info,
  Printer,
  LayoutDashboard,
  CalendarDays,
  Cloud,
  CloudOff,
  User
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  onSnapshot, 
  query 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';

// Firebase Configuration from environment
const firebaseConfig = {
  apiKey: "AIzaSyByGT0UUHH0_MxpLpEMnQSzE6P1uy3m-AI",
  authDomain: "marsugymnasium.firebaseapp.com",
  projectId: "marsugymnasium",
  storageBucket: "marsugymnasium.firebasestorage.app",
  messagingSenderId: "787393059301",
  appId: "1:787393059301:web:499d3e8f3b81177efbf70c",
  measurementId: "G-7VLE47CC30"
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CATEGORIES = [
  { id: 'class', label: 'Academic Class', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'varsity', label: 'Varsity Training', color: 'bg-maroon-100 text-maroon-700 border-maroon-200' },
  { id: 'event', label: 'Special Event', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { id: 'open', label: 'Open Gym / Faculty', color: 'bg-green-100 text-green-700 border-green-200' },
];

const COURTS = ['Main Court', 'Badminton Court A', 'Badminton Court B', 'Dance Studio'];

const App = () => {
  const [view, setView] = useState('dashboard');
  const [schedule, setSchedule] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    day: 'Monday',
    start: '08:00',
    end: '09:00',
    activity: '',
    court: 'Main Court',
    category: 'class'
  });

  // Handle Authentication
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Handle Real-time Firestore Sync
  useEffect(() => {
    if (!user) return;

    // RULE 1: Use strict path for public data
    const scheduleRef = collection(db, 'artifacts', appId, 'public', 'data', 'schedules');
    
    // RULE 2: Simple query (no complex filters to avoid index requirement)
    const q = query(scheduleRef);

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        }));
        setSchedule(data);
      },
      (error) => {
        console.error("Firestore sync error:", error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      setFormData({ day: 'Monday', start: '08:00', end: '09:00', activity: '', court: 'Main Court', category: 'class' });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;

    const dataPath = collection(db, 'artifacts', appId, 'public', 'data', 'schedules');

    try {
      if (editingItem) {
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', editingItem.id);
        await setDoc(docRef, formData);
      } else {
        await addDoc(dataPath, formData);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error saving to cloud:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'schedules', id);
      await deleteDoc(docRef);
    } catch (error) {
      console.error("Error deleting from cloud:", error);
    }
  };

  const getCategoryStyles = (catId) => {
    return CATEGORIES.find(c => c.id === catId)?.color || 'bg-gray-100 text-gray-700';
  };

  const sortedSchedule = useMemo(() => {
    return [...schedule].sort((a, b) => a.start.localeCompare(b.start));
  }, [schedule]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-red-700 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500 font-medium">Connecting to MarSU Cloud...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900 font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-700 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-inner">M</div>
              <div>
                <h1 className="text-xl font-bold text-red-800 leading-tight">MarSU Gym</h1>
                <p className="text-xs text-slate-500 uppercase tracking-wider flex items-center">
                  Scheduler System 
                  <span className="ml-2 flex items-center text-green-600 lowercase font-normal capitalize">
                    <Cloud size={12} className="mr-1" /> Cloud Synced
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex space-x-1 bg-gray-100 p-1 rounded-lg">
                <button 
                  onClick={() => setView('dashboard')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${view === 'dashboard' ? 'bg-white shadow-sm text-red-700' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <LayoutDashboard size={18} />
                  <span>Dashboard</span>
                </button>
                <button 
                  onClick={() => setView('schedule')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${view === 'schedule' ? 'bg-white shadow-sm text-red-700' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <CalendarDays size={18} />
                  <span>Full Schedule</span>
                </button>
              </div>
              <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
                <User size={14} className="text-slate-400" />
                <span className="text-[10px] font-mono text-slate-500 max-w-[80px] truncate">{user?.uid}</span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'dashboard' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-gradient-to-r from-red-800 to-red-600 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="relative z-10">
                  <h2 className="text-2xl font-bold mb-2">Facility Dashboard</h2>
                  <p className="opacity-90 mb-6 max-w-md">Manage the Marinduque State University gymnasium facility schedule. All changes sync in real-time across all administrative devices.</p>
                  <button 
                    onClick={() => handleOpenModal()}
                    className="bg-white text-red-700 px-6 py-2.5 rounded-full font-semibold flex items-center space-x-2 hover:bg-gray-100 transition-colors shadow-lg"
                  >
                    <Plus size={20} />
                    <span>Create New Entry</span>
                  </button>
                </div>
                <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4">
                   <Calendar size={300} />
                </div>
              </div>

              {/* Today's Schedule */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b flex justify-between items-center bg-white">
                  <h3 className="font-bold text-lg flex items-center space-x-2">
                    <Clock className="text-red-700" size={20} />
                    <span>Today's Activities</span>
                  </h3>
                  <span className="text-sm font-medium text-slate-500">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="divide-y">
                  {sortedSchedule.filter(s => s.day === DAYS[new Date().getDay() - 1 === -1 ? 6 : new Date().getDay() - 1]).length > 0 ? (
                    sortedSchedule
                      .filter(s => s.day === DAYS[new Date().getDay() - 1 === -1 ? 6 : new Date().getDay() - 1])
                      .map(item => (
                        <div key={item.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div className="flex items-start space-x-4">
                            <div className="bg-gray-100 px-3 py-2 rounded text-center min-w-[80px]">
                              <span className="block text-xs font-bold text-slate-400 uppercase">Start</span>
                              <span className="text-sm font-bold text-slate-700">{item.start}</span>
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-800">{item.activity}</h4>
                              <div className="flex items-center space-x-3 mt-1 text-sm text-slate-500">
                                <span className="flex items-center"><MapPin size={14} className="mr-1" /> {item.court}</span>
                                <span className="flex items-center"><Clock size={14} className="mr-1" /> {item.end}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                             <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryStyles(item.category)}`}>
                              {CATEGORIES.find(c => c.id === item.category)?.label}
                            </span>
                            <button onClick={() => handleOpenModal(item)} className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-blue-50">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => handleDelete(item.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-full hover:bg-red-50">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="p-12 text-center text-slate-400">
                      <p>No activities scheduled for today.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="font-bold mb-4 flex items-center"><Info className="text-red-700 mr-2" size={18} /> Facility Info</h3>
                <ul className="space-y-4">
                  <li className="flex justify-between text-sm">
                    <span className="text-slate-500">Operating Hours</span>
                    <span className="font-semibold">6:00 AM - 9:00 PM</span>
                  </li>
                  <li className="flex justify-between text-sm">
                    <span className="text-slate-500">Cloud Status</span>
                    <span className="font-semibold text-green-600 flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                      Connected
                    </span>
                  </li>
                  <li className="flex justify-between text-sm">
                    <span className="text-slate-500">Total Bookings</span>
                    <span className="font-semibold">{schedule.length} Entries</span>
                  </li>
                </ul>
              </div>

              <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                <h3 className="font-bold text-blue-800 mb-2">Cloud Storage Active</h3>
                <p className="text-xs text-blue-700 leading-relaxed">
                  Data is securely stored in the university's cloud database. 
                  All authorized staff can access and update this schedule. 
                  Always check for conflicts before approving new requests.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b flex flex-col md:flex-row md:justify-between md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Master Gym Schedule</h2>
                <p className="text-slate-500 text-sm">Full weekly breakdown (Synced Across All Users)</p>
              </div>
              <div className="flex items-center space-x-3">
                <button 
                  onClick={() => window.print()}
                  className="flex items-center space-x-2 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50 text-slate-600"
                >
                  <Printer size={18} />
                  <span>Print PDF</span>
                </button>
                <button 
                  onClick={() => handleOpenModal()}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-medium hover:bg-red-800"
                >
                  <Plus size={18} />
                  <span>Add Schedule</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[1000px] p-6">
                <div className="grid grid-cols-7 gap-4">
                  {DAYS.map(day => (
                    <div key={day} className="space-y-4">
                      <div className="bg-slate-100 p-2 rounded text-center font-bold text-slate-600 text-sm border-b-2 border-slate-200">
                        {day}
                      </div>
                      <div className="space-y-3">
                        {sortedSchedule
                          .filter(s => s.day === day)
                          .map(item => (
                            <div 
                              key={item.id} 
                              onClick={() => handleOpenModal(item)}
                              className={`p-3 rounded-lg border text-xs cursor-pointer hover:shadow-md transition-all ${getCategoryStyles(item.category)}`}
                            >
                              <div className="font-bold truncate">{item.activity}</div>
                              <div className="mt-1 flex items-center opacity-80">
                                <Clock size={10} className="mr-1" /> {item.start} - {item.end}
                              </div>
                              <div className="mt-1 flex items-center font-medium">
                                <MapPin size={10} className="mr-1" /> {item.court}
                              </div>
                            </div>
                          ))}
                        {sortedSchedule.filter(s => s.day === day).length === 0 && (
                          <div className="border-2 border-dashed border-gray-100 rounded-lg p-6 text-center text-gray-300 text-[10px] uppercase">
                            No Entry
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal for Editing/Adding */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-red-800 p-6 text-white flex justify-between items-center">
              <h3 className="text-xl font-bold">{editingItem ? 'Edit Schedule' : 'New Schedule Entry'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. PE Class, Basketball Semi-Finals"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                  value={formData.activity}
                  onChange={e => setFormData({...formData, activity: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Day</label>
                  <select 
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                    value={formData.day}
                    onChange={e => setFormData({...formData, day: e.target.value})}
                  >
                    {DAYS.map(day => <option key={day} value={day}>{day}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select 
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                    value={formData.category}
                    onChange={e => setFormData({...formData, category: e.target.value})}
                  >
                    {CATEGORIES.map(cat => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start Time</label>
                  <input 
                    type="time" 
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                    value={formData.start}
                    onChange={e => setFormData({...formData, start: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">End Time</label>
                  <input 
                    type="time" 
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                    value={formData.end}
                    onChange={e => setFormData({...formData, end: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location/Court</label>
                <select 
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                  value={formData.court}
                  onChange={e => setFormData({...formData, court: e.target.value})}
                >
                  {COURTS.map(court => <option key={court} value={court}>{court}</option>)}
                </select>
              </div>
              <div className="pt-4 flex space-x-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 border rounded-lg font-medium text-slate-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 shadow-md"
                >
                  {editingItem ? 'Update Item' : 'Add to Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t mt-12 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm mb-2">© 2025 Marinduque State University - Physical Education Office</p>
          <div className="flex justify-center space-x-6 text-xs font-medium uppercase tracking-widest text-slate-400">
            <span>Official Facility Portal</span>
            <span>•</span>
            <span>Cloud Enabled</span>
          </div>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          nav, footer, .no-print, button, .bg-blue-50 { display: none !important; }
          .bg-gray-50 { background: white !important; }
          main { padding: 0 !important; max-width: 100% !important; }
          .bg-white { border: none !important; box-shadow: none !important; }
          .min-w-[1000px] { min-width: 100% !important; }
          .grid-cols-7 { gap: 10px !important; }
        }
      `}} />
    </div>
  );
};

export default App;
