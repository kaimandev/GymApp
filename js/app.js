// --- DICCIONARIO DE ICONOS SVG (100% offline) ---
const ICONS = {
  note: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  play: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  edit: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  copy: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  trash: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  up: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  down: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  x: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  check: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  chevronRight: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  trend: `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`
};

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// --- AVISO FLOTANTE (TOAST) ---
const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  toastEl.innerHTML = `${ICONS.check} <span>${escapeHtml(message)}</span>`;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
}

// --- NAVEGACIÓN ENTRE VISTAS ---
const headerTitle = document.getElementById("header-title");
const btnHeaderBack = document.getElementById("btn-header-back");

let currentView = "routines";
let activeRoutineId = null;
let activeExerciseId = null;
let progressExerciseId = null;
let progressReturnView = "exercises";
let progressMetric = "e1rm";

function switchView(viewName, customTitle = null) {
  currentView = viewName;

  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

  let navTarget = "routines";
  if (viewName === "exercises" || (viewName === "exercise-progress" && progressReturnView === "exercises")) {
    navTarget = "exercises";
  } else if (viewName === "weight") {
    navTarget = "weight";
  } else if (viewName === "data") {
    navTarget = "data";
  }

  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.querySelector(`.nav-btn[data-view="${navTarget}"]`).classList.add("active");

  btnHeaderBack.style.display =
    (viewName === "workout" || viewName === "exercise-log" || viewName === "exercise-progress")
      ? "inline-flex"
      : "none";

  const defaultTitles = {
    routines: "Rutinas",
    exercises: "Catálogo de Ejercicios",
    workout: "Entrenando",
    "exercise-log": "Ejercicio",
    weight: "Peso Corporal",
    "exercise-progress": "Progreso",
    data: "Datos y Respaldo"
  };
  headerTitle.textContent = customTitle || defaultTitles[viewName];

  if (viewName === "routines") {
    renderRoutineExercisePicker();
    renderDraftExercises();
    renderRoutines();
  } else if (viewName === "exercises") {
    renderExercises();
  } else if (viewName === "weight") {
    renderWeightView();
  } else if (viewName === "data") {
    renderDataView();
  }

  window.scrollTo({ top: 0 });
}

btnHeaderBack.addEventListener("click", () => {
  if (currentView === "exercise-progress") {
    if (progressReturnView === "exercise-log" && activeExerciseId) {
      openExerciseLogger(activeExerciseId);
    } else {
      switchView("exercises");
    }
  } else if (currentView === "exercise-log" && activeRoutineId) {
    startWorkout(activeRoutineId);
  } else {
    switchView("routines");
  }
});

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// ==========================================
// 1. CATÁLOGO MAESTRO DE EJERCICIOS
// ==========================================
const exerciseForm = document.getElementById("exercise-form");
const inputId = document.getElementById("ex-id");
const inputName = document.getElementById("ex-name");
const inputNotes = document.getElementById("ex-notes");
const formTitle = document.getElementById("form-title");
const btnSave = document.getElementById("btn-save-ex");
const btnCancel = document.getElementById("btn-cancel-ex");
const exercisesList = document.getElementById("exercises-list");

function renderExercises() {
  const exercises = DB.getExercises();

  if (exercises.length === 0) {
    exercisesList.innerHTML = `
      <div class="empty-state">
        Aún no tienes ejercicios en tu catálogo.<br>
        Crea el primero arriba para empezar.
      </div>
    `;
    return;
  }

  const sorted = [...exercises].sort((a, b) => a.name.localeCompare(b.name));

  exercisesList.innerHTML = sorted.map(ex => `
    <div class="card">
      <div class="card-title">${escapeHtml(ex.name)}</div>
      ${ex.notes
        ? `<div class="card-note">${ICONS.note}<span>${escapeHtml(ex.notes)}</span></div>`
        : `<div class="card-note" style="opacity: 0.45;">Sin notas fijas</div>`
      }
      <div class="actions-wrap">
        <button class="btn btn-primary btn-sm" onclick="openExerciseProgress('${ex.id}', 'exercises')">
          ${ICONS.trend}<span>Progreso</span>
        </button>
        <button class="btn btn-secondary btn-sm" onclick="startEditExercise('${ex.id}')">
          ${ICONS.edit}<span>Editar</span>
        </button>
        <button class="btn btn-danger btn-sm" onclick="removeExercise('${ex.id}')">
          ${ICONS.trash}<span>Eliminar</span>
        </button>
      </div>
    </div>
  `).join("");
}

