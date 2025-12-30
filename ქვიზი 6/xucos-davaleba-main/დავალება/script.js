// ====== CONSTANTS ======
const STORAGE_NOTES_KEY = "todo-notes";
const STORAGE_THEME_KEY = "todo-theme";

// ====== STATE ======
let notes = []; // { id, text, completed }
let currentFilter = "all"; // all | active | completed
let currentSearch = "";

// ====== DOM ======
const notesListEl = document.getElementById("notesList");
const emptyStateEl = document.getElementById("emptyState");
const searchInputEl = document.getElementById("searchInput");
const filterRootEl = document.getElementById("filters");
const filterLabelEl = document.getElementById("filterLabel");
const addNoteButtonEl = document.getElementById("addNoteButton");

const modalBackdropEl = document.getElementById("modalBackdrop");
const noteFormEl = document.getElementById("noteForm");
const noteInputEl = document.getElementById("noteInput");
const modalCloseButtonEl = document.getElementById("modalCloseButton");
const modalCancelButtonEl = document.getElementById("modalCancelButton");

const themeToggleEl = document.getElementById("themeToggle");

// ====== THEME ======

function applyTheme(theme) {
  const normalized = theme === "dark" ? "dark" : "light";
  document.body.classList.remove("theme-light", "theme-dark");
  document.body.classList.add(`theme-${normalized}`);
  localStorage.setItem(STORAGE_THEME_KEY, normalized);

  themeToggleEl.setAttribute(
    "aria-label",
    normalized === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
}

function initTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  } else {
    applyTheme("light");
  }
}

themeToggleEl.addEventListener("click", () => {
  const current = localStorage.getItem(STORAGE_THEME_KEY) || "light";
  const next = current === "light" ? "dark" : "light";
  applyTheme(next);
});

// ====== NOTES PERSISTENCE ======

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (!raw) {
      notes = [];
      return;
    }
    const parsed = JSON.parse(raw);
    notes = Array.isArray(parsed) ? parsed : [];
  } catch {
    notes = [];
  }
}

function saveNotes() {
  localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
}

// ====== HELPERS ======

function escapeHtml(str) {
  const div = document.createElement("div");
  div.innerText = str;
  return div.innerHTML;
}

// ====== MODAL ======

function openModal() {
  modalBackdropEl.classList.add("is-visible");
  noteInputEl.value = "";
  setTimeout(() => noteInputEl.focus(), 10);
}

function closeModal() {
  modalBackdropEl.classList.remove("is-visible");
}

addNoteButtonEl.addEventListener("click", openModal);
modalCloseButtonEl.addEventListener("click", closeModal);
modalCancelButtonEl.addEventListener("click", closeModal);

modalBackdropEl.addEventListener("click", (e) => {
  if (e.target === modalBackdropEl) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ====== CRUD ======

function addNote(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  notes.unshift({
    id: Date.now().toString(),
    text: trimmed,
    completed: false,
  });

  saveNotes();
  renderNotes();
}

function toggleNoteCompleted(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;
  note.completed = !note.completed;
  saveNotes();
  renderNotes();
}

// ====== FILTER & SEARCH ======

function setFilter(filter) {
  currentFilter = filter;
  if (filter === "all") filterLabelEl.textContent = "ALL";
  if (filter === "active") filterLabelEl.textContent = "INCOMPLETE";
  if (filter === "completed") filterLabelEl.textContent = "COMPLETE";

  const menu = filterRootEl.querySelector(".filter-select__menu");
  menu.classList.remove("is-open");
  renderNotes();
}

function setSearch(value) {
  currentSearch = value.toLowerCase();
  renderNotes();
}

// dropdown open/close
filterRootEl.addEventListener("click", (e) => {
  const menu = filterRootEl.querySelector(".filter-select__menu");
  const item = e.target.closest(".filter-select__item");
  const btn = e.target.closest(".filter-select__btn");

  if (item) {
    const filter = item.dataset.filter;
    setFilter(filter);
    return;
  }

  if (btn) {
    menu.classList.toggle("is-open");
  }
});

// გარეთ კლიკზე dropdown-ის დახურვა
document.addEventListener("click", (e) => {
  if (!filterRootEl.contains(e.target)) {
    const menu = filterRootEl.querySelector(".filter-select__menu");
    menu.classList.remove("is-open");
  }
});

searchInputEl.addEventListener("input", (e) => {
  setSearch(e.target.value);
});

// ====== RENDERING ======

function getVisibleNotes() {
  return notes
    .filter((note) => {
      if (currentFilter === "completed") return note.completed;
      if (currentFilter === "active") return !note.completed;
      return true;
    })
    .filter((note) => {
      if (!currentSearch) return true;
      return note.text.toLowerCase().includes(currentSearch);
    });
}

function renderNotes() {
  const visible = getVisibleNotes();
  const hasAnyNotes = notes.length > 0;

  if (!hasAnyNotes) {
    emptyStateEl.style.display = "block";
    notesListEl.classList.add("is-hidden");
    notesListEl.innerHTML = "";
    return;
  }

  emptyStateEl.style.display = "none";
  notesListEl.classList.remove("is-hidden");
  notesListEl.innerHTML = "";

  if (visible.length === 0) {
    const liEmpty = document.createElement("li");
    liEmpty.className = "notes__empty";
    liEmpty.textContent = "No notes match your search.";
    notesListEl.appendChild(liEmpty);
    return;
  }

  visible.forEach((note) => {
    const li = document.createElement("li");
    li.className = "notes__item";
    if (note.completed) li.classList.add("note--completed");

    li.innerHTML = `
      <label class="note">
        <input
          type="checkbox"
          data-note-checkbox
          data-id="${note.id}"
          ${note.completed ? "checked" : ""}
        />
        <span class="note__checkbox"></span>
        <span class="note__text">${escapeHtml(note.text)}</span>
      </label>
    `;

    notesListEl.appendChild(li);
  });
}

// checkbox delegation
notesListEl.addEventListener("change", (e) => {
  const target = e.target;
  if (!target.matches("[data-note-checkbox]")) return;
  const id = target.getAttribute("data-id");
  toggleNoteCompleted(id);
});

// form submit
noteFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  addNote(noteInputEl.value);
  closeModal();
});

// ====== INIT ======
initTheme();
loadNotes();
renderNotes();
