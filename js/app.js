function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// --- AVISO FLOTANTE (TOAST) ---
const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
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

function switchView(viewName, customTitle = null) {
  currentView = viewName;

  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

  // Pestaña activa abajo (las vistas de entrenamiento pertenecen a Rutinas)
  const navTarget = (viewName === "exercises") ? "exercises" : "routines";
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.querySelector(`.nav-btn[data-view="${navTarget}"]`).classList.add("active");

  // Botón Volver solo en vistas internas
  btnHeaderBack.style.display =
    (viewName === "workout" || viewName === "exercise-log") ? "inline-flex" : "none";

  const defaultTitles = {
    routines: "Rutinas",
    exercises: "Catálogo de Ejercicios",
    workout: "Entrenando",
    "exercise-log": "Ejercicio"
  };
  headerTitle.textContent = customTitle || defaultTitles[viewName];

  if (viewName === "routines") {
    renderRoutineExercisePicker();
    renderDraftExercises();
    renderRoutines();
  } else if (viewName === "exercises") {
    renderExercises();
  }

  window.scrollTo({ top: 0 });
}

btnHeaderBack.addEventListener("click", () => {
  if (currentView === "exercise-log" && activeRoutineId) {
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
        ? `<div class="card-note">📌 ${escapeHtml(ex.notes)}</div>`
        : `<div class="card-note" style="opacity: 0.5;">Sin notas fijas</div>`
      }
      <div class="actions-row">
        <button class="btn btn-secondary btn-sm" onclick="startEditExercise('${ex.id}')">Editar</button>
        <button class="btn btn-danger btn-sm" onclick="removeExercise('${ex.id}')">Eliminar</button>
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
  showToast("✓ Ejercicio guardado");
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
            ${index === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn btn-secondary btn-icon"
            onclick="moveDraftExercise(${index}, 1)"
            ${index === draftExerciseIds.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="btn btn-danger btn-icon"
            onclick="removeDraftExercise(${index})">✕</button>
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
        <div class="card-title">
          ${escapeHtml(rut.name)}
          <span class="badge">${rut.exerciseIds.length} ej.</span>
        </div>
        <ul class="routine-ex-list">
          ${itemsHtml || `<li style="opacity: 0.6;">Sin ejercicios asignados</li>`}
        </ul>
        <div class="actions-wrap">
          <button class="btn btn-primary btn-sm" onclick="startWorkout('${rut.id}')">▶ Entrenar</button>
          <button class="btn btn-secondary btn-sm" onclick="startEditRoutine('${rut.id}')">Editar</button>
          <button class="btn btn-secondary btn-sm" onclick="duplicateRoutineAction('${rut.id}')">Duplicar</button>
          <button class="btn btn-danger btn-sm" onclick="removeRoutine('${rut.id}')">Eliminar</button>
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
  window.scrollTo({ top: 0, behavior: "smooth" });
  rutInputName.focus();
}

function duplicateRoutineAction(id) {
  DB.duplicateRoutine(id);
  renderRoutines();
  showToast("✓ Rutina duplicada");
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
  showToast("✓ Rutina guardada");
});

btnCancelRut.addEventListener("click", resetRoutineForm);

// ==========================================
// 3. PANTALLA DE ENTRENAMIENTO Y REGISTRO RÁPIDO
// ==========================================
const workoutExercisesList = document.getElementById("workout-exercises-list");
const logExNotes = document.getElementById("log-ex-notes");
const notesStatus = document.getElementById("notes-status");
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
              ${index + 1}. ${escapeHtml(ex.name)}
              ${doneToday ? `<span class="badge">✓ Hoy</span>` : ""}
            </div>
            <div class="workout-ex-meta">${metaText}</div>
          </div>
          <span style="color: var(--accent); font-size: 1.2rem;">›</span>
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
  notesStatus.textContent = "";

  const lastLog = DB.getLastLogForExercise(exerciseId);
  renderSetRows(lastLog);
  renderLastLogSummary(lastLog);

  switchView("exercise-log", ex.name);
}

// Crea una fila de inputs con placeholders opcionales de la última sesión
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
    <button type="button" class="btn btn-danger btn-icon" title="Quitar serie">✕</button>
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
    return `<li>Serie ${i + 1}: <strong>${s.weight} kg</strong> × ${s.reps} reps${rirText}</li>`;
  }).join("");

  lastLogSummary.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span>Último registro: <strong>${lastLog.date}</strong></span>
      <button type="button" class="btn btn-danger btn-sm" onclick="undoLastLog('${lastLog.id}')">
        Eliminar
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

// Auto-guardado de notas fijas mientras escribes
logExNotes.addEventListener("input", () => {
  if (!activeExerciseId) return;
  notesStatus.textContent = "Guardando...";
  clearTimeout(notesTimer);
  notesTimer = setTimeout(() => {
    DB.updateExerciseNotes(activeExerciseId, logExNotes.value);
    notesStatus.textContent = "✓ Guardado";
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

    // Si la fila completa quedó vacía, la ignoramos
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

  DB.addWorkoutLog(activeExerciseId, activeRoutineId, parsedSets);

  // Recargamos la vista para que los nuevos valores aparezcan ya como placeholders grises
  const newLastLog = DB.getLastLogForExercise(activeExerciseId);
  renderSetRows(newLastLog);
  renderLastLogSummary(newLastLog);
  showToast("✓ Series guardadas");
});

// Arranque inicial
renderExercises();
renderRoutineExercisePicker();
renderDraftExercises();
renderRoutines();