function resetExerciseForm() {
  exerciseForm.reset();
  inputId.value = "";
  formTitle.textContent = "Nuevo ejercicio";
  btnSave.textContent = "Guardar ejercicio";
  btnCancel.style.display = "none";
}

function startEditExercise(id) {
  const ex = DB.getExerciseById(id);
  if (!ex) return;

  inputId.value = ex.id;
  inputName.value = ex.name;
  inputNotes.value = ex.notes;
  formTitle.textContent = "Editando ejercicio";
  btnSave.textContent = "Guardar cambios";
  btnCancel.style.display = "inline-flex";

  window.scrollTo({ top: 0, behavior: "smooth" });
  inputName.focus();
}

function removeExercise(id) {
  const ex = DB.getExerciseById(id);
  if (!ex) return;

  if (confirm(`¿Eliminar "${ex.name}" del catálogo? También saldrá de tus rutinas.`)) {
    DB.deleteExercise(id);
    draftExerciseIds = draftExerciseIds.filter(exId => exId !== id);
    if (inputId.value === id) resetExerciseForm();
    renderExercises();
    renderRoutineExercisePicker();
    renderDraftExercises();
    renderRoutines();
  }
}

exerciseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = inputName.value.trim();
  const notes = inputNotes.value.trim();
  if (!name) return;

  if (inputId.value) {
    DB.updateExercise(inputId.value, name, notes);
  } else {
    DB.addExercise(name, notes);
  }

  resetExerciseForm();
  renderExercises();
  renderRoutineExercisePicker();
  renderRoutines();
  showToast("Ejercicio guardado");
});

btnCancel.addEventListener("click", resetExerciseForm);

// ==========================================
// 2. MENÚ Y EDITOR DE RUTINAS FLEXIBLES
// ==========================================
const routineForm = document.getElementById("routine-form");
const rutInputId = document.getElementById("rut-id");
const rutInputName = document.getElementById("rut-name");
const rutExSelect = document.getElementById("rut-ex-select");
const btnAddDraftEx = document.getElementById("btn-add-draft-ex");
const draftExercisesList = document.getElementById("draft-exercises-list");
const routineFormTitle = document.getElementById("routine-form-title");
const btnSaveRut = document.getElementById("btn-save-rut");
const btnCancelRut = document.getElementById("btn-cancel-rut");
const routinesList = document.getElementById("routines-list");

let draftExerciseIds = [];

function renderRoutineExercisePicker() {
  const allExercises = [...DB.getExercises()].sort((a, b) => a.name.localeCompare(b.name));
  const available = allExercises.filter(ex => !draftExerciseIds.includes(ex.id));

  if (allExercises.length === 0) {
    rutExSelect.innerHTML = `<option value="">Crea ejercicios en la pestaña Ejercicios</option>`;
    btnAddDraftEx.disabled = true;
    return;
  }

  if (available.length === 0) {
    rutExSelect.innerHTML = `<option value="">Todos los ejercicios ya fueron añadidos</option>`;
    btnAddDraftEx.disabled = true;
    return;
  }

  btnAddDraftEx.disabled = false;
  rutExSelect.innerHTML = available
    .map(ex => `<option value="${ex.id}">${escapeHtml(ex.name)}</option>`)
    .join("");
}

function renderDraftExercises() {
  if (draftExerciseIds.length === 0) {
    draftExercisesList.innerHTML = `
      <div style="font-size: 0.85rem; color: var(--text-muted); padding: 6px 2px;">
        Aún no agregas ejercicios a esta rutina.
      </div>
    `;
    return;
  }

  draftExercisesList.innerHTML = draftExerciseIds.map((exId, index) => {
    const ex = DB.getExerciseById(exId);
    if (!ex) return "";

    return `
      <div class="draft-item">
        <span class="draft-item-name">${index + 1}. ${escapeHtml(ex.name)}</span>
        <div class="draft-controls">
          <button type="button" class="btn btn-secondary btn-icon"
            onclick="moveDraftExercise(${index}, -1)"
            ${index === 0 ? "disabled" : ""} aria-label="Subir">${ICONS.up}</button>
          <button type="button" class="btn btn-secondary btn-icon"
            onclick="moveDraftExercise(${index}, 1)"
            ${index === draftExerciseIds.length - 1 ? "disabled" : ""} aria-label="Bajar">${ICONS.down}</button>
          <button type="button" class="btn btn-danger btn-icon"
            onclick="removeDraftExercise(${index})" aria-label="Quitar">${ICONS.x}</button>
        </div>
      </div>
    `;
  }).join("");
}

