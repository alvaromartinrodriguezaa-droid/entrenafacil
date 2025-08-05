// Training mode controller
const train = {
    currentRoutine: null,
    currentExerciseIndex: 0,
    currentSet: 1,
    sessionStartTime: null,
    sessionData: {
        id: null,
        routineId: null,
        routineName: '',
        exercises: [],
        startTime: null,
        endTime: null,
        duration: 0,
        notes: '',
        calories: 0
    },
    restTimer: null,
    sessionTimer: null,
    isRestMode: false,

    init() {
        this.loadCurrentRoutine();
        this.setupEventListeners();
        this.startSessionTimer();
    },

    loadCurrentRoutine() {
        const routineId = localStorage.getItem('currentRoutineId');
        if (!routineId) {
            this.showNoRoutineSelected();
            return;
        }

        this.currentRoutine = dataManager.getRoutineById(routineId);
        if (!this.currentRoutine) {
            this.showNoRoutineSelected();
            return;
        }

        this.initializeSession();
        this.displayCurrentExercise();
    },

    showNoRoutineSelected() {
        document.getElementById('exerciseDisplay').style.display = 'none';
        document.getElementById('noRoutineSelected').style.display = 'block';
        document.getElementById('workoutComplete').style.display = 'none';
        document.getElementById('timerDisplay').style.display = 'none';
    },

    initializeSession() {
        this.sessionStartTime = new Date();
        this.sessionData = {
            id: app.generateId(),
            routineId: this.currentRoutine.id,
            routineName: this.currentRoutine.name,
            exercises: this.currentRoutine.exercises.map(ex => ({
                ...ex,
                completed: false,
                setsCompleted: 0
            })),
            startTime: this.sessionStartTime.toISOString(),
            endTime: null,
            duration: 0,
            notes: '',
            calories: 0
        };

        // Update header
        document.getElementById('routineName').textContent = this.currentRoutine.name;
        document.getElementById('totalExercises').textContent = this.currentRoutine.exercises.length;
        
        // Hide other sections
        document.getElementById('noRoutineSelected').style.display = 'none';
        document.getElementById('workoutComplete').style.display = 'none';
        document.getElementById('timerDisplay').style.display = 'none';
        document.getElementById('exerciseDisplay').style.display = 'block';
    },

    displayCurrentExercise() {
        const exercise = this.currentRoutine.exercises[this.currentExerciseIndex];
        if (!exercise) {
            this.completeWorkout();
            return;
        }

        // Update progress
        document.getElementById('currentExerciseNum').textContent = this.currentExerciseIndex + 1;
        const progress = ((this.currentExerciseIndex) / this.currentRoutine.exercises.length) * 100;
        document.getElementById('progressBar').style.width = progress + '%';

        // Clone exercise template
        const template = document.getElementById('exerciseTemplate');
        const exerciseDisplay = document.getElementById('exerciseDisplay');
        
        exerciseDisplay.innerHTML = '';
        const exerciseCard = template.content.cloneNode(true);
        
        // Populate exercise data
        exerciseCard.getElementById('exerciseName').textContent = exercise.name;
        exerciseCard.getElementById('exerciseInstructions').textContent = exercise.instructions || 'Sin instrucciones específicas';
        exerciseCard.getElementById('exerciseSets').textContent = exercise.sets;
        exerciseCard.getElementById('exerciseReps').textContent = exercise.reps;
        exerciseCard.getElementById('exerciseWeight').textContent = exercise.weight ? `${exercise.weight} kg` : '-';
        exerciseCard.getElementById('exerciseRest').textContent = exercise.rest || 60;
        
        // Set current set info
        exerciseCard.getElementById('currentSet').textContent = this.currentSet;
        exerciseCard.getElementById('totalSets').textContent = exercise.sets;
        
        exerciseDisplay.appendChild(exerciseCard);
        
        // Setup event listeners for this exercise
        this.setupExerciseEventListeners();
    },

    setupEventListeners() {
        // Exit training
        document.getElementById('exitTrainingBtn').addEventListener('click', () => {
            if (confirm('¿Estás seguro de que quieres salir del entrenamiento? Se perderá el progreso actual.')) {
                window.location.href = 'index.html';
            }
        });

        // Save session
        document.getElementById('saveSessionBtn').addEventListener('click', () => {
            this.saveSession();
        });

        // Timer controls
        document.getElementById('pauseTimerBtn').addEventListener('click', () => {
            this.pauseRestTimer();
        });

        document.getElementById('skipTimerBtn').addEventListener('click', () => {
            this.skipRestTimer();
        });
    },

    setupExerciseEventListeners() {
        // Complete set
        document.getElementById('completeSetBtn').addEventListener('click', () => {
            this.completeSet();
        });

        // Complete exercise
        document.getElementById('completeExerciseBtn').addEventListener('click', () => {
            this.completeExercise();
        });

        // Skip exercise
        document.getElementById('skipExerciseBtn').addEventListener('click', () => {
            this.skipExercise();
        });

        // Rest timer
        document.getElementById('restTimerBtn').addEventListener('click', () => {
            this.startRestTimer();
        });
    },

    completeSet() {
        const exercise = this.currentRoutine.exercises[this.currentExerciseIndex];
        this.sessionData.exercises[this.currentExerciseIndex].setsCompleted++;
        
        if (this.currentSet < exercise.sets) {
            this.currentSet++;
            document.getElementById('currentSet').textContent = this.currentSet;
            
            // Start rest timer automatically
            this.startRestTimer();
        } else {
            // All sets completed, move to next exercise
            this.completeExercise();
        }
    },

    completeExercise() {
        // Save quick notes if any
        const quickNotes = document.getElementById('quickNotes');
        if (quickNotes && quickNotes.value.trim()) {
            this.sessionData.exercises[this.currentExerciseIndex].notes = quickNotes.value.trim();
        }
        
        this.sessionData.exercises[this.currentExerciseIndex].completed = true;
        this.currentExerciseIndex++;
        this.currentSet = 1;
        
        if (this.currentExerciseIndex < this.currentRoutine.exercises.length) {
            this.displayCurrentExercise();
        } else {
            this.completeWorkout();
        }
    },

    skipExercise() {
        if (confirm('¿Estás seguro de que quieres saltar este ejercicio?')) {
            this.currentExerciseIndex++;
            this.currentSet = 1;
            
            if (this.currentExerciseIndex < this.currentRoutine.exercises.length) {
                this.displayCurrentExercise();
            } else {
                this.completeWorkout();
            }
        }
    },

    startRestTimer() {
        const exercise = this.currentRoutine.exercises[this.currentExerciseIndex];
        const restTime = exercise.rest || 60;
        
        this.isRestMode = true;
        document.getElementById('exerciseDisplay').style.display = 'none';
        document.getElementById('timerDisplay').style.display = 'block';
        
        document.getElementById('timerLabel').textContent = 'Descanso';
        
        let timeLeft = restTime;
        document.getElementById('timerCountdown').textContent = this.formatTime(timeLeft);
        
        this.restTimer = setInterval(() => {
            timeLeft--;
            document.getElementById('timerCountdown').textContent = this.formatTime(timeLeft);
            
            if (timeLeft <= 0) {
                this.completeRestTimer();
            }
        }, 1000);
    },

    pauseRestTimer() {
        if (this.restTimer) {
            clearInterval(this.restTimer);
            this.restTimer = null;
            document.getElementById('pauseTimerBtn').innerHTML = '<i class="fas fa-play me-1"></i>Continuar';
            document.getElementById('pauseTimerBtn').onclick = () => this.resumeRestTimer();
        }
    },

    resumeRestTimer() {
        const currentTime = this.parseTime(document.getElementById('timerCountdown').textContent);
        let timeLeft = currentTime;
        
        this.restTimer = setInterval(() => {
            timeLeft--;
            document.getElementById('timerCountdown').textContent = this.formatTime(timeLeft);
            
            if (timeLeft <= 0) {
                this.completeRestTimer();
            }
        }, 1000);
        
        document.getElementById('pauseTimerBtn').innerHTML = '<i class="fas fa-pause me-1"></i>Pausar';
        document.getElementById('pauseTimerBtn').onclick = () => this.pauseRestTimer();
    },

    skipRestTimer() {
        this.completeRestTimer();
    },

    completeRestTimer() {
        if (this.restTimer) {
            clearInterval(this.restTimer);
            this.restTimer = null;
        }
        
        this.isRestMode = false;
        document.getElementById('timerDisplay').style.display = 'none';
        document.getElementById('exerciseDisplay').style.display = 'block';
        
        // Play completion sound
        this.playNotificationSound();
    },

    completeWorkout() {
        this.sessionData.endTime = new Date().toISOString();
        this.sessionData.duration = Math.round((new Date() - this.sessionStartTime) / 1000 / 60); // minutes
        this.sessionData.calories = this.calculateCalories();
        
        // Clear timers
        if (this.sessionTimer) {
            clearInterval(this.sessionTimer);
        }
        if (this.restTimer) {
            clearInterval(this.restTimer);
        }
        
        // Hide other sections
        document.getElementById('exerciseDisplay').style.display = 'none';
        document.getElementById('timerDisplay').style.display = 'none';
        document.getElementById('noRoutineSelected').style.display = 'none';
        
        // Show completion screen
        document.getElementById('workoutComplete').style.display = 'block';
        
        // Update completion stats
        const completedExercises = this.sessionData.exercises.filter(ex => ex.completed).length;
        document.getElementById('completedExercises').textContent = completedExercises;
        document.getElementById('totalDuration').textContent = this.sessionData.duration;
        document.getElementById('caloriesBurned').textContent = this.sessionData.calories;
    },

    calculateCalories() {
        // Simple calorie calculation based on duration and exercise type
        const baseCaloricRate = 5; // calories per minute
        const duration = this.sessionData.duration;
        const completedExercises = this.sessionData.exercises.filter(ex => ex.completed).length;
        const intensityMultiplier = 1 + (completedExercises / this.sessionData.exercises.length);
        
        return Math.round(duration * baseCaloricRate * intensityMultiplier);
    },

    saveSession() {
        const notes = document.getElementById('sessionNotes').value;
        this.sessionData.notes = notes;
        
        // Save to data manager
        dataManager.saveSession(this.sessionData);
        
        // Clear current routine
        localStorage.removeItem('currentRoutineId');
        
        // Show success message
        app.showToast('¡Sesión guardada exitosamente!', 'success');
        
        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    },

    startSessionTimer() {
        this.sessionTimer = setInterval(() => {
            if (this.sessionStartTime) {
                const elapsed = Math.floor((new Date() - this.sessionStartTime) / 1000);
                document.getElementById('sessionTimer').textContent = this.formatTime(elapsed);
            }
        }, 1000);
    },

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    parseTime(timeString) {
        const parts = timeString.split(':');
        return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    },

    playNotificationSound() {
        // Simple notification sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 600;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }
};
