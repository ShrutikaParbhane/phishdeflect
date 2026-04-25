import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, ShieldQuestion, ExternalLink, AlertTriangle, MessageSquare, Send, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AnalysisResult } from '../types';
import Markdown from 'react-markdown';
import { cn } from '../lib/utils';
import { db, auth } from '../lib/firebase';
import { addDoc, collection } from 'firebase/firestore';

// Error handling utility as per Firebase integration instructions
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo.error;
}

interface ResultsViewProps {
  result: AnalysisResult;
  imageUrl: string;
  onReset: () => void;
  scanId?: string;
}

export const ResultsView: React.FC<ResultsViewProps> = ({ result, imageUrl, onReset, scanId }) => {
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [userVerdict, setUserVerdict] = useState<'Legitimate' | 'Phishing' | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const isSafe = result.verdict === 'Legitimate';
  const isDanger = result.verdict === 'Phishing';

  const VerdictIcon = isSafe ? ShieldCheck : isDanger ? ShieldAlert : ShieldQuestion;
  const verdictColor = isSafe ? 'text-emerald-400' : isDanger ? 'text-rose-400' : 'text-amber-400';
  const verdictBg = isSafe ? 'bg-emerald-500/10' : isDanger ? 'bg-rose-500/10' : 'bg-amber-500/10';
  const verdictBorder = isSafe ? 'border-emerald-500/30' : isDanger ? 'border-rose-500/30' : 'border-amber-500/30';

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userVerdict || !auth.currentUser) return;

    setIsSubmitting(true);
    setFeedbackError(null);
    const feedbackPath = 'feedback';
    try {
      await addDoc(collection(db, feedbackPath), {
        scanId: scanId || 'transient',
        userId: auth.currentUser.uid,
        userVerdict,
        comment,
        timestamp: Date.now(),
        aiVerdict: result.verdict
      });
      setFeedbackSubmitted(true);
    } catch (error) {
      setFeedbackError(handleFirestoreError(error, OperationType.WRITE, feedbackPath));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      id="results-display"
    >
      {/* Left Column: Visual Analysis */}
      <div className="lg:col-span-7 space-y-6">
        <div className="card bg-black relative group">
          <img src={imageUrl} alt="Source Scan" className="w-full h-auto object-contain opacity-70 group-hover:opacity-90 transition-opacity" />
          
          {/* Overlay Grid */}
          <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,_transparent_1px),_linear-gradient(90deg,_rgba(255,255,255,0.05)_1px,_transparent_1px)] bg-[size:40px_40px]" />
          <div className="absolute inset-0 heatmap-overlay opacity-40 pointer-events-none" />
          
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1 bg-black/80 text-white font-mono text-[10px] tracking-widest uppercase border border-white/20">
              Visual Scan Active / Analyzing Patterns
            </span>
          </div>

          <div className="absolute bottom-4 left-4 glass p-3 rounded-lg border border-white/10 hidden md:block">
            <p className="mono text-[10px] text-white/60 leading-tight">
              [SYSTEM] Image checking... DONE<br />
              [SYSTEM] Visual Match Score: {(result.confidence).toFixed(2)}<br />
              [SYSTEM] Text detected: {result.extractedText.length} chars
            </p>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-mono text-xs font-bold uppercase mb-4 tracking-tighter flex items-center gap-2 text-white/60">
            <AlertTriangle className="w-4 h-4 text-rose-500" /> Security Warnings
          </h3>
          <div className="space-y-3">
            {result.anomalies.map((anomaly, idx) => (
              <div key={idx} className="p-4 rounded-lg bg-white/[0.02] border border-white/5 flex gap-4 hover:border-white/10 transition-all">
                <div className={cn(
                  "w-1 h-12 rounded-full",
                  anomaly.severity === 'High' ? 'bg-rose-500' : anomaly.severity === 'Medium' ? 'bg-orange-500' : 'bg-white/20'
                )} />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/20">{anomaly.type}</span>
                    <span className={cn(
                      "text-[9px] font-bold uppercase px-1.5 py-0.5 rounded",
                      anomaly.severity === 'High' ? 'bg-rose-500/10 text-rose-400' : 'bg-white/5 text-white/40'
                    )}>{anomaly.severity} Alert</span>
                  </div>
                  <p className="text-sm text-white/80 leading-snug">{anomaly.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Metadata & Scoring */}
      <div className="lg:col-span-5 space-y-6">
        <div className={cn("p-8 rounded-xl border flex flex-col items-center text-center accent-border relative overflow-hidden", verdictBg, verdictBorder, verdictColor)}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 blur-3xl -mr-16 -mt-16 rounded-full" />
          <VerdictIcon className="w-16 h-16 mb-4" />
          <h2 className="serif italic text-3xl mb-2 text-white">{result.verdict}</h2>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/10 mb-4">
            <span className="mono text-xs font-bold text-white">{(result.confidence * 100).toFixed(1)}% Accuracy Score</span>
          </div>
          <p className="text-[10px] uppercase tracking-widest text-white/40 italic">Global Threat Database Check</p>
        </div>

        <div className="card p-6">
          <h3 className="font-mono text-[10px] font-bold uppercase mb-4 tracking-widest text-white/40">Security Checks</h3>
          <div className="space-y-4">
            <ScoreMeter label="Look & Feel" score={result.scoreBreakdown.visualAesthetic} />
            <ScoreMeter label="Brand Match" score={result.scoreBreakdown.brandingConsistency} />
            <ScoreMeter label="Urgent Tone" score={result.scoreBreakdown.textUrgency} invert />
            <ScoreMeter label="Link Safety" score={result.scoreBreakdown.urlAuthenticity} />
          </div>
        </div>

        {/* Feedback Mechanism */}
        <div className="card p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-rose-500/20" />
          <h3 className="font-mono text-[10px] font-bold uppercase mb-4 tracking-widest text-white/40 flex items-center gap-2">
            <MessageSquare className="w-3 h-3" /> Help us improve
          </h3>
          
          <AnimatePresence mode="wait">
            {!feedbackSubmitted ? (
              <motion.form 
                key="feedback-form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleFeedback} 
                className="space-y-4"
              >
                <p className="text-xs text-white/50 leading-relaxed font-sans">
                  Was this scan accurate? Let us know.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUserVerdict('Legitimate')}
                    className={cn(
                      "py-2 rounded-lg text-[10px] font-mono border transition-all",
                      userVerdict === 'Legitimate' 
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                        : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'
                    )}
                  >
                    REAL / SAFE
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserVerdict('Phishing')}
                    className={cn(
                      "py-2 rounded-lg text-[10px] font-mono border transition-all",
                      userVerdict === 'Phishing' 
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-400' 
                        : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'
                    )}
                  >
                    FAKE / SCAM
                  </button>
                </div>
                {feedbackError && <p className="text-[10px] text-rose-500 font-mono">{feedbackError}</p>}
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Notes (optional)..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-white/20 transition-all font-sans min-h-[60px]"
                />
                <button
                  type="submit"
                  disabled={!userVerdict || isSubmitting}
                  className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-lg font-mono text-[10px] uppercase tracking-widest transition-all disabled:opacity-30 border border-white/10 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Send className="w-3 h-3 animate-pulse" /> : 'Send Report'}
                </button>
              </motion.form>
            ) : (
              <motion.div 
                key="feedback-success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-4 text-center space-y-2"
              >
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-xs text-emerald-400 font-mono uppercase tracking-widest">Report Sent</p>
                <p className="text-[10px] text-white/30 font-sans">Thank you for your report.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="card p-6 bg-white/[0.01]">
          <h3 className="font-mono text-[10px] font-bold uppercase mb-4 text-white/20 tracking-widest">What to do now</h3>
          <ul className="space-y-3">
            {result.recommendations.map((rec, idx) => (
              <li key={idx} className="flex gap-3 text-xs">
                <span className="text-rose-500 font-mono mt-0.5">{idx + 1}.</span>
                <span className="text-white/60 leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <button 
          onClick={onReset}
          className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl font-mono text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3 group"
          id="new-scan-button"
        >
          Start New Scan <ExternalLink className="w-3 h-3 opacity-30 group-hover:opacity-100 transition-all" />
        </button>
      </div>

      <div className="lg:col-span-12">
        <div className="card p-8 bg-white/[0.02]">
          <h3 className="font-mono text-[10px] font-bold uppercase mb-6 tracking-widest text-white/30">Analysis Summary</h3>
          <div className="prose prose-sm max-w-none prose-invert text-white/60 leading-relaxed markdown-content">
            <Markdown>{result.summary}</Markdown>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ScoreMeter = ({ label, score, invert = false }: { label: string; score: number, invert?: boolean }) => {
  const percentage = (score / 10) * 100;
  const isHighRisk = invert ? score > 6 : score < 4;
  
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] font-mono tracking-widest">
        <span className="text-white/30 uppercase">{label}</span>
        <span className="font-bold text-white/60">{score}/10</span>
      </div>
      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          className={cn(
            "h-full rounded-full transition-all duration-1000",
            isHighRisk ? 'bg-rose-500/80 shadow-[0_0_10px_rgba(239,68,68,0.3)]' : 'bg-emerald-500/60'
          )}
        />
      </div>
    </div>
  );
};
