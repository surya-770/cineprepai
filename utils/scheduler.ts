import { ScheduleScene, ShootDay } from "../types";

export const normalizeScenes = (inputText: string): ScheduleScene[] => {
  // Simple parser for prototype: Expects lines like "1. INT. CAFE - DAY"
  // If not formatted, just creates generic scenes.
  const lines = inputText.split('\n').filter(l => l.trim().length > 0);
  
  return lines.map((line, index) => {
    const id = `scene-${index}-${Date.now()}`;
    // Simple heuristic parsing
    const dayNight = line.toUpperCase().includes('NIGHT') ? 'NIGHT' : 'DAY';
    // Extract number if present
    const numberMatch = line.match(/^(\d+)[.-]?\s+(.*)/);
    
    let sceneNumber = `${index + 1}`;
    let title = line;
    let location = 'UNKNOWN LOCATION';

    if (numberMatch) {
      sceneNumber = numberMatch[1];
      title = numberMatch[2];
      // Guess location (first part of title)
      const locParts = title.split('-');
      if (locParts.length > 0) location = locParts[0].trim();
    } else {
        // Just use the whole line
         const locParts = line.split('-');
         if (locParts.length > 0) location = locParts[0].trim();
    }

    return {
      id,
      sceneNumber,
      title,
      location,
      dayNight,
      originalIndex: index
    };
  });
};

export const generateAutoSchedule = (scenes: ScheduleScene[]): ShootDay[] => {
  const SCENES_PER_DAY = 4;
  const days: ShootDay[] = [];
  
  let currentDayScenes: ScheduleScene[] = [];
  let currentExplanation: string[] = [];
  let dayCounter = 1;

  const flushDay = (reason: string) => {
    if (currentDayScenes.length === 0) return;
    days.push({
      id: `day-${dayCounter}`,
      dayNumber: dayCounter,
      scenes: [...currentDayScenes],
      explanation: reason, // Simplify explanation combining
      notes: ''
    });
    dayCounter++;
    currentDayScenes = [];
    currentExplanation = [];
  };

  // Iterate strictly in order (Sequential Integrity Rule)
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    
    // Check Daily Capacity Rule
    if (currentDayScenes.length >= SCENES_PER_DAY) {
      flushDay(`New shoot day started due to daily capacity limit (${SCENES_PER_DAY} scenes).`);
    }

    // Soft Grouping Rule Logic (Look ahead/behind within the day logic)
    // Actually, simply adding to current day if capacity allows IS the preference.
    // The grouping rule implies we might *break* a day early if the *next* scene is wildly different, 
    // OR it validates why we keep going.
    // For this strict logic: We fill the day. If the new scene matches the previous one in the same day, we note it.
    
    let groupingReason = "";
    if (currentDayScenes.length > 0) {
      const prev = currentDayScenes[currentDayScenes.length - 1];
      if (prev.location === scene.location) {
        groupingReason = "Grouped due to shared location.";
      } else if (prev.dayNight === scene.dayNight) {
        groupingReason = "Grouped due to shared time of day.";
      }
    } else {
        groupingReason = "Day start.";
    }

    // Overflow Rule is handled by the capacity check at the start of the loop.
    // If we are here, we have capacity.
    
    currentDayScenes.push(scene);
    if (currentDayScenes.length > 1 && groupingReason) {
       // We don't need to spam the explanation, just keeping the last significant reason
    }
  }

  // Final flush
  if (currentDayScenes.length > 0) {
      // Analyze the final group for the explanation
      const uniqueLocs = new Set(currentDayScenes.map(s => s.location)).size;
      let reason = "Scenes grouped by sequential order.";
      if (uniqueLocs === 1 && currentDayScenes.length > 1) reason = "Scenes grouped due to shared location.";
      flushDay(reason);
  }

  return days;
};
