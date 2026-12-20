const Exporter = {
  // Escapa comas, comillas y saltos de línea según el estándar CSV (RFC 4180)
  escapeCsvCell(value) {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  },

  // Dispara la descarga de un archivo generado en memoria (funciona 100% offline)
  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  // 1. Exportar historial completo de entrenamientos a CSV (1 fila por serie)
  exportWorkoutsCSV() {
    const data = DB.load();
    if (!data.workoutLogs || data.workoutLogs.length === 0) {
      return false;
    }

    const headers = ["Fecha", "Rutina", "Ejercicio", "Serie", "Peso (kg)", "Reps", "RIR", "e1RM (kg)"];
    const rows = [headers.join(",")];

    // Orden cronológico del más antiguo al más reciente
    const sortedLogs = [...data.workoutLogs].sort(
      (a, b) => a.date.localeCompare(b.date) || a.timestamp - b.timestamp
    );

    sortedLogs.forEach(log => {
      const ex = data.exercises.find(e => e.id === log.exerciseId);
      const rut = data.routines.find(r => r.id === log.routineId);
      const exName = ex ? ex.name : "(Ejercicio eliminado)";
      const rutName = rut ? rut.name : "(Rutina eliminada)";

      (log.sets || []).forEach((s, idx) => {
        const e1rm = Charts.calcE1RM(s.weight, s.reps, s.rir);
        const row = [
          log.date,
          rutName,
          exName,
          idx + 1,
          s.weight,
          s.reps,
          s.rir !== null && s.rir !== undefined ? s.rir : "",
          e1rm
        ].map(this.escapeCsvCell);

        rows.push(row.join(","));
      });
    });

    // "\uFEFF" es el BOM UTF-8 para que Excel muestre tildes y ñ correctamente
    const csvContent = "\uFEFF" + rows.join("\r\n");
    const filename = `gymapp_entrenamientos_${DB.getTodayDate()}.csv`;
    this.downloadFile(csvContent, filename, "text/csv;charset=utf-8;");
    return true;
  },

  // 2. Exportar historial de peso corporal con media móvil a CSV
  exportBodyWeightCSV() {
    const entries = DB.getBodyWeights();
    if (entries.length === 0) {
      return false;
    }

    const series = Charts.computeMovingAverage7d(entries);
    const headers = ["Fecha", "Peso (kg)", "Media Movil 7d (kg)"];
    const rows = [headers.join(",")];

    series.forEach(item => {
      const row = [item.date, item.weight, item.avg7d].map(this.escapeCsvCell);
      rows.push(row.join(","));
    });

    const csvContent = "\uFEFF" + rows.join("\r\n");
    const filename = `gymapp_peso_corporal_${DB.getTodayDate()}.csv`;
    this.downloadFile(csvContent, filename, "text/csv;charset=utf-8;");
    return true;
  },

  // 3. Exportar respaldo completo en JSON (para restaurar o pasar entre PC y Android)
  exportBackupJSON() {
    const payload = {
      app: "GymApp",
      version: 1,
      exportedAt: new Date().toISOString(),
      ...DB.load()
    };
    const jsonText = JSON.stringify(payload, null, 2);
    const filename = `gymapp_respaldo_${DB.getTodayDate()}.json`;
    this.downloadFile(jsonText, filename, "application/json;charset=utf-8;");
  }
};