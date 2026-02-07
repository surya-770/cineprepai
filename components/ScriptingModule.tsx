import React, { useState, useRef, useEffect } from 'react';
import { ScriptingSubMode, DraftTool, ChatMessage, SceneData, CharacterProfile } from '../types';
import { generateScriptChat, analyzeSceneBreakdown, analyzeCharacterProfiles } from '../services/geminiService';
import { Send, Upload, FileText, User, Copy, Download, ArrowLeft, Loader2, Sparkles, MessageSquare, Bot, AlertCircle, Paperclip, Settings2, X, File as FileIcon, ScanLine, Music, Users, Film } from 'lucide-react';
// @ts-ignore
import mammoth from 'mammoth';
import { AiAssistant } from './AiAssistant';

interface ScriptingModuleProps {
    onBack: () => void;
}

// --- Enhanced Helper for File Reading ---
const readFile = (file: File): Promise<{type: 'text' | 'binary', content: string, mimeType: string}> => {
    return new Promise((resolve, reject) => {
        // Handle .docx files specifically using mammoth
        const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.toLowerCase().endsWith('.docx');
        
        if (isDocx) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const arrayBuffer = e.target?.result as ArrayBuffer;
                try {
                    const result = await mammoth.extractRawText({ arrayBuffer });
                    resolve({ type: 'text', content: result.value, mimeType: 'text/plain' });
                } catch (error) {
                    console.error("DOCX parsing failed", error);
                    reject(error);
                }
            };
            reader.onerror = (e) => reject(e);
            reader.readAsArrayBuffer(file);
            return;
        }

        // Fallback mime type detection based on extension if file.type is empty or generic
        let mimeType = file.type;
        if (!mimeType || mimeType === 'application/octet-stream') {
            const ext = file.name.split('.').pop()?.toLowerCase();
            if (ext === 'pdf') mimeType = 'application/pdf';
            else if (ext === 'txt') mimeType = 'text/plain';
            else if (ext === 'md') mimeType = 'text/markdown';
            else if (ext === 'csv') mimeType = 'text/csv';
            else if (ext === 'json') mimeType = 'application/json';
            else if (['jpg', 'jpeg'].includes(ext || '')) mimeType = 'image/jpeg';
            else if (ext === 'png') mimeType = 'image/png';
        }

        const isText = mimeType.startsWith('text/') || mimeType === 'application/json' || file.name.endsWith('.md') || file.name.endsWith('.csv') || file.name.endsWith('.txt');
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const result = e.target?.result as string;
            if (isText) {
                resolve({ type: 'text', content: result, mimeType: mimeType || 'text/plain' });
            } else {
                // Remove data URL prefix for API
                const base64Data = result.split(',')[1];
                resolve({ type: 'binary', content: base64Data, mimeType: mimeType || 'application/octet-stream' });
            }
        };
        reader.onerror = (e) => reject(e);
        if (isText) {
            reader.readAsText(file);
        } else {
            reader.readAsDataURL(file);
        }
    });
};

