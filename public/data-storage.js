// Data Storage Utility for QHOP
// Uses localStorage with JSON fallback for persistence

class DataStorage {
    constructor() {
        this.storageKey = 'qhop_data';
        this.init();
    }

    init() {
        // Initialize data structure if it doesn't exist
        if (!localStorage.getItem(this.storageKey)) {
            const initialData = {
                bookings: [],
                services: [],
                therapists: [],
                availability: {},
                cancellationPolicies: {},
                lastUpdated: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(initialData));
        }
    }

    // Get all data
    getAll() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error reading storage:', error);
            return null;
        }
    }

    // Save all data
    saveAll(data) {
        try {
            data.lastUpdated = new Date().toISOString();
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving storage:', error);
            return false;
        }
    }

    // Bookings
    getBookings() {
        const data = this.getAll();
        return data?.bookings || [];
    }

    saveBooking(booking) {
        const data = this.getAll();
        if (!data) return false;
        
        const existingIndex = data.bookings.findIndex(b => b.id === booking.id);
        if (existingIndex >= 0) {
            data.bookings[existingIndex] = booking;
        } else {
            data.bookings.push(booking);
        }
        return this.saveAll(data);
    }

    updateBooking(bookingId, updates) {
        const data = this.getAll();
        if (!data) return false;
        
        const booking = data.bookings.find(b => b.id === bookingId);
        if (booking) {
            Object.assign(booking, updates, { updatedAt: new Date().toISOString() });
            return this.saveAll(data);
        }
        return false;
    }

    deleteBooking(bookingId) {
        const data = this.getAll();
        if (!data) return false;
        
        data.bookings = data.bookings.filter(b => b.id !== bookingId);
        return this.saveAll(data);
    }

    // Services
    getServices() {
        const data = this.getAll();
        return data?.services || [];
    }

    saveService(service) {
        const data = this.getAll();
        if (!data) return false;
        
        const existingIndex = data.services.findIndex(s => s.id === service.id);
        if (existingIndex >= 0) {
            data.services[existingIndex] = service;
        } else {
            data.services.push(service);
        }
        return this.saveAll(data);
    }

    // Therapists
    getTherapists() {
        const data = this.getAll();
        return data?.therapists || [];
    }

    saveTherapist(therapist) {
        const data = this.getAll();
        if (!data) return false;
        
        const existingIndex = data.therapists.findIndex(t => t.id === therapist.id);
        if (existingIndex >= 0) {
            data.therapists[existingIndex] = therapist;
        } else {
            data.therapists.push(therapist);
        }
        return this.saveAll(data);
    }

    // Availability
    getAvailability(serviceId, date) {
        const data = this.getAll();
        const key = `${serviceId}_${date}`;
        return data?.availability?.[key] || null;
    }

    saveAvailability(serviceId, date, slots) {
        const data = this.getAll();
        if (!data) return false;
        
        if (!data.availability) data.availability = {};
        const key = `${serviceId}_${date}`;
        data.availability[key] = {
            serviceId,
            date,
            slots,
            updatedAt: new Date().toISOString()
        };
        return this.saveAll(data);
    }

    // Cancellation Policies
    getCancellationPolicy(serviceId) {
        const data = this.getAll();
        return data?.cancellationPolicies?.[serviceId] || null;
    }

    saveCancellationPolicy(serviceId, policy) {
        const data = this.getAll();
        if (!data) return false;
        
        if (!data.cancellationPolicies) data.cancellationPolicies = {};
        data.cancellationPolicies[serviceId] = policy;
        return this.saveAll(data);
    }

    // Get next available slot for a service category
    getNextAvailableSlot(category) {
        const data = this.getAll();
        const bookings = data?.bookings || [];
        const services = data?.services || [];
        
        // Filter services by category
        const categoryServices = services.filter(s => s.category === category);
        if (categoryServices.length === 0) return null;

        // Get today and next 7 days
        const today = new Date();
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            dates.push(date.toISOString().split('T')[0]);
        }

        // Find first available slot
        for (const date of dates) {
            for (const service of categoryServices) {
                const key = `${service.id}_${date}`;
                const availability = data?.availability?.[key];
                
                if (availability && availability.slots) {
                    const availableSlot = availability.slots.find(slot => slot.available);
                    if (availableSlot) {
                        return {
                            date,
                            time: availableSlot.time,
                            service: service.name,
                            category
                        };
                    }
                }
            }
        }

        return null;
    }

    // Export data to JSON file
    exportToJSON() {
        const data = this.getAll();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qhop-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Import data from JSON file
    importFromJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (this.saveAll(data)) {
                        resolve(true);
                    } else {
                        reject(new Error('Failed to save imported data'));
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }
}

// Initialize global storage instance
window.QHopStorage = new DataStorage();

