import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Calendar, FileText, Grid, List, Download, RefreshCw, GripVertical, Clock, MapPin, CheckCircle2, Upload, Loader2, Sparkles } from 'lucide-react';
import { ScheduleScene, ShootDay } from '../types';
import { normalizeScenes, generateAutoSchedule } from '../utils/scheduler';
import { parseScriptForScheduling } from '../services/geminiService';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
// @ts-ignore
import mammoth from 'mammoth';
import { AiAssistant } from './AiAssistant';

interface SchedulingModuleProps {
    onBack: () => void;
}

// Reuse improved read file logic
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

        let mimeType = file.type;
        if (!mimeType || mimeType === 'application/octet-stream') {
            const ext = file.name.split('.').pop()?.toLowerCase();
            if (ext === 'pdf') mimeType = 'application/pdf';
            else if (ext === 'txt') mimeType = 'text/plain';
            else if (ext === 'md') mimeType = 'text/markdown';
            else if (ext === 'csv') mimeType = 'text/csv';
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
                const base64Data = result.split(',')[1];
                resolve({ type: 'binary', content: base64Data, mimeType: mimeType || 'application/octet-stream' });
            }
        };
        if (isText) reader.readAsText(file);
        else reader.readAsDataURL(file);
    });
};

export const SchedulingModule: React.FC<SchedulingModuleProps> = ({ onBack }) => {
    const [inputMode, setInputMode] = useState(true);
    const [rawInput, setRawInput] = useState(`1. EXT. PARK - DAY
2. EXT. PARK - DAY
3. INT. CAFE - DAY
4. INT. CAFE - DAY
5. INT. APARTMENT - NIGHT
6. INT. APARTMENT - NIGHT
7. EXT. STREET - NIGHT
8. EXT. STREET - DAY
9. INT. OFFICE - DAY
10. INT. OFFICE - DAY`);
    
    const [schedule, setSchedule] = useState<ShootDay[]>([]);
    const [viewMode, setViewMode] = useState<'BOARD' | 'STRIPBOARD' | 'DOOD'>('BOARD');
    const [isParsing, setIsParsing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const handleGenerate = () => {
        const scenes = normalizeScenes(rawInput);
        const days = generateAutoSchedule(scenes);
        setSchedule(days);
        setInputMode(false);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsParsing(true);
        try {
            const result = await readFile(file);
            
            // Use AI to extract scenes from the file input (PDF, Image, or Text)
            // This leverages the API key as requested to "read any type of input"
            const inputPayload = result.type === 'binary' 
                ? { mimeType: result.mimeType, data: result.content }
                : result.content;
                
            const extractedScenes = await parseScriptForScheduling(inputPayload);
            setRawInput(extractedScenes);
        } catch (error) {
            console.error("Parsing failed", error);
            alert("Failed to parse the script file. Ensure your API key is valid.");
        } finally {
            setIsParsing(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDragStart = (e: React.DragEvent, sceneId: string, fromDayId: string) => {
        e.dataTransfer.setData('sceneId', sceneId);
        e.dataTransfer.setData('fromDayId', fromDayId);
        e.dataTransfer.effectAllowed = "move";
        // Visual feedback
        if (e.currentTarget instanceof HTMLElement) {
             e.currentTarget.style.opacity = '0.5';
             e.currentTarget.style.transform = 'scale(0.95)';
        }
    };

    const handleDragEnd = (e: React.DragEvent) => {
         if (e.currentTarget instanceof HTMLElement) {
             e.currentTarget.style.opacity = '1';
             e.currentTarget.style.transform = 'scale(1)';
        }
    };

    const handleDrop = (e: React.DragEvent, toDayId: string) => {
        e.preventDefault();
        const sceneId = e.dataTransfer.getData('sceneId');
        const fromDayId = e.dataTransfer.getData('fromDayId');

        if (fromDayId === toDayId) return;

        setSchedule(prev => {
            const newSchedule = JSON.parse(JSON.stringify(prev)) as ShootDay[];
            const sourceDay = newSchedule.find(d => d.id === fromDayId);
            const targetDay = newSchedule.find(d => d.id === toDayId);

            if (sourceDay && targetDay) {
                const sceneIndex = sourceDay.scenes.findIndex(s => s.id === sceneId);
                if (sceneIndex > -1) {
                    const [movedScene] = sourceDay.scenes.splice(sceneIndex, 1);
                    targetDay.scenes.push(movedScene);
                    targetDay.explanation = "Manually adjusted";
                    sourceDay.explanation = "Manually adjusted";
                }
            }
            return newSchedule;
        });
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    // --- Export Functions ---
    const exportPDF = (type: 'SCHEDULE' | 'CALLSHEET') => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text(type === 'SCHEDULE' ? "Shooting Schedule" : "Call Sheet", 14, 20);
        
        let y = 30;
        
        schedule.forEach(day => {
            doc.setFontSize(14);
            doc.setTextColor(0, 0, 255);
            doc.text(`Day ${day.dayNumber}: ${day.scenes.length} Scenes`, 14, y);
            y += 7;
            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text(`Note: ${day.explanation}`, 14, y);
            y += 10;

            const tableData = day.scenes.map(s => [s.sceneNumber, s.title, s.location, s.dayNight]);
            
            // @ts-ignore
            doc.autoTable({
                startY: y,
                head: [['#', 'Scene', 'Location', 'D/N']],
                body: tableData,
                theme: 'grid',
                styles: { fontSize: 8 },
            });
            
            // @ts-ignore
            y = doc.lastAutoTable.finalY + 15;
            
            if (y > 250) {
                doc.addPage();
                y = 20;
            }
        });
        
        doc.save(`${type.toLowerCase()}_export.pdf`);
    };

    if (inputMode) {
        return (
            <div className="flex flex-col h-full bg-slate-950 animate-entrance relative overflow-hidden">
                 <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-transparent pointer-events-none" />
                 
                 <header className="px-8 py-6 flex items-center gap-4 z-20">
                    <button onClick={onBack} className="text-slate-500 hover:text-white transition-colors group flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> Back
                    </button>
                </header>
                
                <div className="flex-1 p-8 flex flex-col items-center justify-center relative z-10">
                    <div className="max-w-4xl w-full space-y-8">
                        <div className="text-center mb-10">
                            <h2 className="text-4xl font-black text-white tracking-tight mb-2">SCHEDULING <span className="text-blue-500">ENGINE</span></h2>
                            <p className="text-slate-400">Initialize parameters for automated logistics optimization.</p>
                        </div>
                        
                        <div className="flex justify-end mb-2 items-center gap-4">
                             {isParsing && (
                                 <div className="flex items-center gap-2 text-blue-400 text-xs font-mono uppercase animate-pulse">
                                     <Loader2 size={12} className="animate-spin" />
                                     Extracting Scenes from File...
                                 </div>
                             )}
                             <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                onChange={handleFileUpload} 
                            />
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isParsing}
                                className="flex items-center gap-2 text-xs font-bold text-blue-400 hover:text-white uppercase tracking-wider bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            >
                                <Upload size={14} /> Import Any Script File
                            </button>
                        </div>

                        <div className="relative group perspective-1000">
                            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl opacity-20 group-hover:opacity-50 transition duration-500 blur-lg animate-pulse"></div>
                            <div className="relative bg-slate-900 rounded-2xl border border-white/10 p-1">
                                {isParsing && (
                                    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-xl">
                                        <Sparkles size={48} className="text-blue-500 animate-spin-slow mb-4" />
                                        <p className="text-blue-300 font-bold tracking-widest text-sm">AI ANALYSIS IN PROGRESS</p>
                                    </div>
                                )}
                                <textarea 
                                    value={rawInput}
                                    onChange={(e) => setRawInput(e.target.value)}
                                    className="w-full h-96 bg-slate-950/50 rounded-xl p-8 font-mono text-sm text-slate-300 focus:text-white focus:outline-none focus:bg-slate-950/80 custom-scrollbar leading-relaxed"
                                    placeholder="1. EXT. LOCATION - DAY..."
                                />
                            </div>
                        </div>
                        
                        <button 
                            onClick={handleGenerate}
                            disabled={isParsing}
                            className="w-full py-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-lg rounded-xl shadow-[0_10px_40px_-10px_rgba(59,130,246,0.5)] transition-all transform hover:scale-[1.01] flex items-center justify-center gap-3 uppercase tracking-widest disabled:opacity-50"
                        >
                            <RefreshCw size={24} className={isParsing ? "animate-spin" : ""} /> Run Optimization Algorithm
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-[#0B0F19] text-slate-100 animate-entrance relative">
            <AiAssistant contextData={schedule} mode="SCHEDULE" isVisible={schedule.length > 0} />
            
            {/* Header / Toolbar */}
            <header className="h-20 bg-[#0B0F19]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-8 shrink-0 z-30 sticky top-0">
                <div className="flex items-center gap-8">
                    <button onClick={() => setInputMode(true)} className="p-2 hover:bg-white/5 rounded-lg text-slate-500 hover:text-white transition-colors"><ArrowLeft size={20} /></button>
                    <div>
                        <h1 className="font-black text-xl tracking-tight text-white flex items-center gap-3">
                            PRODUCTION SCHEDULE
                            <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded border border-emerald-500/20">LIVE</span>
                        </h1>
                    </div>
                </div>
                
                <div className="flex items-center bg-black/20 rounded-xl p-1 border border-white/5">
                    <button onClick={() => setViewMode('BOARD')} className={`px-5 py-2 rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-all ${viewMode === 'BOARD' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}><Grid size={14} /> Board</button>
                    <button onClick={() => setViewMode('STRIPBOARD')} className={`px-5 py-2 rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-all ${viewMode === 'STRIPBOARD' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}><List size={14} /> Stripboard</button>
                </div>
                
                <div className="flex items-center gap-3">
                    <button onClick={() => exportPDF('SCHEDULE')} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-xs font-bold transition-colors"><Download size={14} /> EXPORT PDF</button>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden p-8 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-slate-900 via-[#0B0F19] to-black">
                {viewMode === 'BOARD' && (
                    <div className="flex gap-8 h-full pb-4">
                        {schedule.map((day, idx) => (
                            <div 
                                key={day.id} 
                                className="min-w-[360px] w-[360px] flex flex-col bg-slate-900/40 rounded-3xl overflow-hidden animate-slide-in-bottom border border-white/5 backdrop-blur-sm"
                                style={{animationDelay: `${idx * 100}ms`}}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, day.id)}
                            >
                                <div className="p-5 bg-slate-900/90 border-b border-white/5 sticky top-0 z-10 backdrop-blur-md">
                                    <div className="flex justify-between items-center mb-3">
                                        <h3 className="font-black text-white text-xl">DAY {day.dayNumber}</h3>
                                        <span className="text-xs font-bold font-mono bg-blue-600 text-white px-3 py-1 rounded-full shadow-[0_0_15px_rgba(37,99,235,0.5)]">{day.scenes.length} SCENES</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wide bg-black/20 p-3 rounded-lg border border-white/5 flex gap-2">
                                         <CheckCircle2 size={12} className="text-emerald-500" />
                                         {day.explanation}
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-black/20">
                                    {day.scenes.map((scene) => (
                                        <div 
                                            key={scene.id}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, scene.id, day.id)}
                                            onDragEnd={handleDragEnd}
                                            className="bg-[#161b28] hover:bg-[#1e2536] p-5 rounded-2xl shadow-xl border border-white/5 cursor-grab active:cursor-grabbing group transition-all hover:scale-[1.02] hover:border-blue-500/40 hover:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] relative"
                                        >
                                            {/* Left accent bar */}
                                            <div className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${scene.dayNight === 'DAY' ? 'bg-yellow-500' : 'bg-indigo-500'}`} />
                                            
                                            <div className="pl-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <span className="text-xs font-black text-slate-500 bg-black/30 px-2 py-1 rounded">#{scene.sceneNumber}</span>
                                                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1.5 ${scene.dayNight === 'DAY' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                                                        {scene.dayNight === 'DAY' ? <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full animate-pulse"></span> : <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></span>}
                                                        {scene.dayNight}
                                                    </span>
                                                </div>
                                                <h4 className="text-md font-bold text-slate-200 mb-3 leading-snug group-hover:text-white transition-colors">{scene.title}</h4>
                                                <div className="flex items-center gap-2 text-xs text-slate-500 font-bold uppercase tracking-wide">
                                                    <MapPin size={12} className="text-slate-600" /> <span className="truncate">{scene.location}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {day.scenes.length === 0 && (
                                        <div className="h-40 border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center text-slate-700 gap-3">
                                            <div className="p-4 bg-white/5 rounded-full"><Calendar size={24} className="opacity-20" /></div>
                                            <span className="text-xs font-bold uppercase tracking-widest">Available Slot</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {viewMode === 'STRIPBOARD' && (
                    <div className="max-w-7xl mx-auto bg-[#161b28] rounded-2xl shadow-2xl overflow-hidden animate-pop border border-white/5">
                        <div className="grid grid-cols-[80px_1fr_120px] gap-6 p-6 bg-black/30 border-b border-white/5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            <div className="text-center">Scene #</div>
                            <div>Slugline / Location</div>
                            <div className="text-center">Day/Night</div>
                        </div>
                        <div className="overflow-y-auto max-h-[calc(100vh-250px)] custom-scrollbar">
                            {schedule.map((day) => (
                                <div key={day.id}>
                                    <div className="bg-blue-900/20 p-4 flex justify-between items-center border-y border-blue-500/10 backdrop-blur-sm sticky top-0 z-10">
                                        <span className="font-black text-blue-400 flex items-center gap-3 tracking-wide">
                                            <span className="w-1.5 h-6 bg-blue-500 rounded-full shadow-[0_0_10px_#3b82f6]"></span>
                                            END OF DAY {day.dayNumber}
                                        </span>
                                        <span className="text-[10px] font-mono text-blue-300 uppercase px-3 py-1 rounded bg-blue-500/10 border border-blue-500/20">{day.explanation}</span>
                                    </div>
                                    {day.scenes.map((scene) => (
                                        <div key={scene.id} className="grid grid-cols-[80px_1fr_120px] gap-6 p-4 border-b border-white/5 hover:bg-white/5 transition-colors items-center group">
                                            <div className="text-center font-mono text-slate-500 font-bold group-hover:text-white text-lg">{scene.sceneNumber}</div>
                                            <div>
                                                <div className="font-bold text-slate-300 text-sm mb-1 group-hover:text-white">{scene.title}</div>
                                                <div className="text-[10px] text-slate-600 font-bold uppercase tracking-wider flex items-center gap-2"><MapPin size={10} /> {scene.location}</div>
                                            </div>
                                            <div className="flex justify-center">
                                                 <span className={`text-[10px] font-black px-3 py-1.5 rounded w-20 text-center uppercase tracking-wider ${scene.dayNight === 'DAY' ? 'bg-yellow-500 text-black shadow-[0_0_15px_rgba(234,179,8,0.4)]' : 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]'}`}>
                                                    {scene.dayNight}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};