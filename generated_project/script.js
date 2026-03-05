// Core data model and persistence utilities for TaskApp

// Task class representing a single todo item
class Task {
  /**
   * @param {string} id - Unique identifier for the task
   * @param {string} text - Description of the task
   * @param {boolean} [completed=false] - Completion status
   */
  constructor(id, text, completed = false) {
    this.id = id;
    this.text = text;
    this.completed = completed;
  }
}

/**
 * Generate a unique identifier for a task.
 * Uses the current timestamp; sufficient for this simple app.
 * @returns {string}
 */
function generateId() {
  return Date.now().toString();
}

/**
 * Load tasks from localStorage.
 * Returns an array of Task instances. If nothing is stored, returns an empty array.
 * @returns {Task[]}
 */
function loadTasks() {
  const raw = localStorage.getItem('tasks');
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    // Ensure we return proper Task instances
    return data.map(item => new Task(item.id, item.text, item.completed));
  } catch (e) {
    console.error('Failed to parse tasks from localStorage:', e);
    return [];
  }
}

/**
 * Save an array of Task instances to localStorage.
 * @param {Task[]} tasks
 */
function saveTasks(tasks) {
  try {
    const serialized = JSON.stringify(tasks);
    localStorage.setItem('tasks', serialized);
  } catch (e) {
    console.error('Failed to save tasks to localStorage:', e);
  }
}

/**
 * Render tasks to the UI.
 * @param {string} [filter='all'] - One of 'all', 'active', 'completed'.
 */
function renderTasks(filter = 'all') {
  // Load all tasks from persistence layer
  const tasks = loadTasks();

  // Apply filter
  const filtered = tasks.filter(task => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true; // 'all' or any unknown value defaults to all tasks
  });

  // Get the task list container
  const listEl = document.getElementById('task-list');
  if (!listEl) {
    console.error('Cannot find element with id "task-list" in the DOM.');
    return;
  }

  // Clear existing list items
  listEl.innerHTML = '';

  // Create list items for each task
  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;
    if (task.completed) {
      li.classList.add('completed');
    }

    // Checkbox for completion toggle
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'toggle-complete';
    checkbox.checked = task.completed;

    // Span for task text
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'edit-task';
    editBtn.textContent = 'Edit';

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-task';
    deleteBtn.textContent = 'Delete';

    // Assemble the list item
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    // Append to the list container
    listEl.appendChild(li);
  });
}

/**
 * Current filter applied to the task list. Updated elsewhere via UI controls.
 * Defaults to showing all tasks.
 * @type {string}
 */
let currentFilter = 'all';

/**
 * Set the active task filter and update UI.
 * @param {string} filter - One of 'all', 'active', 'completed'.
 */
function setFilter(filter) {
  // Update the global filter state
  currentFilter = filter;

  // Update active CSS class on filter buttons
  const btnAll = document.getElementById('filter-all');
  const btnActive = document.getElementById('filter-active');
  const btnCompleted = document.getElementById('filter-completed');

  // Remove 'active' class from all buttons
  [btnAll, btnActive, btnCompleted].forEach(btn => {
    if (btn) btn.classList.remove('active');
  });

  // Add 'active' class to the selected button
  const map = {
    all: btnAll,
    active: btnActive,
    completed: btnCompleted,
  };
  const selectedBtn = map[filter];
  if (selectedBtn) selectedBtn.classList.add('active');

  // Re‑render tasks according to the new filter
  renderTasks(currentFilter);
}

/**
 * Handler for adding a new task.
 * Reads the input, validates, creates a Task, persists, and re‑renders.
 * @param {Event} event
 */
function addTaskHandler(event) {
  const input = document.getElementById('new-task-input');
  if (!input) {
    console.error('Cannot find element with id "new-task-input".');
    return;
  }
  const text = input.value.trim();
  if (!text) {
    // Do not add empty tasks
    return;
  }

  const newTask = new Task(generateId(), text);
  const tasks = loadTasks();
  tasks.push(newTask);
  saveTasks(tasks);
  renderTasks(currentFilter);

  // Clear the input field for next entry
  input.value = '';
}

