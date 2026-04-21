/**
 * App.js
 * Main Controller for DOM manipulation and View Routing
 */

const App = {
    currentView: 'dashboard-view',

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.applySettings();
        this.checkAuth();
        this.updateClock();
        setInterval(() => this.updateClock(), 60000);
    },

    cacheDOM() {
        this.nav = document.getElementById('top-nav');
        this.appWrapper = document.getElementById('app-wrapper');
        this.landingPage = document.getElementById('landing-page');
        this.authPage = document.getElementById('auth-page');

        this.navLinks = document.querySelectorAll('.nav-links li');
        this.sections = document.querySelectorAll('.view-section');

        this.modals = document.querySelectorAll('.modal');
        this.closeBtns = document.querySelectorAll('.close-modal, .close-modal-btn');
    },

    bindEvents() {
        this.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const targetId = e.currentTarget.getAttribute('data-target');
                this.switchView(targetId);

                this.navLinks.forEach(l => l.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        document.getElementById('theme-toggle').addEventListener('click', () => {
            const isDark = document.body.classList.toggle('dark-mode');
            document.body.classList.toggle('light-mode', !isDark);

            const settings = Store.getSettings();
            settings.darkMode = isDark;
            Store.saveSettings(settings);

            const darkToggle = document.getElementById('setting-darkmode');
            if (darkToggle) darkToggle.checked = isDark;
        });

        document.getElementById('btn-add-medicine').addEventListener('click', () => this.openMedicineModal());
        document.getElementById('btn-add-doctor').addEventListener('click', () => this.openContactModal('doctor'));
        document.getElementById('btn-add-emergency').addEventListener('click', () => this.openContactModal('emergency'));
        document.getElementById('btn-add-note').addEventListener('click', () => this.openNoteModal());

        this.closeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.classList.add('hidden');
                    modal.style.display = 'none';
                }
            });
        });

        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.add('hidden');
                e.target.style.display = 'none';
            }
        });

        document.getElementById('form-medicine').addEventListener('submit', this.handleMedicineSubmit.bind(this));
        document.getElementById('form-contact').addEventListener('submit', this.handleContactSubmit.bind(this));
        document.getElementById('form-note').addEventListener('submit', this.handleNoteSubmit.bind(this));
        document.getElementById('settings-form').addEventListener('submit', this.handleSettingsSubmit.bind(this));
        document.getElementById('auth-form').addEventListener('submit', this.handleAuthSubmit.bind(this));

        document.getElementById('btn-logout').addEventListener('click', () => {
            Store.logout();
            this.checkAuth();
            this.showAlert('Logged out successfully', 'success');
        });

        document.getElementById('btn-add-time').addEventListener('click', () => {
            const container = document.getElementById('med-times-container');
            const div = document.createElement('div');
            div.className = 'time-input-group';
            div.innerHTML = `
                <input type="time" class="med-time" required>
                <button type="button" class="btn-remove-time"><i class="fa-solid fa-xmark"></i></button>
            `;
            container.appendChild(div);

            div.querySelector('.btn-remove-time').addEventListener('click', (e) => {
                e.currentTarget.closest('.time-input-group').remove();
            });
        });

        const searchMed = document.getElementById('search-medicine');
        if (searchMed) searchMed.addEventListener('input', () => this.renderMedicines());

        const filterMed = document.getElementById('filter-medicine');
        if (filterMed) filterMed.addEventListener('change', () => this.renderMedicines());

        document.getElementById('btn-take-med').addEventListener('click', () => {
            if (!window.currentActiveReminder || !window.currentActiveReminder.med) {
                this.showAlert('Reminder data not found.', 'error');
                return;
            }

            const med = window.currentActiveReminder.med;
            const time = window.currentActiveReminder.time;

            Store.logHistory(med.id, time, 'taken');

            this.showAlert(`Recorded as Taken: ${med.name}`, 'success');

            const modal = document.getElementById('modal-reminder');
            modal.classList.add('hidden');
            modal.style.display = 'none';

            window.currentActiveReminder = null;

            this.renderDashboard();
            this.renderReports();
        });

        document.getElementById('btn-snooze-med').addEventListener('click', () => {
            if (!window.currentActiveReminder || !window.currentActiveReminder.med) {
                this.showAlert('Reminder data not found.', 'error');
                return;
            }

            const med = window.currentActiveReminder.med;
            const time = window.currentActiveReminder.time;

            Notifications.snooze(med, time);
            this.showAlert(`Snoozed ${med.name} for 10 minutes`, 'success');

            const modal = document.getElementById('modal-reminder');
            modal.classList.add('hidden');
            modal.style.display = 'none';

            window.currentActiveReminder = null;
        });

        document.getElementById('btn-skip-med').addEventListener('click', () => {
            if (!window.currentActiveReminder || !window.currentActiveReminder.med) {
                this.showAlert('Reminder data not found.', 'error');
                return;
            }

            const med = window.currentActiveReminder.med;
            const time = window.currentActiveReminder.time;

            Store.logHistory(med.id, time, 'skipped');

            this.showAlert(`Skipped: ${med.name}`, 'success');

            const modal = document.getElementById('modal-reminder');
            modal.classList.add('hidden');
            modal.style.display = 'none';

            window.currentActiveReminder = null;

            this.renderDashboard();
            this.renderReports();
        });
    },

    checkAuth() {
        const user = Store.getCurrentUser();
        if (user) {
            this.landingPage.classList.remove('active');
            this.authPage.classList.add('hidden');
            this.authPage.classList.remove('active');

            this.nav.classList.remove('hidden');
            this.appWrapper.classList.remove('hidden');

            document.getElementById('welcome-message').textContent = `Welcome, ${user.name.split(' ')[0]}!`;

            this.initData();
        } else {
            this.nav.classList.add('hidden');
            this.appWrapper.classList.add('hidden');

            this.landingPage.classList.add('active');
            this.authPage.classList.add('hidden');
            this.authPage.classList.remove('active');
        }
    },

    applySettings() {
        const settings = Store.getSettings();
        if (settings.darkMode) {
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
        } else {
            document.body.classList.remove('dark-mode');
            document.body.classList.add('light-mode');
        }
    },

    initData() {
        this.renderDashboard();
        this.renderMedicines();
        this.renderContacts();
        this.renderNotes();
        this.renderReports();
        this.renderSettings();
    },

    switchView(viewId) {
        this.sections.forEach(sec => sec.classList.remove('active'));
        document.getElementById(viewId).classList.add('active');
        this.currentView = viewId;

        if (viewId === 'dashboard-view') this.renderDashboard();
        if (viewId === 'reports-view') this.renderReports();
    },

    updateClock() {
        const settings = Store.getSettings();
        const display = document.getElementById('current-datetime');
        if (!display) return;

        const now = new Date();
        const options = {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: !(settings && settings.use24hr)
        };
        display.textContent = now.toLocaleDateString('en-US', options);
    },

    formatTime(timeStr) {
        const settings = Store.getSettings();
        if (settings && settings.use24hr) return timeStr;

        let [hour, min] = timeStr.split(':');
        let h = parseInt(hour);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12;
        return `${h}:${min} ${ampm}`;
    },

    handleAuthSubmit(e) {
        e.preventDefault();
        const email = document.getElementById('auth-email').value;
        const pass = document.getElementById('auth-password').value;
        const isSignup = !document.getElementById('signup-name-group').classList.contains('hidden');

        if (isSignup) {
            const name = document.getElementById('auth-name').value;
            if (Store.signup(name, email, pass)) {
                this.checkAuth();
                this.showAlert('Registration successful!', 'success');
            } else {
                this.showAlert('Email already exists.', 'error');
            }
        } else {
            if (Store.login(email, pass)) {
                this.checkAuth();
                this.showAlert('Logged in successfully!', 'success');
            } else {
                this.showAlert('Invalid email or password.', 'error');
            }
        }
    },

    renderDashboard() {
        const meds = Store.getMedicines();
        const history = Store.getHistory();
        const currentDateStr = new Date().toISOString().split('T')[0];

        let todayMeds = 0;
        let taken = 0;
        let missed = 0;
        let upcoming = 0;
        let timelineItems = [];

        meds.forEach(med => {
            if (med.start && med.start > currentDateStr) return;
            if (med.end && med.end < currentDateStr) return;

            if (med.times && med.times.length > 0) {
                med.times.forEach(t => {
                    todayMeds++;

                    const log = history.find(h =>
                        h.medId === med.id &&
                        h.time === t &&
                        h.loggedAt.startsWith(currentDateStr)
                    );

                    let status = 'pending';

                    if (log) {
                        status = log.status;
                        if (status === 'taken') taken++;
                        if (status === 'missed' || status === 'skipped') missed++;
                    } else {
                        const now = new Date();
                        const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                        if (currentStr > t) {
                            status = 'missed';
                            missed++;
                        } else {
                            upcoming++;
                        }
                    }

                    timelineItems.push({ time: t, med, status });
                });
            }
        });

        document.getElementById('stat-today').textContent = todayMeds;
        document.getElementById('stat-taken').textContent = taken;
        document.getElementById('stat-missed').textContent = missed;
        document.getElementById('stat-upcoming').textContent = upcoming;

        timelineItems.sort((a, b) => a.time.localeCompare(b.time));

        const container = document.getElementById('timeline-container');
        if (timelineItems.length === 0) {
            container.innerHTML = '<p class="empty-state text-center text-muted mt-4">No medicines scheduled for today.</p>';
        } else {
            container.innerHTML = timelineItems.map(item => `
                <div class="timeline-item" style="border-left-color: ${item.med.color || 'var(--primary-color)'}">
                    <div class="t-time">${this.formatTime(item.time)}</div>
                    <div class="t-details">
                        <h4>${item.med.name}</h4>
                        <p>${item.med.dosage} · ${item.med.instruction} food</p>
                    </div>
                    <div class="t-status status-${item.status}">
                        ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                    </div>
                </div>
            `).join('');
        }
    },

    renderMedicines() {
        const list = document.getElementById('medicine-list');
        if (!list) return;

        let meds = Store.getMedicines();

        const searchTxt = document.getElementById('search-medicine')?.value.toLowerCase() || '';
        const filterVal = document.getElementById('filter-medicine')?.value || 'all';
        const currentDateStr = new Date().toISOString().split('T')[0];

        meds = meds.filter(m => {
            const matchesSearch = m.name.toLowerCase().includes(searchTxt);
            let matchesFilter = true;

            if (filterVal === 'active') {
                matchesFilter = (!m.end || m.end >= currentDateStr);
            } else if (filterVal === 'completed') {
                matchesFilter = (m.end && m.end < currentDateStr);
            }

            return matchesSearch && matchesFilter;
        });

        if (meds.length === 0) {
            list.innerHTML = '<div class="card full-width text-center"><p class="text-muted">No medicines found. Click Add Medicine to start.</p></div>';
            return;
        }

        list.innerHTML = meds.map(med => {
            const iconMap = {
                tablet: 'fa-tablets',
                capsule: 'fa-capsules',
                syrup: 'fa-bottle-droplet',
                injection: 'fa-syringe',
                drops: 'fa-eye-dropper',
                cream: 'fa-pump-medical'
            };

            const iconClass = iconMap[med.type] || 'fa-pills';
            const timesHtml = (med.times || []).map(t => `<span class="time-badge">${this.formatTime(t)}</span>`).join('');

            return `
                <div class="med-card" style="border-top-color: ${med.color}">
                    <div class="med-card-header">
                        <div class="med-icon" style="background: ${med.color}">
                            <i class="fa-solid ${iconClass}"></i>
                        </div>
                        <div class="card-actions">
                            <button onclick="App.editMedicine('${med.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="App.deleteMedicine('${med.id}')" class="del-btn" title="Delete"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                    <div class="med-details">
                        <h3 class="mb-2">${med.name}</h3>
                        <p><strong>Dosage:</strong> ${med.dosage}</p>
                        <p><strong>Type:</strong> ${med.type.charAt(0).toUpperCase() + med.type.slice(1)}</p>
                        <p><strong>Instruction:</strong> ${med.instruction} food</p>
                        <p><strong>Duration:</strong> ${med.start} to ${med.end || 'Ongoing'}</p>
                    </div>
                    <div class="med-times">
                        ${timesHtml}
                    </div>
                </div>
            `;
        }).join('');
    },

    openMedicineModal(medId = null) {
        document.getElementById('form-medicine').reset();
        document.getElementById('med-id').value = '';
        document.getElementById('med-modal-title').textContent = 'Add Medicine';

        const container = document.getElementById('med-times-container');
        container.innerHTML = `
            <div class="time-input-group">
                <input type="time" class="med-time" required>
                <button type="button" class="btn-remove-time hidden"><i class="fa-solid fa-xmark"></i></button>
            </div>
        `;

        document.getElementById('med-start').value = new Date().toISOString().split('T')[0];

        if (medId) {
            const med = Store.getMedicines().find(m => m.id === medId);
            if (med) {
                document.getElementById('med-modal-title').textContent = 'Edit Medicine';
                document.getElementById('med-id').value = med.id;
                document.getElementById('med-name').value = med.name;
                document.getElementById('med-type').value = med.type;
                document.getElementById('med-dosage').value = med.dosage;
                document.getElementById('med-instruction').value = med.instruction;
                document.getElementById('med-start').value = med.start;
                document.getElementById('med-end').value = med.end || '';
                document.getElementById('med-notes').value = med.notes || '';

                const colorRadios = document.querySelectorAll('input[name="med-color"]');
                colorRadios.forEach(r => {
                    if (r.value === med.color) r.checked = true;
                });

                if (med.times && med.times.length > 0) {
                    container.innerHTML = '';
                    med.times.forEach((t, i) => {
                        const div = document.createElement('div');
                        div.className = 'time-input-group';
                        div.innerHTML = `
                            <input type="time" class="med-time" value="${t}" required>
                            <button type="button" class="btn-remove-time ${i === 0 ? 'hidden' : ''}">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        `;
                        container.appendChild(div);

                        div.querySelector('.btn-remove-time').addEventListener('click', (e) => {
                            e.currentTarget.closest('.time-input-group').remove();
                        });
                    });
                }
            }
        }

        const modal = document.getElementById('modal-medicine');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    },

    handleMedicineSubmit(e) {
        e.preventDefault();

        const timeInputs = document.querySelectorAll('.med-time');
        const times = Array.from(timeInputs).map(inp => inp.value).filter(v => v);

        if (times.length === 0) {
            this.showAlert('Please add at least one reminder time.', 'error');
            return;
        }

        const med = {
            id: document.getElementById('med-id').value || null,
            name: document.getElementById('med-name').value,
            type: document.getElementById('med-type').value,
            dosage: document.getElementById('med-dosage').value,
            instruction: document.getElementById('med-instruction').value,
            start: document.getElementById('med-start').value,
            end: document.getElementById('med-end').value,
            times,
            notes: document.getElementById('med-notes').value,
            color: document.querySelector('input[name="med-color"]:checked').value
        };

        Store.saveMedicine(med);

        const modal = document.getElementById('modal-medicine');
        modal.classList.add('hidden');
        modal.style.display = 'none';

        this.renderMedicines();
        this.renderDashboard();
        this.showAlert('Medicine saved successfully!', 'success');
    },

    editMedicine(id) {
        this.openMedicineModal(id);
    },

    deleteMedicine(id) {
        if (confirm('Are you sure you want to delete this medicine?')) {
            Store.deleteMedicine(id);
            this.renderMedicines();
            this.renderDashboard();
            this.showAlert('Medicine deleted.', 'success');
        }
    },

    renderContacts() {
        const renderList = (type, elementId) => {
            const list = document.getElementById(elementId);
            if (!list) return;

            const contacts = Store.getContacts(type);

            if (contacts.length === 0) {
                list.innerHTML = `<p class="text-muted">No ${type}s added yet.</p>`;
                return;
            }

            list.innerHTML = contacts.map(c => `
                <div class="contact-card">
                    <div class="contact-card-header">
                        <div class="contact-details">
                            <h3>${c.name}</h3>
                            ${c.specialty ? `<p class="text-primary"><strong>${type === 'doctor' ? 'Specialty' : 'Relation'}:</strong> ${c.specialty}</p>` : ''}
                        </div>
                        <div class="card-actions">
                            <button onclick="App.editContact('${type}', '${c.id}')"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="App.deleteContact('${type}', '${c.id}')" class="del-btn"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                    <div class="contact-details mt-2">
                        <p><i class="fa-solid fa-phone w-4 text-center mr-1"></i> ${c.phone}</p>
                        ${c.email ? `<p><i class="fa-solid fa-envelope w-4 text-center mr-1"></i> ${c.email}</p>` : ''}
                        ${c.address ? `<p><i class="fa-solid fa-location-dot w-4 text-center mr-1"></i> ${c.address}</p>` : ''}
                    </div>
                </div>
            `).join('');
        };

        renderList('doctor', 'doctors-list');
        renderList('emergency', 'emergency-list');
    },

    openContactModal(type, id = null) {
        document.getElementById('form-contact').reset();
        document.getElementById('contact-id').value = '';
        document.getElementById('contact-type').value = type;

        document.getElementById('contact-modal-title').textContent = `Add ${type === 'doctor' ? 'Doctor' : 'Emergency Contact'}`;

        const specLabel = document.querySelector('#contact-specialty-group label');
        if (specLabel) specLabel.textContent = type === 'doctor' ? 'Specialty' : 'Relation';

        if (id) {
            const contact = Store.getContacts(type).find(c => c.id === id);
            if (contact) {
                document.getElementById('contact-modal-title').textContent = `Edit ${type === 'doctor' ? 'Doctor' : 'Contact'}`;
                document.getElementById('contact-id').value = contact.id;
                document.getElementById('contact-name').value = contact.name;
                document.getElementById('contact-specialty').value = contact.specialty || '';
                document.getElementById('contact-phone').value = contact.phone;
                document.getElementById('contact-email').value = contact.email || '';
                document.getElementById('contact-address').value = contact.address || '';
                document.getElementById('contact-notes').value = contact.notes || '';
            }
        }

        const modal = document.getElementById('modal-contact');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    },

    handleContactSubmit(e) {
        e.preventDefault();

        const type = document.getElementById('contact-type').value;
        const contact = {
            id: document.getElementById('contact-id').value || null,
            name: document.getElementById('contact-name').value,
            specialty: document.getElementById('contact-specialty').value,
            phone: document.getElementById('contact-phone').value,
            email: document.getElementById('contact-email').value,
            address: document.getElementById('contact-address').value,
            notes: document.getElementById('contact-notes').value
        };

        Store.saveContact(type, contact);

        const modal = document.getElementById('modal-contact');
        modal.classList.add('hidden');
        modal.style.display = 'none';

        this.renderContacts();
        this.showAlert('Contact saved successfully', 'success');
    },

    editContact(type, id) {
        this.openContactModal(type, id);
    },

    deleteContact(type, id) {
        if (confirm('Delete this contact?')) {
            Store.deleteContact(type, id);
            this.renderContacts();
            this.showAlert('Contact deleted', 'success');
        }
    },

    renderNotes() {
        const list = document.getElementById('notes-list');
        if (!list) return;

        let notes = Store.getNotes();
        notes.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (notes.length === 0) {
            list.innerHTML = '<div class="card full-width text-center"><p class="text-muted">No health notes yet.</p></div>';
            return;
        }

        list.innerHTML = notes.map(n => `
            <div class="note-card card">
                <div class="flex-between mb-2 border-bottom pb-1">
                    <strong><i class="fa-regular fa-calendar"></i> ${n.date}</strong>
                    <div class="card-actions">
                        <button onclick="App.deleteNote('${n.id}')" class="del-btn"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
                <div class="med-details mt-2">
                    ${n.bp ? `<p><strong>BP:</strong> <span class="badge">${n.bp}</span></p>` : ''}
                    ${n.sugar ? `<p><strong>Sugar:</strong> <span class="badge">${n.sugar}</span></p>` : ''}
                    ${n.temp ? `<p><strong>Temp:</strong> <span class="badge">${n.temp}</span></p>` : ''}
                </div>
                <div class="mt-2 pt-2" style="border-top: 1px solid var(--border-color)">
                    <p class="text-main">${n.symptoms}</p>
                </div>
            </div>
        `).join('');
    },

    openNoteModal() {
        document.getElementById('form-note').reset();
        document.getElementById('note-id').value = '';
        document.getElementById('note-date').value = new Date().toISOString().split('T')[0];

        const modal = document.getElementById('modal-note');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
    },

    handleNoteSubmit(e) {
        e.preventDefault();

        const note = {
            id: document.getElementById('note-id').value || null,
            date: document.getElementById('note-date').value,
            bp: document.getElementById('note-bp').value,
            sugar: document.getElementById('note-sugar').value,
            temp: document.getElementById('note-temp').value,
            symptoms: document.getElementById('note-symptoms').value
        };

        Store.saveNote(note);

        const modal = document.getElementById('modal-note');
        modal.classList.add('hidden');
        modal.style.display = 'none';

        this.renderNotes();
        this.showAlert('Health note saved.', 'success');
    },

    deleteNote(id) {
        if (confirm('Delete this note?')) {
            Store.deleteNote(id);
            this.renderNotes();
            this.showAlert('Note deleted.', 'success');
        }
    },

    renderReports() {
        const meds = Store.getMedicines();
        const history = Store.getHistory();

        document.getElementById('report-total').textContent = meds.length;

        let taken = 0;
        let missed = 0;

        history.forEach(h => {
            if (h.status === 'taken') taken++;
            if (h.status === 'missed' || h.status === 'skipped') missed++;
        });

        const totalDosesLogged = taken + missed;
        const adherence = totalDosesLogged > 0 ? Math.round((taken / totalDosesLogged) * 100) : 0;

        document.getElementById('report-taken').textContent = taken;
        document.getElementById('report-missed').textContent = missed;
        document.getElementById('report-adherence').textContent = `${adherence}%`;

        const tbody = document.getElementById('history-table-body');
        if (tbody) {
            const sortedHistory = [...history].sort((a, b) => new Date(b.loggedAt) - new Date(a.loggedAt)).slice(0, 50);

            if (sortedHistory.length === 0) {
                tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No history recorded yet.</td></tr>';
            } else {
                tbody.innerHTML = sortedHistory.map(h => {
                    const m = meds.find(med => med.id === h.medId);
                    const mName = m ? m.name : 'Unknown Medicine';
                    const dt = new Date(h.loggedAt);
                    const formattedDate = `${dt.toLocaleDateString()} ${this.formatTime(h.time)}`;

                    let statusClass = 'text-muted';
                    if (h.status === 'taken') statusClass = 'text-success';
                    if (h.status === 'missed' || h.status === 'skipped') statusClass = 'text-danger';

                    return `
                        <tr>
                            <td>${formattedDate}</td>
                            <td><strong>${mName}</strong></td>
                            <td class="${statusClass}" style="text-transform: capitalize; font-weight: 600;">${h.status}</td>
                        </tr>
                    `;
                }).join('');
            }
        }
    },

    renderSettings() {
        const settings = Store.getSettings();
        if (!settings) return;

        document.getElementById('setting-notifications').checked = settings.notifications;
        document.getElementById('setting-sound').checked = settings.sound;
        document.getElementById('setting-darkmode').checked = settings.darkMode;
        document.getElementById('setting-24hr').checked = settings.use24hr;
    },

    handleSettingsSubmit(e) {
        e.preventDefault();

        const settings = {
            notifications: document.getElementById('setting-notifications').checked,
            sound: document.getElementById('setting-sound').checked,
            darkMode: document.getElementById('setting-darkmode').checked,
            use24hr: document.getElementById('setting-24hr').checked
        };

        Store.saveSettings(settings);
        this.applySettings();
        this.updateClock();
        this.renderDashboard();
        this.renderMedicines();

        if (settings.notifications) Notifications.requestPermission();

        this.showAlert('Settings saved successfully.', 'success');
    },

    showReminderModal(med, time) {
        window.currentActiveReminder = { med, time };

        document.getElementById('remind-med-name').textContent = med.name;
        document.getElementById('remind-med-dosage').textContent = med.dosage;
        document.getElementById('remind-med-instruction').textContent = `${med.instruction} food`;
        document.getElementById('remind-med-time').textContent = this.formatTime(time);

        const modal = document.getElementById('modal-reminder');
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
    },

    showAlert(msg, type = 'info') {
        const container = document.getElementById('alert-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let icon = 'fa-circle-info';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-circle-xmark';

        toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${msg}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
};

window.showAuth = function(mode) {
    document.getElementById('landing-page').classList.remove('active');
    document.getElementById('auth-page').classList.remove('hidden');
    document.getElementById('auth-page').classList.add('active');

    const isSignup = mode === 'signup';
    document.getElementById('signup-name-group').classList.toggle('hidden', !isSignup);
    document.getElementById('auth-subtitle').textContent = isSignup ? 'Create your account' : 'Welcome back! Please login.';
    document.getElementById('auth-submit-btn').textContent = isSignup ? 'Sign Up' : 'Login';

    document.getElementById('auth-toggle-text').innerHTML = isSignup
        ? 'Already have an account? <a href="#" onclick="showAuth(\'login\')">Login</a>'
        : 'Don\'t have an account? <a href="#" onclick="showAuth(\'signup\')">Sign up</a>';
};

window.toggleAuthMode = function() {
    const isHidden = document.getElementById('signup-name-group').classList.contains('hidden');
    window.showAuth(isHidden ? 'signup' : 'login');
};

window.showLanding = function() {
    document.getElementById('auth-page').classList.remove('active');
    document.getElementById('auth-page').classList.add('hidden');
    document.getElementById('landing-page').classList.add('active');
};

window.App = App;

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});