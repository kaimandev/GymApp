const STORAGE_KEY = "gym_pwa_data_v1";

const DB = {
  getInitialState() {
    return {
      exercises: [],
      routines: [],
      workoutLogs: [],
      bodyWeights: []
    };
  },

  generateId(prefix) {
    const random = Math.random().toString(36).slice(2, 6);
    return `${prefix}_${Date.now()}_${random}`;
  },

  getTodayDate() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  },

  load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return this.getInitialState();
    return JSON.parse(raw);
  },

  save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  // --- CATÁLOGO DE EJERCICIOS ---
  getExercises() {
    return this.load().exercises;
  },

  getExerciseById(id) {
    return this.load().exercises.find(ex => ex.id === id) || null;
  },

  addExercise(name, notes = "") {
    const data = this.load();
    const newExercise = {
      id: this.generateId("ex"),
      name: name.trim(),
      notes: notes.trim()
    };
    data.exercises.push(newExercise);
    this.save(data);
    return newExercise;
  },

  updateExercise(id, name, notes = "") {
    const data = this.load();
    const exercise = data.exercises.find(ex => ex.id === id);
    if (!exercise) return null;

    exercise.name = name.trim();
    exercise.notes = notes.trim();
    this.save(data);
    return exercise;
  },

  updateExerciseNotes(id, notes) {
    const data = this.load();
    const exercise = data.exercises.find(ex => ex.id === id);
    if (!exercise) return null;

    exercise.notes = notes.trim();
    this.save(data);
    return exercise;
  },

  deleteExercise(id) {
    const data = this.load();
    data.exercises = data.exercises.filter(ex => ex.id !== id);
    data.routines.forEach(rut => {
      rut.exerciseIds = rut.exerciseIds.filter(exId => exId !== id);
    });
    this.save(data);
  },

  // --- RUTINAS FLEXIBLES ---
  getRoutines() {
    return this.load().routines;
  },

  getRoutineById(id) {
    return this.load().routines.find(r => r.id === id) || null;
  },

  addRoutine(name, exerciseIds) {
    const data = this.load();
    const newRoutine = {
      id: this.generateId("rut"),
      name: name.trim(),
      exerciseIds: [...exerciseIds]
    };
    data.routines.push(newRoutine);
    this.save(data);
    return newRoutine;
  },

  updateRoutine(id, name, exerciseIds) {
    const data = this.load();
    const routine = data.routines.find(r => r.id === id);
    if (!routine) return null;

    routine.name = name.trim();
    routine.exerciseIds = [...exerciseIds];
    this.save(data);
    return routine;
  },

  deleteRoutine(id) {
    const data = this.load();
    data.routines = data.routines.filter(r => r.id !== id);
    this.save(data);
  },

  duplicateRoutine(id) {
    const data = this.load();
    const original = data.routines.find(r => r.id === id);
    if (!original) return null;

    const match = original.name.match(/^(.*?)(\s*v)(\d+)$/i);
    const baseName = match ? match[1].trim() : original.name.trim();
    let version = match ? parseInt(match[3], 10) + 1 : 2;

    let newName = `${baseName} v${version}`;
    while (data.routines.some(r => r.name.toLowerCase() === newName.toLowerCase())) {
      version++;
      newName = `${baseName} v${version}`;
    }

    const copy = {
      id: this.generateId("rut"),
      name: newName,
      exerciseIds: [...original.exerciseIds]
    };
    data.routines.push(copy);
    this.save(data);
    return copy;
  },

  // --- REGISTROS DE ENTRENAMIENTO ---
  addWorkoutLog(exerciseId, routineId, sets, customDate = null) {
    const data = this.load();
    const today = this.getTodayDate();
    const date = customDate || today;
    const timestamp = (date === today)
      ? Date.now()
      : new Date(`${date}T12:00:00`).getTime();

    const newLog = {
      id: this.generateId("log"),
      timestamp,
      date,
      routineId,
      exerciseId,
      sets
    };
    data.workoutLogs.push(newLog);
    this.save(data);
    return newLog;
  },

  getLogsForExercise(exerciseId) {
    const data = this.load();
    return data.workoutLogs
      .filter(log => log.exerciseId === exerciseId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.timestamp - a.timestamp);
  },

  getLastLogForExercise(exerciseId) {
    return this.getLogsForExercise(exerciseId)[0] || null;
  },

  deleteWorkoutLog(logId) {
    const data = this.load();
    data.workoutLogs = data.workoutLogs.filter(log => log.id !== logId);
    this.save(data);
  },

  // --- PESO CORPORAL ---
  getBodyWeights() {
    const data = this.load();
    return [...(data.bodyWeights || [])].sort((a, b) => a.date.localeCompare(b.date));
  },

  saveBodyWeight(date, weight) {
    const data = this.load();
    if (!data.bodyWeights) data.bodyWeights = [];

    const existing = data.bodyWeights.find(entry => entry.date === date);
    if (existing) {
      existing.weight = weight;
    } else {
      data.bodyWeights.push({ date, weight });
    }

    data.bodyWeights.sort((a, b) => a.date.localeCompare(b.date));
    this.save(data);
    return data.bodyWeights;
  },

  deleteBodyWeight(date) {
    const data = this.load();
    data.bodyWeights = (data.bodyWeights || []).filter(entry => entry.date !== date);
    this.save(data);
  },
// --- RESPALDO Y RESTAURACIÓN ---
  importData(parsed) {
    if (
      !parsed ||
      !Array.isArray(parsed.exercises) ||
      !Array.isArray(parsed.routines) ||
      !Array.isArray(parsed.workoutLogs) ||
      !Array.isArray(parsed.bodyWeights)
    ) {
      throw new Error("El archivo no tiene el formato válido de GymApp.");
    }

    const cleanData = {
      exercises: parsed.exercises,
      routines: parsed.routines,
      workoutLogs: parsed.workoutLogs,
      bodyWeights: parsed.bodyWeights
    };
    this.save(cleanData);
    return cleanData;
  }

};