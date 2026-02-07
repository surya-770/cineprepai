import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SceneData, CharacterProfile } from "../types";

const getAI = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        console.error("API Key missing");
        throw new Error("API Key is missing. Please set process.env.API_KEY");
    }
    return new GoogleGenAI({ apiKey });
};

// --- Chatbot ---

export const generateScriptChat = async (
    history: {role: string, parts: {text?: string, inlineData?: {mimeType: string, data: string}}[]}[], 
    message: string, 
    attachment?: {mimeType: string, data: string},
    style: string = 'Standard'
) => {
    const ai = getAI();
    
    let styleInstruction = "";
    switch (style) {
        case 'Subtle': 
            styleInstruction = "WRITING STYLE GUIDELINE: Use subtle, nuanced, and understated descriptive language. Focus on subtext, small details, and atmospheric pauses. Avoid melodrama."; 
            break;
        case 'Dramatic': 
            styleInstruction = "WRITING STYLE GUIDELINE: Use bold, emotional, and high-stakes descriptive language. Emphasize inner conflict, tension, and dramatic atmosphere."; 
            break;
        case 'Action-Packed': 
            styleInstruction = "WRITING STYLE GUIDELINE: Use fast-paced, visceral, and kinetic descriptive language. Focus on movement, impact, and physical actions. Keep descriptions punchy."; 
            break;
        default: 
            styleInstruction = "WRITING STYLE GUIDELINE: Use standard, clear, and professional screenplay descriptive language."; 
            break;
    }

    const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        history: history,
        config: {
            systemInstruction: `You are an expert professional screenwriter acting as an assistant. You help users develop scripts, formatting them in standard screenplay format when requested. Be concise, creative, and helpful. ${styleInstruction}`,
        }
    });

    const parts: any[] = [{ text: message }];
    if (attachment) {
        parts.push({ inlineData: attachment });
    }

    const result = await chat.sendMessage({ message: parts });
    return result.text;
};

// --- Assistant Chat (New) ---

export const generateAssistantChat = async (
    history: {role: string, parts: {text?: string}[]}[],
    message: string,
    contextData: any,
    mode: 'SCENE' | 'CHARACTER' | 'SCHEDULE'
) => {
    const ai = getAI();
    
    let roleDef = "";
    let dataContext = "";

    if (mode === 'SCENE') {
        roleDef = "You are a Script Consultant. Your goal is to provide a VERY BRIEF, high-level summary of the provided SCENE LIST. Focus on the narrative arc and tone. Do not list every scene. Keep the initial summary under 50 words.";
        dataContext = `CURRENT SCENE DATA: ${JSON.stringify(contextData)}`;
    } else if (mode === 'CHARACTER') {
        roleDef = "You are a Character Psychologist. Provide a VERY BRIEF snapshot of the character roster dynamics. Who conflicts with whom? Keep it under 50 words.";
        dataContext = `CURRENT CHARACTER DATA: ${JSON.stringify(contextData)}`;
    } else {
        roleDef = "You are a 1st AD (Assistant Director). Provide a VERY BRIEF logistical overview of the schedule. Mention total days and main location moves. Keep it under 50 words.";
        dataContext = `CURRENT SCHEDULE DATA: ${JSON.stringify(contextData)}`;
    }

    // Embed the context into the system instruction effectively, or as the first turn if history is empty
    const systemInstruction = `${roleDef}\n\n${dataContext}`;

    const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        history: history,
        config: {
            systemInstruction: systemInstruction,
        }
    });

    const result = await chat.sendMessage({ message: message });
    return result.text;
};

// --- Scene Breakdown ---

export const analyzeSceneBreakdown = async (input: string | {mimeType: string, data: string}): Promise<SceneData[]> => {
    const ai = getAI();
    
    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                sceneNumber: { type: Type.STRING },
                title: { type: Type.STRING },
                dialogues: { type: Type.ARRAY, items: { type: Type.STRING } },
                cast: { type: Type.ARRAY, items: { type: Type.STRING } },
                musicSound: { type: Type.STRING }
            },
            required: ["sceneNumber", "title", "dialogues", "cast", "musicSound"]
        }
    };

    let contents;
    if (typeof input === 'string') {
        contents = `Analyze the following script/story text text deeply.
        Strictly extract scenes based on standard screenplay sluglines (INT./EXT.) if present, or narrative breaks.
        For each scene, extract:
        1. Scene Title (e.g., INT. CAFE - DAY)
        2. Dialogues: Return a list of STRINGS. Each string should contain the Character Name and their Dialogue (e.g., "JOHN: Hello there."). If it's a block of description, ignore it for the dialogue field.
        3. Casting Members: List names of characters who speak or act in this scene.
        4. Suggested Music/Sound: Infer the mood or specific sound cues.
        
        Input Text:
        ${input}`;
    } else {
         contents = {
            parts: [
                { text: "Analyze the attached document/image and break it down into scenes. Strictly extract: Scene Title, Dialogues (formatted as 'CHARACTER: Line'), Cast, and Music/Sound." },
                { inlineData: input }
            ]
         };
    }

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    if (response.text) {
        return JSON.parse(response.text) as SceneData[];
    }
    return [];
};

// --- Character Profiles ---

export const analyzeCharacterProfiles = async (input: string | {mimeType: string, data: string}): Promise<CharacterProfile[]> => {
    const ai = getAI();

    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING },
                ageBackground: { type: Type.STRING },
                physicalDescription: { type: Type.STRING },
                personalityTraits: { type: Type.STRING }
            },
            required: ["name", "ageBackground", "physicalDescription", "personalityTraits"]
        }
    };

    let contents;
    if (typeof input === 'string') {
        contents = `Analyze the submitted story to identify all distinct characters. Generate a profile for each. Input Text: ${input}`;
    } else {
        contents = {
            parts: [
                { text: "Analyze the attached document/image to identify all distinct characters. Generate a profile for each." },
                { inlineData: input }
            ]
        };
    }

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    if (response.text) {
        return JSON.parse(response.text) as CharacterProfile[];
    }
    return [];
};

// --- Scheduling Helper ---

export const parseScriptForScheduling = async (input: string | {mimeType: string, data: string}): Promise<string> => {
    const ai = getAI();

    const promptText = "Extract all scene headers from this script/document. Return a clean list of scenes in the format: '1. INT/EXT. LOCATION - DAY/NIGHT'. Do not include any dialogues, action lines, or character names. Just the numbered scene headers.";

    let contents;
    if (typeof input === 'string') {
        contents = `${promptText}\n\nInput:\n${input}`;
    } else {
        contents = {
            parts: [
                { text: promptText },
                { inlineData: input }
            ]
        };
    }

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents
    });

    return response.text || "";
};