
import React, { useState, useCallback, useEffect } from 'react';
import { View, User, Candidate, VoteRecord } from './types';
import Login from './components/Login';
import VotingBoard from './components/VotingBoard';
import VoterSelection from './components/VoterSelection';
import Results from './components/Results';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Manual from './components/Manual';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.LOGIN);
  const [manualSource, setManualSource] = useState<'login' | 'admin'>('login');
  const [user, setUser] = useState<User | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  
  const [dbUrl, setDbUrl] = useState<string>(() => {
    return localStorage.getItem('votecenter_db_url') || "";
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('votecenter_theme');
    return (saved as 'light' | 'dark') || 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('votecenter_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
    }
  };

  const fetchAllData = useCallback(async (customUrl?: string) => {
    const targetUrl = customUrl !== undefined ? customUrl : dbUrl;

    if (!targetUrl || targetUrl.trim() === "") {
      const savedCands = localStorage.getItem('votecenter_candidates');
      if (savedCands) setCandidates(JSON.parse(savedCands));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${targetUrl}?action=getData`);
      if (!response.ok) throw new Error(`Network response was not ok`);

      const data = await response.json();
      if (data) {
        if (data.candidates && Array.isArray(data.candidates)) {
          const mappedCands = data.candidates.map((c: any) => ({
            ...c,
            id: Number(c.id) || Date.now(),
            number: Number(c.number),
            votes: Number(c.votes)
          }));
          setCandidates(mappedCands);
          localStorage.setItem('votecenter_candidates', JSON.stringify(mappedCands));
        }
        if (data.votes && Array.isArray(data.votes)) {
          setVotes(data.votes);
        }
      }
    } catch (error) {
      console.error("Failed to fetch from Google Sheets:", error);
      const savedCands = localStorage.getItem('votecenter_candidates');
      if (savedCands) setCandidates(JSON.parse(savedCands));
    } finally {
      setIsLoading(false);
    }
  }, [dbUrl]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleUpdateDbUrl = (newUrl: string) => {
    setDbUrl(newUrl);
    localStorage.setItem('votecenter_db_url', newUrl);
    fetchAllData(newUrl);
  };

  const handleLogin = (userData: User) => {
    setUser(userData);
    setCurrentView(View.VOTING);
  };

  const handleConfirmVote = useCallback(async (candidateNumber: number | 'none') => {
    if (!user || !dbUrl) return;

    const alreadyVoted = votes.some(v => String(v.studentId) === String(user.studentId));
    if (alreadyVoted) {
      alert("ท่านได้ใช้สิทธิ์ไปแล้ว ไม่สามารถโหวตซ้ำได้");
      setUser(null);
      setCurrentView(View.LOGIN);
      return;
    }

    const newVote = {
      studentId: user.studentId,
      department: user.department,
      votedFor: candidateNumber,
      timestamp: new Date().toISOString()
    };

    setIsLoading(true);
    try {
      await fetch(dbUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ action: "submitVote", vote: newVote })
      });

      setCandidates(prev => prev.map(c => 
        c.number === candidateNumber ? { ...c, votes: c.votes + 1 } : c
      ));
      setVotes(prev => [...prev, newVote as VoteRecord]);

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setUser(null);
        setCurrentView(View.LOGIN);
        fetchAllData();
      }, 2500);

    } catch (error) {
      alert("เกิดข้อผิดพลาดในการบันทึกคะแนน กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsLoading(false);
    }
  }, [user, dbUrl, votes, fetchAllData]);

  const onUpdateCandidates = async (newCandidates: Candidate[]) => {
    setCandidates(newCandidates);
    localStorage.setItem('votecenter_candidates', JSON.stringify(newCandidates));
    
    if (dbUrl && dbUrl.trim() !== "") {
      try {
        await fetch(dbUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({
            action: "syncCandidates",
            candidates: newCandidates
          })
        });
      } catch (e) {
        console.error("Cloud sync failed", e);
      }
    }
  };

  const handleLogout = () => { setUser(null); setCurrentView(View.LOGIN); };
  const onAdminLoginSuccess = () => { setCurrentView(View.ADMIN_DASHBOARD); fetchAllData(); };

  const handleOpenManual = (source: 'login' | 'admin') => {
    setManualSource(source);
    setCurrentView(View.MANUAL);
  };

  if (isLoading && currentView === View.LOGIN && candidates.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050a1a]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-bold animate-pulse text-sm">กำลังเชื่อมต่อ Cloud Database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 relative transition-colors duration-300 overflow-x-hidden">
      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-[60]">
        {deferredPrompt && (
          <button onClick={handleInstallClick} className="w-14 h-14 bg-blue-600 text-white shadow-2xl rounded-full flex items-center justify-center animate-bounce hover:scale-110 active:scale-95 transition-all">
            <span className="text-xl">📲</span>
          </button>
        )}
        <button onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} className="w-14 h-14 bg-white dark:bg-slate-900 shadow-2xl rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-800 hover:scale-110 active:scale-95 transition-all">
          <span className="text-2xl">{theme === 'light' ? '🌙' : '☀️'}</span>
        </button>
      </div>

      {showSuccess && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-2xl text-center scale-up-center border border-slate-200 dark:border-slate-800">
            <div className="w-24 h-24 bg-green-500/20 text-green-500 dark:text-green-400 rounded-full flex items-center justify-center text-5xl mx-auto mb-6 shadow-inner border border-green-500/30">✓</div>
            <h2 className="text-3xl font-bold">โหวตสำเร็จ!</h2>
            <p className="text-slate-500 mt-2 text-sm">ขอบคุณที่มาใช้สิทธิ์... 1 คน 1 เสียง เพื่อรุ่นของเรา</p>
          </div>
        </div>
      )}

      <div className="view-transition">
        {currentView === View.LOGIN && (
          <Login 
            onLogin={handleLogin} 
            onAdminClick={() => setCurrentView(View.ADMIN_LOGIN)} 
            onManualClick={() => handleOpenManual('login')}
            votes={votes}
          />
        )}
        {currentView === View.MANUAL && (
          <Manual 
            onBack={() => setCurrentView(manualSource === 'login' ? View.LOGIN : View.ADMIN_DASHBOARD)} 
            mode={manualSource === 'login' ? 'voter' : 'admin'}
          />
        )}
        {currentView === View.ADMIN_LOGIN && <AdminLogin onSuccess={onAdminLoginSuccess} onBack={() => setCurrentView(View.LOGIN)} />}
        {currentView === View.ADMIN_DASHBOARD && (
          <AdminDashboard 
            candidates={candidates} 
            votes={votes} 
            dbUrl={dbUrl}
            onUpdateDbUrl={handleUpdateDbUrl}
            onUpdateCandidates={onUpdateCandidates} 
            onOpenManual={() => handleOpenManual('admin')}
            onLogout={handleLogout} 
          />
        )}
        {currentView === View.VOTING && user && <VotingBoard user={user} candidates={candidates} onNext={() => setCurrentView(View.SELECTION)} onLogout={handleLogout} />}
        {currentView === View.SELECTION && user && <VoterSelection candidates={candidates} onConfirm={handleConfirmVote} onBack={() => setCurrentView(View.VOTING)} />}
        {currentView === View.RESULTS && <Results candidates={candidates} votes={votes} onBack={handleLogout} />}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .scale-up-center { animation: scale-up-center 0.4s cubic-bezier(0.390, 0.575, 0.565, 1.000) both; }
        @keyframes scale-up-center { 0% { transform: scale(0.5); } 100% { transform: scale(1); } }
      `}} />
    </div>
  );
};

export default App;
