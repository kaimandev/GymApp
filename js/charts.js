const Charts = {
  instances: {},

  // Convierte "YYYY-MM-DD" a número entero de día (evita saltos de zona horaria)
  dateToDayNum(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  },

  // Convierte número entero de día a etiqueta corta (ej. "20 dic")
  dayNumToLabel(dayNum) {
    const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const dt = new Date(dayNum * 86400000);
    return `${dt.getUTCDate()} ${months[dt.getUTCMonth()]}`;
  },

  // --- CÁLCULO e1RM: EPLEY AJUSTADA CON RIR ---
  calcE1RM(weight, reps, rir = 0) {
    if (weight <= 0 || reps <= 0) return 0;
    const safeRir = (rir !== null && rir !== undefined && !isNaN(rir)) ? rir : 0;
    const effectiveReps = reps + safeRir;

    // 1 rep al fallo (RIR 0) ya es un 1RM real, no se infla
    if (effectiveReps <= 1) return Math.round(weight * 10) / 10;

    const e1rm = weight * (1 + effectiveReps / 30);
    return Math.round(e1rm * 10) / 10;
  },

  // Construye la serie diaria tomando la mejor serie de cada fecha
  buildExerciseSeries(logs) {
    const byDate = {};

    logs.forEach(log => {
      if (!log.sets || log.sets.length === 0) return;

      log.sets.forEach(set => {
        const e1rm = this.calcE1RM(set.weight, set.reps, set.rir);

        if (!byDate[log.date]) {
          byDate[log.date] = {
            date: log.date,
            dayNum: this.dateToDayNum(log.date),
            bestE1RM: e1rm,
            bestE1RMSet: set,
            maxWeight: set.weight,
            maxWeightSet: set
          };
        } else {
          const entry = byDate[log.date];
          if (e1rm > entry.bestE1RM) {
            entry.bestE1RM = e1rm;
            entry.bestE1RMSet = set;
          }
          if (
            set.weight > entry.maxWeight ||
            (set.weight === entry.maxWeight && set.reps > entry.maxWeightSet.reps)
          ) {
            entry.maxWeight = set.weight;
            entry.maxWeightSet = set;
          }
        }
      });
    });

    return Object.values(byDate).sort((a, b) => a.dayNum - b.dayNum);
  },

  renderExerciseProgressChart(canvasId, series, metric = "e1rm") {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === "undefined") return;

    if (this.instances[canvasId]) {
      this.instances[canvasId].destroy();
    }

    const isE1RM = metric === "e1rm";
    const labelText = isE1RM ? "e1RM (Epley + RIR)" : "Peso máximo";
    const points = series.map(p => ({
      x: p.dayNum,
      y: isE1RM ? p.bestE1RM : p.maxWeight,
      date: p.date,
      set: isE1RM ? p.bestE1RMSet : p.maxWeightSet
    }));

    const dayNums = series.map(p => p.dayNum);
    const minDay = Math.min(...dayNums);
    const maxDay = Math.max(...dayNums);

    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.28)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    this.instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        datasets: [
          {
            label: labelText,
            data: points,
            borderColor: "#3B82F6",
            backgroundColor: gradient,
            fill: true,
            borderWidth: 2.5,
            tension: 0.25,
            pointRadius: 4.5,
            pointHoverRadius: 6.5,
            pointBackgroundColor: "#60A5FA",
            pointBorderColor: "#090D16",
            pointBorderWidth: 1.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "nearest",
          axis: "x",
          intersect: false
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#111827",
            borderColor: "rgba(148, 163, 184, 0.25)",
            borderWidth: 1,
            titleColor: "#F8FAFC",
            bodyColor: "#E2E8F0",
            padding: 10,
            callbacks: {
              title: (items) => {
                if (!items.length) return "";
                const raw = items[0].raw;
                return `${this.dayNumToLabel(raw.x)} (${raw.date})`;
              },
              label: (item) => `${labelText}: ${item.parsed.y.toFixed(1)} kg`,
              afterLabel: (item) => {
                const s = item.raw.set;
                const rirTxt = (s.rir !== null && s.rir !== undefined) ? ` · RIR ${s.rir}` : "";
                return `Mejor serie: ${s.weight} kg × ${s.reps} reps${rirTxt}`;
              }
            }
          }
        },
        scales: {
          x: {
            type: "linear",
            min: minDay === maxDay ? minDay - 1 : minDay,
            max: minDay === maxDay ? maxDay + 1 : maxDay,
            grid: { color: "rgba(148, 163, 184, 0.08)" },
            ticks: {
              color: "#94A3B8",
              maxTicksLimit: 6,
              callback: (val) => (Number.isInteger(val) ? this.dayNumToLabel(val) : "")
            }
          },
          y: {
            grid: { color: "rgba(148, 163, 184, 0.08)" },
            ticks: {
              color: "#94A3B8",
              callback: (val) => `${val} kg`
            }
          }
        }
      }
    });
  },

  // --- MEDIA MÓVIL 7 DÍAS (PESO CORPORAL) ---
  computeMovingAverage7d(entries) {
    const withDay = entries.map(e => ({
      ...e,
      dayNum: this.dateToDayNum(e.date)
    }));

    return withDay.map(current => {
      const windowStart = current.dayNum - 6;
      const inWindow = withDay.filter(
        item => item.dayNum >= windowStart && item.dayNum <= current.dayNum
      );
      const sum = inWindow.reduce((acc, item) => acc + item.weight, 0);
      const avg = Math.round((sum / inWindow.length) * 100) / 100;

      return {
        date: current.date,
        dayNum: current.dayNum,
        weight: current.weight,
        avg7d: avg
      };
    });
  },

  renderBodyWeightChart(canvasId, entries) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === "undefined") return;

    if (this.instances[canvasId]) {
      this.instances[canvasId].destroy();
    }

    const series = this.computeMovingAverage7d(entries);
    const dailyPoints = series.map(p => ({ x: p.dayNum, y: p.weight, date: p.date }));
    const avgPoints = series.map(p => ({ x: p.dayNum, y: p.avg7d, date: p.date }));

    const dayNums = series.map(p => p.dayNum);
    const minDay = Math.min(...dayNums);
    const maxDay = Math.max(...dayNums);

    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.25)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    this.instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        datasets: [
          {
            label: "Media móvil 7d",
            data: avgPoints,
            borderColor: "#3B82F6",
            backgroundColor: gradient,
            fill: true,
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 2.5,
            pointHoverRadius: 5,
            pointBackgroundColor: "#3B82F6",
            order: 1
          },
          {
            label: "Peso diario",
            data: dailyPoints,
            showLine: false,
            borderColor: "#94A3B8",
            backgroundColor: "#E2E8F0",
            pointRadius: 4.5,
            pointHoverRadius: 6,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "nearest",
          axis: "x",
          intersect: false
        },
        plugins: {
          legend: {
            labels: {
              color: "#94A3B8",
              boxWidth: 12,
              usePointStyle: true,
              font: { size: 12 }
            }
          },
          tooltip: {
            backgroundColor: "#111827",
            borderColor: "rgba(148, 163, 184, 0.25)",
            borderWidth: 1,
            titleColor: "#F8FAFC",
            bodyColor: "#E2E8F0",
            padding: 10,
            callbacks: {
              title: (items) => {
                if (!items.length) return "";
                const raw = items[0].raw;
                return `${this.dayNumToLabel(raw.x)} (${raw.date})`;
              },
              label: (item) => `${item.dataset.label}: ${item.parsed.y.toFixed(1)} kg`
            }
          }
        },
        scales: {
          x: {
            type: "linear",
            min: minDay === maxDay ? minDay - 1 : minDay,
            max: minDay === maxDay ? maxDay + 1 : maxDay,
            grid: { color: "rgba(148, 163, 184, 0.08)" },
            ticks: {
              color: "#94A3B8",
              maxTicksLimit: 6,
              callback: (val) => (Number.isInteger(val) ? this.dayNumToLabel(val) : "")
            }
          },
          y: {
            grid: { color: "rgba(148, 163, 184, 0.08)" },
            ticks: {
              color: "#94A3B8",
              callback: (val) => `${val} kg`
            }
          }
        }
      }
    });
  }
};