export const ScriptingModule: React.FC<ScriptingModuleProps> = ({ onBack }) => {
    const [subMode, setSubMode] = useState<ScriptingSubMode>(null);
    const [draftTool, setDraftTool] = useState<DraftTool>(null);

    // Initial Selection Screen
    if (!subMode) {
        return (
            <div className="flex flex-col items-center justify-center h-full animate-entrance p-8 relative">
                <div className="absolute top-0 left-0 p-8 z-10">
                    <button onClick={onBack} className="text-slate-400 hover:text-cyan-400 flex items-center gap-2 text-sm font-bold uppercase tracking-widest transition-colors group">
                        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Dashboard
                    </button>
                </div>
                
                <h2 className="text-4xl md:text-5xl font-black mb-2 text-white tracking-tight drop-shadow-xl">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">SCRIPTING</span> WORKSPACE
                </h2>
                <p className="text-slate-400 mb-16 text-lg max-w-xl text-center">Select your creative pathway</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-5xl w-full perspective-1000">
                    <button 
                        onClick={() => setSubMode('OVERVIEW')}
                        className="group glass-card-hover p-12 rounded-3xl text-left relative overflow-hidden border border-white/5"
                    >
                         <div className="absolute top-0 right-0 p-32 bg-blue-600/10 rounded-full blur-[80px] -mr-16 -mt-16 group-hover:bg-blue-600/20 transition-all duration-500" />
                        
                        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 w-20 h-20 rounded-2xl flex items-center justify-center mb-8 shadow-2xl shadow-blue-900/50 group-hover:scale-110 transition-transform duration-500">
                            <Sparkles size={40} className="text-white" />
                        </div>
                        
                        <h3 className="text-3xl font-bold mb-4 text-white group-hover:text-blue-300 transition-colors">Overview Mode</h3>
                        <p className="text-slate-400 leading-relaxed font-light text-lg">
                            Collaborate with an AI Screenwriter. Brainstorm, structure, and draft your screenplay in real-time.
                        </p>
                    </button>

                    <button 
                        onClick={() => setSubMode('DRAFT')}
                        className="group glass-card-hover p-12 rounded-3xl text-left relative overflow-hidden border border-white/5"
                    >
                        <div className="absolute top-0 right-0 p-32 bg-cyan-600/10 rounded-full blur-[80px] -mr-16 -mt-16 group-hover:bg-cyan-600/20 transition-all duration-500" />
                        
                        <div className="bg-gradient-to-br from-cyan-600 to-teal-600 w-20 h-20 rounded-2xl flex items-center justify-center mb-8 shadow-2xl shadow-cyan-900/50 group-hover:scale-110 transition-transform duration-500">
                            <Upload size={40} className="text-white" />
                        </div>
                        
                        <h3 className="text-3xl font-bold mb-4 text-white group-hover:text-cyan-300 transition-colors">Draft Mode</h3>
                        <p className="text-slate-400 leading-relaxed font-light text-lg">
                            Upload existing text. Perform deep forensic analysis for scenes and character psychology.
                        </p>
                    </button>
                </div>
            </div>
        );
    }

    if (subMode === 'OVERVIEW') {
        return <OverviewWorkspace onBack={() => setSubMode(null)} />;
    }

    if (subMode === 'DRAFT') {
        if (!draftTool) {
            return (
                <div className="flex flex-col items-center justify-center h-full animate-entrance p-8">
                     <div className="absolute top-0 left-0 p-8 z-10">
                        <button onClick={() => setSubMode(null)} className="text-slate-400 hover:text-cyan-400 flex items-center gap-2 text-sm font-bold uppercase tracking-widest transition-colors group">
                            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Selection
                        </button>
                    </div>
                    
                    <h2 className="text-3xl font-light mb-16 text-white tracking-widest uppercase border-b border-white/10 pb-4">Analysis Tools</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl w-full">
                        <button 
                            onClick={() => setDraftTool('SCENE_BREAKDOWN')}
                            className="glass-morphism p-10 rounded-2xl flex flex-col items-center gap-8 hover:bg-slate-800 transition-all duration-300 group border hover:border-emerald-500/50 hover:shadow-[0_0_30px_rgba(16,185,129,0.2)] hover:scale-105"
                        >
                            <div className="w-24 h-24 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <FileText size={48} className="text-slate-500 group-hover:text-emerald-400 transition-colors" />
                            </div>
                            <div className="text-center">
                                <span className="text-2xl font-bold block mb-2 text-white group-hover:text-emerald-400 tracking-tight">Scene Breakdown</span>
                                <span className="text-sm text-slate-500 font-mono uppercase tracking-wider">Automated Segmentation</span>
                            </div>
                        </button>
                        
                        <button 
                            onClick={() => setDraftTool('CHARACTER_PROFILES')}
                            className="glass-morphism p-10 rounded-2xl flex flex-col items-center gap-8 hover:bg-slate-800 transition-all duration-300 group border hover:border-purple-500/50 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)] hover:scale-105"
                        >
                             <div className="w-24 h-24 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <User size={48} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
                            </div>
                            <div className="text-center">
                                <span className="text-2xl font-bold block mb-2 text-white group-hover:text-purple-400 tracking-tight">Character Profiler</span>
                                <span className="text-sm text-slate-500 font-mono uppercase tracking-wider">Psychological Analysis</span>
                            </div>
                        </button>
                    </div>
                </div>
            );
        }
        if (draftTool === 'SCENE_BREAKDOWN') return <SceneBreakdownTool onBack={() => setDraftTool(null)} />;
        if (draftTool === 'CHARACTER_PROFILES') return <CharacterProfilesTool onBack={() => setDraftTool(null)} />;
    }

    return null;
};

