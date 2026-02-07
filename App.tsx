import React, { useState } from 'react';
import { AppMode } from './types';
import { ScriptingModule } from './components/ScriptingModule';
import { SchedulingModule } from './components/SchedulingModule';
import { Clapperboard, CalendarClock, LayoutDashboard, ChevronRight, Zap, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.SELECTION);

  return (
    <div className="h-screen w-screen relative overflow-hidden font-sans">
      
      {/* --- CRAZY BACKGROUND ANIMATION --- */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-[#0f172a] to-[#1e1b4b] animate-gradient z-0"></div>
      
      {/* Animated Orbs/Particles */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[10%] left-[20%] w-72 h-72 bg-blue-600/20 rounded-full blur-[80px] animate-float"></div>
        <div className="absolute bottom-[20%] right-[20%] w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] animate-float-delayed"></div>
        <div className="absolute top-[40%] right-[30%] w-48 h-48 bg-cyan-500/10 rounded-full blur-[60px] animate-pulse"></div>
      </div>
      
      {/* Grid Overlay for Tech Feel */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] z-0 pointer-events-none mix-blend-overlay"></div>

      {/* --- SIDEBAR NAVIGATION --- */}
      {mode !== AppMode.SELECTION && (
        <nav className="fixed left-0 top-0 h-full w-20 glass-morphism border-r border-white/10 flex flex-col items-center py-8 gap-8 z-50 animate-entrance">
          <button 
            onClick={() => setMode(AppMode.SELECTION)} 
            className="p-3 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] hover:scale-110 transition-transform duration-300"
          >
            <LayoutDashboard size={24} className="text-white" />
          </button>
          
          <div className="flex flex-col gap-6 w-full mt-4 items-center">
            <button 
                onClick={() => setMode(AppMode.SCRIPTING)}
                className={`p-3 rounded-xl transition-all duration-300 group relative ${mode === AppMode.SCRIPTING ? 'bg-white/10 text-cyan-400 shadow-[inset_0_0_10px_rgba(34,211,238,0.2)]' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                title="Scripting"
            >
                <Clapperboard size={24} className={`transition-all ${mode === AppMode.SCRIPTING ? "drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" : "group-hover:scale-110"}`} />
                {mode === AppMode.SCRIPTING && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-cyan-400 rounded-r-full shadow-[0_0_10px_rgba(34,211,238,1)]" />}
            </button>
            <button 
                onClick={() => setMode(AppMode.SCHEDULING)}
                className={`p-3 rounded-xl transition-all duration-300 group relative ${mode === AppMode.SCHEDULING ? 'bg-white/10 text-emerald-400 shadow-[inset_0_0_10px_rgba(52,211,153,0.2)]' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                title="Scheduling"
            >
                <CalendarClock size={24} className={`transition-all ${mode === AppMode.SCHEDULING ? "drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "group-hover:scale-110"}`} />
                {mode === AppMode.SCHEDULING && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-emerald-400 rounded-r-full shadow-[0_0_10px_rgba(52,211,153,1)]" />}
            </button>
          </div>
        </nav>
      )}

      {/* --- MAIN CONTENT AREA --- */}
      <main className={`flex-1 h-full w-full relative z-10 transition-all duration-500 ${mode !== AppMode.SELECTION ? 'pl-20' : ''}`}>
        
        {mode === AppMode.SELECTION && (
          <div className="h-full flex flex-col items-center justify-center p-6 relative overflow-y-auto custom-scrollbar">
            
            <div className="text-center mb-12 relative z-10">
                <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full border border-blue-500/30 bg-blue-900/20 backdrop-blur-md text-blue-300 text-xs font-bold tracking-widest uppercase animate-entrance">
                  <Sparkles size={12} className="animate-pulse" /> Production Suite v2.0
                </div>
                
                <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-500 drop-shadow-2xl animate-entrance delay-100">
                    CINEPREP <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 text-glow">Ai</span>
                </h1>
                
                <p className="text-slate-400 text-lg md:text-2xl max-w-3xl mx-auto font-light leading-relaxed animate-entrance delay-200">
                    The next-gen workspace for <span className="text-white font-medium">visionary filmmakers</span>. 
                    Accelerate your workflow from script to screen.
                </p>
            </div>

            <div className="flex flex-col md:flex-row gap-8 max-w-6xl w-full justify-center px-4 relative z-10">
                
                {/* Scripting Card */}
                <button 
                    onClick={() => setMode(AppMode.SCRIPTING)}
                    className="flex-1 group glass-morphism rounded-3xl p-1 relative overflow-hidden min-h-[400px] flex flex-col transition-all duration-500 hover:shadow-[0_0_50px_rgba(59,130,246,0.3)] animate-entrance delay-300"
                >
                    <div className="absolute inset-0 bg-slate-900/90 rounded-[22px] z-0" />
                    <div className="absolute inset-0 bg-gradient-to-b from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-1" />
                    
                    {/* Inner Content */}
                    <div className="relative z-10 h-full p-8 flex flex-col justify-end">
                        <div className="absolute top-8 right-8 p-3 rounded-full bg-blue-500/10 border border-blue-500/20 group-hover:bg-blue-500 text-blue-400 group-hover:text-white transition-all duration-500 transform group-hover:rotate-12 group-hover:scale-110 shadow-lg">
                            <Clapperboard size={32} />
                        </div>
                        
                        <div className="mt-auto transform transition-transform duration-300 group-hover:-translate-y-2">
                            <h2 className="text-4xl font-bold text-white mb-4 group-hover:text-blue-400 transition-colors tracking-tight">Scripting <br/>Engine</h2>
                            <p className="text-slate-400 text-sm leading-relaxed mb-8 border-l-2 border-blue-500/30 pl-4 group-hover:border-blue-500 transition-colors">
                                Generate immersive stories, perform deep scene analysis, and build complex character psychologies instantly.
                            </p>
                            
                            <div className="flex items-center gap-3 text-white font-bold tracking-wider text-sm uppercase group-hover:gap-5 transition-all">
                                <span className="bg-blue-600 px-4 py-2 rounded-lg shadow-lg shadow-blue-600/40">Launch</span>
                                <ChevronRight size={18} className="text-blue-400 animate-pulse" />
                            </div>
                        </div>
                    </div>
                </button>

                {/* Scheduling Card */}
                <button 
                    onClick={() => setMode(AppMode.SCHEDULING)}
                    className="flex-1 group glass-morphism rounded-3xl p-1 relative overflow-hidden min-h-[400px] flex flex-col transition-all duration-500 hover:shadow-[0_0_50px_rgba(16,185,129,0.3)] animate-entrance delay-500"
                >
                    <div className="absolute inset-0 bg-slate-900/90 rounded-[22px] z-0" />
                    <div className="absolute inset-0 bg-gradient-to-b from-emerald-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-1" />
                    
                    {/* Inner Content */}
                    <div className="relative z-10 h-full p-8 flex flex-col justify-end">
                        <div className="absolute top-8 right-8 p-3 rounded-full bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500 text-emerald-400 group-hover:text-white transition-all duration-500 transform group-hover:-rotate-12 group-hover:scale-110 shadow-lg">
                            <CalendarClock size={32} />
                        </div>
                        
                        <div className="mt-auto transform transition-transform duration-300 group-hover:-translate-y-2">
                            <h2 className="text-4xl font-bold text-white mb-4 group-hover:text-emerald-400 transition-colors tracking-tight">Production <br/>Scheduler</h2>
                            <p className="text-slate-400 text-sm leading-relaxed mb-8 border-l-2 border-emerald-500/30 pl-4 group-hover:border-emerald-500 transition-colors">
                                AI-driven logistics. Optimize shoot days, visualize stripboards, and export industry-standard documents.
                            </p>
                            
                            <div className="flex items-center gap-3 text-white font-bold tracking-wider text-sm uppercase group-hover:gap-5 transition-all">
                                <span className="bg-emerald-600 px-4 py-2 rounded-lg shadow-lg shadow-emerald-600/40">Launch</span>
                                <ChevronRight size={18} className="text-emerald-400 animate-pulse" />
                            </div>
                        </div>
                    </div>
                </button>
            </div>
            
            <footer className="absolute bottom-4 text-slate-600 text-[10px] font-mono tracking-widest uppercase opacity-50">
                System Online • Gemini 2.0 Flash • Connected
            </footer>
          </div>
        )}

        <div className={`h-full w-full transition-all duration-700 transform ${mode !== AppMode.SELECTION ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none absolute inset-0'}`}>
            {mode === AppMode.SCRIPTING && (
                <ScriptingModule onBack={() => setMode(AppMode.SELECTION)} />
            )}

            {mode === AppMode.SCHEDULING && (
                <SchedulingModule onBack={() => setMode(AppMode.SELECTION)} />
            )}
        </div>

      </main>
    </div>
  );
};

export default App;