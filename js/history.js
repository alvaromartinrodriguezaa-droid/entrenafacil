// History management controller
const history = {
    currentFilter: {
        date: 'all',
        routine: 'all',
        search: ''
    },

    init() {
        this.loadHistory();
        this.setupEventListeners();
        this.updateStats();
        this.populateRoutineFilter();
    },

    setupEventListeners() {
        // Filter controls
        document.getElementById('dateFilter').addEventListener('change', (e) => {
            this.currentFilter.date = e.target.value;
            this.loadHistory();
        });

        document.getElementById('routineFilter').addEventListener('change', (e) => {
            this.currentFilter.routine = e.target.value;
            this.loadHistory();
        });

        document.getElementById('searchFilter').addEventListener('input', (e) => {
            this.currentFilter.search = e.target.value;
            this.loadHistory();
        });

        // Export/Import buttons
        document.getElementById('exportDataBtn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('importDataBtn').addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('importModal'));
            modal.show();
        });

        document.getElementById('confirmImportBtn').addEventListener('click', () => {
            this.importData();
        });

        // Delete session button
        document.getElementById('deleteSessionBtn').addEventListener('click', () => {
            this.deleteCurrentSession();
        });
    },

    loadHistory() {
        const sessionsList = document.getElementById('sessionsList');
        const emptyState = document.getElementById('emptyState');
        const sessions = this.getFilteredSessions();

        if (sessions.length === 0) {
            sessionsList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        sessionsList.style.display = 'block';
        emptyState.style.display = 'none';
        sessionsList.innerHTML = '';

        sessions.forEach(session => {
            const sessionCard = this.createSessionCard(session);
            sessionsList.appendChild(sessionCard);
        });
    },

    getFilteredSessions() {
        let sessions = dataManager.getAllSessions();
        
        // Sort by date (newest first)
        sessions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Apply date filter
        if (this.currentFilter.date !== 'all') {
            const now = new Date();
            let startDate;

            switch (this.currentFilter.date) {
                case 'week':
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - 7);
                    break;
                case 'month':
                    startDate = new Date(now);
                    startDate.setMonth(now.getMonth() - 1);
                    break;
                case 'year':
                    startDate = new Date(now);
                    startDate.setFullYear(now.getFullYear() - 1);
                    break;
            }

            if (startDate) {
                sessions = sessions.filter(s => new Date(s.date) >= startDate);
            }
        }

        // Apply routine filter
        if (this.currentFilter.routine !== 'all') {
            sessions = sessions.filter(s => s.routineId === this.currentFilter.routine);
        }

        // Apply search filter
        if (this.currentFilter.search) {
            const searchTerm = this.currentFilter.search.toLowerCase();
            sessions = sessions.filter(s => 
                s.routineName.toLowerCase().includes(searchTerm) ||
                (s.notes && s.notes.toLowerCase().includes(searchTerm))
            );
        }

        return sessions;
    },

    createSessionCard(session) {
        const sessionDate = new Date(session.date);
        const routine = dataManager.getRoutineById(session.routineId);
        const completedExercises = session.exercises ? session.exercises.filter(ex => ex.completed).length : 0;
        const totalExercises = session.exercises ? session.exercises.length : 0;

        const card = document.createElement('div');
        card.className = 'card mb-3 session-card';
        card.innerHTML = `
            <div class="card-body">
                <div class="row">
                    <div class="col-md-8">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="card-title mb-0">${session.routineName}</h5>
                            <small class="text-muted">${app.formatDate(sessionDate)}</small>
                        </div>
                        
                        <div class="row text-center mb-3">
                            <div class="col-3">
                                <div class="border-end">
                                    <strong class="text-success">${completedExercises}/${totalExercises}</strong>
                                    <div class="small text-muted">Ejercicios</div>
                                </div>
                            </div>
                            <div class="col-3">
                                <div class="border-end">
                                    <strong class="text-info">${session.duration || 0}</strong>
                                    <div class="small text-muted">Minutos</div>
                                </div>
                            </div>
                            <div class="col-3">
                                <div class="border-end">
                                    <strong class="text-warning">${session.calories || 0}</strong>
                                    <div class="small text-muted">Calorías</div>
                                </div>
                            </div>
                            <div class="col-3">
                                <strong class="text-danger">${this.calculateCompletionRate(session)}%</strong>
                                <div class="small text-muted">Completado</div>
                            </div>
                        </div>

                        ${session.notes ? `
                            <div class="mb-2">
                                <strong>Notas:</strong>
                                <p class="text-muted mb-0">${session.notes}</p>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="col-md-4">
                        <div class="d-flex flex-column gap-2">
                            <button class="btn btn-outline-info btn-sm" onclick="history.viewSessionDetails('${session.id}')">
                                <i class="fas fa-eye me-1"></i>Ver Detalles
                            </button>
                            <button class="btn btn-outline-success btn-sm" onclick="history.repeatSession('${session.id}')">
                                <i class="fas fa-redo me-1"></i>Repetir
                            </button>
                            <button class="btn btn-outline-danger btn-sm" onclick="history.deleteSession('${session.id}')">
                                <i class="fas fa-trash me-1"></i>Eliminar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        return card;
    },

    calculateCompletionRate(session) {
        if (!session.exercises || session.exercises.length === 0) return 0;
        const completed = session.exercises.filter(ex => ex.completed).length;
        return Math.round((completed / session.exercises.length) * 100);
    },

    viewSessionDetails(sessionId) {
        const session = dataManager.getSessionById(sessionId);
        if (!session) return;

        this.currentSessionId = sessionId;
        const modalBody = document.getElementById('sessionDetails');
        const sessionDate = new Date(session.date);

        modalBody.innerHTML = `
            <div class="mb-3">
                <h6>Información General</h6>
                <div class="row">
                    <div class="col-6">
                        <strong>Rutina:</strong> ${session.routineName}
                    </div>
                    <div class="col-6">
                        <strong>Fecha:</strong> ${app.formatDate(sessionDate)}
                    </div>
                    <div class="col-6">
                        <strong>Duración:</strong> ${session.duration || 0} minutos
                    </div>
                    <div class="col-6">
                        <strong>Calorías:</strong> ${session.calories || 0}
                    </div>
                </div>
            </div>

            ${session.exercises && session.exercises.length > 0 ? `
                <div class="mb-3">
                    <h6>Ejercicios Realizados</h6>
                    <div class="list-group">
                        ${session.exercises.map((ex, index) => `
                            <div class="list-group-item ${ex.completed ? 'bg-success-subtle' : 'bg-secondary-subtle'}">
                                <div class="d-flex justify-content-between align-items-start">
                                    <div>
                                        <strong>${index + 1}. ${ex.name}</strong>
                                        <div class="small text-muted">
                                            ${ex.sets} series × ${ex.reps} reps
                                            ${ex.weight ? `(${ex.weight} kg)` : ''}
                                        </div>
                                    </div>
                                    <div>
                                        ${ex.completed ? 
                                            '<i class="fas fa-check-circle text-success"></i>' : 
                                            '<i class="fas fa-times-circle text-secondary"></i>'
                                        }
                                    </div>
                                </div>
                                ${ex.setsCompleted ? `
                                    <div class="small text-muted">
                                        Series completadas: ${ex.setsCompleted}/${ex.sets}
                                    </div>
                                ` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${session.notes ? `
                <div class="mb-3">
                    <h6>Notas</h6>
                    <p class="text-muted">${session.notes}</p>
                </div>
            ` : ''}
        `;

        const modal = new bootstrap.Modal(document.getElementById('sessionModal'));
        modal.show();
    },

    repeatSession(sessionId) {
        const session = dataManager.getSessionById(sessionId);
        if (!session) return;

        const routine = dataManager.getRoutineById(session.routineId);
        if (!routine) {
            app.showToast('La rutina original ya no existe', 'warning');
            return;
        }

        localStorage.setItem('currentRoutineId', session.routineId);
        window.location.href = 'train.html';
    },

    deleteSession(sessionId) {
        app.confirmAction('¿Estás seguro de que quieres eliminar esta sesión?', () => {
            if (dataManager.deleteSession(sessionId)) {
                app.showToast('Sesión eliminada', 'success');
                this.loadHistory();
                this.updateStats();
            } else {
                app.showToast('Error al eliminar la sesión', 'danger');
            }
        });
    },

    deleteCurrentSession() {
        if (this.currentSessionId) {
            this.deleteSession(this.currentSessionId);
            const modal = bootstrap.Modal.getInstance(document.getElementById('sessionModal'));
            modal.hide();
        }
    },

    updateStats() {
        const stats = dataManager.getStats();
        
        document.getElementById('totalWorkouts').textContent = stats.totalWorkouts;
        document.getElementById('totalTime').textContent = (stats.totalTime / 60).toFixed(1);
        document.getElementById('totalCalories').textContent = stats.totalCalories;
        document.getElementById('currentStreak').textContent = stats.streak;
    },

    populateRoutineFilter() {
        const routines = dataManager.getRoutines();
        const routineFilter = document.getElementById('routineFilter');
        
        // Clear existing options (except 'all')
        while (routineFilter.children.length > 1) {
            routineFilter.removeChild(routineFilter.lastChild);
        }

        routines.forEach(routine => {
            const option = document.createElement('option');
            option.value = routine.id;
            option.textContent = routine.name;
            routineFilter.appendChild(option);
        });
    },

    exportData() {
        const data = dataManager.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `entrena_facil_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        app.showToast('Datos exportados exitosamente', 'success');
    },

    importData() {
        const fileInput = document.getElementById('importFile');
        const file = fileInput.files[0];
        
        if (!file) {
            app.showToast('Por favor selecciona un archivo', 'warning');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const result = dataManager.importData(e.target.result);
                if (result.success) {
                    app.showToast('Datos importados exitosamente', 'success');
                    this.loadHistory();
                    this.updateStats();
                    this.populateRoutineFilter();
                    
                    const modal = bootstrap.Modal.getInstance(document.getElementById('importModal'));
                    modal.hide();
                } else {
                    app.showToast(`Error al importar: ${result.error}`, 'danger');
                }
            } catch (error) {
                app.showToast('Error al procesar el archivo', 'danger');
            }
        };
        
        reader.readAsText(file);
    }
};
