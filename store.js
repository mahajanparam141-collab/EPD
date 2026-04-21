/**
 * Store.js
 * Handles all LocalStorage interactions and state management
 */

const Store = {
    K_USERS: 'medicare_users',
    K_CURRENT_USER: 'medicare_curr_user',
    K_MEDS: 'medicare_medicines',
    K_HISTORY: 'medicare_history',
    K_DOCS: 'medicare_doctors',
    K_EMERGENCY: 'medicare_emergency',
    K_NOTES: 'medicare_notes',
    K_SETTINGS: 'medicare_settings',

    init() {
        if (!localStorage.getItem(this.K_SETTINGS)) {
            localStorage.setItem(this.K_SETTINGS, JSON.stringify({
                notifications: true,
                sound: true,
                darkMode: false,
                use24hr: false
            }));
        }

        if (!localStorage.getItem(this.K_USERS)) {
            this.seedDemoData();
        }
    },

    login(email, password) {
        const users = JSON.parse(localStorage.getItem(this.K_USERS) || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            localStorage.setItem(this.K_CURRENT_USER, JSON.stringify(user));
            return true;
        }
        return false;
    },

    signup(name, email, password) {
        const users = JSON.parse(localStorage.getItem(this.K_USERS) || '[]');
        if (users.find(u => u.email === email)) return false;

        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password
        };

        users.push(newUser);
        localStorage.setItem(this.K_USERS, JSON.stringify(users));
        localStorage.setItem(this.K_CURRENT_USER, JSON.stringify(newUser));
        return true;
    },

    logout() {
        localStorage.removeItem(this.K_CURRENT_USER);
    },

    getCurrentUser() {
        return JSON.parse(localStorage.getItem(this.K_CURRENT_USER));
    },

    _getUserData(key) {
        const user = this.getCurrentUser();
        if (!user) return [];
        const allData = JSON.parse(localStorage.getItem(key) || '{}');
        return allData[user.id] || [];
    },

    _saveUserData(key, data) {
        const user = this.getCurrentUser();
        if (!user) return;
        const allData = JSON.parse(localStorage.getItem(key) || '{}');
        allData[user.id] = data;
        localStorage.setItem(key, JSON.stringify(allData));
    },

    getMedicines() {
        return this._getUserData(this.K_MEDS);
    },

    saveMedicine(med) {
        const meds = this.getMedicines();

        if (med.id) {
            const idx = meds.findIndex(m => m.id === med.id);
            if (idx > -1) meds[idx] = med;
        } else {
            med.id = Date.now().toString();
            meds.push(med);
        }

        this._saveUserData(this.K_MEDS, meds);
    },

    deleteMedicine(id) {
        let meds = this.getMedicines();
        meds = meds.filter(m => m.id !== id);
        this._saveUserData(this.K_MEDS, meds);
    },

    getHistory() {
        return this._getUserData(this.K_HISTORY);
    },

    logHistory(medId, time, status) {
        const history = this.getHistory();
        const today = new Date().toISOString().split('T')[0];

        const existingIndex = history.findIndex(h =>
            h.medId === medId &&
            h.time === time &&
            h.loggedAt.startsWith(today)
        );

        const logData = {
            id: Date.now().toString(),
            medId,
            time,
            loggedAt: new Date().toISOString(),
            status
        };

        if (existingIndex > -1) {
            history[existingIndex] = { ...history[existingIndex], ...logData };
        } else {
            history.push(logData);
        }

        this._saveUserData(this.K_HISTORY, history);
    },

    getContacts(type) {
        return this._getUserData(type === 'doctor' ? this.K_DOCS : this.K_EMERGENCY);
    },

    saveContact(type, contact) {
        const key = type === 'doctor' ? this.K_DOCS : this.K_EMERGENCY;
        const contacts = this._getUserData(key);

        if (contact.id) {
            const idx = contacts.findIndex(c => c.id === contact.id);
            if (idx > -1) contacts[idx] = contact;
        } else {
            contact.id = Date.now().toString();
            contacts.push(contact);
        }

        this._saveUserData(key, contacts);
    },

    deleteContact(type, id) {
        const key = type === 'doctor' ? this.K_DOCS : this.K_EMERGENCY;
        let contacts = this._getUserData(key);
        contacts = contacts.filter(c => c.id !== id);
        this._saveUserData(key, contacts);
    },

    getNotes() {
        return this._getUserData(this.K_NOTES);
    },

    saveNote(note) {
        const notes = this.getNotes();

        if (note.id) {
            const idx = notes.findIndex(n => n.id === note.id);
            if (idx > -1) notes[idx] = note;
        } else {
            note.id = Date.now().toString();
            notes.push(note);
        }

        this._saveUserData(this.K_NOTES, notes);
    },

    deleteNote(id) {
        let notes = this.getNotes();
        notes = notes.filter(n => n.id !== id);
        this._saveUserData(this.K_NOTES, notes);
    },

    getSettings() {
        return JSON.parse(localStorage.getItem(this.K_SETTINGS));
    },

    saveSettings(settings) {
        localStorage.setItem(this.K_SETTINGS, JSON.stringify(settings));
    },

    seedDemoData() {
        const demoUser = {
            id: 'demo123',
            name: 'Demo User',
            email: 'demo@medicare.com',
            password: 'password123'
        };

        localStorage.setItem(this.K_USERS, JSON.stringify([demoUser]));

        const medsObj = {};
        const docsObj = {};
        const historyObj = {};

        medsObj[demoUser.id] = [
            {
                id: 'm1',
                name: 'Amoxicillin',
                type: 'capsule',
                dosage: '500mg',
                instruction: 'after',
                start: new Date().toISOString().split('T')[0],
                end: '',
                times: ['08:00', '20:00'],
                notes: 'Finish full course',
                color: '#3498db'
            }
        ];

        docsObj[demoUser.id] = [
            {
                id: 'd1',
                name: 'Dr. Sarah Connor',
                specialty: 'General Physician',
                phone: '555-0192',
                email: 'sarah.connor@clinic.com',
                address: '123 Health Ave',
                notes: 'Available Mon-Thu'
            }
        ];

        historyObj[demoUser.id] = [];

        localStorage.setItem(this.K_MEDS, JSON.stringify(medsObj));
        localStorage.setItem(this.K_DOCS, JSON.stringify(docsObj));
        localStorage.setItem(this.K_HISTORY, JSON.stringify(historyObj));
    }
};

window.Store = Store;
Store.init();