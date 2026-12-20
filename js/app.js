// Evita que caracteres especiales rompan el HTML (seguridad básica)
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
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// --- LÓGICA DEL CATÁLOGO DE EJERCICIOS ---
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

  // Ordenamos alfabéticamente para encontrarlos rápido en el gimnasio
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
  const ex = DB.getExercises().find(item => item.id === id);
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
  const ex = DB.getExercises().find(item => item.id === id);
  if (!ex) return;

  if (confirm(`¿Eliminar "${ex.name}" del catálogo?`)) {
    DB.deleteExercise(id);
    if (inputId.value === id) resetExerciseForm();
    renderExercises();
  }
}

exerciseForm.addEventListener("submit", (event) => {
  event.preventDefault(); // Evita que la página se recargue al enviar el formulario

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
});

btnCancel.addEventListener("click", resetExerciseForm);

// Arranque inicial
renderExercises();