function moveDraftExercise(index, direction) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= draftExerciseIds.length) return;

  [draftExerciseIds[index], draftExerciseIds[targetIndex]] =
    [draftExerciseIds[targetIndex], draftExerciseIds[index]];

  renderDraftExercises();
}

function removeDraftExercise(index) {
  draftExerciseIds.splice(index, 1);
  renderDraftExercises();
  renderRoutineExercisePicker();
}

btnAddDraftEx.addEventListener("click", () => {
  const selectedId = rutExSelect.value;
  if (!selectedId || draftExerciseIds.includes(selectedId)) return;

  draftExerciseIds.push(selectedId);
  renderDraftExercises();
  renderRoutineExercisePicker();
});

function resetRoutineForm() {
  routineForm.reset();
  rutInputId.value = "";
  draftExerciseIds = [];
  routineFormTitle.textContent = "Nueva rutina";
  btnSaveRut.textContent = "Guardar rutina";
  btnCancelRut.style.display = "none";
  renderDraftExercises();
  renderRoutineExercisePicker();
}

function renderRoutines() {
  const routines = DB.getRoutines();

  if (routines.length === 0) {
    routinesList.innerHTML = `
      <div class="empty-state">
        Aún no tienes rutinas guardadas.<br>
        Crea tu primera rutina arriba eligiendo ejercicios del catálogo.
      </div>
    `;
    return;
  }

  routinesList.innerHTML = routines.map(rut => {
    const itemsHtml = rut.exerciseIds.map((exId, i) => {
      const ex = DB.getExerciseById(exId);
      return ex ? `<li>${i + 1}. ${escapeHtml(ex.name)}</li>` : "";
    }).join("");

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <span>${escapeHtml(rut.name)}</span>
            <span class="badge">${rut.exerciseIds.length} ej.</span>
          </div>
          <button class="btn btn-danger btn-icon" onclick="removeRoutine('${rut.id}')" aria-label="Eliminar rutina">
            ${ICONS.trash}
          </button>
        </div>
        <ul class="routine-ex-list">
          ${itemsHtml || `<li style="opacity: 0.6;">Sin ejercicios asignados</li>`}
        </ul>
        <div class="actions-wrap">
          <button class="btn btn-primary btn-sm" onclick="startWorkout('${rut.id}')">
            ${ICONS.play}<span>Entrenar</span>
          </button>
          <button class="btn btn-secondary btn-sm" onclick="startEditRoutine('${rut.id}')">
            ${ICONS.edit}<span>Editar</span>
          </button>
          <button class="btn btn-secondary btn-sm" onclick="duplicateRoutineAction('${rut.id}')">
            ${ICONS.copy}<span>Duplicar</span>
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function startEditRoutine(id) {
  const rut = DB.getRoutineById(id);
  if (!rut) return;

  rutInputId.value = rut.id;
  rutInputName.value = rut.name;
  draftExerciseIds = [...rut.exerciseIds];
  routineFormTitle.textContent = "Editando rutina";
  btnSaveRut.textContent = "Guardar cambios";
  btnCancelRut.style.display = "inline-flex";

  renderDraftExercises();
  renderRoutineExercisePicker();
  routineForm.closest(".card").scrollIntoView({ behavior: "smooth", block: "start" });
  rutInputName.focus();
}

function duplicateRoutineAction(id) {
  DB.duplicateRoutine(id);
  renderRoutines();
  showToast("Rutina duplicada");
}

function removeRoutine(id) {
  const rut = DB.getRoutineById(id);
  if (!rut) return;

  if (confirm(`¿Eliminar la rutina "${rut.name}"? (Tus ejercicios e historial NO se borrarán).`)) {
    DB.deleteRoutine(id);
    if (rutInputId.value === id) resetRoutineForm();
    renderRoutines();
  }
}

routineForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = rutInputName.value.trim();
  if (!name) return;

  if (draftExerciseIds.length === 0) {
    alert("Agrega al menos un ejercicio a la rutina antes de guardar.");
    return;
  }

  if (rutInputId.value) {
    DB.updateRoutine(rutInputId.value, name, draftExerciseIds);
  } else {
    DB.addRoutine(name, draftExerciseIds);
  }

  resetRoutineForm();
  renderRoutines();
  showToast("Rutina guardada");
});

btnCancelRut.addEventListener("click", resetRoutineForm);

// ==========================================
// 3. PANTALLA DE ENTRENAMIENTO Y REGISTRO RÁPIDO
// ==========================================
const workoutExercisesList = document.getElementById("workout-exercises-list");
const logExNotes = document.getElementById("log-ex-notes");
const notesStatus = document.getElementById("notes-status");
const logDateInput = document.getElementById("log-date");
const btnOpenExProgress = document.getElementById("btn-open-ex-progress");
const setsContainer = document.getElementById("sets-container");
const btnAddSet = document.getElementById("btn-add-set");
const btnSaveSets = document.getElementById("btn-save-sets");
const lastLogSummary = document.getElementById("last-log-summary");

let notesTimer = null;

function startWorkout(routineId) {
  const rut = DB.getRoutineById(routineId);
  if (!rut) return;

  activeRoutineId = routineId;
  const today = DB.getTodayDate();

  if (rut.exerciseIds.length === 0) {
    workoutExercisesList.innerHTML = `
      <div class="empty-state">Esta rutina no tiene ejercicios asignados.</div>
    `;
  } else {
    workoutExercisesList.innerHTML = rut.exerciseIds.map((exId, index) => {
      const ex = DB.getExerciseById(exId);
      if (!ex) return "";

      const lastLog = DB.getLastLogForExercise(exId);
      const doneToday = lastLog && lastLog.date === today;

      let metaText = "Sin registros previos";
      if (lastLog && lastLog.sets.length > 0) {
        const s0 = lastLog.sets[0];
        metaText = `Última vez (${lastLog.date}): ${lastLog.sets.length} series · Ej. ${s0.weight} kg × ${s0.reps}`;
      }

      return `
        <div class="card workout-ex-card" onclick="openExerciseLogger('${ex.id}')">
          <div>
            <div class="card-title">
              <span>${index + 1}. ${escapeHtml(ex.name)}</span>
              ${doneToday ? `<span class="badge badge-done">${ICONS.check} Hoy</span>` : ""}
            </div>
            <div class="workout-ex-meta">${metaText}</div>
          </div>
          <span style="color: var(--text-muted);">${ICONS.chevronRight}</span>
        </div>
      `;
    }).join("");
  }

  switchView("workout", rut.name);
}

function openExerciseLogger(exerciseId) {
  const ex = DB.getExerciseById(exerciseId);
  if (!ex) return;

  activeExerciseId = exerciseId;
  logExNotes.value = ex.notes || "";
  notesStatus.innerHTML = "";
  logDateInput.value = DB.getTodayDate();

  const lastLog = DB.getLastLogForExercise(exerciseId);
  renderSetRows(lastLog);
  renderLastLogSummary(lastLog);

  switchView("exercise-log", ex.name);
}

btnOpenExProgress.addEventListener("click", () => {
  if (!activeExerciseId) return;
  openExerciseProgress(activeExerciseId, "exercise-log");
});

function createSetRowElement(setNumber, prevSet = null) {
  const row = document.createElement("div");
  row.className = "set-row";

  const pWeight = prevSet ? `${prevSet.weight}` : "Kg";
  const pReps = prevSet ? `${prevSet.reps}` : "Reps";
  const pRir = (prevSet && prevSet.rir !== null && prevSet.rir !== undefined)
    ? `${prevSet.rir}`
    : "RIR";

  row.innerHTML = `
    <span class="set-num">${setNumber}</span>
    <input type="text" inputmode="decimal" class="set-weight" placeholder="${pWeight}">
    <input type="text" inputmode="numeric" class="set-reps" placeholder="${pReps}">
    <input type="text" inputmode="numeric" class="set-rir" placeholder="${pRir}">
    <button type="button" class="btn btn-danger btn-icon" aria-label="Quitar serie">${ICONS.x}</button>
  `;

  row.querySelector("button").addEventListener("click", () => {
    if (setsContainer.children.length <= 1) return;
    row.remove();
    renumberSetRows();
  });

  return row;
}

function renumberSetRows() {
  Array.from(setsContainer.children).forEach((row, index) => {
    row.querySelector(".set-num").textContent = index + 1;
  });
}

function renderSetRows(lastLog) {
  setsContainer.innerHTML = "";
  const prevSets = (lastLog && lastLog.sets.length > 0) ? lastLog.sets : [null, null, null];

  prevSets.forEach((prevSet, index) => {
    setsContainer.appendChild(createSetRowElement(index + 1, prevSet));
  });
}

function renderLastLogSummary(lastLog) {
  if (!lastLog || lastLog.sets.length === 0) {
    lastLogSummary.innerHTML = `
      <div style="opacity: 0.75;">Primera vez registrando este ejercicio.</div>
    `;
    return;
  }

  const rowsHtml = lastLog.sets.map((s, i) => {
    const rirText = (s.rir !== null && s.rir !== undefined) ? ` · RIR ${s.rir}` : "";
    const e1rm = Charts.calcE1RM(s.weight, s.reps, s.rir);
    return `<li>Serie ${i + 1}: <strong>${s.weight} kg</strong> × ${s.reps} reps${rirText} <span style="color: var(--accent-light);">(e1RM ${e1rm})</span></li>`;
  }).join("");

  lastLogSummary.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span>Último registro: <strong>${lastLog.date}</strong></span>
      <button type="button" class="btn btn-danger btn-sm" onclick="undoLastLog('${lastLog.id}')">
        ${ICONS.trash}<span>Eliminar</span>
      </button>
    </div>
    <ul class="last-log-sets">${rowsHtml}</ul>
  `;
}

function undoLastLog(logId) {
  if (!confirm("¿Eliminar este último registro del ejercicio?")) return;
  DB.deleteWorkoutLog(logId);
  const updatedLast = DB.getLastLogForExercise(activeExerciseId);
  renderSetRows(updatedLast);
  renderLastLogSummary(updatedLast);
  showToast("Registro eliminado");
}

logExNotes.addEventListener("input", () => {
  if (!activeExerciseId) return;
  notesStatus.textContent = "Guardando...";
  clearTimeout(notesTimer);
  notesTimer = setTimeout(() => {
    DB.updateExerciseNotes(activeExerciseId, logExNotes.value);
    notesStatus.innerHTML = `${ICONS.check} <span>Guardado</span>`;
  }, 350);
});

btnAddSet.addEventListener("click", () => {
  const nextNumber = setsContainer.children.length + 1;
  setsContainer.appendChild(createSetRowElement(nextNumber, null));
});

btnSaveSets.addEventListener("click", () => {
  if (!activeExerciseId) return;

  const rows = Array.from(setsContainer.children);
  const parsedSets = [];

  for (const row of rows) {
    const rawWeight = row.querySelector(".set-weight").value.trim().replace(",", ".");
    const rawReps = row.querySelector(".set-reps").value.trim();
    const rawRir = row.querySelector(".set-rir").value.trim();

    if (!rawWeight && !rawReps && !rawRir) continue;

    const weight = parseFloat(rawWeight);
    const reps = parseInt(rawReps, 10);
    const rir = rawRir === "" ? null : parseInt(rawRir, 10);

    if (isNaN(weight) || weight < 0 || isNaN(reps) || reps <= 0 || (rawRir !== "" && (isNaN(rir) || rir < 0))) {
      alert("Revisa tus números: ingresa peso y repeticiones válidos en las series que llenaste.");
      return;
    }

    parsedSets.push({ weight, reps, rir });
  }

  if (parsedSets.length === 0) {
    alert("Escribe al menos una serie antes de guardar.");
    return;
  }

  const chosenDate = logDateInput.value || DB.getTodayDate();
  DB.addWorkoutLog(activeExerciseId, activeRoutineId, parsedSets, chosenDate);

  const newLastLog = DB.getLastLogForExercise(activeExerciseId);
  renderSetRows(newLastLog);
  renderLastLogSummary(newLastLog);
  showToast("Series guardadas");
});

// ==========================================
// 4. CONTROL DE PESO CORPORAL (MEDIA MÓVIL 7D)
// ==========================================
const weightForm = document.getElementById("weight-form");
const bwDateInput = document.getElementById("bw-date");
const bwValueInput = document.getElementById("bw-value");
const weightStats = document.getElementById("weight-stats");
const weightChartEmpty = document.getElementById("weight-chart-empty");
const weightChartWrap = document.getElementById("weight-chart-wrap");
const weightHistoryList = document.getElementById("weight-history-list");
const weightRangeButtons = document.querySelectorAll("#weight-range-group .range-btn");

let weightRange = "all";
bwDateInput.value = DB.getTodayDate();

weightRangeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    weightRange = btn.dataset.range;
    renderWeightView();
  });
});

function renderWeightView() {
  const entries = DB.getBodyWeights();

  weightRangeButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.range === weightRange);
  });

  if (entries.length === 0) {
    weightStats.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Último peso</div>
        <div class="stat-value">--</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Media móvil 7d</div>
        <div class="stat-value">--</div>
      </div>
    `;
    Charts.destroy("weight-chart");
    weightChartEmpty.textContent = "Registra tu primer peso arriba para ver la gráfica.";
    weightChartEmpty.style.display = "block";
    weightChartWrap.style.display = "none";
    weightHistoryList.innerHTML = `
      <div style="font-size: 0.88rem; color: var(--text-muted);">Sin registros todavía.</div>
    `;
    return;
  }

  // 1. Calculamos la media móvil sobre TODO el historial
  const fullSeries = Charts.computeMovingAverage7d(entries);
  const latest = fullSeries[fullSeries.length - 1];

  weightStats.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Último peso</div>
      <div class="stat-value">${latest.weight.toFixed(1)} kg</div>
      <div class="stat-sub">${latest.date}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Media móvil 7d</div>
      <div class="stat-value" style="color: var(--accent-light);">${latest.avg7d.toFixed(1)} kg</div>
      <div class="stat-sub">Promedio últimos 7 días</div>
    </div>
  `;

  // 2. Filtramos solo la vista de la gráfica según 30D / 90D / Todo
  const visibleSeries = Charts.filterByRange(fullSeries, weightRange, DB.getTodayDate());

  if (visibleSeries.length === 0) {
    Charts.destroy("weight-chart");
    weightChartEmpty.textContent = `Sin registros en los últimos ${weightRange} días.`;
    weightChartEmpty.style.display = "block";
    weightChartWrap.style.display = "none";
  } else {
    weightChartEmpty.style.display = "none";
    weightChartWrap.style.display = "block";
    Charts.renderBodyWeightChart("weight-chart", visibleSeries);
  }

  const newestFirst = [...fullSeries].reverse();
  weightHistoryList.innerHTML = newestFirst.map(item => `
    <div class="weight-item">
      <div>
        <div class="weight-item-val">${item.weight.toFixed(1)} kg</div>
        <div class="weight-item-date">${item.date} · Media 7d: ${item.avg7d.toFixed(1)} kg</div>
      </div>
      <button type="button" class="btn btn-danger btn-icon"
        onclick="removeBodyWeight('${item.date}')" aria-label="Eliminar">
        ${ICONS.trash}
      </button>
    </div>
  `).join("");
}

function removeBodyWeight(date) {
  if (!confirm(`¿Eliminar el registro de peso del ${date}?`)) return;
  DB.deleteBodyWeight(date);
  renderWeightView();
  showToast("Registro eliminado");
}

weightForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = bwDateInput.value;
  const weight = parseFloat(bwValueInput.value.trim().replace(",", "."));

  if (!date || isNaN(weight) || weight <= 0) {
    alert("Ingresa una fecha y un peso válido.");
    return;
  }

  DB.saveBodyWeight(date, weight);
  bwValueInput.value = "";
  renderWeightView();
  showToast("Peso guardado");
});

// ==========================================
// 5. PROGRESO Y e1RM POR EJERCICIO
// ==========================================
const exProgressStats = document.getElementById("ex-progress-stats");
const btnMetricE1RM = document.getElementById("btn-metric-e1rm");
const btnMetricWeight = document.getElementById("btn-metric-weight");
const exChartEmpty = document.getElementById("ex-chart-empty");
const exChartWrap = document.getElementById("ex-chart-wrap");
const exHistoryList = document.getElementById("ex-history-list");
const exRangeButtons = document.querySelectorAll("#ex-range-group .range-btn");

let exRange = "all";

exRangeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    exRange = btn.dataset.range;
    renderExerciseProgressView();
  });
});

function openExerciseProgress(exerciseId, fromView = "exercises") {
  const ex = DB.getExerciseById(exerciseId);
  if (!ex) return;

  progressExerciseId = exerciseId;
  progressReturnView = fromView;
  switchView("exercise-progress", ex.name);
  renderExerciseProgressView();
}

function renderExerciseProgressView() {
  if (!progressExerciseId) return;

  const logs = DB.getLogsForExercise(progressExerciseId);
  const fullSeries = Charts.buildExerciseSeries(logs);

  btnMetricE1RM.classList.toggle("active", progressMetric === "e1rm");
  btnMetricWeight.classList.toggle("active", progressMetric === "weight");
  exRangeButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.range === exRange);
  });

  if (fullSeries.length === 0) {
    exProgressStats.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Mejor e1RM (PR)</div>
        <div class="stat-value">--</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Último e1RM</div>
        <div class="stat-value">--</div>
      </div>
    `;
    Charts.destroy("ex-progress-chart");
    exChartEmpty.textContent = "Registra al menos una sesión en este ejercicio para ver tu gráfica.";
    exChartEmpty.style.display = "block";
    exChartWrap.style.display = "none";
    exHistoryList.innerHTML = `
      <div style="font-size: 0.88rem; color: var(--text-muted);">Sin sesiones registradas todavía.</div>
    `;
    return;
  }

  const bestDay = fullSeries.reduce((best, cur) => (cur.bestE1RM > best.bestE1RM ? cur : best), fullSeries[0]);
  const latestDay = fullSeries[fullSeries.length - 1];
  const bs = bestDay.bestE1RMSet;
  const ls = latestDay.bestE1RMSet;

  exProgressStats.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Mejor e1RM (PR)</div>
      <div class="stat-value" style="color: var(--accent-light);">${bestDay.bestE1RM.toFixed(1)} kg</div>
      <div class="stat-sub">${bs.weight} kg × ${bs.reps} (${bestDay.date})</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Último e1RM</div>
      <div class="stat-value">${latestDay.bestE1RM.toFixed(1)} kg</div>
      <div class="stat-sub">${ls.weight} kg × ${ls.reps} (${latestDay.date})</div>
    </div>
  `;

  const visibleSeries = Charts.filterByRange(fullSeries, exRange, DB.getTodayDate());

  if (visibleSeries.length === 0) {
    Charts.destroy("ex-progress-chart");
    exChartEmpty.textContent = `Sin sesiones en los últimos ${exRange} días.`;
    exChartEmpty.style.display = "block";
    exChartWrap.style.display = "none";
  } else {
    exChartEmpty.style.display = "none";
    exChartWrap.style.display = "block";
    Charts.renderExerciseProgressChart("ex-progress-chart", visibleSeries, progressMetric);
  }

  exHistoryList.innerHTML = logs.map(log => {
    const bestOfLog = log.sets.reduce((max, s) => {
      const val = Charts.calcE1RM(s.weight, s.reps, s.rir);
      return val > max ? val : max;
    }, 0);

    const setsHtml = log.sets.map((s, i) => {
      const rirTxt = (s.rir !== null && s.rir !== undefined) ? ` · RIR ${s.rir}` : "";
      const e1rm = Charts.calcE1RM(s.weight, s.reps, s.rir);
      return `<li>Serie ${i + 1}: <strong style="color: var(--text);">${s.weight} kg</strong> × ${s.reps} reps${rirTxt} (e1RM ${e1rm})</li>`;
    }).join("");

    return `
      <div class="session-card">
        <div class="session-header">
          <span class="session-date">${log.date}</span>
          <div style="display: flex; align-items: center; gap: 6px;">
            <span class="badge">e1RM ${bestOfLog.toFixed(1)} kg</span>
            <button type="button" class="btn btn-danger btn-icon"
              onclick="deleteLogFromProgress('${log.id}')" aria-label="Eliminar sesión">
              ${ICONS.trash}
            </button>
          </div>
        </div>
        <ul class="session-sets">${setsHtml}</ul>
      </div>
    `;
  }).join("");
}

function deleteLogFromProgress(logId) {
  if (!confirm("¿Eliminar esta sesión del historial?")) return;
  DB.deleteWorkoutLog(logId);
  renderExerciseProgressView();
  showToast("Sesión eliminada");
}

btnMetricE1RM.addEventListener("click", () => {
  progressMetric = "e1rm";
  renderExerciseProgressView();
});

btnMetricWeight.addEventListener("click", () => {
  progressMetric = "weight";
  renderExerciseProgressView();
});

// Arranque inicial
renderExercises();
renderRoutineExercisePicker();
renderDraftExercises();
renderRoutines();

// ==========================================
// 5B. DATOS, EXPORTACIÓN CSV Y RESPALDO JSON
// ==========================================
const dataSummary = document.getElementById("data-summary");
const btnExportWorkoutsCsv = document.getElementById("btn-export-workouts-csv");
const btnExportWeightCsv = document.getElementById("btn-export-weight-csv");
const btnExportJson = document.getElementById("btn-export-json");
const btnImportJson = document.getElementById("btn-import-json");
const inputImportJson = document.getElementById("input-import-json");

function renderDataView() {
  const data = DB.load();
  const totalSets = (data.workoutLogs || []).reduce(
    (acc, log) => acc + (log.sets ? log.sets.length : 0),
    0
  );

  dataSummary.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Ejercicios / Rutinas</div>
      <div class="stat-value">${data.exercises.length} / ${data.routines.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Series / Pesajes</div>
      <div class="stat-value">${totalSets} / ${data.bodyWeights.length}</div>
    </div>
  `;
}

