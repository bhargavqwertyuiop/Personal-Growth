// Personal Growth Dashboard JavaScript

// Global state and data management
class GrowthDashboard {
    constructor() {
        this.data = {
            habits: [],
            moods: [],
            achievements: [],
            stats: {
                totalHabitsCompleted: 0,
                currentStreak: 0,
                totalAchievements: 0,
                gardenLevel: 1,
                plantsCount: 0
            }
        };
        
        this.currentTab = 'dashboard';
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.renderDashboard();
        this.generateBackgroundStars();
        this.updateGarden();
        this.updateConstellation();
    }

    // Data persistence
    loadData() {
        const savedData = localStorage.getItem('growthDashboardData');
        if (savedData) {
            this.data = { ...this.data, ...JSON.parse(savedData) };
        }
        this.calculateStats();
    }

    saveData() {
        localStorage.setItem('growthDashboardData', JSON.stringify(this.data));
    }

    calculateStats() {
        const today = new Date().toDateString();
        
        // Calculate habits completed today
        const todayHabits = this.data.habits.filter(habit => 
            habit.completedDates && habit.completedDates.includes(today)
        );
        this.data.stats.totalHabitsCompleted = todayHabits.length;

        // Calculate streak (consecutive days with at least one habit completed)
        this.data.stats.currentStreak = this.calculateStreak();
        
        // Total achievements
        this.data.stats.totalAchievements = this.data.achievements.length;
        
        // Garden stats
        this.data.stats.plantsCount = Math.floor((this.data.stats.totalHabitsCompleted + this.data.achievements.length) / 2);
        this.data.stats.gardenLevel = Math.floor(this.data.stats.plantsCount / 5) + 1;
    }

    calculateStreak() {
        if (this.data.habits.length === 0) return 0;
        
        let streak = 0;
        let currentDate = new Date();
        
        // Check each day going backwards
        for (let i = 0; i < 30; i++) { // Check last 30 days max
            const dateStr = currentDate.toDateString();
            const hasCompletedHabit = this.data.habits.some(habit => 
                habit.completedDates && habit.completedDates.includes(dateStr)
            );
            
            if (hasCompletedHabit) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }
        
        return streak;
    }

