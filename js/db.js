const STORAGE_KEY = "gym_pwa_data_v1";

const DB = {
  // Estructura inicial vacía
  getInitialState() {
    return {
      exercises: [],
      routines: [],
      workoutLogs: [],
      bodyWeights: []
    };
  },

  // Fecha local en formato "YYYY-MM-DD" (evita errores de zona horaria)
  getTodayDate() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  },

  // Leer datos guardados en el navegador
  load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return this.getInitialState();
    return JSON.parse(raw);
  },

  // Guardar datos en el navegador
  save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  // Guardar una serie/sesión de un ejercicio
  addWorkoutLog(exerciseId, routineId, sets) {
    const data = this.load();
    const newLog = {
      id: "log_" + Date.now(),
      timestamp: Date.now(),
      date: this.getTodayDate(),
      routineId: routineId,
      exerciseId: exerciseId,
      sets: sets
    };
    data.workoutLogs.push(newLog);
    this.save(data);
    return newLog;
  },

  // Buscar el último registro de un ejercicio (sin importar la rutina)
  getLastLogForExercise(exerciseId) {
    const data = this.load();
    const logs = data.workoutLogs
      .filter(log => log.exerciseId === exerciseId)
      .sort((a, b) => b.timestamp - a.timestamp);

    return logs[0] || null;
  },

  // Borrar todo (útil durante pruebas)
  reset() {
    localStorage.removeItem(STORAGE_KEY);
  }
};