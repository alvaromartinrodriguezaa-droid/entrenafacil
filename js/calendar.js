// Calendar management controller
const calendar = {
    currentDate: new Date(),
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    selectedDate: null,

    init() {
        this.setupEventListeners();
        this.populateRoutineDropdown();
        this.renderCalendar();
    },

    setupEventListeners() {
        // Navigation buttons
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentMonth--;
            if (this.currentMonth < 0) {
                this.currentMonth = 11;
                this.currentYear--;
            }
            this.renderCalendar();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentMonth++;
            if (this.currentMonth > 11) {
                this.currentMonth = 0;
                this.currentYear++;
            }
            this.renderCalendar();
        });

        // Plan workout form
        document.getElementById('savePlannedWorkout').addEventListener('click', () => {
            this.savePlannedWorkout();
        });

        // Set today's date as default
        const today = new Date();
        document.getElementById('workoutDate').value = today.toISOString().split('T')[0];
    },

    renderCalendar() {
        // Update month header
        const monthNames = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ];
        document.getElementById('currentMonth').textContent = 
            `${monthNames[this.currentMonth]} ${this.currentYear}`;

        // Get calendar data
        const firstDay = new Date(this.currentYear, this.currentMonth, 1);
        const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);
        const startingDayOfWeek = firstDay.getDay();
        const daysInMonth = lastDay.getDate();

        // Get sessions and planned workouts for this month
        const sessions = dataManager.getSessionsByDateRange(
            new Date(this.currentYear, this.currentMonth, 1),
            new Date(this.currentYear, this.currentMonth + 1, 0)
        );

        const plannedWorkouts = dataManager.getPlannedWorkouts().filter(w => {
            const workoutDate = new Date(w.date);
            return workoutDate.getMonth() === this.currentMonth && 
                   workoutDate.getFullYear() === this.currentYear;
        });

        // Create calendar grid
        const calendarGrid = document.getElementById('calendarGrid');
        calendarGrid.innerHTML = '';

        // Add day headers
        const dayHeaders = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        dayHeaders.forEach(header => {
            const headerDiv = document.createElement('div');
            headerDiv.className = 'calendar-day-header fw-bold text-center p-2 bg-secondary';
            headerDiv.textContent = header;
            calendarGrid.appendChild(headerDiv);
        });

        // Add empty cells for days before the first day of the month
        for (let i = 0; i < startingDayOfWeek; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'calendar-day other-month';
            calendarGrid.appendChild(emptyDiv);
        }

        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayDiv = this.createDayElement(day, sessions, plannedWorkouts);
            calendarGrid.appendChild(dayDiv);
        }

        // Add empty cells to complete the week
        const totalCells = calendarGrid.children.length - 7; // Subtract headers
        const remainingCells = 42 - totalCells; // 6 weeks * 7 days
        for (let i = 0; i < remainingCells; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'calendar-day other-month';
            calendarGrid.appendChild(emptyDiv);
        }
    },

    createDayElement(day, sessions, plannedWorkouts) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        
        const currentDate = new Date(this.currentYear, this.currentMonth, day);
        const today = new Date();
        
        // Check if this day has sessions or planned workouts
        const daySessions = sessions.filter(s => {
            const sessionDate = new Date(s.date);
            return sessionDate.getDate() === day;
        });

        const dayPlanned = plannedWorkouts.filter(w => {
            const workoutDate = new Date(w.date);
            return workoutDate.getDate() === day;
        });

        // Apply classes based on day status
        if (currentDate.toDateString() === today.toDateString()) {
            dayDiv.classList.add('today');
        }
        
        if (daySessions.length > 0) {
            dayDiv.classList.add('has-workout');
        } else if (dayPlanned.length > 0) {
            dayDiv.classList.add('has-planned');
        }

        dayDiv.innerHTML = `
            <div class="calendar-day-number">${day}</div>
            <div class="calendar-day-content">
                ${daySessions.length > 0 ? '<i class="fas fa-check-circle calendar-day-indicator"></i>' : ''}
                ${dayPlanned.length > 0 ? '<i class="fas fa-clock calendar-day-indicator"></i>' : ''}
            </div>
        `;

        // Add click event
        dayDiv.addEventListener('click', () => {
            this.showDayDetails(currentDate, daySessions, dayPlanned);
        });

        return dayDiv;
    },

    showDayDetails(date, sessions, plannedWorkouts) {
        const modal = new bootstrap.Modal(document.getElementById('dayDetailsModal'));
        const title = document.getElementById('dayDetailsTitle');
        const content = document.getElementById('dayDetailsContent');
        
        title.textContent = `${date.getDate()} de ${this.getMonthName(date.getMonth())}`;
        
        let html = '';

        // Show completed sessions
        if (sessions.length > 0) {
            html += '<h6 class="mb-3"><i class="fas fa-check-circle text-success me-2"></i>Entrenamientos Completados</h6>';
            sessions.forEach(session => {
                html += `
                    <div class="card mb-2">
                        <div class="card-body py-2">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <strong>${session.routineName}</strong>
                                    <div class="small text-muted">
                                        ${session.duration || 0} min • ${session.calories || 0} cal
                                    </div>
                                </div>
                                <button class="btn btn-sm btn-outline-info" onclick="history.viewSessionDetails('${session.id}')">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }

        // Show planned workouts
        if (plannedWorkouts.length > 0) {
            html += '<h6 class="mb-3 mt-3"><i class="fas fa-clock text-warning me-2"></i>Entrenamientos Planificados</h6>';
            plannedWorkouts.forEach(workout => {
                const routine = dataManager.getRoutineById(workout.routineId);
                html += `
                    <div class="card mb-2">
                        <div class="card-body py-2">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <strong>${routine ? routine.name : 'Rutina no encontrada'}</strong>
                                    ${workout.time ? `<div class="small text-muted">Hora: ${workout.time}</div>` : ''}
                                    ${workout.notes ? `<div class="small text-muted">${workout.notes}</div>` : ''}
                                </div>
                                <div class="d-flex gap-1">
                                    <button class="btn btn-sm btn-success" onclick="calendar.startPlannedWorkout('${workout.id}')">
                                        <i class="fas fa-play"></i>
                                    </button>
                                    <button class="btn btn-sm btn-outline-danger" onclick="calendar.deletePlannedWorkout('${workout.id}')">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        }

        // Show empty state
        if (sessions.length === 0 && plannedWorkouts.length === 0) {
            html = `
                <div class="text-center py-4">
                    <i class="fas fa-calendar-alt fa-3x text-muted mb-3"></i>
                    <p class="text-muted">No hay entrenamientos registrados para este día</p>
                    <button class="btn btn-success btn-sm" onclick="calendar.planWorkoutForDate('${date.toISOString().split('T')[0]}')">
                        <i class="fas fa-plus me-1"></i>Planificar Entrenamiento
                    </button>
                </div>
            `;
        }

        content.innerHTML = html;
        modal.show();
    },

    planWorkoutForDate(date) {
        document.getElementById('workoutDate').value = date;
        const modal = new bootstrap.Modal(document.getElementById('planWorkoutModal'));
        modal.show();
        
        // Close day details modal
        const dayModal = bootstrap.Modal.getInstance(document.getElementById('dayDetailsModal'));
        if (dayModal) dayModal.hide();
    },

    populateRoutineDropdown() {
        const routines = dataManager.getRoutines();
        const select = document.getElementById('workoutRoutine');
        
        // Clear existing options except the first one
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }

        routines.forEach(routine => {
            const option = document.createElement('option');
            option.value = routine.id;
            option.textContent = routine.name;
            select.appendChild(option);
        });
    },

    savePlannedWorkout() {
        const date = document.getElementById('workoutDate').value;
        const routineId = document.getElementById('workoutRoutine').value;
        const time = document.getElementById('workoutTime').value;
        const notes = document.getElementById('workoutNotes').value;

        if (!date || !routineId) {
            app.showToast('Por favor completa todos los campos obligatorios', 'warning');
            return;
        }

        const plannedWorkout = {
            date: date,
            routineId: routineId,
            time: time,
            notes: notes
        };

        if (dataManager.savePlannedWorkout(plannedWorkout)) {
            app.showToast('Entrenamiento planificado exitosamente', 'success');
            this.renderCalendar();
            
            // Close modal and reset form
            const modal = bootstrap.Modal.getInstance(document.getElementById('planWorkoutModal'));
            modal.hide();
            document.getElementById('planWorkoutForm').reset();
            
            // Set today's date as default
            const today = new Date();
            document.getElementById('workoutDate').value = today.toISOString().split('T')[0];
        } else {
            app.showToast('Error al planificar el entrenamiento', 'danger');
        }
    },

    startPlannedWorkout(workoutId) {
        const workout = dataManager.getPlannedWorkouts().find(w => w.id === workoutId);
        if (!workout) return;

        localStorage.setItem('currentRoutineId', workout.routineId);
        window.location.href = 'train.html';
    },

    deletePlannedWorkout(workoutId) {
        app.confirmAction('¿Estás seguro de que quieres eliminar este entrenamiento planificado?', () => {
            if (dataManager.deletePlannedWorkout(workoutId)) {
                app.showToast('Entrenamiento planificado eliminado', 'success');
                this.renderCalendar();
                
                // Close modal if open
                const modal = bootstrap.Modal.getInstance(document.getElementById('dayDetailsModal'));
                if (modal) modal.hide();
            } else {
                app.showToast('Error al eliminar el entrenamiento planificado', 'danger');
            }
        });
    },

    getMonthName(monthIndex) {
        const monthNames = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ];
        return monthNames[monthIndex];
    }
};
