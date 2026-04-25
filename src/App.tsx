/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Shield, History, Zap, LogOut, User as UserIcon } from 'lucide-react';
import { FileUpload, AppInfo } from './components/ScanView';
import { ResultsView } from './components/ResultsView';
import { HistoryView } from './components/HistoryView';
import { AuthView } from './components/AuthView';
import { analyzePhishingImage } from './services/geminiService';
import { AnalysisResult, HistoryItem } from './types';
import { cn, compressImage } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, query, where, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';

type activeTab = 'scan' | 'history' | 'result';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<activeTab>('scan');
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [currentScanId, setCurrentScanId] = useState<string | undefined>(undefined);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  // Sync history with Firestore
  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }

    const q = query(
      collection(db, 'scans'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: HistoryItem[] = snapshot.docs.map(doc => ({
        id: doc.id,
        imageUrl: doc.data().imageUrl,
        timestamp: doc.data().timestamp,
        result: doc.data() as any
      }));
      setHistory(items);
    }, (error) => {
      console.error("Firestore history sync error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const handleUpload = async (source: string, mimeType: string) => {
    if (!user) return;
    setIsLoading(true);
    let finalBase64 = source;
    
    if (source.startsWith('http')) {
      try {
        const response = await fetch(source);
        const blob = await response.blob();
        finalBase64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.error('Failed to fetch remote image', e);
        setIsLoading(false);
        return;
      }
    }

    let currentMimeType = mimeType;

    // Compress the image before processing and storing to prevent exceeding Firebase/Gemini size limits
    try {
      finalBase64 = await compressImage(finalBase64);
      currentMimeType = 'image/jpeg'; // compressImage outputs image/jpeg
    } catch (e) {
      console.warn("Failed to compress image, using original", e);
    }

    setCurrentImageUrl(finalBase64);
    try {
      const result = await analyzePhishingImage(finalBase64, currentMimeType);
      
      const docRef = await addDoc(collection(db, 'scans'), {
        userId: user.uid,
        imageUrl: finalBase64,
        ...result,
        timestamp: Date.now(),
        serverTime: serverTimestamp()
      });

      setCurrentScanId(docRef.id);
      setAnalysisResult(result);
      setActiveTab('result');
    } catch (error: any) {
      console.error('Analysis failed:', error);
      if (error.message && error.message.includes('API Key')) {
        alert('Configuration Error: Please open your .env file and replace "MY_GEMINI_API_KEY" with your actual Gemini API key to get real AI analysis results.');
      } else {
        alert('Security Protocol Failed: Unable to analyze source image.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const selectHistoryItem = (item: HistoryItem) => {
    setAnalysisResult(item.result);
    setCurrentImageUrl(item.imageUrl);
    setCurrentScanId(item.id);
    setActiveTab('result');
  };

  const handleLogout = () => {
    signOut(auth);
    setActiveTab('scan');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Initializing Security...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#050608] text-[#d1d5db] selection:bg-rose-500/30">
      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-[#0a0c10] sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-rose-600 rounded flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(225,29,72,0.4)]">
            <Shield size={18} />
          </div>
          <div className="flex flex-col -space-y-0.5">
            <h1 className="serif italic text-xl tracking-tight text-white">PhishDeflect <span className="text-[10px] font-sans not-italic font-light opacity-50 ml-2 tracking-widest text-[#d1d5db]">SECURITY v1.0</span></h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-6 mr-4">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-widest opacity-40">User</p>
              <p className="mono text-[11px] text-white/80">{user.displayName || user.email}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
            <NavButton 
              active={activeTab === 'scan'} 
              onClick={() => setActiveTab('scan')} 
              icon={<Zap size={14} />}
              label="NEW SCAN"
            />
            <NavButton 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')} 
              icon={<History size={14} />}
              label="HISTORY"
            />
          </div>

          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-rose-500/10 text-white/40 hover:text-rose-400 rounded-full transition-all border border-transparent hover:border-rose-500/20"
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 relative">
        <AnimatePresence mode="wait">
          {activeTab === 'scan' && (
            <motion.div 
              key="scan"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-3xl mx-auto space-y-12"
            >
              <div className="text-center space-y-6">
                <h2 className="serif italic text-4xl lg:text-6xl text-white leading-tight">
                  Detect <span className="not-italic font-black font-sans uppercase text-rose-500 tracking-tighter">Fake</span> Emails and Websites
                </h2>
                <div className="flex items-center justify-center gap-4">
                  <div className="h-[1px] w-20 bg-gradient-to-r from-transparent to-white/10" />
                  <p className="text-white/40 text-sm font-mono uppercase tracking-[0.2em]">Artificial Intelligence Security</p>
                  <div className="h-[1px] w-20 bg-gradient-l from-transparent to-white/10" />
                </div>
              </div>

              <FileUpload onUpload={handleUpload} isLoading={isLoading} />
              
              <div className="pt-12 border-t border-white/5">
                <AppInfo onSelectSample={(url) => handleUpload(url, 'image/jpeg')} />
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="max-w-4xl mx-auto"
            >
              <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-6">
                <div>
                  <h2 className="serif italic text-3xl text-white">Your Scan History</h2>
                  <p className="text-white/40 text-sm mt-1">Review your past security checks</p>
                </div>
                <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-lg">
                  <span className="mono text-xs text-white/60 font-bold uppercase tracking-widest">{history.length} Scans Found</span>
                </div>
              </div>
              <HistoryView items={history} onSelectItem={selectHistoryItem} />
            </motion.div>
          )}

          {activeTab === 'result' && analysisResult && currentImageUrl && (
            <motion.div 
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                    <History size={20} className="text-white/40" />
                  </div>
                  <div>
                    <h2 className="serif italic text-2xl text-white">Scan Result</h2>
                    <p className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em] mt-0.5">ID: {currentScanId?.substring(0, 12)}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('scan')}
                  className="px-6 py-2.5 bg-white/10 border border-white/10 text-white rounded-full font-mono text-[10px] font-bold uppercase tracking-widest hover:bg-white/15 transition-all"
                >
                  Start New Scan
                </button>
              </div>
              <ResultsView 
                result={analysisResult} 
                imageUrl={currentImageUrl} 
                onReset={() => setActiveTab('scan')}
                scanId={currentScanId}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Strip */}
      <footer className="h-14 border-t border-white/5 bg-[#0a0c10] flex items-center px-8 text-white/30 font-mono text-[10px] tracking-widest uppercase mt-auto">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          SYSTEM STATUS: OPTIMAL
        </div>
        <div className="mx-6 h-4 w-[1px] bg-white/5" />
        <div>ENGINE: GEMINI-3-FLASH + OPENCV_MOCK</div>
        <div className="flex-1" />
        <div className="flex items-center gap-6">
          <span className="opacity-50 italic">Shift + S to Rescan</span>
          <span className="opacity-50 italic">ESC to Home</span>
        </div>
      </footer>

      {/* Grid Overlay */}
      <div className="fixed inset-0 pointer-events-none -z-10 opacity-[0.03] bg-[size:100px_100px] bg-[linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)]" />
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-6 py-2 pr-7 rounded-full font-mono text-[10px] font-bold uppercase tracking-widest transition-all",
        active 
          ? "bg-white text-black shadow-xl" 
          : "text-white/40 hover:text-white hover:bg-white/5"
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