    // Event listeners
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Modal event listeners
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeModal();
            }
        });

        // Form submissions
        document.getElementById('habit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addHabit();
        });

        document.getElementById('achievement-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addAchievement();
        });

        // Mood selection
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.logMood(e.currentTarget.dataset.mood, e.currentTarget.dataset.emoji);
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    // Tab management
    switchTab(tabName) {
        // Update active tab
        document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(tabName).classList.add('active');

        this.currentTab = tabName;

        // Render content based on tab
        switch(tabName) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'habits':
                this.renderHabits();
                break;
            case 'moods':
                this.renderMoodHistory();
                break;
            case 'achievements':
                this.renderAchievements();
                break;
            case 'garden':
                this.updateGarden();
                break;
            case 'constellation':
                this.updateConstellation();
                break;
        }
    }

    // Dashboard rendering
    renderDashboard() {
        // Update stats
        document.getElementById('habits-completed').textContent = this.data.stats.totalHabitsCompleted;
        document.getElementById('current-streak').textContent = this.data.stats.currentStreak;
        document.getElementById('total-achievements').textContent = this.data.stats.totalAchievements;

        // Update recent mood
        const recentMood = this.data.moods[this.data.moods.length - 1];
        if (recentMood) {
            document.getElementById('recent-mood').textContent = recentMood.emoji;
            document.getElementById('mood-date').textContent = this.formatDate(recentMood.date);
        }

        // Render progress chart
        this.renderProgressChart();
    }

    renderProgressChart() {
        const canvas = document.getElementById('progressChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Generate data for last 7 days
        const days = [];
        const habitsData = [];
        const moodsData = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toDateString();
            
            days.push(date.toLocaleDateString('en', { weekday: 'short' }));
            
            // Count habits completed on this day
            const habitsCompleted = this.data.habits.filter(habit => 
                habit.completedDates && habit.completedDates.includes(dateStr)
            ).length;
            habitsData.push(habitsCompleted);

            // Get mood score for this day (convert mood to number)
            const dayMood = this.data.moods.find(mood => 
                new Date(mood.date).toDateString() === dateStr
            );
            const moodScore = dayMood ? this.getMoodScore(dayMood.mood) : 0;
            moodsData.push(moodScore);
        }

        // Draw chart
        this.drawChart(ctx, canvas, days, habitsData, moodsData);
    }

    drawChart(ctx, canvas, labels, habitsData, moodsData) {
        const padding = 40;
        const chartWidth = canvas.width - 2 * padding;
        const chartHeight = canvas.height - 2 * padding;
        
        // Find max values for scaling
        const maxHabits = Math.max(...habitsData, 1);
        const maxMood = 6; // Max mood score

        // Draw grid
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        
        // Vertical grid lines
        for (let i = 0; i <= 6; i++) {
            const x = padding + (i * chartWidth / 6);
            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, padding + chartHeight);
            ctx.stroke();
        }

        // Horizontal grid lines
        for (let i = 0; i <= 4; i++) {
            const y = padding + (i * chartHeight / 4);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(padding + chartWidth, y);
            ctx.stroke();
        }

        // Draw habits line
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < habitsData.length; i++) {
            const x = padding + (i * chartWidth / 6);
            const y = padding + chartHeight - (habitsData[i] / maxHabits * chartHeight);
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // Draw mood line
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < moodsData.length; i++) {
            const x = padding + (i * chartWidth / 6);
            const y = padding + chartHeight - (moodsData[i] / maxMood * chartHeight);
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // Draw labels
        ctx.fillStyle = '#6b7280';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        
        for (let i = 0; i < labels.length; i++) {
            const x = padding + (i * chartWidth / 6);
            ctx.fillText(labels[i], x, canvas.height - 10);
        }

        // Draw legend
        ctx.textAlign = 'left';
        ctx.fillStyle = '#4ade80';
        ctx.fillText('● Habits', 10, 20);
        ctx.fillStyle = '#f472b6';
        ctx.fillText('● Mood', 80, 20);
    }

    getMoodScore(mood) {
        const moodScores = {
            'amazing': 6,
            'happy': 5,
            'good': 4,
            'neutral': 3,
            'low': 2,
            'sad': 1
        };
        return moodScores[mood] || 0;
    }

    // Habit management
    renderHabits() {
        const container = document.getElementById('habits-list');
        container.innerHTML = '';

        if (this.data.habits.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: rgba(255,255,255,0.7);">
                    <i class="fas fa-plus-circle" style="font-size: 3rem; margin-bottom: 1rem; display: block;"></i>
                    <p style="font-size: 1.2rem; margin-bottom: 0.5rem;">No habits yet</p>
                    <p>Add your first habit to start tracking your progress!</p>
                </div>
            `;
            return;
        }

        this.data.habits.forEach((habit, index) => {
            const today = new Date().toDateString();
            const isCompletedToday = habit.completedDates && habit.completedDates.includes(today);
            const streak = this.calculateHabitStreak(habit);

            const habitElement = document.createElement('div');
            habitElement.className = 'habit-item';
            habitElement.innerHTML = `
                <div class="habit-info">
                    <div class="habit-name">${habit.name}</div>
                    <div class="habit-category">${habit.category}</div>
                    <div class="habit-streak">${streak} day streak</div>
                </div>
                <div class="habit-actions">
                    <button class="habit-complete-btn ${isCompletedToday ? 'completed' : ''}" 
                            onclick="dashboard.toggleHabit(${index})">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="habit-delete-btn" onclick="dashboard.deleteHabit(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            container.appendChild(habitElement);
        });
    }

    calculateHabitStreak(habit) {
        if (!habit.completedDates || habit.completedDates.length === 0) return 0;
        
        let streak = 0;
        let currentDate = new Date();
        
        for (let i = 0; i < 30; i++) {
            const dateStr = currentDate.toDateString();
            if (habit.completedDates.includes(dateStr)) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }
        
        return streak;
    }

    addHabit() {
        const name = document.getElementById('habit-name').value.trim();
        const category = document.getElementById('habit-category').value;

        if (!name) return;

        const habit = {
            id: Date.now(),
            name,
            category,
            createdDate: new Date().toISOString(),
            completedDates: []
        };

        this.data.habits.push(habit);
        this.saveData();
        this.calculateStats();
        this.closeModal();
        this.renderHabits();
        this.showSuccessMessage('Habit added successfully!');

        // Reset form
        document.getElementById('habit-form').reset();
    }

    toggleHabit(index) {
        const habit = this.data.habits[index];
        const today = new Date().toDateString();

        if (!habit.completedDates) {
            habit.completedDates = [];
        }

        const completedIndex = habit.completedDates.indexOf(today);
        if (completedIndex > -1) {
            // Remove completion
            habit.completedDates.splice(completedIndex, 1);
        } else {
            // Add completion
            habit.completedDates.push(today);
        }

        this.saveData();
        this.calculateStats();
        this.renderHabits();
        this.renderDashboard();
        this.updateGarden();
        this.updateConstellation();
    }

    deleteHabit(index) {
        if (confirm('Are you sure you want to delete this habit?')) {
            this.data.habits.splice(index, 1);
            this.saveData();
            this.calculateStats();
            this.renderHabits();
            this.renderDashboard();
            this.showSuccessMessage('Habit deleted successfully!');
        }
    }

    // Mood tracking
    logMood(mood, emoji) {
        const today = new Date().toDateString();
        
        // Remove existing mood for today
        this.data.moods = this.data.moods.filter(m => 
            new Date(m.date).toDateString() !== today
        );

        // Add new mood
        this.data.moods.push({
            id: Date.now(),
            mood,
            emoji,
            date: new Date().toISOString()
        });

        this.saveData();
        this.renderMoodHistory();
        this.renderDashboard();
        this.updateConstellation();
        this.showSuccessMessage(`Mood logged: ${emoji}`);

        // Update UI
        document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelector(`[data-mood="${mood}"]`).classList.add('selected');
    }

    logMoodQuick() {
        this.switchTab('moods');
    }

    renderMoodHistory() {
        const container = document.getElementById('mood-timeline');
        container.innerHTML = '';

        if (this.data.moods.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: #6b7280;">
                    <p>No mood entries yet. Start by selecting your mood above!</p>
                </div>
            `;
            return;
        }

        // Show last 14 days
        const recentMoods = this.data.moods
            .slice(-14)
            .reverse();

        recentMoods.forEach(mood => {
            const moodElement = document.createElement('div');
            moodElement.className = 'mood-entry';
            moodElement.innerHTML = `
                <div class="mood-entry-emoji">${mood.emoji}</div>
                <div class="mood-entry-date">${this.formatDate(mood.date)}</div>
            `;
            container.appendChild(moodElement);
        });
    }

    // Achievement management
    renderAchievements() {
        const container = document.getElementById('achievements-list');
        container.innerHTML = '';

        if (this.data.achievements.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: rgba(255,255,255,0.7);">
                    <i class="fas fa-trophy" style="font-size: 3rem; margin-bottom: 1rem; display: block;"></i>
                    <p style="font-size: 1.2rem; margin-bottom: 0.5rem;">No achievements yet</p>
                    <p>Add your first achievement to celebrate your progress!</p>
                </div>
            `;
            return;
        }

        this.data.achievements
            .slice()
            .reverse()
            .forEach((achievement, index) => {
                const achievementElement = document.createElement('div');
                achievementElement.className = 'achievement-item';
                achievementElement.innerHTML = `
                    <div class="achievement-header">
                        <div class="achievement-icon">
                            <i class="fas fa-trophy"></i>
                        </div>
                        <div class="achievement-title">${achievement.title}</div>
                    </div>
                    <div class="achievement-description">${achievement.description || ''}</div>
                    <div class="achievement-date">${this.formatDate(achievement.date)}</div>
                `;
                container.appendChild(achievementElement);
            });
    }

    addAchievement() {
        const title = document.getElementById('achievement-title').value.trim();
        const description = document.getElementById('achievement-description').value.trim();

        if (!title) return;

        const achievement = {
            id: Date.now(),
            title,
            description,
            date: new Date().toISOString()
        };

        this.data.achievements.push(achievement);
        this.saveData();
        this.calculateStats();
        this.closeModal();
        this.renderAchievements();
        this.updateGarden();
        this.updateConstellation();
        this.showSuccessMessage('Achievement added! 🎉');

        // Reset form
        document.getElementById('achievement-form').reset();
    }

    // Garden visualization
    updateGarden() {
        const container = document.getElementById('garden-plants');
        container.innerHTML = '';

        // Update stats
        document.getElementById('garden-level').textContent = this.data.stats.gardenLevel;
        document.getElementById('plants-count').textContent = this.data.stats.plantsCount;

        // Generate plants based on progress
        for (let i = 0; i < this.data.stats.plantsCount; i++) {
            this.createPlant(container, i);
        }
    }

    createPlant(container, index) {
        const plant = document.createElement('div');
        plant.className = 'plant';
        
        const height = 30 + Math.random() * 40; // Random height
        const flowerColors = ['#ff6b9d', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b', '#eb4d4b'];
        const flowerColor = flowerColors[index % flowerColors.length];

        plant.innerHTML = `
            <div class="plant-flower" style="background: ${flowerColor};"></div>
            <div class="plant-leaves">
                <div class="leaf"></div>
                <div class="leaf"></div>
            </div>
            <div class="plant-stem" style="height: ${height}px;"></div>
        `;

        container.appendChild(plant);
    }

    // Constellation visualization
    generateBackgroundStars() {
        const container = document.getElementById('night-sky');
        
        // Clear existing background stars
        const existingStars = container.querySelectorAll('.star:not(.achievement-star):not(.habit-star):not(.mood-star)');
        existingStars.forEach(star => star.remove());

        // Generate background stars
        for (let i = 0; i < 50; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 100 + '%';
            star.style.animationDelay = Math.random() * 3 + 's';
            
            if (Math.random() > 0.8) {
                star.classList.add('large');
            }
            
            container.appendChild(star);
        }
    }

    updateConstellation() {
        const container = document.getElementById('night-sky');
        
        // Remove existing achievement/progress stars
        const existingProgressStars = container.querySelectorAll('.achievement-star, .habit-star, .mood-star');
        existingProgressStars.forEach(star => star.remove());

        // Add achievement stars
        this.data.achievements.forEach((achievement, index) => {
            const star = document.createElement('div');
            star.className = 'star large completed achievement-star';
            star.style.left = (20 + (index % 8) * 10) + '%';
            star.style.top = (20 + Math.floor(index / 8) * 15) + '%';
            star.title = achievement.title;
            container.appendChild(star);
        });

        // Add habit milestone stars
        this.data.habits.forEach((habit, index) => {
            if (habit.completedDates && habit.completedDates.length >= 7) { // 7+ day habit
                const star = document.createElement('div');
                star.className = 'star large habit habit-star';
                star.style.left = (60 + (index % 6) * 8) + '%';
                star.style.top = (30 + Math.floor(index / 6) * 12) + '%';
                star.title = `${habit.name} - ${habit.completedDates.length} days`;
                container.appendChild(star);
            }
        });

        // Add mood streak stars
        const moodStreak = this.calculateMoodStreak();
        for (let i = 0; i < Math.floor(moodStreak / 3); i++) {
            const star = document.createElement('div');
            star.className = 'star large mood mood-star';
            star.style.left = (15 + (i % 10) * 7) + '%';
            star.style.top = (70 + Math.floor(i / 10) * 10) + '%';
            star.title = `Mood streak: ${moodStreak} days`;
            container.appendChild(star);
        }
    }

    calculateMoodStreak() {
        if (this.data.moods.length === 0) return 0;
        
        let streak = 0;
        let currentDate = new Date();
        
        for (let i = 0; i < 30; i++) {
            const dateStr = currentDate.toDateString();
            const hasMood = this.data.moods.some(mood => 
                new Date(mood.date).toDateString() === dateStr
            );
            
            if (hasMood) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }
        
        return streak;
    }

    // Modal management
    openAddHabitModal() {
        this.openModal('add-habit-modal');
    }

    openAddAchievementModal() {
        this.openModal('add-achievement-modal');
    }

    openModal(modalId) {
        document.getElementById('modal-overlay').classList.add('active');
        
        // Hide all modals first
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        
        // Show target modal
        document.getElementById(modalId).style.display = 'block';
    }

    closeModal() {
        document.getElementById('modal-overlay').classList.remove('active');
        
        // Reset forms
        document.getElementById('habit-form').reset();
        document.getElementById('achievement-form').reset();
    }

    // Utility functions
    formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const diffTime = today.getTime() - date.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        
        return date.toLocaleDateString();
    }

    showSuccessMessage(message) {
        // Create toast notification
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #4ade80, #22c55e);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            z-index: 10000;
            font-weight: 500;
            animation: slideInRight 0.3s ease;
        `;
        toast.textContent = message;
        
        // Add animation styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(toast);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Global functions for HTML onclick events
let dashboard;

function openAddHabitModal() {
    dashboard.openAddHabitModal();
}

function openAddAchievementModal() {
    dashboard.openAddAchievementModal();
}

function closeModal() {
    dashboard.closeModal();
}

function logMoodQuick() {
    dashboard.logMoodQuick();
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new GrowthDashboard();
    
    // Add some demo data for new users
    if (dashboard.data.habits.length === 0 && dashboard.data.achievements.length === 0) {
        // Add sample data for demonstration
        dashboard.data.habits = [
            {
                id: 1,
                name: "Drink 8 glasses of water",
                category: "health",
                createdDate: new Date().toISOString(),
                completedDates: [new Date().toDateString()]
            },
            {
                id: 2,
                name: "Read for 30 minutes",
                category: "learning",
                createdDate: new Date().toISOString(),
                completedDates: []
            }
        ];
        
        dashboard.data.achievements = [
            {
                id: 1,
                title: "Started Your Growth Journey",
                description: "Welcome to your personal growth dashboard! This is where your journey begins.",
                date: new Date().toISOString()
            }
        ];
        
        dashboard.data.moods = [
            {
                id: 1,
                mood: "happy",
                emoji: "😊",
                date: new Date().toISOString()
            }
        ];
        
        dashboard.calculateStats();
        dashboard.saveData();
        dashboard.renderDashboard();
        dashboard.updateGarden();
        dashboard.updateConstellation();
    }
});