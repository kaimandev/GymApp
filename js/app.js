function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// --- NAVEGACIÓN ENTRE PESTAÑAS ---
const viewTitles = {
  routines: "Rutinas",
  exercises: "Catálogo de Ejercicios"
};

function switchView(viewName) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

  document.getElementById(`view-${viewName}`).classList.add("active");
  document.querySelector(`.nav-btn[data-view="${viewName}"]`).classList.add("active");
  document.getElementById("header-title").textContent = viewTitles[viewName];

  if (viewName === "routines") {
    renderRoutineExercisePicker();
    renderDraftExercises();
    renderRoutines();
  }
}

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

// Estado en memoria: lista ordenada de IDs mientras armas o editas una rutina
let draftExerciseIds = [];

function renderRoutineExercisePicker() {
  const allExercises = [...DB.getExercises()].sort((a, b) => a.name.localeCompare(b.name));
  // Solo mostramos ejercicios que todavía no están en el borrador actual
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
            ${index === 0 ? "disabled" : ""} title="Subir">↑</button>
          <button type="button" class="btn btn-secondary btn-icon"
            onclick="moveDraftExercise(${index}, 1)"
            ${index === draftExerciseIds.length - 1 ? "disabled" : ""} title="Bajar">↓</button>
          <button type="button" class="btn btn-danger btn-icon"
            onclick="removeDraftExercise(${index})" title="Quitar">✕</button>
        </div>
      </div>
    `;
  }).join("");
}

function moveDraftExercise(index, direction) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= draftExerciseIds.length) return;

  // Intercambio de posiciones (igual que a, b = b, a en Python)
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
  const rut = DB.getRoutines().find(r => r.id === id);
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
}

function removeRoutine(id) {
  const rut = DB.getRoutines().find(r => r.id === id);
  if (!rut) return;

  if (confirm(`¿Eliminar la rutina "${rut.name}"? (Tus ejercicios e historial NO se borrarán).`)) {
    DB.deleteRoutine(id);
    if (rutInputId.value === id) resetRoutineForm();
    renderRoutines();
  }
}

function startWorkout(routineId) {
  const rut = DB.getRoutines().find(r => r.id === routineId);
  alert(`Listo para entrenar "${rut.name}". En el siguiente paso (2.3) construiremos esta pantalla con los placeholders grises.`);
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
});

btnCancelRut.addEventListener("click", resetRoutineForm);

// Arranque inicial
renderExercises();
renderRoutineExercisePicker();
renderDraftExercises();
renderRoutines();