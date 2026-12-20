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

  // Genera un ID único (ej: "ex_1734650000000_a4f2")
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

  deleteExercise(id) {
    const data = this.load();
    // 1. Lo quitamos del catálogo maestro
    data.exercises = data.exercises.filter(ex => ex.id !== id);
    // 2. Limpiamos su referencia en cualquier rutina (integridad de datos)
    data.routines.forEach(rut => {
      rut.exerciseIds = rut.exerciseIds.filter(exId => exId !== id);
    });
    this.save(data);
  },

  // --- REGISTROS DE ENTRENAMIENTO (listos para el Paso 2.3) ---
  addWorkoutLog(exerciseId, routineId, sets) {
    const data = this.load();
    const newLog = {
      id: this.generateId("log"),
      timestamp: Date.now(),
      date: this.getTodayDate(),
      routineId,
      exerciseId,
      sets
    };
    data.workoutLogs.push(newLog);
    this.save(data);
    return newLog;
  },

  getLastLogForExercise(exerciseId) {
    const data = this.load();
    const logs = data.workoutLogs
      .filter(log => log.exerciseId === exerciseId)
      .sort((a, b) => b.timestamp - a.timestamp);
    return logs[0] || null;
  }
};