// --- Overview Workspace (Chat) ---
const OverviewWorkspace: React.FC<{onBack: () => void}> = ({ onBack }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: '1', role: 'model', text: 'System Initialized. I am your Screenwriting AI. Let\'s build your story.', timestamp: Date.now() }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [scriptStyle, setScriptStyle] = useState('Standard');
    const [attachment, setAttachment] = useState<{name: string, mimeType: string, data: string} | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSend = async () => {
        if (!input.trim() && !attachment) return;
        
        const newMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input || (attachment ? `[Attached File: ${attachment.name}]` : ''), timestamp: Date.now() };
        setMessages(prev => [...prev, newMsg]);
        
        const currentAttachment = attachment;
        
        setInput('');
        setAttachment(null);
        setLoading(true);

        try {
            const history = messages.map(m => ({ 
                role: m.role, 
                parts: [{ text: m.text }] 
            }));
            
            const attachPayload = currentAttachment ? { mimeType: currentAttachment.mimeType, data: currentAttachment.data } : undefined;
            const responseText = await generateScriptChat(history, newMsg.text, attachPayload, scriptStyle);
            
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: responseText, timestamp: Date.now() }]);
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Error: Neural Link Disrupted. Please retry.", timestamp: Date.now() }]);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        try {
            const result = await readFile(file);
            if (result.type === 'text') {
                setInput(prev => (prev ? prev + '\n\n' : '') + result.content);
            } else {
                setAttachment({
                    name: file.name,
                    mimeType: result.mimeType,
                    data: result.content
                });
            }
        } catch (error) {
            console.error("File read error", error);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, loading]);

    const handleCopy = (text: string) => navigator.clipboard.writeText(text);
    const handleExport = (text: string) => {
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `script-v2-${Date.now()}.txt`;
        a.click();
    };

    return (
        <div className="flex flex-col h-full bg-black/20 text-slate-200 animate-entrance backdrop-blur-sm">
            <header className="px-8 py-4 bg-slate-900/80 border-b border-white/5 flex items-center justify-between z-20 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="hover:bg-white/10 p-2 rounded-lg transition-colors text-slate-400 hover:text-white"><ArrowLeft size={18} /></button>
                    <div>
                        <h2 className="font-bold text-lg flex items-center gap-2 text-white tracking-wide">
                             <Bot size={20} className="text-cyan-400" />
                             SCREENWRITER <span className="text-[10px] bg-cyan-900/50 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">AI-LIVE</span>
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-black/30 px-3 py-1.5 rounded-lg border border-white/10">
                        <Settings2 size={14} className="text-slate-400" />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:block">Style:</span>
                        <select
                            value={scriptStyle}
                            onChange={(e) => setScriptStyle(e.target.value)}
                            className="bg-transparent border-none text-cyan-400 text-xs font-bold uppercase tracking-widest cursor-pointer focus:outline-none focus:ring-0 text-right appearance-none"
                        >
                            <option value="Standard">Standard</option>
                            <option value="Subtle">Subtle</option>
                            <option value="Dramatic">Dramatic</option>
                            <option value="Action-Packed">Action-Packed</option>
                        </select>
                    </div>
                </div>
            </header>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-8 relative custom-scrollbar" ref={scrollRef}>
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-pop`}>
                        <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-6 relative group shadow-2xl ${
                            msg.role === 'user' 
                                ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-tr-none' 
                                : 'bg-slate-800/80 border border-white/10 text-slate-200 rounded-tl-none backdrop-blur-md'
                        }`}>
                            <div className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed tracking-wide">{msg.text}</div>
                            {msg.role === 'model' && (
                                <div className="mt-4 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity border-t border-white/10 pt-3 justify-end">
                                    <button onClick={() => handleCopy(msg.text)} className="text-xs flex items-center gap-1.5 text-slate-400 hover:text-cyan-300 transition-colors px-2 py-1"><Copy size={12} /> Copy</button>
                                    <button onClick={() => handleExport(msg.text)} className="text-xs flex items-center gap-1.5 text-slate-400 hover:text-cyan-300 transition-colors px-2 py-1"><Download size={12} /> Export</button>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start animate-fade-in">
                        <div className="bg-slate-800/50 rounded-2xl p-4 flex items-center gap-3 border border-white/5">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce delay-0"></span>
                                <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce delay-100"></span>
                                <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce delay-200"></span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="p-6 bg-slate-900/90 border-t border-white/10 z-20">
                <div className="max-w-5xl mx-auto flex flex-col gap-2">
                    {/* Attachment Chip */}
                    {attachment && (
                        <div className="self-start animate-entrance">
                            <div className="flex items-center gap-2 bg-blue-500/10 text-blue-300 px-3 py-1.5 rounded-full border border-blue-500/20 text-xs font-bold tracking-wide shadow-lg shadow-blue-500/10">
                                <FileIcon size={12} />
                                <span className="max-w-[200px] truncate">{attachment.name}</span>
                                <button onClick={() => setAttachment(null)} className="hover:bg-blue-500/20 rounded-full p-0.5 transition-colors"><X size={12} /></button>
                            </div>
                        </div>
                    )}
                    
                    <div className="flex gap-4 bg-slate-950 p-2 rounded-2xl border border-white/10 focus-within:border-cyan-500/50 transition-colors shadow-2xl focus-within:shadow-[0_0_30px_rgba(34,211,238,0.1)] items-end">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            onChange={handleFileUpload} 
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="p-4 text-slate-400 hover:text-cyan-400 transition-colors hover:bg-white/5 rounded-xl"
                            title="Attach File (Text, Image, PDF)"
                        >
                            <Paperclip size={20} />
                        </button>
                        <textarea 
                            className="flex-1 bg-transparent border-none text-white p-4 focus:ring-0 resize-none h-16 text-sm font-medium placeholder-slate-600 custom-scrollbar"
                            placeholder={attachment ? "Add instructions for the attached file..." : "Type instruction or attach file..."}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                        />
                        <button onClick={handleSend} disabled={loading || (!input.trim() && !attachment)} className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white px-8 py-4 rounded-xl font-bold tracking-wide transition-all shadow-lg hover:shadow-cyan-500/20 active:scale-95 h-full">
                            <Send size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Scene Breakdown Tool ---

const SceneBreakdownTool: React.FC<{onBack: () => void}> = ({ onBack }) => {
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState<{name: string, mimeType: string, data: string} | null>(null);
    const [scenes, setScenes] = useState<SceneData[]>([]);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAnalyze = async () => {
        if (!text.trim() && !attachment) return;
        setLoading(true);
        try {
            // Send either the text or the attachment payload
            const inputPayload = attachment ? { mimeType: attachment.mimeType, data: attachment.data } : text;
            const data = await analyzeSceneBreakdown(inputPayload);
            setScenes(data);
        } catch (e) {
            console.error(e);
            alert("Analysis failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const result = await readFile(file);
            if (result.type === 'text') {
                setText(result.content);
                setAttachment(null);
            } else {
                setAttachment({
                    name: file.name,
                    mimeType: result.mimeType,
                    data: result.content
                });
                setText(''); // Clear text if binary attached
            }
        } catch (error) {
            console.error("File read error", error);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="h-full flex flex-col bg-slate-950/20 animate-entrance backdrop-blur-sm relative overflow-hidden">
            <AiAssistant contextData={scenes} mode="SCENE" isVisible={scenes.length > 0} />
            
            {/* Visual Scanning Animation Overlay */}
            {loading && (
                <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none">
                    <div className="w-full max-w-lg h-1 bg-slate-800 rounded-full relative overflow-hidden mb-4">
                         <div className="absolute inset-0 bg-emerald-500 animate-scanline"></div>
                    </div>
                    <div className="text-emerald-400 font-mono text-xs uppercase tracking-[0.2em] animate-pulse">
                         Analyzing Neural Patterns...
                    </div>
                    <ScanLine size={48} className="text-emerald-500/50 mt-8 animate-spin-slow" />
                </div>
            )}

            <header className="h-20 px-8 bg-slate-900/60 flex items-center justify-between border-b border-white/10 z-10 backdrop-blur-xl">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft size={20} /></button>
                    <h2 className="text-xl font-bold text-white flex items-center gap-3 tracking-wide">
                        <div className="p-2 bg-emerald-500/10 rounded-lg"><FileText size={20} className="text-emerald-400" /></div>
                        SCENE BREAKDOWN
                    </h2>
                </div>
                {scenes.length > 0 && <span className="text-xs font-bold tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20 animate-pulse">{scenes.length} SCENES DETECTED</span>}
            </header>
            
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative z-10">
                {/* Input Panel */}
                <div className="w-full md:w-1/3 p-6 border-r border-white/5 flex flex-col gap-4 bg-slate-950/40 z-10 backdrop-blur-md">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Input Stream</label>
                        <div className="flex gap-4">
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                onChange={handleFileUpload} 
                            />
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 uppercase tracking-wider flex items-center gap-1"
                            >
                                <Upload size={12} /> Import File
                            </button>
                            <button className="text-[10px] font-bold text-slate-500 hover:text-white uppercase tracking-wider" onClick={() => {setText(''); setAttachment(null);}}>Clear</button>
                        </div>
                    </div>
                    
                    <div className="relative flex-1 group">
                        {attachment ? (
                            <div className="absolute inset-0 w-full h-full bg-slate-950/50 border border-emerald-500/30 p-5 rounded-xl flex flex-col items-center justify-center gap-4 animate-pop backdrop-blur-sm">
                                <div className="p-6 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                                    <FileIcon size={48} className="text-emerald-400" />
                                </div>
                                <div className="text-center">
                                    <p className="text-white font-bold text-sm mb-1">{attachment.name}</p>
                                    <p className="text-emerald-400 text-xs font-mono uppercase tracking-wider">Ready for Neural Analysis</p>
                                </div>
                                <button onClick={() => setAttachment(null)} className="text-slate-500 hover:text-white text-xs underline">Remove</button>
                            </div>
                        ) : (
                            <>
                                <textarea 
                                    className="absolute inset-0 w-full h-full bg-slate-950/30 border border-slate-800 p-5 text-slate-300 rounded-xl focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none resize-none font-mono text-xs leading-relaxed custom-scrollbar transition-all z-10 backdrop-blur-sm"
                                    placeholder="Paste your story or script here..."
                                    value={text}
                                    onChange={e => setText(e.target.value)}
                                />
                                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0" />
                            </>
                        )}
                    </div>
                    <button 
                        onClick={handleAnalyze} 
                        disabled={loading || (!text && !attachment)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white py-4 px-4 rounded-xl font-bold tracking-wider uppercase flex justify-center items-center gap-2 shadow-lg shadow-emerald-900/40 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 className="animate-spin" size={18} /> : "Initialize Analysis"}
                    </button>
                </div>

                {/* Output Panel (Transparent Theme) */}
                <div className="flex-1 p-10 overflow-y-auto custom-scrollbar relative">
                    {/* Subtle grid pattern for tech feel */}
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none" />
                    
                    {scenes.length === 0 && !loading && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500 animate-entrance delay-200">
                            <div className="w-24 h-24 rounded-full bg-white/5 border border-white/5 flex items-center justify-center mb-6 animate-pulse">
                                <FileText size={40} className="opacity-30" />
                            </div>
                            <p className="text-sm font-mono uppercase tracking-widest opacity-50">Waiting for data stream...</p>
                        </div>
                    )}
                    
                    <div className="max-w-4xl mx-auto space-y-8 relative z-10 pb-20">
                        {scenes.map((scene, idx) => (
                            <div 
                                key={idx} 
                                className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 overflow-hidden relative group animate-slide-in-bottom transition-all duration-500 hover:bg-white/10 hover:border-white/20 hover:shadow-[0_0_30px_rgba(16,185,129,0.1)] hover:-translate-y-1 hover:scale-[1.01]" 
                                style={{animationDelay: `${idx * 100}ms`}}
                            >
                                {/* Header */}
                                <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between bg-black/20">
                                     <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-black text-emerald-400 border border-white/10 text-lg">
                                            {scene.sceneNumber.replace(/\D/g, '')}
                                        </div>
                                        <h3 className="text-white font-bold text-xl uppercase tracking-tight group-hover:text-emerald-300 transition-colors">{scene.title || "UNTITLED SCENE"}</h3>
                                     </div>
                                     <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                                        <Film size={12} /> Scene {idx + 1}
                                     </div>
                                </div>

                                {/* Content Area - Transparent */}
                                <div className="p-8 relative">
                                    <div className="space-y-8">
                                        {/* Dialogues */}
                                        <div className="pl-6 border-l-2 border-emerald-500/30">
                                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><MessageSquare size={12} /> Script Dialogue</h4>
                                            <div className="space-y-4">
                                                {scene.dialogues && scene.dialogues.length > 0 ? (
                                                    scene.dialogues.map((d, i) => (
                                                        <p key={i} className="text-slate-200 font-serif text-lg leading-relaxed font-light tracking-wide">
                                                            {d}
                                                        </p>
                                                    ))
                                                ) : (
                                                    <span className="italic text-slate-500 text-sm">Action only. No dialogue detected.</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Metadata Grid */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                                            <div className="bg-white/5 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                                                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2"><Users size={12} /> Cast</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {scene.cast && scene.cast.length > 0 ? (
                                                        scene.cast.map((c, i) => (
                                                            <span key={i} className="text-xs font-bold text-emerald-300 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">{c}</span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-slate-500">None listed</span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="bg-white/5 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                                                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2"><Music size={12} /> Sound & Mood</h4>
                                                <div className="text-blue-300 italic font-medium text-sm">
                                                    {scene.musicSound || "No specific cue"}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

const CharacterProfilesTool: React.FC<{onBack: () => void}> = ({ onBack }) => {
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState<{name: string, mimeType: string, data: string} | null>(null);
    const [characters, setCharacters] = useState<CharacterProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAnalyze = async () => {
        if (!text.trim() && !attachment) return;
        setLoading(true);
        try {
            const inputPayload = attachment ? { mimeType: attachment.mimeType, data: attachment.data } : text;
            const data = await analyzeCharacterProfiles(inputPayload);
            setCharacters(data);
        } catch (e) {
            console.error(e);
            alert("Analysis failed.");
        } finally {
            setLoading(false);
        }
    };
    
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const result = await readFile(file);
            if (result.type === 'text') {
                setText(result.content);
                setAttachment(null);
            } else {
                setAttachment({
                    name: file.name,
                    mimeType: result.mimeType,
                    data: result.content
                });
                setText('');
            }
        } catch (error) {
            console.error("File read error", error);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="h-full flex flex-col bg-slate-950/20 animate-entrance backdrop-blur-sm relative overflow-hidden text-slate-200">
             <AiAssistant contextData={characters} mode="CHARACTER" isVisible={characters.length > 0} />

             {/* Visual Scanning Animation Overlay - Dark Mode Version */}
             {loading && (
                <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center pointer-events-none">
                     <div className="relative">
                        <User size={80} className="text-purple-500 animate-pulse" />
                        <div className="absolute inset-0 border-t-4 border-purple-500 animate-scanline h-full w-full opacity-50 shadow-[0_0_50px_rgba(168,85,247,0.5)]"></div>
                     </div>
                    <div className="text-purple-400 font-mono text-xs uppercase tracking-[0.2em] mt-8 animate-pulse font-bold">
                         Constructing Psychology Profiles...
                    </div>
                </div>
            )}
            
            <header className="h-20 px-8 bg-slate-900/60 flex items-center justify-between border-b border-white/10 shadow-sm z-20 backdrop-blur-xl">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors"><ArrowLeft size={20} /></button>
                    <h2 className="text-xl font-black text-white tracking-tighter flex items-center gap-2">
                         <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
                            <User size={20} className="text-purple-400" />
                         </div>
                         CHARACTER <span className="text-purple-400">PROFILER</span>
                    </h2>
                </div>
                 <button 
                    onClick={handleAnalyze} 
                    disabled={loading || (!text && !attachment)}
                    className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-3 shadow-lg shadow-purple-900/40 transition-all transform hover:-translate-y-1 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? <Loader2 className="animate-spin" size={14} /> : "Run Profiler"}
                </button>
            </header>
            
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative z-10">
                {/* Input Panel */}
                <div className="w-full md:w-1/3 p-6 border-r border-white/5 flex flex-col gap-4 bg-slate-950/40 z-10 backdrop-blur-md">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Source Material</label>
                         <div className="flex gap-2">
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                onChange={handleFileUpload} 
                            />
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="text-[10px] font-bold text-purple-400 hover:text-purple-300 uppercase tracking-wider flex items-center gap-1"
                            >
                                <Upload size={12} /> Upload File
                            </button>
                            <button 
                                onClick={() => {setText(''); setAttachment(null)}} 
                                className="text-[10px] font-bold text-slate-500 hover:text-white uppercase tracking-wider"
                            >
                                Clear
                            </button>
                         </div>
                    </div>

                    <div className="relative flex-1 group">
                         {attachment ? (
                            <div className="absolute inset-0 w-full h-full bg-slate-950/50 border border-purple-500/30 p-5 rounded-xl flex flex-col items-center justify-center gap-4 animate-pop backdrop-blur-sm">
                                <div className="p-6 bg-purple-500/10 rounded-full border border-purple-500/20 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
                                    <FileIcon size={48} className="text-purple-400" />
                                </div>
                                <div className="text-center">
                                    <p className="text-white font-bold text-sm mb-1">{attachment.name}</p>
                                    <p className="text-purple-400 text-xs font-mono uppercase tracking-wider">Ready for Profiling</p>
                                </div>
                                <button onClick={() => setAttachment(null)} className="text-slate-500 hover:text-white text-xs underline">Remove</button>
                            </div>
                        ) : (
                            <>
                                <textarea 
                                    className="absolute inset-0 w-full h-full bg-slate-950/30 border border-slate-800 p-5 text-slate-300 rounded-xl focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/20 focus:outline-none resize-none font-mono text-xs leading-relaxed custom-scrollbar transition-all z-10 backdrop-blur-sm placeholder-slate-600"
                                    placeholder="Paste story text to extract characters..."
                                    value={text}
                                    onChange={e => setText(e.target.value)}
                                />
                                <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0" />
                            </>
                        )}
                    </div>
                </div>
                
                <div className="flex-1 p-10 overflow-y-auto custom-scrollbar relative">
                     {/* Background Pattern */}
                     <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none" />

                    {characters.length === 0 && !loading && (
                         <div className="flex flex-col items-center justify-center h-full text-slate-500 animate-entrance delay-200">
                             <div className="w-24 h-24 rounded-full bg-white/5 border border-white/5 flex items-center justify-center mb-6 animate-pulse">
                                <User size={40} className="opacity-30" />
                             </div>
                            <p className="text-sm font-mono uppercase tracking-widest opacity-50">Waiting for character data...</p>
                        </div>
                    )}
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 max-w-7xl mx-auto pb-20 relative z-10">
                        {characters.map((char, idx) => (
                            <div 
                                key={idx} 
                                className="bg-slate-900/40 backdrop-blur-md rounded-2xl border border-white/10 overflow-hidden flex flex-col hover:-translate-y-2 hover:shadow-[0_20px_50px_-10px_rgba(168,85,247,0.3)] hover:border-purple-500/30 transition-all duration-500 animate-pop group" 
                                style={{animationDelay: `${idx * 150}ms`}}
                            >
                                {/* Card Header */}
                                <div className="bg-gradient-to-br from-purple-900/40 via-slate-900/40 to-slate-900/40 p-6 flex justify-between items-start relative border-b border-white/5">
                                    <div className="relative z-10">
                                        <h3 className="text-2xl font-black text-white tracking-tight mb-1 group-hover:text-purple-300 transition-colors">{char.name}</h3>
                                        <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest bg-purple-500/10 px-2 py-1 rounded border border-purple-500/20">Profile Detected</span>
                                    </div>
                                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/50 text-lg font-bold relative z-10 border border-white/10 group-hover:bg-purple-500/20 group-hover:text-purple-300 group-hover:scale-110 transition-all duration-500">
                                        {char.name.charAt(0)}
                                    </div>
                                </div>
                                
                                {/* Card Body */}
                                <div className="p-8 space-y-6 flex-1 bg-slate-950/20">
                                    <div className="space-y-2">
                                        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 group-hover:text-purple-400 transition-colors">
                                            <div className="w-1 h-1 bg-slate-500 rounded-full group-hover:bg-purple-400 transition-colors"></div>
                                            Age & Background
                                        </h4>
                                        <p className="text-sm text-slate-300 leading-relaxed font-light pl-3 border-l border-white/10 group-hover:border-purple-500/30 transition-colors">{char.ageBackground}</p>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 group-hover:text-purple-400 transition-colors">
                                            <div className="w-1 h-1 bg-slate-500 rounded-full group-hover:bg-purple-400 transition-colors"></div>
                                            Physical Traits
                                        </h4>
                                        <p className="text-sm text-slate-300 leading-relaxed font-light pl-3 border-l border-white/10 group-hover:border-purple-500/30 transition-colors">{char.physicalDescription}</p>
                                    </div>
                                    
                                    <div className="bg-purple-500/5 p-5 rounded-xl border border-purple-500/10 group-hover:bg-purple-500/10 group-hover:border-purple-500/30 transition-all duration-500">
                                        <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-2">Personality</h4>
                                        <p className="text-sm text-purple-200 leading-relaxed italic opacity-80">"{char.personalityTraits}"</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
