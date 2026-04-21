/**
 * Notifications.js
 * Handles time-checking loop and browser/UI notifications
 */

const Notifications = {
    intervalId: null,
    snoozedMeds: [],

    init() {
        this.requestPermission();
        this.startEngine();
    },

    requestPermission() {
        const settings = Store.getSettings();
        if (settings.notifications && "Notification" in window) {
            if (Notification.permission !== "granted" && Notification.permission !== "denied") {
                Notification.requestPermission();
            }
        }
    },

    startEngine() {
        if (this.intervalId) clearInterval(this.intervalId);

        this.intervalId = setInterval(() => this.checkReminders(), 30000);

        setTimeout(() => this.checkReminders(), 2000);
    },

    checkReminders() {
        if (!Store.getCurrentUser()) return;

        const now = new Date();
        const currentHours = String(now.getHours()).padStart(2, '0');
        const currentMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = `${currentHours}:${currentMinutes}`;
        const currentDate = now.toISOString().split('T')[0];

        const meds = Store.getMedicines();
        const history = Store.getHistory();

        meds.forEach(med => {
            if (med.start && med.start > currentDate) return;
            if (med.end && med.end < currentDate) return;

            const snoozedIndex = this.snoozedMeds.findIndex(s => s.medId === med.id);
            if (snoozedIndex > -1) {
                const snoozeTime = this.snoozedMeds[snoozedIndex].snoozeUntilTime;
                if (currentTime === snoozeTime) {
                    this.triggerNotification(med, snoozeTime, true);
                    this.snoozedMeds.splice(snoozedIndex, 1);
                }
                return;
            }

            if (med.times && med.times.includes(currentTime)) {
                const alreadyLogged = history.find(h =>
                    h.medId === med.id &&
                    h.time === currentTime &&
                    h.loggedAt.startsWith(currentDate)
                );

                if (!alreadyLogged) {
                    if (
                        window.currentActiveReminder &&
                        window.currentActiveReminder.med &&
                        window.currentActiveReminder.med.id === med.id &&
                        window.currentActiveReminder.time === currentTime
                    ) {
                        return;
                    }

                    this.triggerNotification(med, currentTime, false);
                }
            }
        });
    },

    triggerNotification(med, scheduledTime, isSnoozeCall) {
        const settings = Store.getSettings();

        if (settings.sound) {
            const audio = document.getElementById('alert-sound');
            if (audio) {
                audio.currentTime = 0;
                audio.play().catch(e => console.log("Audio play blocked by browser until user interaction.", e));
            }
        }

        if (settings.notifications && "Notification" in window && Notification.permission === "granted") {
            const notif = new Notification(`Time for Medicine: ${med.name}`, {
                body: `Dosage: ${med.dosage} | Instruction: ${med.instruction}`,
                icon: 'https://cdn-icons-png.flaticon.com/512/3022/3022586.png'
            });

            notif.onclick = function () {
                window.focus();
                notif.close();

                if (window.App && typeof window.App.showReminderModal === 'function') {
                    window.App.showReminderModal(med, scheduledTime);
                }
            };
        }

        if (window.App && typeof window.App.showReminderModal === 'function') {
            window.App.showReminderModal(med, scheduledTime);
        }
    },

    snooze(med, scheduledTime) {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 10);

        const snoozeHours = String(now.getHours()).padStart(2, '0');
        const snoozeMins = String(now.getMinutes()).padStart(2, '0');
        const snoozeStr = `${snoozeHours}:${snoozeMins}`;

        this.snoozedMeds = this.snoozedMeds.filter(s => s.medId !== med.id);
        this.snoozedMeds.push({
            medId: med.id,
            snoozeUntilTime: snoozeStr
        });

        console.log(`Snoozed ${med.name} until ${snoozeStr}`);
    }
};

window.Notifications = Notifications;
Notifications.init();