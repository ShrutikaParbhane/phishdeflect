import React from 'react';
import { HistoryItem } from '../types';
import { Clock, ShieldCheck, ShieldAlert, ShieldQuestion, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface HistoryViewProps {
  items: HistoryItem[];
  onSelectItem: (item: HistoryItem) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ items, onSelectItem }) => {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-zinc-200 p-12 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-zinc-50 mb-4">
          <Clock className="w-6 h-6 text-zinc-300" />
        </div>
        <p className="text-sm text-zinc-500 font-sans">No detection logs found in current session.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" id="history-list">
      {items.map((item, idx) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.05 }}
          onClick={() => onSelectItem(item)}
          className={cn(
            "flex items-center gap-6 p-5 card glass cursor-pointer hover:border-rose-500/30 transition-all group relative",
            "bg-[#0f1117]"
          )}
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <div className="w-16 h-16 rounded-lg bg-black overflow-hidden border border-white/10 flex-shrink-0 group-hover:border-white/20 transition-all">
            <img src={item.imageUrl} alt="Thumb" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1.5">
              <StatusIcon verdict={item.result.verdict} size={14} />
              <span className={cn(
                "text-[10px] font-bold font-mono tracking-widest",
                item.result.verdict === 'Legitimate' ? 'text-emerald-400' : 
                item.result.verdict === 'Phishing' ? 'text-rose-400' : 'text-amber-400'
              )}>
                {item.result.verdict.toUpperCase()}
              </span>
              <span className="text-[10px] text-white/20 font-mono">
                {new Date(item.timestamp).toLocaleTimeString()} — ID: {item.id.substring(0, 8)}
              </span>
            </div>
            <p className="text-sm text-white/60 truncate font-sans group-hover:text-white/80 transition-colors">
              {item.result.summary.substring(0, 120)}...
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-[9px] font-mono text-white/20 uppercase tracking-widest leading-none mb-1">Inference</div>
              <div className="text-sm font-bold text-white/80">{(item.result.confidence * 100).toFixed(0)}%</div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/10 group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
          </div>
        </motion.div>
      ))}
    </div>
  );
};

const StatusIcon = ({ verdict, size }: { verdict: string; size: number }) => {
  if (verdict === 'Legitimate') return <ShieldCheck size={size} className="text-emerald-600" />;
  if (verdict === 'Phishing') return <ShieldAlert size={size} className="text-rose-600" />;
  return <ShieldQuestion size={size} className="text-amber-600" />;
};
