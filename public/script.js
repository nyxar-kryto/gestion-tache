// public/script.js - Interactions de la page et appels à l'API PHP

const API = '../api/tasks.php';

const form = document.getElementById('task-form');
const taskId = document.getElementById('task-id');
const taskTitle = document.getElementById('task-title');
const taskDescription = document.getElementById('task-description');
const submitButton = document.getElementById('task-submit');
const cancelButton = document.getElementById('task-cancel');
const formTitle = document.getElementById('form-title');
const taskList = document.getElementById('task-list');
const filters = document.getElementById('task-filters');
const message = document.getElementById('message');

let tasks = [];
let currentFilter = 'all';
let messageTimer = null;

// Affiche un message de succès ou d'erreur pendant 4 secondes
function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { message.hidden = true; }, 4000);
}

// Envoie une requête à l'API et retourne la réponse JSON
async function request(method, id, body) {
  const url = id ? API + '?id=' + encodeURIComponent(id) : API;
  const options = { method: method, headers: { 'Content-Type': 'application/json' } };
  if (body) {
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error('Impossible de contacter le serveur.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data && data.error ? data.error : 'Erreur du serveur.');
  }
  return data;
}

// Charge les tâches depuis le serveur
async function loadTasks() {
  try {
    const data = await request('GET');
    if (!Array.isArray(data)) {
      throw new Error('Réponse invalide du serveur.');
    }
    tasks = data;
    showTasks();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

// Crée un bouton pour une carte
function addButton(parent, label, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = className;
  button.addEventListener('click', onClick);
  parent.appendChild(button);
}

// Construit la carte d'une tâche
function createCard(task) {
  const card = document.createElement('article');
  card.className = 'card task-card ' + task.status;

  const title = document.createElement('h3');
  title.textContent = task.title;
  card.appendChild(title);

  if (task.description) {
    const description = document.createElement('p');
    description.className = 'task-desc';
    description.textContent = task.description;
    card.appendChild(description);
  }

  const date = document.createElement('p');
  date.className = 'task-date';
  date.textContent = 'Créée le ' + new Date(task.created_at).toLocaleString('fr-FR');
  card.appendChild(date);

  const actions = document.createElement('div');
  actions.className = 'task-actions';
  const toggleLabel = task.status === 'completed' ? 'Réactiver' : 'Terminer';
  addButton(actions, toggleLabel, '', () => toggleStatus(task));
  addButton(actions, 'Modifier', '', () => startEdit(task));
  addButton(actions, 'Supprimer', 'btn-danger', () => removeTask(task));
  card.appendChild(actions);

  return card;
}

// Affiche les tâches selon le filtre choisi (les plus récentes d'abord)
function showTasks() {
  taskList.innerHTML = '';

  const visible = tasks.filter(
    (task) => currentFilter === 'all' || task.status === currentFilter
  );
  visible.sort((a, b) => b.created_at.localeCompare(a.created_at));

  if (visible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Aucune tâche à afficher.';
    taskList.appendChild(empty);
    return;
  }

  visible.forEach((task) => taskList.appendChild(createCard(task)));
}

// Remet le formulaire en mode « ajout »
function resetForm() {
  form.reset();
  taskId.value = '';
  formTitle.textContent = 'Nouvelle tâche';
  submitButton.textContent = 'Ajouter';
  cancelButton.hidden = true;
}

// Remplit le formulaire pour modifier une tâche
function startEdit(task) {
  taskId.value = task.id;
  taskTitle.value = task.title;
  taskDescription.value = task.description;
  formTitle.textContent = 'Modifier la tâche';
  submitButton.textContent = 'Enregistrer';
  cancelButton.hidden = false;
  taskTitle.focus();
}

// Ajout ou modification
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = taskTitle.value.trim();
  if (title === '') {
    showMessage('Le titre est obligatoire.', 'error');
    return;
  }
  const data = { title: title, description: taskDescription.value.trim() };

  try {
    if (taskId.value === '') {
      await request('POST', null, data);
      showMessage('Tâche ajoutée.', 'success');
    } else {
      await request('PUT', taskId.value, data);
      showMessage('Tâche modifiée.', 'success');
    }
    resetForm();
    await loadTasks();
  } catch (error) {
    showMessage(error.message, 'error');
  }
});

cancelButton.addEventListener('click', resetForm);

// Terminer ou réactiver une tâche
async function toggleStatus(task) {
  const newStatus = task.status === 'completed' ? 'pending' : 'completed';
  try {
    await request('PATCH', task.id, { status: newStatus });
    showMessage(newStatus === 'completed' ? 'Tâche terminée.' : 'Tâche réactivée.', 'success');
    await loadTasks();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

// Supprimer une tâche
async function removeTask(task) {
  if (!confirm('Supprimer cette tâche ?')) {
    return;
  }
  try {
    await request('DELETE', task.id);
    if (taskId.value === task.id) {
      resetForm();
    }
    showMessage('Tâche supprimée.', 'success');
    await loadTasks();
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

// Filtres : Toutes / En cours / Terminées
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) {
    return;
  }
  currentFilter = button.dataset.filter;
  filters.querySelectorAll('.filter').forEach((item) => {
    item.classList.toggle('active', item === button);
  });
  showTasks();
});

// Au démarrage : charger les tâches
loadTasks();