/**
 * Handler for editing an existing task.
 * Prompts the user for a new description and updates the task.
 * @param {string} id - Identifier of the task to edit.
 */
function editTaskHandler(id) {
  const tasks = loadTasks();
  const task = tasks.find(t => t.id === id);
  if (!task) {
    console.warn(`Task with id ${id} not found for editing.`);
    return;
  }

  const newText = window.prompt('Edit task:', task.text);
  if (newText === null) {
    // User cancelled the prompt
    return;
  }
  const trimmed = newText.trim();
  if (!trimmed) {
    // Do not allow empty task text
    return;
  }

  task.text = trimmed;
  saveTasks(tasks);
  renderTasks(currentFilter);
}

/**
 * Handler for deleting a task.
 * @param {string} id - Identifier of the task to delete.
 */
function deleteTaskHandler(id) {
  const tasks = loadTasks();
  const filtered = tasks.filter(t => t.id !== id);
  if (filtered.length === tasks.length) {
    console.warn(`Task with id ${id} not found for deletion.`);
    return;
  }
  saveTasks(filtered);
  renderTasks(currentFilter);
}

/**
 * Handler for toggling a task's completion state.
 * @param {string} id - Identifier of the task.
 * @param {boolean} checked - New completion state.
 */
function toggleCompleteHandler(id, checked) {
  const tasks = loadTasks();
  const task = tasks.find(t => t.id === id);
  if (!task) {
    console.warn(`Task with id ${id} not found for toggling.`);
    return;
  }
  task.completed = checked;
  saveTasks(tasks);
  renderTasks(currentFilter);
}

/**
 * Initialize the application: set default filter, render tasks, and register UI event listeners.
 */
function initApp() {
  // Set default filter to 'all' and render accordingly
  currentFilter = 'all';
  setFilter('all'); // This updates UI and renders tasks

  // Register UI event listeners
  const addBtn = document.getElementById('add-task-btn');
  if (addBtn) {
    addBtn.addEventListener('click', addTaskHandler);
  }

  const taskList = document.getElementById('task-list');
  if (taskList) {
    // Click events for edit and delete buttons
    taskList.addEventListener('click', event => {
      const target = event.target;
      const li = target.closest('li');
      if (!li) return;
      const id = li.dataset.id;
      if (target.classList.contains('edit-task')) {
        editTaskHandler(id);
      } else if (target.classList.contains('delete-task')) {
        deleteTaskHandler(id);
      }
    });

    // Change events for completion checkboxes
    taskList.addEventListener('change', event => {
      const target = event.target;
      if (!target.classList.contains('toggle-complete')) return;
      const li = target.closest('li');
      if (!li) return;
      const id = li.dataset.id;
      toggleCompleteHandler(id, target.checked);
    });
  }

  // Filter buttons
  const filterAllBtn = document.getElementById('filter-all');
  if (filterAllBtn) {
    filterAllBtn.addEventListener('click', () => setFilter('all'));
  }
  const filterActiveBtn = document.getElementById('filter-active');
  if (filterActiveBtn) {
    filterActiveBtn.addEventListener('click', () => setFilter('active'));
  }
  const filterCompletedBtn = document.getElementById('filter-completed');
  if (filterCompletedBtn) {
    filterCompletedBtn.addEventListener('click', () => setFilter('completed'));
  }
}

// Register initApp to run when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', initApp);

// Expose the utilities and handlers on the global namespace for other modules to use.
window.TaskApp = {
  Task,
  generateId,
  loadTasks,
  saveTasks,
  renderTasks,
  addTaskHandler,
  editTaskHandler,
  deleteTaskHandler,
  toggleCompleteHandler,
  // Expose currentFilter so external code can modify the view if needed
  get currentFilter() { return currentFilter; },
  set currentFilter(value) { currentFilter = value; },
  setFilter,
};