btnExportWorkoutsCsv.addEventListener("click", () => {
  const ok = Exporter.exportWorkoutsCSV();
  if (!ok) {
    alert("Aún no tienes entrenamientos registrados para exportar.");
    return;
  }
  showToast("CSV de entrenamientos descargado");
});

btnExportWeightCsv.addEventListener("click", () => {
  const ok = Exporter.exportBodyWeightCSV();
  if (!ok) {
    alert("Aún no tienes registros de peso corporal para exportar.");
    return;
  }
  showToast("CSV de peso corporal descargado");
});

btnExportJson.addEventListener("click", () => {
  Exporter.exportBackupJSON();
  showToast("Respaldo JSON descargado");
});

btnImportJson.addEventListener("click", () => {
  inputImportJson.value = "";
  inputImportJson.click();
});

inputImportJson.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const countEx = Array.isArray(parsed.exercises) ? parsed.exercises.length : 0;
      const countRut = Array.isArray(parsed.routines) ? parsed.routines.length : 0;
      const countLogs = Array.isArray(parsed.workoutLogs) ? parsed.workoutLogs.length : 0;
      const countBw = Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights.length : 0;

      const msg =
        `Se importarán ${countEx} ejercicios, ${countRut} rutinas, ${countLogs} sesiones y ${countBw} registros de peso.\n\n` +
        `Esto reemplazará los datos actuales en este dispositivo. ¿Continuar?`;

      if (!confirm(msg)) return;

      DB.importData(parsed);
      renderExercises();
      renderRoutineExercisePicker();
      renderDraftExercises();
      renderRoutines();
      renderDataView();
      showToast("Respaldo importado con éxito");
    } catch (err) {
      alert("No se pudo importar el archivo: asegúrate de elegir un respaldo .json válido de GymApp.");
    }
  };
  reader.readAsText(file);
});


// ==========================================
// 6. REGISTRO DE SERVICE WORKER (PWA OFFLINE)
// ==========================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => console.log("PWA lista para funcionar sin internet"))
      .catch((err) => console.error("Error en Service Worker:", err));
  });
}