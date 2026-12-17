// ============================================
// ReviseFlow - Main Application
// ============================================

import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut
} from 'firebase/auth';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    Timestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase-config.js';

// ============================================
// State Management
// ============================================
const state = {
    user: null,
    tasks: [],
    currentView: 'kanban',
    currentFilter: 'all',
    searchQuery: '',
    editingTaskId: null
};

// ============================================
// DOM Elements
// ============================================
const elements = {
    // Auth
    authScreen: document.getElementById('auth-screen'),
    app: document.getElementById('app'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    authTabs: document.querySelectorAll('.auth-tab'),
    googleSignin: document.getElementById('google-signin'),
    authError: document.getElementById('auth-error'),

    // Header
    viewBtns: document.querySelectorAll('.view-btn'),
    searchInput: document.getElementById('search-input'),
    userBtn: document.getElementById('user-btn'),
    userDropdown: document.getElementById('user-dropdown'),
    userAvatar: document.getElementById('user-avatar'),
    userEmail: document.getElementById('user-email'),
    logoutBtn: document.getElementById('logout-btn'),
    revisionBadge: document.getElementById('revision-badge'),

    // Views
    kanbanView: document.getElementById('kanban-view'),
    revisionView: document.getElementById('revision-view'),

    // Kanban Columns
    todoList: document.getElementById('todo-list'),
    inProgressList: document.getElementById('in-progress-list'),
    doneList: document.getElementById('done-list'),
    todoCount: document.getElementById('todo-count'),
    inProgressCount: document.getElementById('in-progress-count'),
    doneCount: document.getElementById('done-count'),

    // Revision Lanes
    overdueTasks: document.getElementById('overdue-tasks'),
    todayTasks: document.getElementById('today-tasks'),
    weekTasks: document.getElementById('week-tasks'),
    monthTasks: document.getElementById('month-tasks'),
    completedTasks: document.getElementById('completed-tasks'),
    overdueCount: document.getElementById('overdue-count'),
    todayCount: document.getElementById('today-count'),
    weekCount: document.getElementById('week-count'),
    monthCount: document.getElementById('month-count'),
    completedCount: document.getElementById('completed-count'),

    // Filter
    filterTags: document.getElementById('filter-tags'),

    // Modal
    taskModal: document.getElementById('task-modal'),
    modalTitle: document.getElementById('modal-title'),
    taskForm: document.getElementById('task-form'),
    taskId: document.getElementById('task-id'),
    taskStatus: document.getElementById('task-status'),
    taskTitle: document.getElementById('task-title'),
    taskDescription: document.getElementById('task-description'),
    taskTags: document.getElementById('task-tags'),
    deleteTaskBtn: document.getElementById('delete-task-btn'),
    modalClose: document.getElementById('modal-close'),
    cancelBtn: document.getElementById('cancel-btn'),

    // Toast
    toastContainer: document.getElementById('toast-container')
};

// ============================================
// Utility Functions
// ============================================
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-message">${message}</span>
        <button class="toast-close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
        </button>
    `;

    elements.toastContainer.appendChild(toast);

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => toast.remove());

    setTimeout(() => toast.remove(), 4000);
}

function formatDate(date) {
    if (!date) return '';
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
}

function getDaysUntil(date) {
    if (!date) return Infinity;
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    return Math.ceil((d - now) / (1000 * 60 * 60 * 24));
}

function getReviewStageLabel(stage) {
    switch (stage) {
        case 'day1': return 'Day 1 Review';
        case 'day7': return 'Day 7 Review';
        case 'day30': return 'Day 30 Review';
        case 'completed': return 'Fully Revised';
        default: return 'Pending';
    }
}

// ============================================
// Authentication
// ============================================
function initAuth() {
    // Auth tabs
    elements.authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;
            elements.authTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            if (targetTab === 'login') {
                elements.loginForm.classList.add('active');
                elements.registerForm.classList.remove('active');
            } else {
                elements.loginForm.classList.remove('active');
                elements.registerForm.classList.add('active');
            }

            hideAuthError();
        });
    });

    // Login form
    elements.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            console.error('Login error:', error.code, error.message);
            showAuthError(getAuthErrorMessage(error.code));
        }
    });

    // Register form
    elements.registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;

        try {
            await createUserWithEmailAndPassword(auth, email, password);
            showToast('Account created successfully!');
        } catch (error) {
            showAuthError(getAuthErrorMessage(error.code));
        }
    });

    // Google Sign In (only if button exists)
    if (elements.googleSignin) {
        elements.googleSignin.addEventListener('click', async () => {
            try {
                await signInWithPopup(auth, googleProvider);
            } catch (error) {
                if (error.code !== 'auth/popup-closed-by-user') {
                    showAuthError(getAuthErrorMessage(error.code));
                }
            }
        });
    }

    // Logout
    elements.logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            showToast('Signed out successfully');
        } catch (error) {
            showToast('Error signing out', 'error');
        }
    });

    // Auth state observer
    onAuthStateChanged(auth, (user) => {
        state.user = user;

        if (user) {
            elements.authScreen.classList.add('hidden');
            elements.app.classList.remove('hidden');
            elements.userEmail.textContent = user.email;
            elements.userAvatar.textContent = user.email.charAt(0).toUpperCase();
            loadTasks();
        } else {
            elements.authScreen.classList.remove('hidden');
            elements.app.classList.add('hidden');
            state.tasks = [];
        }
    });
}

function showAuthError(message) {
    elements.authError.textContent = message;
    elements.authError.classList.add('show');
    elements.authError.style.display = 'block';
}

function hideAuthError() {
    elements.authError.classList.remove('show');
    elements.authError.style.display = 'none';
}

function getAuthErrorMessage(code) {
    switch (code) {
        case 'auth/invalid-email': return 'Invalid email address.';
        case 'auth/user-disabled': return 'This account has been disabled.';
        case 'auth/user-not-found': return 'No account found with this email.';
        case 'auth/wrong-password': return 'Incorrect password.';
        case 'auth/invalid-credential': return 'Invalid email or password.';
        case 'auth/email-already-in-use': return 'Email already in use.';
        case 'auth/weak-password': return 'Password should be at least 6 characters.';
        case 'auth/network-request-failed': return 'Network error. Please try again.';
        default: return 'An error occurred. Please try again.';
    }
}

// ============================================
// Tasks - Firestore Operations
// ============================================
function loadTasks() {
    if (!state.user) return;

    const q = query(
        collection(db, 'tasks'),
        where('userId', '==', state.user.uid),
        orderBy('createdAt', 'desc')
    );

    onSnapshot(q, (snapshot) => {
        state.tasks = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        renderTasks();
        renderFilterTags();
        updateRevisionBadge();
    }, (error) => {
        console.error('Error loading tasks:', error);
        showToast('Error loading tasks', 'error');
    });
}

async function createTask(taskData) {
    if (!state.user) return;

    try {
        const task = {
            userId: state.user.uid,
            title: taskData.title,
            description: taskData.description || '',
            tags: taskData.tags || [],
            status: taskData.status || 'todo',
            completedAt: null,
            nextReviewAt: null,
            reviewStage: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        await addDoc(collection(db, 'tasks'), task);
        showToast('Task created!');
    } catch (error) {
        console.error('Error creating task:', error);
        showToast('Error creating task', 'error');
    }
}

async function updateTask(taskId, updates) {
    if (!state.user) return;

    try {
        const taskRef = doc(db, 'tasks', taskId);
        await updateDoc(taskRef, {
            ...updates,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating task:', error);
        showToast('Error updating task', 'error');
    }
}

async function deleteTask(taskId) {
    if (!state.user) return;

    try {
        await deleteDoc(doc(db, 'tasks', taskId));
        showToast('Task deleted');
    } catch (error) {
        console.error('Error deleting task:', error);
        showToast('Error deleting task', 'error');
    }
}

async function moveTaskToStatus(taskId, newStatus) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const updates = { status: newStatus };

    // If moving to done, set up revision schedule
    if (newStatus === 'done' && task.status !== 'done') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        updates.completedAt = Timestamp.now();
        updates.nextReviewAt = Timestamp.fromDate(tomorrow);
        updates.reviewStage = 'day1';

        showToast('Task completed! Review scheduled for tomorrow.');
    }

    // If moving out of done, clear revision data
    if (newStatus !== 'done' && task.status === 'done') {
        updates.completedAt = null;
        updates.nextReviewAt = null;
        updates.reviewStage = null;
    }

    await updateTask(taskId, updates);
}

async function markTaskReviewed(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    let newStage, daysToAdd;

    switch (task.reviewStage) {
        case 'day1':
            newStage = 'day7';
            daysToAdd = 7;
            showToast('Great! Next review in 7 days.');
            break;
        case 'day7':
            newStage = 'day30';
            daysToAdd = 30;
            showToast('Excellent! Final review in 30 days.');
            break;
        case 'day30':
            newStage = 'completed';
            daysToAdd = null;
            showToast('🎉 Revision complete! Knowledge locked in!');
            break;
        default:
            return;
    }

    const updates = { reviewStage: newStage };

    if (daysToAdd) {
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + daysToAdd);
        nextDate.setHours(0, 0, 0, 0);
        updates.nextReviewAt = Timestamp.fromDate(nextDate);
    } else {
        updates.nextReviewAt = null;
    }

    await updateTask(taskId, updates);
}

// ============================================
// Rendering - Kanban View
// ============================================
function renderTasks() {
    const filteredTasks = filterTasks(state.tasks);

    // Kanban columns
    const todoTasks = filteredTasks.filter(t => t.status === 'todo');
    const inProgressTasks = filteredTasks.filter(t => t.status === 'in-progress');
    const doneTasks = filteredTasks.filter(t => t.status === 'done');

    elements.todoList.innerHTML = todoTasks.map(t => createTaskCard(t)).join('');
    elements.inProgressList.innerHTML = inProgressTasks.map(t => createTaskCard(t)).join('');
    elements.doneList.innerHTML = doneTasks.map(t => createTaskCard(t)).join('');

    elements.todoCount.textContent = todoTasks.length;
    elements.inProgressCount.textContent = inProgressTasks.length;
    elements.doneCount.textContent = doneTasks.length;

    // Revision lanes
    renderRevisionView(filteredTasks.filter(t => t.status === 'done'));

    // Re-init drag and drop
    initDragAndDrop();

    // Add click handlers for task cards
    document.querySelectorAll('.task-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.mark-reviewed-btn')) {
                openEditModal(card.dataset.id);
            }
        });
    });
}

function createTaskCard(task) {
    const tagsHtml = task.tags?.length
        ? `<div class="task-card-tags">${task.tags.map(t => `<span class="task-tag">${t}</span>`).join('')}</div>`
        : '';

    let metaHtml = '';
    if (task.status === 'done' && task.reviewStage) {
        metaHtml = `
            <div class="task-card-meta">
                <div class="task-stage stage-${task.reviewStage}">
                    <span class="stage-dot"></span>
                    ${getReviewStageLabel(task.reviewStage)}
                </div>
                ${task.nextReviewAt ? `<span class="task-date">${formatDate(task.nextReviewAt)}</span>` : ''}
            </div>
        `;
    }

    return `
        <div class="task-card" data-id="${task.id}" draggable="true">
            <div class="task-card-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-card-description">${escapeHtml(task.description)}</div>` : ''}
            ${tagsHtml}
            ${metaHtml}
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// Rendering - Revision View
// ============================================
function renderRevisionView(doneTasks) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const overdue = [];
    const today = [];
    const week = [];
    const month = [];
    const completed = [];

    doneTasks.forEach(task => {
        if (task.reviewStage === 'completed') {
            completed.push(task);
            return;
        }

        if (!task.nextReviewAt) return;

        const daysUntil = getDaysUntil(task.nextReviewAt);

        if (daysUntil < 0) {
            overdue.push(task);
        } else if (daysUntil === 0) {
            today.push(task);
        } else if (daysUntil <= 7) {
            week.push(task);
        } else if (daysUntil <= 30) {
            month.push(task);
        }
    });

    elements.overdueTasks.innerHTML = overdue.map(t => createRevisionCard(t, true)).join('');
    elements.todayTasks.innerHTML = today.map(t => createRevisionCard(t, true)).join('');
    elements.weekTasks.innerHTML = week.map(t => createRevisionCard(t)).join('');
    elements.monthTasks.innerHTML = month.map(t => createRevisionCard(t)).join('');
    elements.completedTasks.innerHTML = completed.map(t => createRevisionCard(t, false, true)).join('');

    elements.overdueCount.textContent = overdue.length;
    elements.todayCount.textContent = today.length;
    elements.weekCount.textContent = week.length;
    elements.monthCount.textContent = month.length;
    elements.completedCount.textContent = completed.length;
}

function createRevisionCard(task, canReview = false, isCompleted = false) {
    const daysUntil = getDaysUntil(task.nextReviewAt);
    let dateText = '';

    if (task.nextReviewAt) {
        if (daysUntil < 0) {
            dateText = `${Math.abs(daysUntil)} days overdue`;
        } else if (daysUntil === 0) {
            dateText = 'Due today';
        } else {
            dateText = `Due ${formatDate(task.nextReviewAt)}`;
        }
    }

    const reviewBtn = (canReview || daysUntil <= 0) && !isCompleted
        ? `<button class="mark-reviewed-btn" onclick="window.markReviewed('${task.id}')">Mark Reviewed</button>`
        : '';

    return `
        <div class="revision-card" data-id="${task.id}">
            <div class="revision-card-header">
                <div class="revision-card-title">${escapeHtml(task.title)}</div>
            </div>
            ${task.description ? `<div class="revision-card-description">${escapeHtml(task.description)}</div>` : ''}
            <div class="revision-card-footer">
                <div class="revision-info">
                    <span class="revision-stage">${getReviewStageLabel(task.reviewStage)}</span>
                    ${dateText ? `<span class="revision-date">${dateText}</span>` : ''}
                </div>
                ${reviewBtn}
            </div>
        </div>
    `;
}

// Global function for review button
window.markReviewed = async function (taskId) {
    await markTaskReviewed(taskId);
};

function updateRevisionBadge() {
    const dueCount = state.tasks.filter(t => {
        if (t.status !== 'done' || !t.nextReviewAt || t.reviewStage === 'completed') return false;
        return getDaysUntil(t.nextReviewAt) <= 0;
    }).length;

    elements.revisionBadge.textContent = dueCount;
    elements.revisionBadge.classList.toggle('hidden', dueCount === 0);
}

// ============================================
// Filtering
// ============================================
function filterTasks(tasks) {
    let filtered = tasks;

    // Filter by tag
    if (state.currentFilter !== 'all') {
        filtered = filtered.filter(t => t.tags?.includes(state.currentFilter));
    }

    // Filter by search
    if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase();
        filtered = filtered.filter(t =>
            t.title.toLowerCase().includes(query) ||
            t.description?.toLowerCase().includes(query)
        );
    }

    return filtered;
}

function renderFilterTags() {
    const allTags = new Set();
    state.tasks.forEach(task => {
        task.tags?.forEach(tag => allTags.add(tag));
    });

    const tagsArray = Array.from(allTags).sort();

    elements.filterTags.innerHTML = `
        <button class="filter-tag ${state.currentFilter === 'all' ? 'active' : ''}" data-tag="all">All</button>
        ${tagsArray.map(tag => `
            <button class="filter-tag ${state.currentFilter === tag ? 'active' : ''}" data-tag="${tag}">${tag}</button>
        `).join('')}
    `;

    // Add click handlers
    elements.filterTags.querySelectorAll('.filter-tag').forEach(btn => {
        btn.addEventListener('click', () => {
            state.currentFilter = btn.dataset.tag;
            renderFilterTags();
            renderTasks();
        });
    });
}

// ============================================
// Drag and Drop
// ============================================
function initDragAndDrop() {
    const taskCards = document.querySelectorAll('.task-card');
    const taskLists = document.querySelectorAll('.task-list');

    taskCards.forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });

    taskLists.forEach(list => {
        list.addEventListener('dragover', handleDragOver);
        list.addEventListener('dragleave', handleDragLeave);
        list.addEventListener('drop', handleDrop);
    });
}

let draggedCard = null;

function handleDragStart(e) {
    draggedCard = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.id);
}

function handleDragEnd() {
    this.classList.remove('dragging');
    document.querySelectorAll('.task-list').forEach(list => {
        list.classList.remove('drag-over', 'drag-active');
    });
    draggedCard = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    this.classList.add('drag-over');
}

function handleDragLeave() {
    this.classList.remove('drag-over');
}

async function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');

    const taskId = e.dataTransfer.getData('text/plain');
    const newStatus = this.dataset.status;

    if (taskId && newStatus) {
        await moveTaskToStatus(taskId, newStatus);
    }
}

// ============================================
// Modal
// ============================================
function openAddModal(status = 'todo') {
    state.editingTaskId = null;
    elements.modalTitle.textContent = 'Add Task';
    elements.taskId.value = '';
    elements.taskStatus.value = status;
    elements.taskTitle.value = '';
    elements.taskDescription.value = '';
    elements.taskTags.value = '';
    elements.deleteTaskBtn.classList.add('hidden');
    elements.taskModal.classList.remove('hidden');
    elements.taskTitle.focus();
}

function openEditModal(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    state.editingTaskId = taskId;
    elements.modalTitle.textContent = 'Edit Task';
    elements.taskId.value = task.id;
    elements.taskStatus.value = task.status;
    elements.taskTitle.value = task.title;
    elements.taskDescription.value = task.description || '';
    elements.taskTags.value = task.tags?.join(', ') || '';
    elements.deleteTaskBtn.classList.remove('hidden');
    elements.taskModal.classList.remove('hidden');
    elements.taskTitle.focus();
}

function closeModal() {
    elements.taskModal.classList.add('hidden');
    state.editingTaskId = null;
}

// ============================================
// View Toggle
// ============================================
function switchView(view) {
    state.currentView = view;

    elements.viewBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    if (view === 'kanban') {
        elements.kanbanView.classList.remove('hidden');
        elements.revisionView.classList.add('hidden');
    } else {
        elements.kanbanView.classList.add('hidden');
        elements.revisionView.classList.remove('hidden');
    }
}

// ============================================
// Event Listeners
// ============================================
function initEventListeners() {
    // View toggle
    elements.viewBtns.forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Search
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderTasks();
    });

    // User dropdown
    elements.userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        elements.userDropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', () => {
        elements.userDropdown.classList.add('hidden');
    });

    // Add task buttons
    document.querySelectorAll('.add-task-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openAddModal(btn.dataset.status);
        });
    });

    // Modal
    elements.modalClose.addEventListener('click', closeModal);
    elements.cancelBtn.addEventListener('click', closeModal);
    elements.taskModal.querySelector('.modal-overlay').addEventListener('click', closeModal);

    // Task form
    elements.taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const taskData = {
            title: elements.taskTitle.value.trim(),
            description: elements.taskDescription.value.trim(),
            tags: elements.taskTags.value.split(',').map(t => t.trim()).filter(t => t),
            status: elements.taskStatus.value
        };

        if (state.editingTaskId) {
            await updateTask(state.editingTaskId, taskData);
            showToast('Task updated!');
        } else {
            await createTask(taskData);
        }

        closeModal();
    });

    // Delete task
    elements.deleteTaskBtn.addEventListener('click', async () => {
        if (state.editingTaskId && confirm('Are you sure you want to delete this task?')) {
            await deleteTask(state.editingTaskId);
            closeModal();
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }

        // Ctrl/Cmd + N to add new task
        if ((e.ctrlKey || e.metaKey) && e.key === 'n' && state.user) {
            e.preventDefault();
            openAddModal();
        }
    });
}

// ============================================
// Initialize App
// ============================================
function init() {
    initAuth();
    initEventListeners();
}

// Start the app
init();
