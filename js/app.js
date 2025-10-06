// Configuración Firebase
//const firebaseConfig = {
 // apiKey: "AIzaSyAVnMZ-k-3k3F-XCQi9oj9z2VEo2zIWhpw",
  //authDomain: "ad-2025-99da3.firebaseapp.com",
  //projectId: "ad-2025-99da3",
  //storageBucket: "ad-2025-99da3.firebasestorage.app",
  //messagingSenderId: "981827668438",
  //appId: "1:981827668438:web:8235bb0eb267ec37ecbc77",
//};

const firebaseConfig = {
  apiKey: "AIzaSyDb_X8_AZZ9a_RAV52D3U3kyygjPc1JVm8",
  authDomain: "ad-2025-8ae02.firebaseapp.com",
  projectId: "ad-2025-8ae02",
  storageBucket: "ad-2025-8ae02.firebasestorage.app",
  messagingSenderId: "322818021530",
  appId: "1:322818021530:web:f1b3f26a3b329bbf466723"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const assignedInput = document.getElementById('assignedInput');
const statusInput = document.getElementById('statusInput');
const priorityInput = document.getElementById('priorityInput');
const kanbanBoard = document.getElementById('kanbanBoard');

// const boardTitle = document.getElementById('boardTitle')
const boardList = document.getElementById('boardList');
const boardInput = document.getElementById('boardInput');
const addBoardBtn = document.getElementById('addBoardBtn');

const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userInfo = document.getElementById('userInfo');
const boardTabs = document.getElementById('boardTabs');

// Variables globales
let currentBoardId = null;
let currentUser = null;
let listeners = {};

// Estados disponibles de las tareas
const statuses = ['Pendiente', 'En progreso', 'Bloqueado', 'Hecho'];

// --- Auth ---
loginBtn.addEventListener('click', async () => {
  const provider = new firebase.auth.GoogleAuthProvider();
  await auth.signInWithPopup(provider);
});

logoutBtn.addEventListener('click', async () => {
  await auth.signOut();
});

auth.onAuthStateChanged(user => {
  if (user) {
    currentUser = user;
    userInfo.textContent = user.email;
    loginBtn.style.display = 'none';
    logoutBtn.style.display = 'block';
    // boardTitle.textContent = 'Seleccione un 📋'

    // Habilita solo controles de tableros
    boardInput.disabled = false;
    addBoardBtn.disabled = false;
    boardList.disabled = false;

    // Deshabilita el formulario de tareas hasta que elijan tablero
    disableTaskForm();

    loadBoards();

  } else {
    currentUser = null;
    userInfo.textContent = 'No autenticado';
    loginBtn.style.display = 'block';
    logoutBtn.style.display = 'none';
    boardInput.disabled = true;
    addBoardBtn.disabled = true;
    boardList.disabled = true;
    boardList.innerHTML = '';
    // boardTitle.textContent = 'Inicia sesión para ver tus 📋'
    disableTaskForm();
    kanbanBoard.innerHTML = '';
    currentBoardId = null;
  }
});

// --- Crear tableros ---
addBoardBtn.addEventListener('click', async () => {
  const name = boardInput.value.trim();
  if (name && currentUser) {
    await db.collection('boards').add({ name, userId: currentUser.uid });
    boardInput.value = '';
  }
});

// --- Cargar tableros ---
const loadBoards = () => {
  db.collection('boards')
    .where('userId', '==', currentUser.uid)
    .onSnapshot((tableros) => {
      boardList.innerHTML = '';
      tableros.forEach((doc) => {
        const board = doc.data();
        const li = document.createElement('li');
        li.className = 'list-group-item list-group-item-action';
        li.textContent = board.name;
        li.onclick = () => openBoard(doc.id, board.name);
        // li.onclick = () => selectBoard(doc.id, board.name)
        boardList.appendChild(li);
      });
    });
};

// Para abrir la pestaña del tablero
const openBoard = (id, name) => {
  currentBoardId = id;
  if (!document.getElementById(`tab-${id}`)) {
    const li = document.createElement('li');
    li.className = 'nav-item';
    li.innerHTML =
    `
    <button class="nav-link" id="tab-${id}" data-id="${id}">
     ${name} ❌ </button> 
    `;
    boardTabs.appendChild(li);

    li.querySelector('button').addEventListener('click', (e) => {
      // cerrar solo si clic en el extremo derecho (~30 px)
      if (e.offsetX > e.target.offsetWidth - 30) {
        li.remove();
        if (listeners[id]) {
          listeners[id]();
        }
        if (boardTabs.children.length > 0){
          const nextTab = boardTabs.children[0].querySelector('button');
          openBoard(nextTab.dataset.id, nextTab.textContent.replace("❌", ""));
        } else {
          resetKanban();
        }
      } else {
        setActiveTab(id);
      }
    });

  } else { setActiveTab(id); }
};

// Activar pestaña
const setActiveTab = id => {
  document.querySelectorAll('#boardTabs .nav-link').forEach((btn) => btn.classList.remove('active'));
  document.getElementById(`tab-${id}`).classList.add('active');
  currentBoardId = id;
  enableTaskForm();
  renderKanban();
  loadTasks(id);
};

// --- Seleccionar tablero ---
const selectBoard = (id, name) => {
  currentBoardId = id;
  // boardTitle.textContent = 📋 ${name}
  enableTaskForm();
  renderKanban();
  loadTasks(id); // ahora sí
};

// --- Habilitar/Deshabilitar form tareas ---
const enableTaskForm = () => {
  taskInput.disabled = false;
  assignedInput.disabled = false;
  priorityInput.disabled = false;
  addTaskBtn.disabled = false;
  statusInput.disabled = false;
};

const disableTaskForm = () => {
  taskInput.disabled = true;
  assignedInput.disabled = true;
  priorityInput.disabled = true;
  addTaskBtn.disabled = true;
  statusInput.disabled = true;
};

// --- Helpers colores ---
const getStatusColor = status => {
  switch (status) {
    case 'Pendiente': return 'secondary';
    case 'En progreso': return 'info';
    case 'Bloqueado': return 'warning';
    case 'Hecho': return 'success';
    default: return 'dark';
  }
};

const getPriorityColor = priority => {
  switch (priority) {
    case 'Alta': return 'danger';
    case 'Media': return 'primary';
    case 'Baja': return 'success';
    default: return 'secondary';
  }
};

// --- Agregar tarea ---
addTaskBtn.addEventListener('click', async () => {
  const text = taskInput.value.trim();
  const assigned = assignedInput.value.trim();
  const status = statusInput.value;
  const priority = priorityInput.value;

  if (text && assigned && currentUser && currentBoardId) {
    await db.collection('tasks').add({
      text,
      assigned,
      status,
      priority,
      done: status === 'Hecho',
      boardId: currentBoardId,
      userId: currentUser.uid
    });
    taskInput.value = '';
    assignedInput.value = '';
    statusInput.value = 'Pendiente';
    priorityInput.value = 'Media';
  } else {
    alert('Por favor, selecciona un tablero y escribe una tarea.');
  }
});

// --- Actualizar estado ---
const updateTaskStatus = (taskId, newStatus) => {
  db.collection('tasks').doc(taskId).update({
    status: newStatus,
    done: newStatus === 'Hecho'
  });
};

// --- Cargar tareas ---
const loadTasks = (boardId) => {
  if (!currentBoardId || !currentUser) return;

  if (listeners[boardId]) {
    listeners[boardId]();
  }
  listeners[boardId] = db.collection('tasks')
    .where('boardId', '==', currentBoardId)
    .where('userId', '==', currentUser.uid)
    .onSnapshot(snapshot => {
      // Limpia las columnas, pero sin borrar los listeners de drop
      document.querySelectorAll('.kanban-col').forEach(col => (col.innerHTML = ''));

      snapshot.forEach((doc) => {
        const task = doc.data();

        const card = document.createElement('div');
        card.className = 'card p-2 mb-2 kanban-task';
        card.draggable = true;
        card.dataset.id = doc.id;
        card.innerHTML = `
          <strong>${task.text}</strong><br>
          <small>👤 ${task.assigned}</small>
          <div class="mt-1 d-flex gap-2 align-items-center">
            <span class="badge bg-${getStatusColor(task.status)}">${task.status}</span>
            <span class="badge bg-${getPriorityColor(task.priority)}">${task.priority}</span>
            <button class="btn btn-sm btn-danger ms-auto">🗑</button>
          </div>
        `;

        // Drag start
        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('taskId', doc.id);
        });

        // Delete
        card.querySelector('button').onclick = () =>
          db.collection('tasks').doc(doc.id).delete();

        // Ubicar tarjeta en su columna (usa data-status)
        const col = document.querySelector(`.kanban-col[data-status="${task.status}"]`);
        if (col) col.appendChild(card);
      });
    });
};

// --- Render Kanban ---
const renderKanban = () => {
  kanbanBoard.innerHTML = '';
  statuses.forEach((status) => {
    const col = document.createElement('div');
    col.className = 'col-md-3';
    col.innerHTML = `
      <h5 class='text-center mb-2'>${status}</h5>
      <div class='kanban-col p-2' data-status='${status}'></div>
    `;
    kanbanBoard.appendChild(col);

    // Listeners de drop SIEMPRE sobre la columna (funciona vacía)
    const dropZone = col.querySelector('.kanban-col');
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('drag-over');
    });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('taskId');
      if (taskId) updateTaskStatus(taskId, status);
    });
  });
};

const resetKanban = () => {
  kanbanBoard.innerHTML = 
  `
    <p class="text-center mb-4 text-muted">Selecciona un 📋 para comenzar</p> 
  `;
};
