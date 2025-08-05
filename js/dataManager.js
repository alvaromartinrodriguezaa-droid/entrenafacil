// Data management for localStorage with future server sync capability
const dataManager = {
    // Storage keys
    STORAGE_KEYS: {
        ROUTINES: 'entrena_routines',
        SESSIONS: 'entrena_sessions',
        PLANNED_WORKOUTS: 'entrena_planned',
        SETTINGS: 'entrena_settings'
    },

    // Initialize default settings
    init() {
        this.ensureDefaultSettings();
    },

    ensureDefaultSettings() {
        const settings = this.getSettings();
        if (!settings.initialized) {
            const defaultSettings = {
                initialized: true,
                sound: true,
                notifications: true,
                theme: 'auto',
                weeklyGoal: 3,
                defaultRestTime: 60,
                units: 'metric'
            };
            this.saveSettings(defaultSettings);
        }
    },

    // Generic storage methods
    saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            return false;
        }
    },

    loadFromStorage(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            return defaultValue;
        }
    },

    // Settings management
    getSettings() {
        return this.loadFromStorage(this.STORAGE_KEYS.SETTINGS, {});
    },

    saveSettings(settings) {
        return this.saveToStorage(this.STORAGE_KEYS.SETTINGS, settings);
    },

    updateSetting(key, value) {
        const settings = this.getSettings();
        settings[key] = value;
        return this.saveSettings(settings);
    },

    // Routines management
    getRoutines() {
        return this.loadFromStorage(this.STORAGE_KEYS.ROUTINES, []);
    },

    saveRoutine(routine) {
        const routines = this.getRoutines();
        const existingIndex = routines.findIndex(r => r.id === routine.id);
        
        if (existingIndex >= 0) {
            routines[existingIndex] = routine;
        } else {
            routine.id = routine.id || this.generateId();
            routine.createdAt = new Date().toISOString();
            routines.push(routine);
        }
        
        return this.saveToStorage(this.STORAGE_KEYS.ROUTINES, routines);
    },

    deleteRoutine(routineId) {
        const routines = this.getRoutines();
        const filtered = routines.filter(r => r.id !== routineId);
        return this.saveToStorage(this.STORAGE_KEYS.ROUTINES, filtered);
    },

    getRoutineById(routineId) {
        const routines = this.getRoutines();
        return routines.find(r => r.id === routineId);
    },

    // Sessions management
    getAllSessions() {
        return this.loadFromStorage(this.STORAGE_KEYS.SESSIONS, []);
    },

    saveSession(session) {
        const sessions = this.getAllSessions();
        session.id = session.id || this.generateId();
        session.date = session.date || new Date().toISOString();
        sessions.push(session);
        return this.saveToStorage(this.STORAGE_KEYS.SESSIONS, sessions);
    },

    deleteSession(sessionId) {
        const sessions = this.getAllSessions();
        const filtered = sessions.filter(s => s.id !== sessionId);
        return this.saveToStorage(this.STORAGE_KEYS.SESSIONS, filtered);
    },

    getSessionById(sessionId) {
        const sessions = this.getAllSessions();
        return sessions.find(s => s.id === sessionId);
    },

    getSessionsByDate(date) {
        const sessions = this.getAllSessions();
        const targetDate = new Date(date).toDateString();
        return sessions.filter(s => new Date(s.date).toDateString() === targetDate);
    },

    getSessionsByDateRange(startDate, endDate) {
        const sessions = this.getAllSessions();
        return sessions.filter(s => {
            const sessionDate = new Date(s.date);
            return sessionDate >= startDate && sessionDate <= endDate;
        });
    },

    getSessionsByRoutineId(routineId) {
        const sessions = this.getAllSessions();
        return sessions.filter(s => s.routineId === routineId);
    },

    // Planned workouts management
    getPlannedWorkouts() {
        return this.loadFromStorage(this.STORAGE_KEYS.PLANNED_WORKOUTS, []);
    },

    savePlannedWorkout(workout) {
        const planned = this.getPlannedWorkouts();
        workout.id = workout.id || this.generateId();
        workout.createdAt = new Date().toISOString();
        planned.push(workout);
        return this.saveToStorage(this.STORAGE_KEYS.PLANNED_WORKOUTS, planned);
    },

    deletePlannedWorkout(workoutId) {
        const planned = this.getPlannedWorkouts();
        const filtered = planned.filter(w => w.id !== workoutId);
        return this.saveToStorage(this.STORAGE_KEYS.PLANNED_WORKOUTS, filtered);
    },

    getPlannedWorkoutsByDate(date) {
        const planned = this.getPlannedWorkouts();
        const targetDate = new Date(date).toDateString();
        return planned.filter(w => new Date(w.date).toDateString() === targetDate);
    },

    // Statistics calculations
    getStats() {
        const sessions = this.getAllSessions();
        const routines = this.getRoutines();
        
        const totalWorkouts = sessions.length;
        const totalTime = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
        const totalCalories = sessions.reduce((sum, s) => sum + (s.calories || 0), 0);
        
        // Calculate streak
        const streak = this.calculateStreak(sessions);
        
        // Most used routine
        const routineUsage = sessions.reduce((acc, s) => {
            acc[s.routineId] = (acc[s.routineId] || 0) + 1;
            return acc;
        }, {});
        
        const mostUsedRoutineId = Object.keys(routineUsage).reduce((a, b) => 
            routineUsage[a] > routineUsage[b] ? a : b, null);
        
        const mostUsedRoutine = mostUsedRoutineId ? 
            routines.find(r => r.id === mostUsedRoutineId) : null;

        return {
            totalWorkouts,
            totalTime,
            totalCalories,
            streak,
            mostUsedRoutine,
            averageWorkoutTime: totalWorkouts > 0 ? Math.round(totalTime / totalWorkouts) : 0,
            workoutsThisWeek: this.getWorkoutsThisWeek(),
            workoutsThisMonth: this.getWorkoutsThisMonth()
        };
    },

    calculateStreak(sessions = null) {
        if (!sessions) sessions = this.getAllSessions();
        if (sessions.length === 0) return 0;
        
        const today = new Date();
        const sortedSessions = sessions
            .map(s => new Date(s.date))
            .sort((a, b) => b - a);
        
        let streak = 0;
        let currentDate = new Date(today);
        
        for (let sessionDate of sortedSessions) {
            const diffDays = Math.floor((currentDate - sessionDate) / (1000 * 60 * 60 * 24));
            
            if (diffDays === streak) {
                streak++;
                currentDate = new Date(sessionDate);
            } else if (diffDays > streak) {
                break;
            }
        }
        
        return streak;
    },

    getWorkoutsThisWeek() {
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);
        
        return this.getSessionsByDateRange(startOfWeek, endOfWeek).length;
    },

    getWorkoutsThisMonth() {
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        
        return this.getSessionsByDateRange(startOfMonth, endOfMonth).length;
    },

    // Data export/import
    exportData() {
        const data = {
            routines: this.getRoutines(),
            sessions: this.getAllSessions(),
            planned: this.getPlannedWorkouts(),
            settings: this.getSettings(),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        return JSON.stringify(data, null, 2);
    },

    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            // Validate data structure
            if (!data.routines || !Array.isArray(data.routines)) {
                throw new Error('Invalid data format: routines missing or invalid');
            }
            
            if (!data.sessions || !Array.isArray(data.sessions)) {
                throw new Error('Invalid data format: sessions missing or invalid');
            }
            
            // Backup current data
            const backup = {
                routines: this.getRoutines(),
                sessions: this.getAllSessions(),
                planned: this.getPlannedWorkouts(),
                settings: this.getSettings()
            };
            
            // Import data
            this.saveToStorage(this.STORAGE_KEYS.ROUTINES, data.routines);
            this.saveToStorage(this.STORAGE_KEYS.SESSIONS, data.sessions);
            
            if (data.planned) {
                this.saveToStorage(this.STORAGE_KEYS.PLANNED_WORKOUTS, data.planned);
            }
            
            if (data.settings) {
                this.saveToStorage(this.STORAGE_KEYS.SETTINGS, data.settings);
            }
            
            return { success: true, backup };
            
        } catch (error) {
            console.error('Error importing data:', error);
            return { success: false, error: error.message };
        }
    },

    // Utility functions
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Clear all data (for testing/reset)
    clearAllData() {
        Object.values(this.STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
        this.init(); // Reinitialize with defaults
    }
};

// Initialize data manager
dataManager.init();
