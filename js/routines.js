// Routines management controller
const routines = {
    currentRoutine: null,
    isEditMode: false,

    init() {
        this.loadRoutines();
        this.setupEventListeners();
    },

    setupEventListeners() {
        // Add exercise button
        document.getElementById('addExerciseBtn').addEventListener('click', () => {
            this.addExercise();
        });

        // Save routine button
        document.getElementById('saveRoutineBtn').addEventListener('click', () => {
            this.saveRoutine();
        });

        // Modal events
        const routineModal = document.getElementById('routineModal');
        routineModal.addEventListener('hidden.bs.modal', () => {
            this.resetForm();
        });
    },

    loadRoutines() {
        const routinesList = document.getElementById('routinesList');
        const emptyState = document.getElementById('emptyState');
        const allRoutines = dataManager.getRoutines();

        if (allRoutines.length === 0) {
            routinesList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        routinesList.style.display = 'block';
        emptyState.style.display = 'none';
        routinesList.innerHTML = '';

        allRoutines.forEach(routine => {
            const routineCard = this.createRoutineCard(routine);
            routinesList.appendChild(routineCard);
        });
    },

    createRoutineCard(routine) {
        const col = document.createElement('div');
        col.className = 'col-md-6 col-lg-4 mb-4';

        const estimatedTime = this.calculateEstimatedTime(routine);
        const difficulty = this.calculateDifficulty(routine);
        const sessions = dataManager.getSessionsByRoutineId(routine.id);

        col.innerHTML = `
            <div class="card h-100 routine-card difficulty-${difficulty}">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-3">
                        <h5 class="card-title mb-0">${routine.name}</h5>
                        <div class="dropdown">
                            <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                                <i class="fas fa-ellipsis-v"></i>
                            </button>
                            <ul class="dropdown-menu">
                                <li><a class="dropdown-item" href="#" onclick="routines.editRoutine('${routine.id}')">
                                    <i class="fas fa-edit me-2"></i>Editar
                                </a></li>
                                <li><a class="dropdown-item" href="#" onclick="routines.duplicateRoutine('${routine.id}')">
                                    <i class="fas fa-copy me-2"></i>Duplicar
                                </a></li>
                                <li><hr class="dropdown-divider"></li>
                                <li><a class="dropdown-item text-danger" href="#" onclick="routines.deleteRoutine('${routine.id}')">
                                    <i class="fas fa-trash me-2"></i>Eliminar
                                </a></li>
                            </ul>
                        </div>
                    </div>
                    
                    <p class="text-muted small mb-3">${routine.description || 'Sin descripción'}</p>
                    
                    <div class="row text-center mb-3">
                        <div class="col-4">
                            <div class="border-end">
                                <strong class="text-success">${routine.exercises.length}</strong>
                                <div class="small text-muted">Ejercicios</div>
                            </div>
                        </div>
                        <div class="col-4">
                            <div class="border-end">
                                <strong class="text-info">${estimatedTime}</strong>
                                <div class="small text-muted">Minutos</div>
                            </div>
                        </div>
                        <div class="col-4">
                            <strong class="text-warning">${sessions.length}</strong>
                            <div class="small text-muted">Sesiones</div>
                        </div>
                    </div>
                    
                    <div class="mb-3">
                        <span class="badge bg-${this.getDifficultyColor(difficulty)}">${this.getDifficultyLabel(difficulty)}</span>
                    </div>
                    
                    <div class="d-flex gap-2">
                        <button class="btn btn-success flex-fill" onclick="routines.startTraining('${routine.id}')">
                            <i class="fas fa-play me-1"></i>Entrenar
                        </button>
                        <button class="btn btn-outline-info" onclick="routines.viewDetails('${routine.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        return col;
    },

    calculateEstimatedTime(routine) {
        let totalTime = 0;
        routine.exercises.forEach(exercise => {
            // Estimate time: sets * (30 seconds per set + rest time)
            const exerciseTime = exercise.sets * (30 + (exercise.rest || 60));
            totalTime += exerciseTime;
        });
        return Math.round(totalTime / 60); // Convert to minutes
    },

    calculateDifficulty(routine) {
        if (routine.exercises.length <= 3) return 'easy';
        if (routine.exercises.length <= 6) return 'medium';
        return 'hard';
    },

    getDifficultyColor(difficulty) {
        switch (difficulty) {
            case 'easy': return 'success';
            case 'medium': return 'warning';
            case 'hard': return 'danger';
            default: return 'secondary';
        }
    },

    getDifficultyLabel(difficulty) {
        switch (difficulty) {
            case 'easy': return 'Fácil';
            case 'medium': return 'Intermedio';
            case 'hard': return 'Difícil';
            default: return 'Normal';
        }
    },

    startTraining(routineId) {
        localStorage.setItem('currentRoutineId', routineId);
        window.location.href = 'train.html';
    },

    viewDetails(routineId) {
        const routine = dataManager.getRoutineById(routineId);
        if (!routine) return;

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${routine.name}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p class="text-muted mb-4">${routine.description || 'Sin descripción'}</p>
                        <h6 class="mb-3">Ejercicios:</h6>
                        <div class="list-group">
                            ${routine.exercises.map((ex, index) => `
                                <div class="list-group-item">
                                    <div class="d-flex justify-content-between align-items-start">
                                        <div>
                                            <h6 class="mb-1">${index + 1}. ${ex.name}</h6>
                                            <p class="mb-1 text-muted">${ex.instructions || 'Sin instrucciones'}</p>
                                        </div>
                                        <div class="text-end">
                                            <span class="badge bg-primary">${ex.sets} series</span>
                                            <span class="badge bg-info">${ex.reps} reps</span>
                                            ${ex.weight ? `<span class="badge bg-warning">${ex.weight} kg</span>` : ''}
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                        <button type="button" class="btn btn-success" onclick="routines.startTraining('${routine.id}')" data-bs-dismiss="modal">
                            <i class="fas fa-play me-2"></i>Entrenar Ahora
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();

        modal.addEventListener('hidden.bs.modal', () => {
            document.body.removeChild(modal);
        });
    },

    editRoutine(routineId) {
        const routine = dataManager.getRoutineById(routineId);
        if (!routine) return;

        this.currentRoutine = routine;
        this.isEditMode = true;

        // Fill form with routine data
        document.getElementById('routineName').value = routine.name;
        document.getElementById('routineDescription').value = routine.description || '';
        document.getElementById('routineModalTitle').textContent = 'Editar Rutina';

        // Clear exercises list
        document.getElementById('exercisesList').innerHTML = '';

        // Add exercises
        routine.exercises.forEach(exercise => {
            this.addExercise(exercise);
        });

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('routineModal'));
        modal.show();
    },

    duplicateRoutine(routineId) {
        const routine = dataManager.getRoutineById(routineId);
        if (!routine) return;

        const duplicatedRoutine = {
            ...routine,
            id: null,
            name: `${routine.name} (Copia)`,
            createdAt: null
        };

        if (dataManager.saveRoutine(duplicatedRoutine)) {
            app.showToast('Rutina duplicada exitosamente', 'success');
            this.loadRoutines();
        } else {
            app.showToast('Error al duplicar la rutina', 'danger');
        }
    },

    deleteRoutine(routineId) {
        app.confirmAction('¿Estás seguro de que quieres eliminar esta rutina?', () => {
            if (dataManager.deleteRoutine(routineId)) {
                app.showToast('Rutina eliminada', 'success');
                this.loadRoutines();
            } else {
                app.showToast('Error al eliminar la rutina', 'danger');
            }
        });
    },

    addExercise(exerciseData = null) {
        const exercisesList = document.getElementById('exercisesList');
        const template = document.getElementById('exerciseTemplate');
        const exerciseCard = template.content.cloneNode(true);

        // If exercise data is provided, fill the form
        if (exerciseData) {
            exerciseCard.querySelector('.exercise-name').value = exerciseData.name || '';
            exerciseCard.querySelector('.exercise-instructions').value = exerciseData.instructions || '';
            exerciseCard.querySelector('.exercise-sets').value = exerciseData.sets || 3;
            exerciseCard.querySelector('.exercise-reps').value = exerciseData.reps || 10;
            exerciseCard.querySelector('.exercise-weight').value = exerciseData.weight || '';
            exerciseCard.querySelector('.exercise-rest').value = exerciseData.rest || 60;
        }

        // Add remove functionality
        exerciseCard.querySelector('.remove-exercise').addEventListener('click', (e) => {
            e.target.closest('.exercise-card').remove();
        });

        exercisesList.appendChild(exerciseCard);
    },

    saveRoutine() {
        const name = document.getElementById('routineName').value.trim();
        const description = document.getElementById('routineDescription').value.trim();

        if (!name) {
            app.showToast('El nombre de la rutina es obligatorio', 'danger');
            return;
        }

        // Collect exercises
        const exercises = [];
        const exerciseCards = document.querySelectorAll('.exercise-card');

        exerciseCards.forEach(card => {
            const exerciseName = card.querySelector('.exercise-name').value.trim();
            if (exerciseName) {
                exercises.push({
                    name: exerciseName,
                    instructions: card.querySelector('.exercise-instructions').value.trim(),
                    sets: parseInt(card.querySelector('.exercise-sets').value) || 3,
                    reps: parseInt(card.querySelector('.exercise-reps').value) || 10,
                    weight: parseFloat(card.querySelector('.exercise-weight').value) || null,
                    rest: parseInt(card.querySelector('.exercise-rest').value) || 60
                });
            }
        });

        if (exercises.length === 0) {
            app.showToast('Debes añadir al menos un ejercicio', 'danger');
            return;
        }

        const routine = {
            id: this.isEditMode ? this.currentRoutine.id : null,
            name: name,
            description: description,
            exercises: exercises
        };

        if (dataManager.saveRoutine(routine)) {
            app.showToast(this.isEditMode ? 'Rutina actualizada' : 'Rutina creada', 'success');
            this.loadRoutines();
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('routineModal'));
            modal.hide();
        } else {
            app.showToast('Error al guardar la rutina', 'danger');
        }
    },

    resetForm() {
        this.currentRoutine = null;
        this.isEditMode = false;
        
        document.getElementById('routineForm').reset();
        document.getElementById('routineModalTitle').textContent = 'Nueva Rutina';
        document.getElementById('exercisesList').innerHTML = '';
    }
};
