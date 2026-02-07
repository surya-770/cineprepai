import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, X, Sparkles, MessageSquare, ChevronDown, Maximize2, Minimize2, Loader2 } from 'lucide-react';
import { generateAssistantChat } from '../services/geminiService';

interface AiAssistantProps {
    contextData: any;
    mode: 'SCENE' | 'CHARACTER' | 'SCHEDULE';
    isVisible: boolean;
}

interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({ contextData, mode, isVisible }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [hasAnalyzed, setHasAnalyzed] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-analyze when data is available
    useEffect(() => {
        if (isVisible && contextData && !hasAnalyzed && (Array.isArray(contextData) ? contextData.length > 0 : Object.keys(contextData).length > 0)) {
            performInitialAnalysis();
        }
    }, [contextData, isVisible]);

    const performInitialAnalysis = async () => {
        setHasAnalyzed(true);
        setLoading(true);
        // If chat is empty, add a placeholder or greeting?
        // We'll actually generate the first message from the AI directly.
        try {
            const analysisPrompt = mode === 'SCENE' 
                ? "Briefly summarize these scenes. Mention the tone progression and any potential logistical flags."
                : mode === 'CHARACTER'
                ? "Briefly summarize the character dynamics found here. Who stands out?"
                : "Briefly explain this schedule. Mention the total days, efficiency of the grouping, and any potential issues.";

            const response = await generateAssistantChat([], analysisPrompt, contextData, mode);
            
            setMessages([
                { id: 'init', role: 'model', text: response }
            ]);
            // Auto-open if desired, or just show a notification badge.
            // Let's auto-open for "Brief information" as requested
            setIsOpen(true); 
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async () => {
        if (!input.trim()) return;
        const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            // Convert current messages to history format
            const history = messages.map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));

            const response = await generateAssistantChat(history, userMsg.text, contextData, mode);
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: response }]);
        } catch (error) {
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Connection interrupted. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, loading, isOpen]);

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-4 animate-entrance font-sans">
            {/* Main Chat Window */}
            {isOpen && (
                <div className={`
                    w-[380px] h-[500px] bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden transition-all duration-300 origin-bottom-right
                    ${isOpen ? 'scale-100 opacity-100' : 'scale-90 opacity-0 pointer-events-none'}
                `}>
                    {/* Header */}
                    <div className={`p-4 flex items-center justify-between border-b border-white/5 
                        ${mode === 'SCHEDULE' ? 'bg-indigo-900/30' : mode === 'SCENE' ? 'bg-emerald-900/30' : 'bg-purple-900/30'}
                    `}>
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${mode === 'SCHEDULE' ? 'bg-indigo-500/20' : mode === 'SCENE' ? 'bg-emerald-500/20' : 'bg-purple-500/20'}`}>
                                <Bot size={18} className="text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-white tracking-wide">CinePrep Copilot</h3>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                                    {mode === 'SCHEDULE' ? 'Logistics Expert' : mode === 'SCENE' ? 'Script Consultant' : 'Character Analyst'}
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors p-1 hover:bg-white/10 rounded"><Minimize2 size={14} /></button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-black/20" ref={scrollRef}>
                        {messages.length === 0 && !loading && (
                            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2 opacity-50">
                                <Sparkles size={24} />
                                <span className="text-xs uppercase tracking-widest">Ready to assist</span>
                            </div>
                        )}
                        
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-pop`}>
                                <div className={`
                                    max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed
                                    ${msg.role === 'user' 
                                        ? 'bg-white text-slate-900 rounded-tr-none' 
                                        : 'bg-slate-800 text-slate-200 border border-white/5 rounded-tl-none shadow-lg'}
                                `}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        
                        {loading && (
                            <div className="flex justify-start animate-fade-in">
                                <div className="bg-slate-800 border border-white/5 rounded-2xl rounded-tl-none p-3 flex gap-1">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-0"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="p-3 bg-black/40 border-t border-white/5">
                        <div className="flex items-center gap-2 bg-slate-900/50 border border-white/10 rounded-xl p-1 pr-2 focus-within:border-white/20 transition-colors">
                            <input 
                                className="flex-1 bg-transparent border-none text-white text-xs p-3 focus:outline-none placeholder-slate-500"
                                placeholder="Ask about the data..."
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={e => { if(e.key === 'Enter') handleSend(); }}
                            />
                            <button 
                                onClick={handleSend}
                                disabled={loading || !input.trim()}
                                className="p-2 bg-white text-black rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50"
                            >
                                <Send size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    group relative flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95
                    ${isOpen ? 'bg-slate-800 text-white border border-white/20' : 'bg-gradient-to-br from-white to-slate-200 text-black border-4 border-slate-900/50'}
                `}
            >
                {/* Ping Animation for attention if closed and has analyzed */}
                {!isOpen && hasAnalyzed && (
                    <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full border-2 border-[#0f172a] animate-bounce z-10"></span>
                )}
                
                {isOpen ? <ChevronDown size={24} /> : <Bot size={28} className="group-hover:rotate-12 transition-transform" />}
                
                {/* Glow Effect */}
                {!isOpen && <div className="absolute inset-0 rounded-full bg-white blur-md opacity-20 animate-pulse"></div>}
            </button>
        </div>
    );
};