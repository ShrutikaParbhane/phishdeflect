import React, { useState, useRef } from 'react';
import { Upload, ChevronRight, AlertCircle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface FileUploadProps {
  onUpload: (base64: string, mimeType: string) => void;
  isLoading: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onUpload, isLoading }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (PNG, JPG, etc.)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      onUpload(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div
      className={cn(
        "relative rounded-2xl border transition-all duration-500 overflow-hidden group min-h-[400px] flex flex-col items-center justify-center text-center px-8",
        "bg-card shadow-2xl",
        isDragging ? "border-rose-500 bg-rose-500/5" : "border-white/10 hover:border-white/20",
        isLoading && "opacity-50 pointer-events-none cursor-wait"
      )}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={onDrop}
      id="upload-container"
    >
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      
      {/* Decorative Scanner Line */}
      <motion.div 
        animate={{ top: ['0%', '100%', '0%'] }}
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        className="absolute left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-rose-500 to-transparent z-10 opacity-20 pointer-events-none"
      />

      <div className="relative z-20 flex flex-col items-center">
        <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:border-rose-500/30 transition-all duration-500 shadow-inner">
          <Upload className="w-8 h-8 text-white/40 group-hover:text-rose-500 transition-colors" />
        </div>
        
        <h2 className="serif italic text-3xl text-white mb-3">
          Initialize <span className="font-sans not-italic font-black uppercase tracking-tighter text-rose-500">Visual Probe</span>
        </h2>
        <p className="text-white/40 max-w-sm mb-10 font-sans text-sm leading-relaxed">
          Ingest screen capture data for structural SSIM analysis, OCR vector extraction, and branding integrity verification.
        </p>
        
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-8 py-3.5 bg-white text-black rounded-full hover:bg-zinc-200 transition-all font-mono text-[10px] font-bold uppercase tracking-widest flex items-center gap-3 shadow-[0_10px_30px_rgba(255,255,255,0.1)] active:scale-95"
          id="select-file-button"
        >
          SELECT SOURCE DATA <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-[#0a0c10]/80 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="w-12 h-12 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
              <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-rose-500 animate-pulse">Running Neural Inference...</div>
              <div className="flex gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-white/20 animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/20 animate-bounce [animation-delay:-0.15s]" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/20 animate-bounce" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Target Crosshairs */}
      <div className="absolute top-6 left-6 w-6 h-6 border-t border-l border-white/20" />
      <div className="absolute top-6 right-6 w-6 h-6 border-t border-r border-white/20" />
      <div className="absolute bottom-6 left-6 w-6 h-6 border-b border-l border-white/20" />
      <div className="absolute bottom-6 right-6 w-6 h-6 border-b border-r border-white/20" />
    </div>
  );
};

const SampleCard = ({ label, type, url, onClick }: { label: string; type: string; url: string; onClick: () => void }) => (
  <button 
    onClick={onClick}
    className="group relative h-24 rounded-lg overflow-hidden border border-zinc-300 hover:border-zinc-900 transition-all text-left"
  >
    <img src={url} alt={label} className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity" />
    <div className="relative p-3 flex flex-col justify-end h-full bg-gradient-to-t from-zinc-900/80 to-transparent">
      <span className="font-mono text-[8px] font-bold uppercase text-white/60 tracking-widest">{type}</span>
      <span className="font-sans text-[11px] font-bold text-white leading-tight">{label}</span>
    </div>
  </button>
);

export const AppInfo: React.FC<{ onSelectSample: (url: string) => void }> = ({ onSelectSample }) => (
  <div className="space-y-8">
    <div className="space-y-4">
      <h4 className="font-mono text-[10px] font-bold text-zinc-400 uppercase tracking-widest text-center">Test Environment / Sample Scans</h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SampleCard 
          label="PayPal Mimic" 
          type="Phishing" 
          url="https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=400"
          onClick={() => onSelectSample("https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=1200")}
        />
        <SampleCard 
          label="Microsoft Portal" 
          type="Legitimate" 
          url="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&q=80&w=400"
          onClick={() => onSelectSample("https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&q=80&w=1200")}
        />
        <SampleCard 
          label="Urgent Alert" 
          type="Suspicious" 
          url="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=400"
          onClick={() => onSelectSample("https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1200")}
        />
      </div>
    </div>

    <div className="flex items-start gap-4 p-4 rounded-lg bg-zinc-50 border border-zinc-200">
      <AlertCircle className="w-5 h-5 text-zinc-900 mt-1" />
      <div>
        <h4 className="font-mono text-xs font-bold uppercase mb-1 tracking-wider">How it works</h4>
        <p className="text-sm text-zinc-600 leading-relaxed">
          The system uses high-fidelity neural networks to detect brand inconsistencies, font deviations, and malicious layout structures.
        </p>
      </div>
    </div>
    
    <div className="grid grid-cols-2 gap-4">
      <div className="p-4 rounded-lg border border-zinc-100 bg-white">
        <h5 className="font-mono text-[10px] font-bold text-zinc-400 uppercase mb-2">Capabilities</h5>
        <ul className="space-y-1.5">
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Logo Verification
          </li>
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Layout Heatmapping
          </li>
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> OCR URL Detection
          </li>
        </ul>
      </div>
      <div className="p-4 rounded-lg border border-zinc-100 bg-white">
        <h5 className="font-mono text-[10px] font-bold text-zinc-400 uppercase mb-2">Threat Scope</h5>
        <ul className="space-y-1.5">
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Banking Mimicry
          </li>
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Spear Phishing
          </li>
          <li className="text-xs text-zinc-600 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Malicious Portals
          </li>
        </ul>
      </div>
    </div>
  </div>
);
