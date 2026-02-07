export enum AppMode {
  SELECTION = 'SELECTION',
  SCRIPTING = 'SCRIPTING',
  SCHEDULING = 'SCHEDULING'
}

// --- Scripting Types ---

export type ScriptingSubMode = 'OVERVIEW' | 'DRAFT' | null;
export type DraftTool = 'SCENE_BREAKDOWN' | 'CHARACTER_PROFILES' | null;

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  id: string;
  timestamp: number;
}

export interface SceneData {
  sceneNumber: string;
  title: string;
  dialogues: string[];
  cast: string[];
  musicSound: string;
}

export interface CharacterProfile {
  name: string;
  ageBackground: string;
  physicalDescription: string;
  personalityTraits: string;
}

// --- Scheduling Types ---

export interface ScheduleScene {
  id: string;
  sceneNumber: string;
  title: string; // "Scene label"
  location: string;
  dayNight: 'DAY' | 'NIGHT' | 'UNKNOWN';
  originalIndex: number; // To preserve sequence integrity baseline
}

export interface ShootDay {
  id: string;
  dayNumber: number;
  scenes: ScheduleScene[];
  explanation: string;
  notes: string;
}

export interface ScheduleState {
  unassignedScenes: ScheduleScene[]; // Should be empty after initial schedule
  days: ShootDay[];
}
