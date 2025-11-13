const { useState, useEffect, useCallback, useMemo, useRef } = React;

// Safe configuration access with fallbacks
const getConfig = () => window.QHopConfig || {};
const getUtils = () => window.QHopUtils || {};

const API_CONFIG = getConfig().API_CONFIG || { baseURL: window.location.origin };
const appSettings = getConfig().appSettings || { 
    hotelName: "Elmshire Hotel",
    hotelLogo: "https://icon-library.com/images/hotel-icon-png/hotel-icon-png-22.jpg",
    supportedLanguages: ["en"]
};
const serviceZones = getConfig().serviceZones || [];
const baseServiceZones = serviceZones;
const paymentConfig = getConfig().paymentConfig || {
    taxRate: 0.10,
    serviceFeeFixed: 3.50,
    serviceFeePercent: 0
};

// Safe utility access
const t = (key, lang = 'en') => getUtils().t ? getUtils().t(key, lang) : key;
const formatPrice = (amount) => getUtils().formatPrice ? getUtils().formatPrice(amount) : `$${amount.toFixed(2)}`;
const calculateTotal = (subtotal) => getUtils().calculateTotal ? getUtils().calculateTotal(subtotal) : {
    subtotal, tax: subtotal * 0.10, serviceFee: 3.50, total: subtotal * 1.10 + 3.50
};
const isMenuAvailable = (schedule) => getUtils().isMenuAvailable ? getUtils().isMenuAvailable(schedule) : true;
const getNextMenuAvailability = (schedule) => getUtils().getNextAvailability ? getUtils().getNextAvailability(schedule) : null;

const parseGuestToken = (token) => {
    if (!token) return null;
    try {
        const decoded = JSON.parse(atob(token));
        if (!decoded.room) return null;

        const name = decoded.name || decoded.guestName || `Guest ${decoded.room}`;
        const lastName = decoded.lastName || (name.split(' ').slice(-1)[0] || '');

        return {
            id: decoded.id || `G-${decoded.room}`,
            name,
            lastName,
            room: decoded.room,
            email: decoded.email || '',
            preferences: decoded.preferences || { language: 'en', dietary: [], allergies: [] },
            isTokenGuest: true
        };
    } catch (error) {
        console.error('Failed to parse guest token', error);
        return null;
    }
};

const storage = getUtils().storage || {
    set: (key, value) => localStorage.setItem(`qhop_${key}`, JSON.stringify(value)),
    get: (key) => {
        const value = localStorage.getItem(`qhop_${key}`);
        return value ? JSON.parse(value) : null;
    },
    remove: (key) => localStorage.removeItem(`qhop_${key}`)
};
const getCurrentLocation = () => getUtils().getCurrentLocation ? getUtils().getCurrentLocation() : Promise.reject('Geolocation not available');
// Error Boundary Component
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('QHop Error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ 
                    padding: '2rem', 
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #fef4e6 0%, #fff8f0 100%)',
                    minHeight: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center'
                }}>
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⚠️</div>
                    <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>Something went wrong</h1>
                    <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
                        We're having trouble loading the application.
                    </p>
                    <button 
                        onClick={() => window.location.reload()}
                        style={{
                            background: '#2563eb',
                            color: 'white',
                            border: 'none',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '1rem'
                        }}
                    >
                        Reload Application
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
class APIService {
    static async request(endpoint, options = {}) {
        const url = `${API_CONFIG.baseURL}${endpoint}`;
        const config = {
            ...options,
            headers: { 'Content-Type': 'application/json', ...options.headers }
        };
        
        try {
            const response = await fetch(url, config);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: error.message };
        }
    }

    static get(endpoint) { return this.request(endpoint, { method: 'GET' }); }
    static post(endpoint, data) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(data) }); }
    static put(endpoint, data) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(data) }); }
    static patch(endpoint, data) { return this.request(endpoint, { method: 'PATCH', body: JSON.stringify(data) }); }
    static delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); }
}

// ====================
// MOCK DATA SERVICE
// ====================
class MockDataService {
    static generateCategories() {
        return [
            { id: 'breakfast', name: 'Breakfast', icon: '☀️', schedule: 'breakfast' },
            { id: 'lunch', name: 'Lunch', icon: '🍽️', schedule: 'lunch' },
            { id: 'dinner', name: 'Dinner', icon: '🌙', schedule: 'dinner' },
            { id: 'drinks', name: 'Drinks', icon: '🍹', schedule: 'drinks' },
            { id: 'desserts', name: 'Desserts', icon: '🍰', schedule: 'allDay' }
        ];
    }

    static generateMenuItems() {
        return [
            { id: '1', name: 'Classic Breakfast', description: 'Eggs, bacon, toast, coffee', price: 18.50, image: '🍳', categoryId: 'breakfast', allergens: [], dietary: ['High Protein'], preparationTime: 15, nutritionalInfo: { calories: 450, protein: 25, carbs: 35, fat: 20 }, stockLevel: 50, available: true },
            { id: '2', name: 'Fresh Fruit Bowl', description: 'Seasonal fruits with honey yogurt', price: 12.00, image: '🥗', categoryId: 'breakfast', allergens: ['Dairy'], dietary: ['Vegetarian', 'Gluten Free'], preparationTime: 10, nutritionalInfo: { calories: 250, protein: 8, carbs: 45, fat: 5 }, stockLevel: 30, available: true },
            { id: '3', name: 'Grilled Salmon', description: 'Atlantic salmon with vegetables', price: 32.00, image: '🐟', categoryId: 'lunch', allergens: ['Fish'], dietary: ['High Protein', 'Gluten Free'], preparationTime: 25, nutritionalInfo: { calories: 520, protein: 42, carbs: 18, fat: 28 }, stockLevel: 15, available: true },
            { id: '4', name: 'Caesar Salad', description: 'Romaine, parmesan, croutons', price: 16.00, image: '🥬', categoryId: 'lunch', allergens: ['Dairy', 'Gluten'], dietary: ['Vegetarian'], preparationTime: 12, nutritionalInfo: { calories: 380, protein: 12, carbs: 28, fat: 24 }, stockLevel: 25, available: true },
            { id: '5', name: 'Ribeye Steak', description: '12oz premium cut with sides', price: 48.00, image: '🥩', categoryId: 'dinner', allergens: [], dietary: ['High Protein'], preparationTime: 30, nutritionalInfo: { calories: 680, protein: 52, carbs: 15, fat: 45 }, stockLevel: 8, available: true },
            { id: '6', name: 'Pasta Primavera', description: 'Fresh vegetables in garlic sauce', price: 24.00, image: '🍝', categoryId: 'dinner', allergens: ['Gluten', 'Dairy'], dietary: ['Vegetarian'], preparationTime: 20, nutritionalInfo: { calories: 520, protein: 18, carbs: 68, fat: 18 }, stockLevel: 20, available: true },
            { id: '7', name: 'Mojito', description: 'Rum, mint, lime, soda', price: 14.00, image: '🍹', categoryId: 'drinks', allergens: [], dietary: [], preparationTime: 8, stockLevel: 100, available: true },
            { id: '8', name: 'Fresh Orange Juice', description: 'Freshly squeezed', price: 8.00, image: '🍊', categoryId: 'drinks', allergens: [], dietary: ['Vegan', 'Gluten Free'], preparationTime: 5, stockLevel: 50, available: true },
            { id: '9', name: 'Chocolate Lava Cake', description: 'Warm chocolate cake with ice cream', price: 12.00, image: '🍫', categoryId: 'desserts', allergens: ['Dairy', 'Gluten', 'Eggs'], dietary: [], preparationTime: 15, nutritionalInfo: { calories: 580, protein: 8, carbs: 72, fat: 32 }, stockLevel: 12, available: true },
            { id: '10', name: 'Tiramisu', description: 'Classic Italian dessert', price: 10.00, image: '🍰', categoryId: 'desserts', allergens: ['Dairy', 'Gluten', 'Eggs'], dietary: [], preparationTime: 5, nutritionalInfo: { calories: 450, protein: 7, carbs: 48, fat: 24 }, stockLevel: 18, available: true }
        ];
    }

    static generateSpaServices() {
        return [
            { id: 's1', name: 'Swedish Massage', description: 'Full body relaxation massage', price: 120, duration: 60, image: '💆', benefits: ['Stress relief', 'Muscle relaxation', 'Improved circulation'], therapists: ['t1', 't2', 't3'], category: 'massage' },
            { id: 's2', name: 'Deep Tissue Massage', description: 'Therapeutic deep muscle treatment', price: 140, duration: 75, image: '💪', benefits: ['Pain relief', 'Tension release', 'Posture improvement'], therapists: ['t2', 't3'], category: 'massage' },
            { id: 's3', name: 'Facial Treatment', description: 'Rejuvenating facial therapy', price: 90, duration: 50, image: '🧖', benefits: ['Skin hydration', 'Anti-aging', 'Deep cleansing'], therapists: ['t4', 't5'], category: 'facial' },
            { id: 's4', name: 'Yoga Class', description: 'Guided yoga session', price: 35, duration: 60, image: '🧘', benefits: ['Flexibility', 'Mindfulness', 'Core strength'], therapists: ['t6'], category: 'fitness' },
            { id: 's5', name: 'Personal Training', description: 'One-on-one fitness session', price: 80, duration: 60, image: '🏋️', benefits: ['Custom workout', 'Goal tracking', 'Expert guidance'], therapists: ['t7', 't8'], category: 'fitness' }
        ];
    }

    static generateTimeSlots(date) {
        const slots = [];
        for (let hour = 9; hour <= 20; hour++) {
            for (let min of [0, 30]) {
                const time = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
                slots.push({ time, available: Math.random() > 0.3 });
            }
        }
        return slots;
    }
}
function addToCalendar(order) {
    if (!order) return;
    
    try {
    const startDate = new Date(order.createdAt);
    const endDate = new Date(startDate.getTime() + (order.estimatedTime || 30) * 60000);
        
        // Format dates for iCal (YYYYMMDDTHHMMSSZ)
        const formatICS = (date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };
    
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//QHOP//Elmshire Hotel//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:qhop-order-${order.id}@elmshirehotel.com
DTSTAMP:${formatICS(new Date())}
DTSTART:${formatICS(startDate)}
DTEND:${formatICS(endDate)}
SUMMARY:Order ${order.id} from ${appSettings.hotelName}
DESCRIPTION:Order ID: ${order.id}\\nItems: ${order.items?.map(item => `${item.name} x${item.quantity}`).join(', ') || 'N/A'}\\nTotal: ${formatPrice(order.total)}
LOCATION:${appSettings.hotelName}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;
    
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `order-${order.id}.ics`;
        document.body.appendChild(link);
    link.click();
        document.body.removeChild(link);
    URL.revokeObjectURL(url);
        
        // Show success notification
        if (window.QHopUtils?.showNotification) {
            window.QHopUtils.showNotification('Calendar Event Added', 'Order has been added to your calendar');
        }
    } catch (error) {
        console.error('Error adding to calendar:', error);
        alert('Failed to add order to calendar. Please try again.');
    }
}

function addToWallet(order) {
    if (!order) return;
    
    const passData = {
        type: 'order',
        id: order.id,
        items: order.items.map(item => item.name).join(', '),
        total: order.total,
        estimatedTime: order.estimatedTime,
        location: appSettings.hotelName,
        qrCode: `ORDER-${order.id}`
    };
    
    alert(`Apple Wallet pass would be generated here. Order ID: ${order.id}`);
}

function showNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body, icon: appSettings.hotelLogo });
    }
}
function formatICS(date) {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}
function generateRestaurantTimeSlots(restaurant, date, partySize) {
    const slots = [];
    const [startH] = restaurant.openingHours.start.split(':').map(Number);
    const [endH] = restaurant.openingHours.end.split(':').map(Number);
    
    for (let h = startH; h < endH; h++) {
        for (let m of [0, 30]) {
            const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            
            // Mock availability based on party size and time
            const availability = Math.random() > 0.2;
            const tablesAvailable = availability ? Math.floor(Math.random() * 5) + 1 : 0;
            
            slots.push({ time, available: availability, tablesAvailable });
        }
    }
    return slots;
}
function getMaxReservationDate() {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    return maxDate.toISOString().split('T')[0];
}
// ====================
// MAIN APP
// ====================

// Initialize Global Admin Storage
if (!window.QHopAdmin) {
    window.QHopAdmin = {
        orders: [],
        bookings: [],
        assistanceRequests: [],
        notifyObservers: function() {
            window.dispatchEvent(new Event('qhop-update'));
        }
    };
}

function App() {
    const [loading, setLoading] = useState(true);
    const [currentScreen, setCurrentScreen] = useState('welcome');
    const [language, setLanguage] = useState(storage.get('language') || 'en');
    const [guest, setGuest] = useState(null);
    const initialDeviceId = useMemo(() => {
        return window.__DEVICE_ID__ || storage.get('deviceId') || null;
    }, []);
    const [deviceId, setDeviceId] = useState(initialDeviceId);
    const [binding, setBinding] = useState(null);
    const [currentLocation, setCurrentLocation] = useState(() => storage.get('locationBinding'));
    const [cart, setCart] = useState([]);
    const [orders, setOrders] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [catalog, setCatalog] = useState({
        categories: [],
        items: [],
        addOns: [],
        zones: baseServiceZones
    });
    const [catalogLoading, setCatalogLoading] = useState(true);
    const [catalogError, setCatalogError] = useState(null);
    const [selectedZone, setSelectedZone] = useState(null);
    const [showCart, setShowCart] = useState(false);
    const [showAdmin, setShowAdmin] = useState(false);
    const [gpsLocation, setGpsLocation] = useState(null);
    const [lastOrder, setLastOrder] = useState(null);
    const [lastBooking, setLastBooking] = useState(null);
    const [stripe, setStripe] = useState(null);
    const [pollingIntervals, setPollingIntervals] = useState([]);
    const processedGuestTokenRef = useRef(false);
    const processedLocationTokenRef = useRef(false);
    useEffect(() => {
        if (!deviceId) {
            const generatedId = (window.crypto && window.crypto.randomUUID)
                ? window.crypto.randomUUID()
                : `device-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
            setDeviceId(generatedId);
            storage.set('deviceId', generatedId);
        }
    }, [deviceId]);

    // Listen for catalog updates from admin panel
useEffect(() => {
        const handleCatalogUpdate = () => {
            console.log('Catalog update event received, refreshing menu...');
            loadCatalog();
        };
        window.addEventListener('qhop-catalog-update', handleCatalogUpdate);
        return () => window.removeEventListener('qhop-catalog-update', handleCatalogUpdate);
}, []);

// ADD: Scheduled order notification reminders
useEffect(() => {
    const checkScheduledOrders = setInterval(() => {
        orders.filter(o => o.orderType === 'scheduled').forEach(order => {
            const scheduledTime = new Date(`${order.scheduledDate} ${order.scheduledTime}`);
            const now = new Date();
            const diffMinutes = (scheduledTime - now) / 60000;
            
            if (diffMinutes <= 30 && diffMinutes > 29 && order.status === 'pending') {
                window.QHopUtils.showNotification(
                    'Scheduled Order Reminder',
                    `Your order will be prepared in 30 minutes`
                );
            }
        });
    }, 60000); // Check every minute
    
    return () => clearInterval(checkScheduledOrders);
}, [orders]);

// ADD: Booking reminders
useEffect(() => {
    const checkBookingReminders = setInterval(() => {
        bookings.forEach(booking => {
            const bookingTime = new Date(`${booking.date} ${booking.time}`);
            const now = new Date();
            const diffMinutes = (bookingTime - now) / 60000;
            
            // Remind 1 hour before
            if (diffMinutes <= 60 && diffMinutes > 59) {
                window.QHopUtils.showNotification(
                    'Booking Reminder',
                    `Your ${booking.service?.name || 'appointment'} appointment is in 1 hour`
                );
            }
            
            // Remind 15 minutes before
            if (diffMinutes <= 15 && diffMinutes > 14) {
                window.QHopUtils.showNotification(
                    'Booking Starting Soon',
                    `Your ${booking.service?.name || 'appointment'} starts in 15 minutes. Please arrive 10 minutes early.`
                );
            }
        });
    }, 60000);
    
    return () => clearInterval(checkBookingReminders);
}, [bookings]);
// ADD: After BookingsScreen component, add CalendarExport utility


// ADD: Apple Wallet pass generator (simplified)
    useEffect(() => {
        initializeApp();
    }, []);

    useEffect(() => {
        storage.set('language', language);
        if (appSettings.rtlLanguages.includes(language)) {
            document.documentElement.setAttribute('dir', 'rtl');
        } else {
            document.documentElement.setAttribute('dir', 'ltr');
        }
    }, [language]);

    // Catalog loading effect
    useEffect(() => {
        loadCatalog();
    }, []);

    // Sync local bookings to backend when guest is available (only once)
    useEffect(() => {
        if (guest && guest.id && !window._bookingsSynced) {
            const localBookings = storage.get('bookings') || [];
            if (Array.isArray(localBookings) && localBookings.length > 0) {
                // Check if backend has any bookings first
                APIService.get(`/api/bookings?guestId=${guest.id}`)
                    .then(backendBookings => {
                        if (!backendBookings || backendBookings.length === 0) {
                            // Backend is empty, sync local bookings
                            console.log('Backend is empty, syncing local bookings...');
                            syncLocalBookingsToBackend();
                        } else {
                            console.log('Backend has bookings, skipping sync');
                            window._bookingsSynced = true;
                        }
                    })
                    .catch(() => {
                        // If fetch fails, try to sync anyway
                        syncLocalBookingsToBackend();
                    });
            }
        }
    }, [guest]);

    async function loadCatalog() {
        try {
            // Try to load from API first
            const [categoriesRes, menuItemsRes, zonesRes, addOnsRes] = await Promise.all([
                APIService.get('/api/categories').catch(() => null),
                APIService.get('/api/menu-items').catch(() => null),
                APIService.get('/api/zones').catch(() => null),
                APIService.get('/api/add-ons').catch(() => null)
            ]);

            // Use API data if available, otherwise fall back to mock data
            const categoriesData = Array.isArray(categoriesRes) && categoriesRes.length > 0
                ? categoriesRes
                : MockDataService.generateCategories();
            const menuItemsData = Array.isArray(menuItemsRes) && menuItemsRes.length > 0
                ? menuItemsRes
                : MockDataService.generateMenuItems();
            const zonesData = Array.isArray(zonesRes) && zonesRes.length > 0
                ? zonesRes
                : baseServiceZones;
            const addOnsData = Array.isArray(addOnsRes)
                ? addOnsRes
                : MockDataService.generateAddOns();

            setCatalog({
                categories: categoriesData,
                items: menuItemsData,
                addOns: addOnsData,
                zones: zonesData
            });

            setCatalogError(null);

            if (!selectedZone) {
                const defaultZone = storage.get('selectedZone');
                const validZone = zonesData.find(zone => zone.id === defaultZone) ? defaultZone : zonesData[0]?.id;
                if (validZone) {
                    setSelectedZone(validZone);
                    storage.set('selectedZone', validZone);
                }
            }
        } catch (error) {
            console.error('Catalog load error:', error);
            setCatalog({
                categories: MockDataService.generateCategories(),
                items: MockDataService.generateMenuItems(),
                addOns: MockDataService.generateAddOns(),
                zones: baseServiceZones
            });
            setCatalogError('We are running in offline mode. Some real-time updates may be unavailable.');
        } finally {
            setCatalogLoading(false);
        }
    }

    async function fetchBookings() {
        try {
            // Fetch bookings for current guest
            const response = await APIService.get(`/api/bookings?guestId=${guest?.id || 'g001'}`);
            console.log('Fetched bookings from backend:', response);
            if (response && Array.isArray(response)) {
                setBookings(response);
                // Sync to localStorage
                storage.set('bookings', response);
                // Sync to global admin
                if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
                window.QHopAdmin.bookings = response;
                return response;
            }
        } catch (error) {
            console.error('Failed to fetch bookings from API:', error);
        }
        return [];
    }

    // Sync existing localStorage bookings to backend
    async function syncLocalBookingsToBackend() {
        const localBookings = storage.get('bookings') || [];
        if (!Array.isArray(localBookings) || localBookings.length === 0) {
            return;
        }

        console.log(`Syncing ${localBookings.length} local bookings to backend...`);
        
        for (const booking of localBookings) {
            // Skip if booking already has backend ID format (BKG-xxx)
            if (booking.id && booking.id.startsWith('BKG-')) {
                try {
                    // Check if booking exists in backend
                    const existing = await APIService.get(`/api/bookings/${booking.id}`).catch(() => null);
                    if (existing) {
                        console.log(`Booking ${booking.id} already exists in backend, skipping`);
                        continue;
                    }
                } catch (e) {
                    // Booking doesn't exist, create it
                }
            }

            try {
                // Create booking in backend
                const apiResponse = await APIService.post('/api/bookings', {
                    guestId: booking.guestId || 'g001',
                    serviceId: booking.serviceId || booking.service?.id,
                    date: booking.date,
                    time: booking.time,
                    therapistId: booking.therapistId || booking.therapist?.id,
                    notes: booking.notes,
                    paymentMethod: booking.paymentMethod || 'free',
                    room: booking.room,
                    upsells: booking.upsells || [],
                    total: booking.total || 0,
                    service: booking.service,
                    restaurant: booking.restaurant,
                    type: booking.type || 'spa',
                    partySize: booking.partySize,
                    occasion: booking.occasion,
                    specialRequests: booking.specialRequests
                });
                
                if (apiResponse?.booking) {
                    console.log(`Synced booking ${booking.id} to backend as ${apiResponse.booking.id}`);
                }
            } catch (error) {
                console.error(`Failed to sync booking ${booking.id}:`, error);
            }
        }

        // Refresh bookings from backend after sync
        await fetchBookings();
    }

    const persistBinding = useCallback((payload) => {
        if (!payload) {
            setBinding(null);
            setGuest(null);
            return;
        }

        const enriched = {
            ...payload,
            updatedAt: new Date().toISOString()
        };

        setBinding(enriched.binding);
        setGuest(enriched.guest);
    }, []);

    const persistLocation = useCallback((location) => {
        if (!location) {
            setCurrentLocation(null);
            storage.remove('locationBinding');
            return;
        }

        const payload = {
            ...location,
            savedAt: new Date().toISOString()
        };

        setCurrentLocation(payload);
        storage.set('locationBinding', payload);
    }, []);

    const refreshBinding = useCallback(async () => {
        if (!deviceId) return null;
        const response = await APIService.get(`/api/room/bindings/${deviceId}`);

        if (response?.success && response.binding && response.guest) {
            persistBinding({
                binding: response.binding,
                guest: response.guest
            });
            return response;
        }

        if (response?.error === 'HTTP 404') {
            persistBinding(null);
        }

        return null;
    }, [deviceId, persistBinding]);

    const bindDeviceToRoom = useCallback(async (token) => {
        if (!deviceId || !token) return null;
        try {
            const response = await APIService.post('/api/room/bind', {
                deviceId,
                token
            });

            if (response?.success && response.binding && response.guest) {
                persistBinding({
                    binding: response.binding,
                    guest: response.guest
                });
                return response;
            }

            throw new Error(response?.message || 'Failed to bind device to room');
        } catch (error) {
            console.error('Room binding failed:', error);
            persistBinding(null);
            processedGuestTokenRef.current = false;
            throw error;
        }
    }, [deviceId, persistBinding]);

    const unbindDevice = useCallback(async () => {
        if (!deviceId) return;
        try {
            const response = await APIService.post('/api/room/unbind', { deviceId });
            if (response?.success) {
                processedGuestTokenRef.current = false;
                processedLocationTokenRef.current = false;
                persistBinding(null);
                setCurrentLocation(null);
                storage.remove('locationBinding');
                console.log('[BIND EFFECT] device manually unbound');
            } else {
                throw new Error(response?.message || 'Failed to unbind device');
            }
        } catch (error) {
            console.error('Unbind failed:', error);
            alert('Failed to unlink this device. Please try again.');
        }
    }, [deviceId, persistBinding]);

    const fetchDeviceLocation = useCallback(async () => {
        if (!deviceId) return null;
        const response = await APIService.get(`/api/location/device/${deviceId}`);

        if (response?.success && response.location) {
            const payload = {
                ...response.location,
                scannedAt: response.scannedAt
            };
            persistLocation(payload);
            return payload;
        }

        return null;
    }, [deviceId, persistLocation]);

    const tagLocationFromToken = useCallback(async (token) => {
        if (!deviceId || !token) return null;
        try {
            const response = await APIService.post('/api/location/tag', {
                deviceId,
                token
            });

            if (response?.success && response.location) {
                const payload = {
                    ...response.location,
                    scannedAt: response.scannedAt,
                    token
                };
                persistLocation(payload);
                return payload;
            }

            throw new Error(response?.message || 'Failed to tag location');
        } catch (error) {
            console.error('Location tagging failed:', error);
            throw error;
        }
    }, [deviceId, persistLocation]);

    const clearLocationBinding = useCallback(() => {
        persistLocation(null);
    }, [persistLocation]);

    useEffect(() => {
        if (!deviceId) {
            const generated = (window.crypto?.randomUUID?.() ?? `device-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`);
            console.log('[DEVICE] generated new deviceId', generated);
            setDeviceId(generated);
            storage.set('deviceId', generated);
            window.__DEVICE_ID__ = generated;
        } else {
            console.log('[DEVICE] using existing deviceId', deviceId);
            window.__DEVICE_ID__ = deviceId;
        }
    }, [deviceId]);

    useEffect(() => {
        if (!deviceId) {
            console.log('[BIND EFFECT] waiting for deviceId');
            return;
        }

        const run = () => {
            const params = new URLSearchParams(window.location.search);
            const guestToken = params.get('guest');
            const locationToken = params.get('location');

            console.log('[BIND EFFECT] start', {
                deviceId,
                hasGuestToken: Boolean(guestToken),
                hasLocationToken: Boolean(locationToken)
            });

            const promises = [];

            if (guestToken && !processedGuestTokenRef.current) {
                processedGuestTokenRef.current = true;
                const tokenGuest = parseGuestToken(guestToken);
                console.log('[BIND EFFECT] parsed token guest', tokenGuest);
                if (tokenGuest) {
                    setGuest(tokenGuest);
                }
                promises.push(bindDeviceToRoom(guestToken));
            } else if (!guestToken && !binding) {
                promises.push(refreshBinding());
            }

            if (locationToken && !processedLocationTokenRef.current) {
                processedLocationTokenRef.current = true;
                promises.push(tagLocationFromToken(locationToken));
            } else if (!locationToken && !currentLocation) {
                promises.push(fetchDeviceLocation());
            }

            if (promises.length > 0) {
                Promise.allSettled(promises).then(results => {
                console.log('[BIND EFFECT] promises settled', results);
                });
            }
        };

        // Allow URL/query/state to stabilise before reading params
        const timer = setTimeout(run, 0);
        return () => clearTimeout(timer);
    }, [deviceId, binding, currentLocation, bindDeviceToRoom, refreshBinding, tagLocationFromToken, fetchDeviceLocation]);

    async function initializeApp() {
        try {
            // Auto-detect language
            const detectedLang = window.QHopUtils.detectLanguage();
            const savedLang = storage.get('language');
            setLanguage(savedLang || detectedLang);
    
            const savedCart = storage.get('cart');
            if (savedCart) setCart(savedCart);
    
            // Load orders from localStorage first (for quick display)
            const savedOrders = storage.get('orders');
            if (savedOrders && Array.isArray(savedOrders)) {
                setOrders(savedOrders);
                // Also sync to global admin
                if (!window.QHopAdmin.orders) window.QHopAdmin.orders = [];
                window.QHopAdmin.orders = savedOrders;
            }
    
            // Fetch bookings from backend first, fallback to localStorage
            const activeGuestId = binding?.guest_id || guest?.id || null;
            try {
                const backendBookings = activeGuestId
                    ? await APIService.get(`/api/bookings?guestId=${activeGuestId}`).catch(() => null)
                    : null;
                console.log('Backend bookings on init:', backendBookings);
                
                if (backendBookings && Array.isArray(backendBookings) && backendBookings.length > 0) {
                    setBookings(backendBookings);
                    // Sync to localStorage
                    storage.set('bookings', backendBookings);
                    // Sync to global admin
                    if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
                    window.QHopAdmin.bookings = backendBookings;
                } else {
                    // Check if we have local bookings that need syncing
                    const savedBookings = storage.get('bookings');
                    if (savedBookings && Array.isArray(savedBookings) && savedBookings.length > 0) {
                        console.log(`Found ${savedBookings.length} local bookings, syncing to backend...`);
                        // Try to sync local bookings to backend
                        // Note: This will run after guest is set, so we'll do it in a useEffect
                        setBookings(savedBookings);
                        // Also sync to global admin
                        if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
                        window.QHopAdmin.bookings = savedBookings;
                    }
                }
            } catch (error) {
                console.error('Failed to fetch bookings, using localStorage:', error);
                // Fallback to localStorage
                const savedBookings = storage.get('bookings');
                if (savedBookings && Array.isArray(savedBookings)) {
                    setBookings(savedBookings);
                    // Also sync to global admin
                    if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
                    window.QHopAdmin.bookings = savedBookings;
                }
            }
    
            const savedZone = storage.get('selectedZone') || 'room';
            setSelectedZone(savedZone);
    
            // Initialize Stripe
            if (window.Stripe) {
                setStripe(window.Stripe('pk_test_51234567890')); // Replace with your key
            }
    
            setTimeout(() => {
                setLoading(false);
                setTimeout(() => setCurrentScreen('home'), 3000);
            }, 2000);
        } catch (error) {
            console.error('Init error:', error);
            setLoading(false);
        }
    }
    const addToCart = (item, addOns = [], specialInstructions = '') => {
        const cartItem = {
            ...item,
            quantity: 1,
            selectedAddOns: addOns,
            specialInstructions,
            zone: selectedZone,
            addedAt: Date.now()
        };

        setCart(prev => {
            const newCart = [...prev, cartItem];
            storage.set('cart', newCart);
            return newCart;
        });
    };

    const updateCartQuantity = (index, delta) => {
        setCart(prev => {
            const newCart = [...prev];
            newCart[index].quantity += delta;
            if (newCart[index].quantity <= 0) {
                newCart.splice(index, 1);
            }
            storage.set('cart', newCart);
            return newCart;
        });
    };

    const removeFromCart = (index) => {
        setCart(prev => {
            const newCart = [...prev];
            newCart.splice(index, 1);
            storage.set('cart', newCart);
            return newCart;
        });
    };

    const clearCart = () => {
        setCart([]);
        storage.remove('cart');
    };

    const handleCancelOrder = async (orderId) => {
        setOrders(prev => {
            const updated = prev.map(o => 
                o.id === orderId ? { ...o, status: 'cancelled' } : o
            );
            // Save to localStorage
            storage.set('orders', updated);
            return updated;
        });
        // Also update in admin
        if (window.QHopAdmin.orders) {
            const adminOrder = window.QHopAdmin.orders.find(o => o.id === orderId);
            if (adminOrder) {
                adminOrder.status = 'cancelled';
            }
        }
    };

    const placeOrder = async (orderData) => {
        if (!deviceId) {
            alert('We could not identify this device. Please refresh and scan the QR code again.');
            return null;
        }

        if (orderData.paymentMethod === 'room' && !binding) {
            alert('Room charge is only available after scanning your room QR code.');
            throw new Error('Room charge requires active binding');
        }

        const payload = {
            deviceId,
            guestId: binding?.guest_id || guest?.id || null,
            items: cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                selectedAddOns: item.selectedAddOns || [],
                specialInstructions: item.specialInstructions || '',
                image: item.image,
                categoryId: item.categoryId
            })),
            zoneId: orderData.zone || selectedZone || 'room',
            deliveryMethod: orderData.deliveryMethod,
            scheduledTime: orderData.orderType === 'scheduled' && orderData.scheduledDate && orderData.scheduledTime
                ? `${orderData.scheduledDate} ${orderData.scheduledTime}`
                : 'ASAP',
            paymentMethod: orderData.paymentMethod,
            notes: orderData.notes || '',
            location: currentLocation || null,
            locationToken: orderData.locationToken,
            orderType: orderData.orderType,
            tipAmount: orderData.tipAmount || 0,
            subtotal: orderData.subtotal,
            tax: orderData.tax,
            serviceFee: orderData.serviceFee,
            total: orderData.total
        };

        try {
            const apiResponse = await APIService.post('/api/orders', payload);

            if (!apiResponse?.success || !apiResponse.order) {
                throw new Error(apiResponse?.message || apiResponse?.error || 'Failed to submit order');
            }

            const serverOrder = apiResponse.order;
            const orderRecord = {
                ...serverOrder,
                tipAmount: orderData.tipAmount || 0,
                orderType: orderData.orderType,
                scheduledDate: orderData.scheduledDate,
                scheduledTimeSlot: orderData.scheduledTime,
                items: cart,
                location: serverOrder.location || currentLocation || null,
                deviceId,
                statusTimestamps: {
                    pending: Date.now()
                }
            };

            setOrders(prev => {
                const updated = [...prev, orderRecord];
                storage.set('orders', updated);
                return updated;
            });
            setLastOrder(orderRecord);

            if (!window.QHopAdmin.orders) window.QHopAdmin.orders = [];
            window.QHopAdmin.orders.unshift(orderRecord);

            clearCart();

            const interval = setInterval(() => {
                const updatedOrder = window.QHopAdmin.orders.find(o => o.id === orderRecord.id);
                if (updatedOrder && updatedOrder.status !== orderRecord.status) {
                    if (!updatedOrder.statusTimestamps) {
                        updatedOrder.statusTimestamps = {};
                    }
                    updatedOrder.statusTimestamps[updatedOrder.status] = Date.now();

                    setOrders(prev => {
                        const updated = prev.map(o =>
                            o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o
                        );
                        storage.set('orders', updated);
                        return updated;
                    });

                    orderRecord.status = updatedOrder.status;
                    orderRecord.statusTimestamps = updatedOrder.statusTimestamps;

                    window.QHopUtils.showNotification(
                        'Order Update',
                        `Your order is now ${updatedOrder.status}`
                    );

                    if (updatedOrder.status === 'delivered') {
                        clearInterval(interval);
                    }
                }
            }, 3000);

            setPollingIntervals(prev => [...prev, interval]);

            return orderRecord;
        } catch (error) {
            console.error('Order submission failed:', error);
            throw error;
        }
    };

    const createBooking = async (bookingData) => {
        if (!guest || !binding) {
            alert('Please scan your room QR code to book services.');
            throw new Error('Room binding required');
        }
        // First, create booking via API
        try {
            console.log('Creating booking via API:', bookingData);
            const apiResponse = await APIService.post('/api/bookings', {
                guestId: guest.id,
                serviceId: bookingData.service?.id,
                date: bookingData.date,
                time: bookingData.time,
                therapistId: bookingData.therapistId || bookingData.therapist?.id,
                notes: bookingData.notes,
                paymentMethod: bookingData.paymentMethod || 'free',
                room: guest.room,
                upsells: bookingData.upsells || [],
                total: bookingData.total || 0,
                service: bookingData.service,
                restaurant: bookingData.restaurant,
                type: bookingData.type || (bookingData.restaurant ? 'restaurant' : (bookingData.service ? 'spa' : 'gym')),
                partySize: bookingData.partySize,
                occasion: bookingData.occasion,
                specialRequests: bookingData.specialRequests
            });
            
            console.log('API Response:', apiResponse);
            
            // Use API response if available
            const newBooking = apiResponse?.booking || {
            id: `BKG-${Date.now()}`,
            ...bookingData,
            status: 'confirmed',
                createdAt: new Date().toISOString(),
            guestId: guest.id,
            guestName: guest.name,
            room: guest.room
        };

            console.log('New booking created:', newBooking);

            // Update state
            setBookings(prev => {
                const updated = [...prev, newBooking];
                // Save to localStorage
                storage.set('bookings', updated);
                return updated;
            });
        
        // Store in global admin
        if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
        window.QHopAdmin.bookings.unshift(newBooking);
            
            // Sync to backend storage
            if (window.QHopStorage) {
                window.QHopStorage.saveBooking(newBooking);
            }
            
            // Refresh bookings from backend to ensure sync
            setTimeout(async () => {
                try {
                    await fetchBookings();
                } catch (e) {
                    console.error('Failed to refresh bookings:', e);
                }
            }, 500);
            
            // Set last booking and navigate to success
            setLastBooking(newBooking);
            setCurrentScreen('success');
        
        return newBooking;
        } catch (error) {
            console.error('Failed to create booking via API:', error);
            console.error('Error details:', error.response || error.message);
            // Fallback to local creation
            const newBooking = {
                id: `BKG-${Date.now()}`,
                ...bookingData,
                status: 'confirmed',
                createdAt: new Date().toISOString(),
                guestId: guest.id,
                guestName: guest.name,
                room: guest.room,
                type: bookingData.type || (bookingData.restaurant ? 'restaurant' : (bookingData.service ? 'spa' : 'gym'))
            };

            setBookings(prev => {
                const updated = [...prev, newBooking];
                storage.set('bookings', updated);
                return updated;
            });
            
            if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
            window.QHopAdmin.bookings.unshift(newBooking);
            
            // Save to local storage
            if (window.QHopStorage) {
                window.QHopStorage.saveBooking(newBooking);
            }
            
            setLastBooking(newBooking);
            setCurrentScreen('success');
            
            return newBooking;
        }
    };

    const requestAssistance = async (type, details) => {
        if (!guest || !binding) {
            alert('Please scan your room QR code before requesting assistance.');
            return null;
        }
        const request = {
            id: `AST-${Date.now()}`,
            type,
            details,
            zone: selectedZone,
            guestId: guest.id,
            guestName: guest.name,
            room: guest.room,
            status: 'pending',
            createdAt: Date.now()
        };
    
        // FIX: Properly store in global admin
        if (!window.QHopAdmin.assistanceRequests) {
            window.QHopAdmin.assistanceRequests = [];
        }
        window.QHopAdmin.assistanceRequests.unshift(request);
        
        // Trigger admin panel refresh
        if (window.QHopAdmin.notifyObservers) {
            window.QHopAdmin.notifyObservers();
        }
        
        // Show notification
        window.QHopUtils.showNotification(
            'Assistance Requested',
            'A staff member will assist you shortly'
        );
    
        return request;
    };

    const requestLocation = async () => {
        try {
            const position = await getCurrentLocation();
            const location = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: position.coords.accuracy
            };
            setGpsLocation(location);
            return location;
        } catch (error) {
            console.error('Location error:', error);
            return null;
        }
    };

    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    if (loading) {
        return <window.QHopStartPage.LoadingScreen />;
    }

    // Admin Panel Wrapper Component
    function AdminPanelWrapper({ onClose }) {
        const AdminPanelComponent = window.QHopAdminPanel;
        if (!AdminPanelComponent) {
            return (
                <div className="modal-overlay" onClick={onClose}>
                    <div className="modal">
                        <div className="modal-body">
                            <p>Admin panel loading...</p>
                        </div>
                    </div>
                </div>
            );
        }
        return <AdminPanelComponent onClose={onClose} />;
    }

    return (
        <div className="app fade-in">
            <LanguageSelector 
                language={language} 
                onChange={setLanguage}
                show={currentScreen === 'welcome' || currentScreen === 'home'}
            />
{currentScreen === 'restaurant' && (
  <RestaurantScreen 
    setScreen={setCurrentScreen} 
    guest={guest} 
    onBookingComplete={createBooking} 
    language={language} 
  />
)}
{currentScreen.startsWith('tracking-') && (
    <OrderTrackingScreen 
        order={orders.find(o => o.id === currentScreen.replace('tracking-', ''))}
        orders={orders}
        setScreen={setCurrentScreen}
        language={language}
        guest={guest}
        onCancelOrder={handleCancelOrder}
    />
)}
            {currentScreen === 'welcome' && <window.QHopStartPage.WelcomeScreen guest={guest} language={language} onContinue={() => setCurrentScreen('home')} />}
            {currentScreen === 'home' && (
                <HomeScreen
                    setScreen={setCurrentScreen}
                    guest={guest}
                    cartCount={cartCount}
                    onCartClick={() => setShowCart(true)}
                    language={language}
                    selectedZone={selectedZone}
                    binding={binding}
                    currentLocation={currentLocation}
                    onClearLocation={clearLocationBinding}
                    onUnbind={unbindDevice}
                />
            )}
            {currentScreen === 'menu' && (
                <MenuScreen 
                    setScreen={setCurrentScreen} 
                    addToCart={addToCart} 
                    cartCount={cartCount} 
                    onCartClick={() => setShowCart(true)} 
                    language={language} 
                    selectedZone={selectedZone} 
                    onSelectZone={setSelectedZone} 
                    catalog={catalog}
                    catalogLoading={catalogLoading}
                    catalogError={catalogError}
                />
            )}
            {currentScreen === 'spa' && <SpaScreen setScreen={setCurrentScreen} guest={guest} onBookingComplete={createBooking} language={language} />}
            {currentScreen === 'gym' && <GymScreen setScreen={setCurrentScreen} guest={guest} onBookingComplete={createBooking} language={language} />}
            {currentScreen === 'checkout' && (
                <CheckoutScreen
                    setScreen={setCurrentScreen}
                    cart={cart}
                    guest={guest}
                    selectedZone={selectedZone}
                    onPlaceOrder={placeOrder}
                    language={language}
                    canChargeRoom={Boolean(binding)}
                    currentLocation={currentLocation}
                    onClearLocation={clearLocationBinding}
                />
            )}
            {currentScreen === 'success' && <SuccessScreen setScreen={setCurrentScreen} order={lastOrder} booking={lastBooking} language={language} />}
            {currentScreen === 'orders' && <OrdersScreen setScreen={setCurrentScreen} orders={orders} language={language} guest={guest} onCancelOrder={handleCancelOrder} />}
            {currentScreen === 'bookings' && <BookingsScreen setScreen={setCurrentScreen} bookings={bookings} language={language} />}
            {currentScreen === 'assistance' && <AssistanceScreen setScreen={setCurrentScreen} guest={guest} selectedZone={selectedZone} onRequest={requestAssistance} language={language} />}

            <CartDrawer cart={cart} show={showCart} onClose={() => setShowCart(false)} updateQuantity={updateCartQuantity} removeFromCart={removeFromCart} onCheckout={() => { setShowCart(false); setCurrentScreen('checkout'); }} language={language} />

            <button className="admin-fab" onClick={() => setShowAdmin(true)} title="Admin Panel">⚙</button>

            {showAdmin && <AdminPanelWrapper onClose={() => setShowAdmin(false)} />}
        </div>
    );
}
// Order status timeline with timestamps
const orderStatusFlow = [
    { status: 'pending', label: 'Order Submitted', icon: '📝' },
    { status: 'confirmed', label: 'Confirmed by Kitchen', icon: '✓' },
    { status: 'preparing', label: 'In Preparation', icon: '👨‍🍳' },
    { status: 'ready', label: 'Ready for Delivery', icon: '✅' },
    { status: 'delivering', label: 'Out for Delivery', icon: '🚗' },
    { status: 'delivered', label: 'Delivered', icon: '🎉' }
  ];
  
  function getStepStatus(order, status) {
    const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered'];
    const currentIndex = statuses.indexOf(order.status);
    const stepIndex = statuses.indexOf(status);
    
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  }
  
  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
  // ADD THESE HELPER FUNCTIONS


// ====================
// LOADING SCREEN
// ====================
// LoadingScreen and WelcomeScreen moved to startpage.jsx

// ====================
// LANGUAGE SELECTOR (Toggle)
// ====================
function LanguageSelector({ language, onChange, show }) {
    const [isOpen, setIsOpen] = useState(false);
    
    if (!show) return null;

    const languageNames = {
        en: '🇬🇧 English',
        es: '🇪🇸 Español',
        fr: '🇫🇷 Français',
        ar: '🇸🇦 العربية',
        de: '🇩🇪 Deutsch'
    };

    return (
        <div className="language-toggle">
            <button 
                className="language-toggle-btn" 
                onClick={() => setIsOpen(!isOpen)}
            >
                🌐 {language.toUpperCase()}
            </button>
            {isOpen && (
                <div className="language-dropdown">
                    {appSettings.supportedLanguages.map(lang => (
                        <button
                            key={lang}
                            className={`language-option ${language === lang ? 'active' : ''}`}
                            onClick={() => {
                                onChange(lang);
                                setIsOpen(false);
                            }}
                        >
                            {languageNames[lang]}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ====================
// HOME SCREEN
// ====================
function HomeScreen({ setScreen, guest, cartCount, onCartClick, language, selectedZone, binding, currentLocation, onClearLocation, onUnbind }) {
    const IconBadge = window.QHopComponents?.IconBadge;
    const isGuestBound = Boolean(binding && guest);
    const hasTokenGuest = Boolean(guest) && !isGuestBound;
    const locationScanTime = currentLocation?.scannedAt
        ? new Date(currentLocation.scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : null;

    const renderHomeBadge = (icon, accent, fallback) => {
        if (IconBadge) {
            return <IconBadge icon={icon} accent={accent} className="home-card-icon" size={32} />;
        }
        return <div className="home-card-icon-fallback">{fallback}</div>;
    };

    return (
        <>
            <header className="header">
                <div className="logo">
                    <img src={appSettings.hotelLogo} alt="Logo" width="32" height="32" />
                    <span>{appSettings.hotelName}</span>
                </div>
                <div className="header-right">
                    <button className="icon-btn" onClick={onCartClick}>
                        🛒
                        {cartCount > 0 && <span className="badge">{cartCount}</span>}
                    </button>
                </div>
            </header>

            <div className="content">
                <div className="home-hero">
                <h2 className="section-title">{t('whatToDo', language)}</h2>
                    <p className="home-subtitle">Choose a service to get started</p>
                </div>

                <div className="card mb-3" style={{ background: isGuestBound ? '#ecfdf5' : hasTokenGuest ? '#eff6ff' : '#fff7ed', border: `1px solid ${isGuestBound ? '#34d399' : hasTokenGuest ? '#93c5fd' : '#fb923c'}` }}>
                    <h3 className="mb-1" style={{ color: isGuestBound ? '#047857' : hasTokenGuest ? '#1d4ed8' : '#b45309' }}>Room Binding</h3>
                    {isGuestBound ? (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                                <p style={{ margin: 0, flex: 1 }}>
                                    Device bound to <strong>Room {guest.room}</strong>. All orders bill to the room unless you choose another payment method.
                                </p>
                                {typeof onUnbind === 'function' && (
                                    <button
                                        className="btn btn-secondary"
                                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                                        onClick={onUnbind}
                                    >
                                        Unlink
                                    </button>
                                )}
                            </div>
                        </>
                    ) : hasTokenGuest ? (
                        <p style={{ margin: 0 }}>
                            Linking <strong>Room {guest.room}</strong> for <strong>{guest.name}</strong>. Orders will post to the room once binding finishes—if this message persists, refresh or scan again.
                        </p>
                    ) : (
                        <p style={{ margin: 0 }}>
                            Scan your in-room QR code to unlock room charging and personalised service.
                        </p>
                    )}
                </div>

                <div className="card mb-3" style={{ border: '1px solid var(--border)' }}>
                    <h3 className="mb-1">Delivery Location</h3>
                    {currentLocation ? (
                        <>
                            <p style={{ marginBottom: '0.5rem' }}>
                                Latest scan: <strong>{currentLocation.label}</strong>
                                {locationScanTime ? ` • ${locationScanTime}` : ''}
                            </p>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '0.75rem' }}>
                                Staff will deliver to this spot while your device stays bound to the room.
                            </p>
                            {typeof onClearLocation === 'function' && (
                                <button className="btn btn-secondary" onClick={onClearLocation} style={{ width: 'fit-content' }}>
                                    Clear Location
                                </button>
                            )}
                        </>
                    ) : (
                        <p style={{ margin: 0 }}>
                            Scan a pool, beach, or venue QR code to tell staff where you are. Otherwise we’ll default to your room.
                        </p>
                    )}
                </div>

                <div className="home-grid">
                    <div className="home-card home-card-primary" onClick={() => setScreen('menu')}>
                        <img 
                            src="image/Roomservice.png" 
                            alt="Room Service"
                            className="home-card-image"
                            onError={(e) => {
                                e.target.src = 'image/Roomservice.png';
                                e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                };
                            }}
                        />
                        <div className="home-card-icon-fallback" style={{display: 'none', fontSize: '4rem'}}>🍽️</div>
                        <div className="home-card-content">
                        <div className="card-title">{t('roomService', language)}</div>
                        <p className="card-description">{t('roomServiceDesc', language)}</p>
                    </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                    
                    <div className="home-card home-card-warm" onClick={() => setScreen('restaurant')}>
                        <img 
                            src="image/restaurant.png" 
                            alt="Restaurant"
                            className="home-card-image"
                            onError={(e) => {
                                e.target.src = 'image/restaurant.png';
                                e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                };
                            }}
                        />
                        <div className="home-card-icon-fallback" style={{display: 'none', fontSize: '4rem'}}>🍽️</div>
                        <div className="home-card-content">
  <div className="card-title">Restaurants</div>
  <p className="card-description">Make table reservations</p>
                            {(() => {
                                const nextSlot = window.QHopStorage?.getNextAvailableSlot?.('restaurant');
                                return nextSlot ? (
                                    <div style={{fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600', marginTop: '0.5rem'}}>
                                        Next: {new Date(nextSlot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at {nextSlot.time}
</div>
                                ) : null;
                            })()}
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                    
                    <div className="home-card home-card-purple" onClick={() => setScreen('spa')}>
                        <img 
                            src="image/spawellness.png" 
                            alt="Spa & Wellness"
                            className="home-card-image"
                            onError={(e) => {
                                e.target.src = 'image/spawellness.png';
                                e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                };
                            }}
                        />
                        <div className="home-card-icon-fallback" style={{display: 'none', fontSize: '4rem'}}>💆</div>
                        <div className="home-card-content">
                        <div className="card-title">{t('spaWellness', language)}</div>
                        <p className="card-description">{t('spaWellnessDesc', language)}</p>
                            {(() => {
                                const nextSlot = window.QHopStorage?.getNextAvailableSlot?.('spa');
                                return nextSlot ? (
                                    <div style={{fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600', marginTop: '0.5rem'}}>
                                        Next: {new Date(nextSlot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at {nextSlot.time}
                                    </div>
                                ) : null;
                            })()}
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>

                    <div className="home-card home-card-red" onClick={() => setScreen('gym')}>
                        <img 
                            src="image/gym.png" 
                            alt="Gym & Fitness"
                            className="home-card-image"
                            onError={(e) => {
                                e.target.src = 'image/gym.png';
                                e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                };
                            }}
                        />
                        <div className="home-card-icon-fallback" style={{display: 'none', fontSize: '4rem'}}>💪</div>
                        <div className="home-card-content">
                        <div className="card-title">{t('gymFitness', language)}</div>
                        <p className="card-description">{t('gymFitnessDesc', language)}</p>
                            {(() => {
                                const nextSlot = window.QHopStorage?.getNextAvailableSlot?.('gym');
                                return nextSlot ? (
                                    <div style={{fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600', marginTop: '0.5rem'}}>
                                        Next: {new Date(nextSlot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at {nextSlot.time}
                                    </div>
                                ) : null;
                            })()}
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                
                    <div className="home-card home-card-cyan" onClick={() => setScreen('assistance')}>
                        <img 
                            src="image/callassist.png" 
                            alt="Call Assistance"
                            className="home-card-image"
                            onError={(e) => {
                                e.target.src = 'image/callassist.png';
                                e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                };
                            }}
                        />
                        <div className="home-card-icon-fallback" style={{display: 'none', fontSize: '4rem'}}>📞</div>
                        <div className="home-card-content">
                        <div className="card-title">{t('callAssistance', language)}</div>
                        <p className="card-description">{t('callAssistanceDesc', language)}</p>
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                </div>

                <div className="quick-links">
                    <button className="link-btn" onClick={() => setScreen('orders')}>{t('orders', language)}</button>
                    <button className="link-btn" onClick={() => setScreen('bookings')}>{t('bookings', language)}</button>
                </div>
            </div>
        </>
    );
}

// Continue in next message due to length...
// [MenuScreen, SpaScreen, CheckoutScreen, etc. components follow]

// Render
ReactDOM.render(<App />, document.getElementById('root'));

// ====================
// MENU SCREEN
// ====================
function MenuScreen({ setScreen, addToCart, cartCount, onCartClick, language, selectedZone, onSelectZone, catalog, catalogLoading, catalogError }) {
    const IconGlyphComponent = window.QHopComponents?.IconGlyph;

    const renderIconGlyph = (icon, size = 16, className = '', style = {}) => {
        const glyph = icon || 'lucide:circle';
        if (IconGlyphComponent) {
            return (
                <IconGlyphComponent
                    icon={glyph}
                    size={size}
                    className={className}
                    style={style}
                />
            );
        }
        return <span className={className} style={{ fontSize: `${size}px`, lineHeight: 1, ...style }}>•</span>;
    };

    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [showZoneSelect, setShowZoneSelect] = useState(false);

    const categories = catalog?.categories || [];
    const menuItems = catalog?.items || [];
    const addOns = catalog?.addOns || [];
    const zones = catalog?.zones || serviceZones;

    // Check if item is available based on time AND stock
    const isItemAvailable = (item) => {
        // Check stock first
        if (item.stock !== undefined && item.stock <= 0) {
            return false;
        }
        // Check if item is marked as unavailable
        if (!item.available) {
            return false;
        }
        // Check time-based schedule (item schedule overrides category schedule)
        const category = categories.find(c => c.id === item.categoryId);
        const schedule = item.schedule || (category?.schedule || 'allDay');
        return isMenuAvailable(schedule);
    };

    const filteredItems = menuItems.filter(item => {
        const matchesCategory = selectedCategory === 'all' || item.categoryId === selectedCategory;
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            item.description.toLowerCase().includes(searchQuery.toLowerCase());
        // Show all items but mark unavailable ones differently
        return matchesCategory && matchesSearch;
    });

    const activeCategory = selectedCategory === 'all'
        ? null
        : categories.find(cat => cat.id === selectedCategory);
    
    // Hero content per category
    const defaultHeroContent = {
        title: 'Curated Highlights',
        subtitle: 'Signature dishes, curated tastings, and poolside favourites delivered in under 25 minutes.',
        highlights: [
            'Chef-led tasting menus & seasonal specials',
            'Wellness-forward plates and mindful indulgences',
            'Delivered to any zone with live order tracking'
        ],
        accent: '#fbbf24'
    };
    
    const categoryDescriptions = {
        all: defaultHeroContent,
        breakfast: {
            title: 'Breakfast & Brunch',
            subtitle: 'Sunrise classics, cold-pressed juices, nourishing bowls.',
            highlights: [
                'Handcrafted pastries & açai super bowls',
                'Barista beverages and wellness elixirs',
                'Wake-up delivery in 20 minutes'
            ],
            accent: '#f59e0b'
        },
        CAT001: null,
        lunch: {
            title: 'Daytime Dining',
            subtitle: 'Vibrant plates, salads, shareables and daytime comfort.',
            highlights: [
                'Seasonal produce, coastal favourites',
                'Poolside-perfect bites & sharables',
                'Allergy-aware customisations on demand'
            ],
            accent: '#0ea5e9'
        },
        CAT002: null,
        dinner: {
            title: 'Twilight Signatures',
            subtitle: 'After-dark showstoppers, premium cuts and crafted mains.',
            highlights: [
                'Binchotan-seared wagyu & ocean catches',
                'Sommelier pairings and table-side finishes',
                'Late-night comfort delivered discreetly'
            ],
            accent: '#8b5cf6'
        },
        CAT003: null,
        mixology: {
            title: 'Mixology & Lounge',
            subtitle: 'Signature cocktails, rare spirits and zero-proof elixirs.',
            highlights: [
                'Barrel-aged libations & smoked cocktails',
                'Zero-proof botanicals and mindful mixers',
                'Delivered chilled with luxe glassware'
            ],
            accent: '#f43f5e'
        },
        CAT004: null,
        desserts: {
            title: 'Dessert Atelier',
            subtitle: 'Artisan pastries, hand-spun gelato & chocolate craft.',
            highlights: [
                'Late-night plated desserts & petit fours',
                'Tableside flambé and chef-finished sweets',
                'Complimentary celebration notes on request'
            ],
            accent: '#ec4899'
        }
    };
    
    categoryDescriptions.CAT001 = categoryDescriptions.breakfast;
    categoryDescriptions.CAT002 = categoryDescriptions.lunch;
    categoryDescriptions.CAT003 = categoryDescriptions.dinner;
    categoryDescriptions.CAT004 = categoryDescriptions.mixology;
    categoryDescriptions.CAT005 = categoryDescriptions.desserts;
    
    const resolvedHeroConfig = activeCategory
        ? (categoryDescriptions[activeCategory.id] || {
            title: activeCategory.name,
            subtitle: activeCategory.description,
            highlights: [],
            accent: activeCategory.accentColor
        })
        : categoryDescriptions.all;
    
    const heroTitle = resolvedHeroConfig?.title || activeCategory?.name || defaultHeroContent.title;
    const heroSubtitle = resolvedHeroConfig?.subtitle || activeCategory?.description || defaultHeroContent.subtitle;
    const heroHighlights = resolvedHeroConfig?.highlights?.length ? resolvedHeroConfig.highlights : defaultHeroContent.highlights;
    const heroAccent = resolvedHeroConfig?.accent || activeCategory?.accentColor || defaultHeroContent.accent;
    
    // Static blurred background image
    const blurredBgImage = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80';

    
    const heroImage = activeCategory?.heroImage
        || filteredItems[0]?.image
        || menuItems[0]?.image
        || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80';

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('menu', language)}</div>
                </div>
                <div className="header-right">
                <button className="icon-btn zone-btn" onClick={() => setShowZoneSelect(true)}>
  <span className="zone-text">
    {selectedZone
                                ? zones.find(z => z.id === selectedZone)?.name
                                : 'Select Zone'}
                        </span>
                        {renderIconGlyph(zones.find(z => z.id === selectedZone)?.icon || 'lucide:map-pin')}
</button>

                    <button className="icon-btn" onClick={onCartClick}>
                        🛒
                        {cartCount > 0 && <span className="badge">{cartCount}</span>}
                    </button>
                </div>
            </header>

            <div className="content">
                {catalogError && (
                    <div className="inline-alert warning">{catalogError}</div>
                )}

                {catalogLoading ? (
                    <div className="menu-skeleton-grid">
                        {[...new Array(6)].map((_, index) => (
                            <div key={index} className="menu-card-skeleton">
                                <div className="skeleton skeleton-media"></div>
                                <div className="skeleton skeleton-title"></div>
                                <div className="skeleton skeleton-text"></div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div 
                            key={`hero-${selectedCategory}`}
                            className="menu-hero-wrapper" 
                            style={{ backgroundImage: `url(${blurredBgImage})` }}
                        >
                            <div className="menu-hero-overlay"></div>
                            <div className="menu-hero-content" style={{ '--hero-accent': heroAccent }}>
                                <div className="menu-hero-text">
                                    <div className="menu-hero-kicker">{activeCategory ? 'Now Serving' : 'Featured Experience'}</div>
                                    <h2 className="menu-hero-title">{heroTitle}</h2>
                                    <p className="menu-hero-subtitle">{heroSubtitle}</p>
                                    {heroHighlights && heroHighlights.length > 0 && (
                                        <ul className="menu-hero-highlights">
                                            {heroHighlights.map((point) => (
                                                <li key={point}>
                                                    <span className="menu-hero-bullet" />
                                                    <span>{point}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                                <div className="menu-hero-image">
                                    <img
                                        src={heroImage}
                                        alt={heroTitle}
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        </div>

                <div className="search-bar">
                    <span className="search-icon">🔍</span>
                    <input 
                        type="text"
                        className="search-input"
                        placeholder={t('searchMenu', language)}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="filter-tabs">
                    <button 
                        className={`filter-tab ${selectedCategory === 'all' ? 'active' : ''}`}
                        onClick={() => setSelectedCategory('all')}
                    >
                        {t('allItems', language)}
                    </button>
                    {categories.map(cat => {
                        const isCategoryAvailable = isMenuAvailable(cat.schedule || 'allDay');
                        return (
                        <button 
                            key={cat.id}
                                className={`filter-tab ${selectedCategory === cat.id ? 'active' : ''} ${!isCategoryAvailable ? 'disabled' : ''}`}
                                onClick={() => isCategoryAvailable && setSelectedCategory(cat.id)}
                                disabled={!isCategoryAvailable}
                            >
                                {renderIconGlyph(cat.icon, 18, 'filter-tab-icon')}
                                <span>{cat.name || t(cat.id, language)}</span>
                                {!isCategoryAvailable && (
                                    <span className="unavailable-badge">Off Hours</span>
                                )}
                        </button>
                        );
                    })}
                </div>

                <div className="menu-grid">
                    {filteredItems.map(item => {
                        const itemAvailable = isItemAvailable(item);
                        const itemCategory = categories.find(c => c.id === item.categoryId);
                        const availabilityInfo = !itemAvailable ? getNextMenuAvailability(itemCategory?.schedule || 'allDay') : null;
                        return (
                            <article 
                            key={item.id} 
                                className={`menu-card ${!itemAvailable ? 'unavailable' : ''}`}
                                onClick={() => itemAvailable && setSelectedItem(item)}
                            >
                                <div className="menu-card-media">
                                    {item.image ? (
                                        <img 
                                            src={item.image}
                                            alt={item.name}
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="menu-card-placeholder">
                                            <span>🍽️</span>
                                </div>
                                    )}
                                    {!itemAvailable && (
                                        <div className="unavailable-overlay">
                                            <div className="unavailable-copy">
                                                {availabilityInfo?.label ? (
                                                    <span className="unavailable-title">
                                                        Will be available at {availabilityInfo.label}{availabilityInfo.isTomorrow ? ' tomorrow' : ''}
                                                    </span>
                                                ) : (
                                                    <span className="unavailable-title">Not Available Now</span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {item.badges && item.badges.length > 0 && (
                                        <div className="menu-card-badges">
                                            {item.badges.slice(0, 2).map(badge => (
                                                <span key={badge} className="pill soft">{badge}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="menu-card-body">
                                    <div className="menu-card-header">
                                        <h3>{item.name}</h3>
                                        <span>{formatPrice(item.price)}</span>
                                    </div>
                                    {item.headline && <p className="menu-card-headline">{item.headline}</p>}
                                    <p className="menu-card-description">{item.description}</p>
                                    <div className="menu-card-meta">
                                        {(item.dietary || []).map(d => (
                                        <span key={d} className="tag tag-success">{d}</span>
                                    ))}
                                        {(item.allergens || []).map(a => (
                                        <span key={a} className="tag tag-warning">{a}</span>
                                    ))}
                                        {item.preparationTime && (
                                            <span className="tag tag-info">
                                                {item.preparationTime} {t('minutes', language)}
                                            </span>
                                        )}
                                </div>
                            </div>
                            </article>
                        );
                    })}
                </div>

                {filteredItems.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-icon">🔍</div>
                        <div className="empty-text">{t('noItemsFound', language)}</div>
                    </div>
                )}
                    </>
                )}
            </div>

            {selectedItem && (
                <ItemModal 
                    item={selectedItem} 
                    onClose={() => setSelectedItem(null)} 
                    onAddToCart={addToCart} 
                    language={language}
                    addOns={addOns}
                />
            )}
            {showZoneSelect && (
                <ZoneSelector 
                    selectedZone={selectedZone} 
                    onSelect={(zone) => { onSelectZone(zone); setShowZoneSelect(false); }} 
                    onClose={() => setShowZoneSelect(false)} 
                    language={language}
                    zones={zones}
                />
            )}
        </>
    );
}
  function OrderTrackingScreen({ order, orders, setScreen, language, guest, onCancelOrder }) {
    const [showSupportChat, setShowSupportChat] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [deliveryLocation, setDeliveryLocation] = useState(null);
    const [mapInitialized, setMapInitialized] = useState(false);
    const mapRef = useRef(null);
    const deliveryMarkerRef = useRef(null);
    const { appSettings } = window.QHopConfig;
    
    // Initialize delivery tracking map
    useEffect(() => {
        if (order && order.status === 'delivering' && window.QHopMap && !mapInitialized) {
            let interval = null;
            
            // Wait for Leaflet to load and container to exist
            const initMap = () => {
                const mapContainer = document.getElementById('delivery-map-container');
                if (!mapContainer) {
                    // Container doesn't exist yet, try again
                    setTimeout(initMap, 100);
                    return;
                }
                
                if (!window.L) {
                    // Leaflet not loaded yet, try again
                    setTimeout(initMap, 100);
                    return;
                }
                
                if (mapRef.current) {
                    // Map already initialized
                    return;
                }
                
                try {
                    const startLocation = { lat: 40.7128, lng: -74.0060 };
                    const destination = window.QHopMap.getLocationCoordinates('default');
                    
                    // Initialize map
                    mapRef.current = window.L.map(mapContainer, {
                        zoom: 15,
                        center: [startLocation.lat, startLocation.lng]
                    });
                    
                    // Add OpenStreetMap tiles (free, no API key)
                    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '© OpenStreetMap contributors',
                        maxZoom: 19
                    }).addTo(mapRef.current);
                    
                    // Add destination marker (red)
                    window.L.marker([destination.lat, destination.lng], {
                        icon: window.L.icon({
                            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                            iconSize: [25, 41],
                            iconAnchor: [12, 41],
                            popupAnchor: [1, -34],
                            shadowSize: [41, 41]
                        })
                    })
                        .addTo(mapRef.current)
                        .bindPopup('Your Room')
                        .openPopup();
                    
                    setMapInitialized(true);
                    
                    // Start simulating delivery location
                    interval = window.QHopMap.simulateDeliveryLocation(order.id, (location) => {
                        setDeliveryLocation(location);
                        
                        // Update map marker position
                        if (window.L && mapRef.current && location.lat && location.lng) {
                            if (!deliveryMarkerRef.current) {
                                // Create delivery marker (blue)
                                deliveryMarkerRef.current = window.L.marker([location.lat, location.lng], {
                                    icon: window.L.icon({
                                        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
                                        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                                        iconSize: [25, 41],
                                        iconAnchor: [12, 41],
                                        popupAnchor: [1, -34],
                                        shadowSize: [41, 41]
                                    })
                                })
                                    .addTo(mapRef.current)
                                    .bindPopup('Delivery Location');
                            } else {
                                deliveryMarkerRef.current.setLatLng([location.lat, location.lng]);
                            }
                            
                            // Center map on delivery location
                            mapRef.current.setView([location.lat, location.lng], 15);
                        }
                    });
                } catch (error) {
                    console.error('Error initializing map:', error);
                }
            };
            
            // Start initialization
            initMap();
            
            return () => {
                if (interval) clearInterval(interval);
            };
        }
    }, [order, mapInitialized]);
    
    // Calculate estimated delivery time (current time + estimated minutes)
    const getEstimatedDeliveryTime = () => {
        if (!order || order.status === 'delivered' || order.status === 'cancelled') return null;
        const estimatedMinutes = order.estimatedTime || 25;
        const deliveryTime = new Date(order.createdAt);
        deliveryTime.setMinutes(deliveryTime.getMinutes() + estimatedMinutes);
        return deliveryTime;
    };
    
    const getStepStatus = (stepStatus) => {
        const orderStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered'];
        const currentIndex = orderStatuses.indexOf(order.status);
        const stepIndex = orderStatuses.indexOf(stepStatus);
        
        if (stepIndex < currentIndex) return 'completed';
        if (stepIndex === currentIndex) return 'active';
        return 'pending';
    };
    
    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    
    const estimatedDeliveryTime = getEstimatedDeliveryTime();
    
    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => {
                        // Always go back to orders screen (most common use case)
                        // If coming from success screen, it will handle navigation appropriately
                        setScreen('orders');
                    }}>←</button>
                    <div className="logo">{t('orderTracking', language)}</div>
                </div>
                <div className="header-right">
                    <button className="icon-btn" onClick={() => setShowSupportChat(true)} title={t('needHelp', language)}>
                        💬
                    </button>
                </div>
            </header>
            
            <div className="content">
                <div className="order-tracking">
                    {/* Order Header Card */}
                    <div className="card" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none'}}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem'}}>
                            <div>
                                <div style={{fontSize: '0.85rem', opacity: 0.9, marginBottom: '0.25rem'}}>Order Number</div>
                                <h2 style={{margin: 0, fontSize: '1.5rem', fontWeight: '700'}}>{order.id}</h2>
                            </div>
                            <div className={`status-badge status-${order.status}`} style={{background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)'}}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                            </div>
                        </div>
                        
                        {estimatedDeliveryTime && order.status !== 'delivered' && order.status !== 'cancelled' && (
                            <div style={{padding: '1rem', background: 'rgba(255,255,255,0.15)', borderRadius: '12px', backdropFilter: 'blur(10px)'}}>
                                <div style={{fontSize: '0.85rem', opacity: 0.9, marginBottom: '0.5rem'}}>
                                    {t('estimatedDelivery', language)}
                                </div>
                                <div style={{fontSize: '2rem', fontWeight: '700'}}>
                                    {estimatedDeliveryTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            </div>
                        )}
                    </div>
                    
                    {/* Status Timeline */}
                    <div className="card mt-3">
                        <h3 style={{marginBottom: '1.5rem', fontSize: '1.1rem'}}>Order Status</h3>
                        <div className="status-timeline">
                            {orderStatusFlow.map((step, idx) => {
                                const stepStatus = getStepStatus(step.status);
                                const timestamp = order.statusTimestamps?.[step.status];
                                return (
                                    <div key={step.status} className={`timeline-step ${stepStatus}`}>
                                        <div className="step-icon">{step.icon}</div>
                                        <div className="step-content">
                                            <div className="step-label">{step.label}</div>
                                            {timestamp && (
                                                <div className="step-time">{formatTime(timestamp)}</div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    
                    {/* Live Delivery Tracking Map */}
                    {order.status === 'delivering' && (
                        <div className="card mt-3">
                            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem'}}>
                                <span style={{fontSize: '1.5rem'}}>📍</span>
                                <h3 style={{margin: 0, fontSize: '1.1rem'}}>Live Delivery Tracking</h3>
                            </div>
                            <div 
                                id="delivery-map-container" 
                                style={{
                                    width: '100%', 
                                    height: '300px', 
                                    borderRadius: '12px', 
                                    overflow: 'hidden', 
                                    marginTop: '1rem',
                                    border: '2px solid var(--border)',
                                    background: '#f8f9fa'
                                }}
                            />
                            {deliveryLocation && (
                                <div style={{marginTop: '1rem', padding: '1rem', background: 'var(--bg-light)', borderRadius: '12px'}}>
                                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                                        <span style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>Delivery Progress</span>
                                        <span style={{fontSize: '1rem', fontWeight: '600', color: 'var(--primary)'}}>
                                            {Math.round(deliveryLocation.progress)}%
                                        </span>
                                    </div>
                                    <div style={{width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px', overflow: 'hidden'}}>
                                        <div 
                                            style={{
                                                width: `${deliveryLocation.progress}%`,
                                                height: '100%',
                                                background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                                                transition: 'width 0.3s ease'
                                            }}
                                        />
                                    </div>
                                    {deliveryLocation.isDelivered && (
                                        <div style={{marginTop: '1rem', padding: '0.75rem', background: 'var(--success)', color: 'white', borderRadius: '8px', textAlign: 'center', fontWeight: '600'}}>
                                            ✓ Order Delivered!
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    
                    {/* Order Details */}
                    <div className="card mt-3">
                        <h3 style={{marginBottom: '1rem', fontSize: '1.1rem'}}>Order Details</h3>
                        <div className="summary-row">
                            <span style={{color: 'var(--text-light)'}}>Order ID:</span>
                            <span style={{fontWeight: '600'}}>{order.id}</span>
                        </div>
                        <div className="summary-row">
                            <span style={{color: 'var(--text-light)'}}>Status:</span>
                            <span className={`status-badge status-${order.status}`}>{order.status}</span>
                        </div>
                        <div className="summary-row">
                            <span style={{color: 'var(--text-light)'}}>Total:</span>
                            <span style={{fontWeight: '700', fontSize: '1.1rem', color: 'var(--primary)'}}>{formatPrice(order.total)}</span>
                        </div>
                        {order.deliveryMethod && (
                            <div className="summary-row">
                                <span style={{color: 'var(--text-light)'}}>Delivery:</span>
                                <span style={{fontWeight: '600'}}>{order.deliveryMethod === 'room' ? 'Deliver to Room' : 'Leave at Door'}</span>
                            </div>
                        )}
                        {order.items && order.items.length > 0 && (
                            <div style={{marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)'}}>
                                <div style={{fontWeight: '600', marginBottom: '0.75rem'}}>Items:</div>
                                {order.items.map((item, idx) => (
                                    <div key={idx} style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem'}}>
                                        <span>{item.name} × {item.quantity}</span>
                                        <span>{formatPrice(item.price * item.quantity)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    
                    {/* Cancel Order */}
                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <div className="card mt-3">
                            <button 
                                className="btn btn-danger btn-full" 
                                onClick={async () => {
                                    if (confirm('Are you sure you want to cancel this order?')) {
                                        setCancelling(true);
                                        await onCancelOrder(order.id);
                                        setCancelling(false);
                                    }
                                }}
                                disabled={cancelling}
                                style={{padding: '1rem', fontSize: '1rem'}}
                            >
                                {cancelling ? 'Cancelling...' : 'Cancel Order'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            
            {showSupportChat && (
                <SupportChat 
                    order={order}
                    orders={orders}
                    guest={guest}
                    onClose={() => setShowSupportChat(false)}
                    language={language}
                />
            )}
        </>
    );
}

function SuccessScreen({ setScreen, order, booking, language }) {
    const isBooking = !!booking;
    const data = booking || order;
    
    // Render map for bookings
    useEffect(() => {
        if (booking && window.QHopMap) {
            const location = window.QHopMap.getLocationCoordinates(booking.type || 'spa');
            window.QHopMap.renderMapEmbed(location, 'booking-map-container', {
                width: '100%',
                height: '200px'
            });
        }
    }, [booking]);
    
    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{isBooking ? 'Booking Confirmed' : t('orderConfirmed', language)}</div>
                </div>
            </header>
            
            <div className="content" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center'}}>
                <div className="success-icon">✓</div>
                <h2 className="success-title">{isBooking ? 'Booking Confirmed!' : t('orderConfirmed', language)}</h2>
                <p style={{marginBottom: '2rem', color: 'var(--text-light)'}}>
                    {isBooking ? 'Your appointment has been confirmed. We look forward to seeing you!' : t('orderPlaced', language)}
                </p>
                
                {data && (
                    <div className="card" style={{maxWidth: '500px', width: '100%'}}>
                        <h3 style={{marginBottom: '1rem'}}>{isBooking ? 'Booking Details' : t('orderNumber', language)}</h3>
                        <div style={{fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '1rem'}}>
                            {data.id}
                        </div>
                        
                        {isBooking ? (
                            <>
                                <div className="summary-row">
                                    <span>Service:</span>
                                    <span>{booking.service?.name || 'Spa Treatment'}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Date:</span>
                                    <span>{new Date(booking.date).toLocaleDateString()}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Time:</span>
                                    <span>{booking.time}</span>
                                </div>
                                {booking.therapist && (
                                    <div className="summary-row">
                                        <span>Therapist:</span>
                                        <span>{booking.therapist.name || booking.therapist}</span>
                                    </div>
                                )}
                                <div className="summary-row">
                                    <span>Total:</span>
                                    <span>{formatPrice(booking.total || booking.service?.price || 0)}</span>
                                </div>
                                
                                {/* Location Map */}
                                <div style={{marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)'}}>
                                    <h4 style={{marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-light)'}}>Location</h4>
                                    <div 
                                        id="booking-map-container" 
                                        style={{width: '100%', height: '200px', borderRadius: '12px', overflow: 'hidden', marginBottom: '0.75rem'}}
                                    />
                                    <button 
                                        className="btn btn-secondary btn-sm btn-full"
                                        onClick={() => {
                                            const location = window.QHopMap?.getLocationCoordinates(booking.type || 'spa');
                                            window.open(window.QHopMap?.getGoogleMapsDirectionsUrl(location), '_blank');
                                        }}
                                    >
                                        Get Directions
                                    </button>
                                </div>
                                
                                {/* Calendar Integration */}
                                <div style={{marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)'}}>
                                    <h4 style={{marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-light)'}}>Add to Calendar</h4>
                                    <div style={{display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center'}}>
                                        <button 
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => window.QHopCalendar?.downloadICal(booking)}
                                        >
                                            Download iCal
                                        </button>
                                        <button 
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => window.QHopCalendar?.openGoogleCalendar(booking)}
                                        >
                                            Google Calendar
                                        </button>
                                        <button 
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => window.QHopTicket?.downloadTicket(booking)}
                                        >
                                            Download Ticket
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                        <div style={{marginBottom: '1rem'}}>
                            <strong>{t('estimatedTime', language)}:</strong> {order.estimatedTime} {t('minutes', language)}
                        </div>
                        <div style={{marginBottom: '1rem'}}>
                            <strong>Total:</strong> {formatPrice(order.total)}
                        </div>
                            </>
                        )}
                    </div>
                )}
                
                <div style={{marginTop: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center'}}>
                    {isBooking ? (
                        <>
                            <button className="btn btn-primary" onClick={() => setScreen('bookings')}>
                                View Bookings
                            </button>
                            <button className="btn btn-secondary" onClick={() => setScreen('home')}>
                                {t('backHome', language)}
                            </button>
                        </>
                    ) : (
                        <>
                    <button className="btn btn-primary" onClick={() => setScreen('tracking-' + order.id)}>
                        {t('trackOrder', language)}
                    </button>
                    <button className="btn btn-secondary" onClick={() => setScreen('home')}>
                        {t('backHome', language)}
                    </button>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
// Item Modal, Cart Drawer, Checkout, Success screens and other components
function ItemModal({ item, onClose, onAddToCart, language, addOns = [] }) {
    const [selectedAddOns, setSelectedAddOns] = useState([]);
    const [specialInstructions, setSpecialInstructions] = useState('');
    const availableAddOns = useMemo(() => {
        if (!item?.addOns) return [];
        return addOns.filter(addon => item.addOns.includes(addon.id));
    }, [addOns, item]);

    const toggleAddOn = (addon) => {
        setSelectedAddOns(prev => 
            prev.find(a => a.id === addon.id) ? prev.filter(a => a.id !== addon.id) : [...prev, addon]
        );
    };

    const totalPrice = item.price + selectedAddOns.reduce((sum, a) => sum + (a.price || 0), 0);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">{item.name}</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                
                <div className="modal-body">
                    {item.image && (
                        <div className="item-modal-media">
                            <img src={item.image} alt={item.name} />
                        </div>
                    )}
                    
                    <p style={{marginBottom: '1rem'}}>{item.description}</p>
                    
                    <div style={{marginBottom: '1rem'}}>
                        <strong>{t('price', language)}:</strong> {formatPrice(item.price)}
                    </div>
                    
                    {item.allergens.length > 0 && (
                        <div style={{marginBottom: '1rem'}}>
                            <strong>{t('allergens', language)}:</strong> {item.allergens.join(', ')}
                        </div>
                    )}
                    
                    {item.nutritionalInfo && (
                        <div style={{marginBottom: '1rem'}}>
                            <strong>{t('nutrition', language)}:</strong> {item.nutritionalInfo.calories} {t('calories', language)} | 
                            {item.nutritionalInfo.protein}g {t('protein', language)} | 
                            {item.nutritionalInfo.carbs}g {t('carbs', language)}
                        </div>
                    )}
                    
                    {availableAddOns.length > 0 && (
                        <div style={{marginBottom: '1rem'}}>
                            <strong>{t('addOns', language)}:</strong>
                            <div style={{marginTop: '0.5rem'}}>
                                {availableAddOns.map(addon => (
                                    <label key={addon.id} className="form-check">
                                        <input 
                                            type="checkbox"
                                            checked={!!selectedAddOns.find(a => a.id === addon.id)}
                                            onChange={() => toggleAddOn(addon)}
                                        />
                                        <span>{addon.name} (+{formatPrice(addon.price || 0)})</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    <div className="form-group">
                        <label className="form-label">{t('specialInstructions', language)}</label>
                        <textarea 
                            className="form-textarea"
                            placeholder="e.g., No onions, extra sauce..."
                            value={specialInstructions}
                            onChange={(e) => setSpecialInstructions(e.target.value)}
                        />
                    </div>
                    
                    <button 
                        className="btn btn-primary btn-full"
                        onClick={() => {
                            onAddToCart(item, selectedAddOns, specialInstructions);
                            onClose();
                        }}
                    >
                        {t('addToCart', language)} - {formatPrice(totalPrice)}
                    </button>
                </div>
            </div>
        </div>
    );
}

function CartDrawer({ cart, show, onClose, updateQuantity, removeFromCart, onCheckout, language }) {
    const { subtotal, tax, serviceFee, total } = useMemo(() => {
        const sub = cart.reduce((sum, item) => {
            const itemTotal = item.price * item.quantity;
            const addOnsTotal = (item.selectedAddOns || []).reduce((s, a) => s + a.price, 0) * item.quantity;
            return sum + itemTotal + addOnsTotal;
        }, 0);
        
        return calculateTotal(sub);
    }, [cart]);

    return (
        <div className={`cart-drawer ${show ? 'open' : ''}`}>
            <div className="cart-header">
                <h3 className="cart-title">{t('cart', language)}</h3>
                <button className="close-btn" onClick={onClose}>×</button>
            </div>
            
            <div className="cart-items">
                {cart.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">🛒</div>
                        <div className="empty-text">{t('emptyCart', language)}</div>
                    </div>
                ) : (
                    cart.map((item, index) => (
                        <div key={index} className="cart-item">
                            <div className="cart-item-header">
                                <div className="cart-item-name">{item.name}</div>
                                <button className="cart-item-remove" onClick={() => removeFromCart(index)}>×</button>
                            </div>
                            
                            {item.selectedAddOns && item.selectedAddOns.length > 0 && (
                                <div className="cart-item-addons" style={{fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '0.5rem'}}>
                                    + {item.selectedAddOns.map(a => a.name).join(', ')}
                                </div>
                            )}
                            
                            <div className="cart-item-footer">
                                <div className="quantity-controls">
                                    <button className="quantity-btn" onClick={() => updateQuantity(index, -1)}>−</button>
                                    <span className="quantity-value">{item.quantity}</span>
                                    <button className="quantity-btn" onClick={() => updateQuantity(index, 1)}>+</button>
                                </div>
                                <div className="cart-item-price">
                                    {formatPrice((item.price + (item.selectedAddOns || []).reduce((s, a) => s + a.price, 0)) * item.quantity)}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
            
            {cart.length > 0 && (
                <>
                    <div className="cart-summary">
                        <div className="summary-row"><span>{t('subtotal', language)}</span><span>{formatPrice(subtotal)}</span></div>
                        <div className="summary-row"><span>{t('tax', language)} (10%)</span><span>{formatPrice(tax)}</span></div>
                        <div className="summary-row"><span>{t('serviceFee', language)}</span><span>{formatPrice(serviceFee)}</span></div>
                        <div className="summary-row total"><span>{t('total', language)}</span><span>{formatPrice(total)}</span></div>
                    </div>
                    
                    <div style={{padding: '1rem'}}>
                        <button className="btn btn-primary btn-full" onClick={onCheckout}>
                            {t('proceedCheckout', language)}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

// ❌ You don't have ANY scheduled order logic in CheckoutScreen
// ❌ The code shown in your CheckoutScreen is incomplete

// NEED TO REPLACE CheckoutScreen with this:
function CheckoutScreen({ setScreen, cart, guest, selectedZone, onPlaceOrder, language, canChargeRoom, currentLocation, onClearLocation }) {
    const [deliveryMethod, setDeliveryMethod] = useState('room');
    const [paymentMethod, setPaymentMethod] = useState(canChargeRoom ? 'room' : 'advance'); // 'room' or 'advance'
    const [processing, setProcessing] = useState(false);
    const [tipAmount, setTipAmount] = useState(0);
    const [customTip, setCustomTip] = useState('');
    
    // ✅ ADD SCHEDULED ORDER SUPPORT
    const [orderType, setOrderType] = useState('now');
    const [scheduledDate, setScheduledDate] = useState('');
    const [scheduledTime, setScheduledTime] = useState('');
    
  
    const tipSuggestions = [10, 15, 20, 25];
  
    const { subtotal, tax, serviceFee, total } = useMemo(() => {
        const sub = cart.reduce((sum, item) => {
            const itemTotal = item.price * item.quantity;
            const addOnsTotal = (item.selectedAddOns || []).reduce((s, a) => s + a.price, 0) * item.quantity;
            return sum + itemTotal + addOnsTotal;
        }, 0);
        
        return calculateTotal(sub);
    }, [cart]);
  
    const finalTotal = total + tipAmount;
  
    // ✅ GET AVAILABLE TIME SLOTS FOR SCHEDULED ORDERS
    const getAvailableTimeSlots = () => {
        if (!scheduledDate) return [];
        
        const slots = [];
        const now = new Date();
        const selectedDate = new Date(scheduledDate);
        
        // Get menu schedule based on current time
        const currentHour = now.getHours();
        let schedule = window.QHopConfig.menuSchedules.breakfast;
        if (currentHour >= 11 && currentHour < 16) {
            schedule = window.QHopConfig.menuSchedules.lunch;
        } else if (currentHour >= 16) {
            schedule = window.QHopConfig.menuSchedules.dinner;
        }
        
        const [startH, startM] = schedule.start.split(':').map(Number);
        const [endH, endM] = schedule.end.split(':').map(Number);
        
        for (let h = startH; h <= endH; h++) {
            for (let m = 0; m < 60; m += 15) {
                if (h === endH && m > endM) break;
                
                const slotTime = new Date(selectedDate);
                slotTime.setHours(h, m, 0);
                
                // Only show future slots
                if (slotTime > now) {
                    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                    slots.push({ time, available: true });
                }
            }
        }
        
        return slots;
    };
  
    useEffect(() => {
        if (!canChargeRoom && paymentMethod === 'room') {
            setPaymentMethod('advance');
        }
    }, [canChargeRoom, paymentMethod]);

    const locationLabel = currentLocation?.label || (guest?.room ? `Room ${guest.room}` : 'Room');

    async function handlePlaceOrder() {
        setProcessing(true);
        
        try {
            // Process payment if paying in advance
            if (paymentMethod === 'advance') {
                try {
                    await window.QHopPayment?.processGooglePay(finalTotal, 'USD', 'QHOP Order');
                } catch (paymentError) {
                    console.error('Payment error:', paymentError);
                    alert(`Payment failed: ${paymentError.message || 'Please try again'}`);
                    setProcessing(false);
                    return;
                }
            }
            
            await onPlaceOrder({
                deliveryMethod,
                paymentMethod,
                zone: selectedZone,
                subtotal,
                tax,
                serviceFee,
                tipAmount,
                total: finalTotal,
                orderType,
                scheduledDate: orderType === 'scheduled' ? scheduledDate : null,
                scheduledTime: orderType === 'scheduled' ? scheduledTime : null,
                locationToken: currentLocation?.token || null
            });
            
            setTimeout(() => {
                setProcessing(false);
                setScreen('success');
            }, 1000);
        } catch (error) {
            console.error('Order error:', error);
            alert('Failed to place order. Please try again.');
            setProcessing(false);
        }
    }
  
    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('menu')}>←</button>
                    <div className="logo">{t('checkout', language)}</div>
                </div>
            </header>
            
            <div className="content">
                {/* Order Summary */}
                <div className="card mb-3">
                    <h3 className="mb-2">Order Summary</h3>
                    {cart.map((item, index) => (
                        <div key={index} className="summary-row">
                            <span>{item.name} × {item.quantity}</span>
                            <span>{formatPrice((item.price + (item.selectedAddOns || []).reduce((s, a) => s + a.price, 0)) * item.quantity)}</span>
                        </div>
                    ))}
                    <div className="summary-row" style={{marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)'}}>
                        <span>{t('subtotal', language)}</span><span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="summary-row"><span>{t('tax', language)}</span><span>{formatPrice(tax)}</span></div>
                    <div className="summary-row"><span>{t('serviceFee', language)}</span><span>{formatPrice(serviceFee)}</span></div>
                    {tipAmount > 0 && (
                        <div className="summary-row"><span>Tip</span><span>{formatPrice(tipAmount)}</span></div>
                    )}
                    <div className="summary-row total"><span>{t('total', language)}</span><span>{formatPrice(finalTotal)}</span></div>
                </div>

                {/* ✅ ORDER TYPE SELECTION - THIS IS NEW */}
                <div className="card mb-3">
                    <h3 className="mb-2">When would you like this?</h3>
                    <label className="form-check">
                        <input type="radio" checked={orderType === 'now'} onChange={() => setOrderType('now')} />
                        <span>Order Now (Est. 25 min)</span>
                    </label>
                    <label className="form-check">
                        <input type="radio" checked={orderType === 'scheduled'} onChange={() => setOrderType('scheduled')} />
                        <span>Schedule for Later</span>
                    </label>
                    
                    {orderType === 'scheduled' && (
                        <div className="scheduled-picker">
                            <div className="form-group">
                                <label className="form-label">Select Date</label>
                                <input 
                                    type="date"
                                    className="form-input"
                                    min={new Date().toISOString().split('T')[0]}
                                    max={new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0]}
                                    value={scheduledDate}
                                    onChange={(e) => setScheduledDate(e.target.value)}
                                />
                            </div>
                            
                            {scheduledDate && (
                                <div className="form-group">
                                    <label className="form-label">Select Time</label>
                                    <div className="time-slots" style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem'}}>
                                        {getAvailableTimeSlots().map(slot => (
                                            <div 
                                                key={slot.time}
                                                className={`time-slot ${scheduledTime === slot.time ? 'selected' : ''}`}
                                                onClick={() => setScheduledTime(slot.time)}
                                            >
                                                {slot.time}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            <div className="info-box">
                                <span>ℹ️ </span>
                                <span>You can modify or cancel until preparation starts</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Tip Selection */}
                <div className="card mb-3">
                    <h3 className="mb-2">Add a Tip</h3>
                    <div className="tip-options">
                        {tipSuggestions.map(percent => {
                            const amount = (subtotal * percent) / 100;
                            return (
                                <button
                                    key={percent}
                                    className={`tip-btn ${tipAmount === amount ? 'selected' : ''}`}
                                    onClick={() => { setTipAmount(amount); setCustomTip(''); }}
                                >
                                    {percent}%<br/>
                                    <span className="tip-amount">{formatPrice(amount)}</span>
                                </button>
                            );
                        })}
                        <button
                            className={`tip-btn ${customTip ? 'selected' : ''}`}
                            onClick={() => { setTipAmount(0); setCustomTip('0'); }}
                        >
                            Custom
                        </button>
                    </div>
                    
                    {customTip !== '' && (
                        <input
                            type="number"
                            className="form-input mt-2"
                            placeholder="Enter custom tip amount"
                            value={customTip}
                            onChange={(e) => {
                                setCustomTip(e.target.value);
                                setTipAmount(parseFloat(e.target.value) || 0);
                            }}
                        />
                    )}
                </div>
                
                {/* Delivery Method */}
                <div className="card mb-3">
                    <h3 className="mb-2">{t('deliveryMethod', language)}</h3>
                    <label className="form-check">
                        <input type="radio" checked={deliveryMethod === 'door'} onChange={() => setDeliveryMethod('door')} />
                        <span>Leave at door</span>
                    </label>
                    <label className="form-check">
                        <input type="radio" checked={deliveryMethod === 'room'} onChange={() => setDeliveryMethod('room')} />
                        <span>Deliver to room</span>
                    </label>
                </div>
                
                {/* Payment Method */}
                <div className="card mb-3">
                    <h3 className="mb-2">{t('paymentMethod', language)}</h3>
                    <label className="form-check" style={{ opacity: canChargeRoom ? 1 : 0.5, cursor: canChargeRoom ? 'pointer' : 'not-allowed' }}>
                        <input
                            type="radio"
                            checked={paymentMethod === 'room'}
                            onChange={() => canChargeRoom && setPaymentMethod('room')}
                            disabled={!canChargeRoom}
                        />
                        <span>
                            Charge to Room {guest?.room}
                            {!canChargeRoom && <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-light)' }}>Scan your room QR code to enable</span>}
                        </span>
                    </label>
                    <label className="form-check">
                        <input type="radio" checked={paymentMethod === 'advance'} onChange={() => setPaymentMethod('advance')} />
                        <span>Pay in Advance</span>
                    </label>
                    
                    {paymentMethod === 'advance' && (
                        <div style={{marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border)'}}>
                            <h4 style={{marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-light)'}}>Select Payment Method</h4>
                            {window.QHopPayment?.googlePayAvailable && (
                                <label className="form-check" style={{padding: '0.75rem', border: '2px solid var(--primary)', borderRadius: '8px', cursor: 'pointer', background: 'white'}}>
                                    <input 
                                        type="radio"
                                        name="advancePayment"
                                        checked={true}
                                        readOnly
                                    />
                                    <span style={{marginLeft: '0.5rem', fontWeight: '600'}}>Google Pay</span>
                                </label>
                            )}
                            {!window.QHopPayment?.googlePayAvailable && (
                                <div style={{padding: '0.75rem', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107', fontSize: '0.85rem', color: '#666'}}>
                                    Google Pay will be available for payment processing
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {/* Delivery Location Summary */}
                <div className="card mb-3" style={{ border: '1px solid var(--border)' }}>
                    <h3 className="mb-1">Deliver To</h3>
                    <p style={{ marginBottom: '0.5rem' }}>
                        <strong>{locationLabel}</strong>
                    </p>
                    {currentLocation ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                            Last scanned location QR code. Staff will bring your order here.
                        </p>
                    ) : (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                            No location QR scanned; we’ll default to your room.
                        </p>
                    )}
                    {currentLocation && typeof onClearLocation === 'function' && (
                        <button className="btn btn-secondary" onClick={onClearLocation} style={{ width: 'fit-content' }}>
                            Clear Location
                        </button>
                    )}
                </div>

                <button 
                    className="btn btn-primary btn-full" 
                    onClick={handlePlaceOrder} 
                    disabled={processing || (orderType === 'scheduled' && (!scheduledDate || !scheduledTime))}
                >
                    {processing ? 'Processing...' : t('placeOrder', language)}
                </button>
            </div>
        </>
    );
}

function RestaurantScreen({ setScreen, guest, onBookingComplete, language }) {
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRestaurant, setSelectedRestaurant] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [partySize, setPartySize] = useState(2);
    const [occasion, setOccasion] = useState('');
    const [specialRequests, setSpecialRequests] = useState('');
    const [consentChecked, setConsentChecked] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('free');
    const [showPaymentOptions, setShowPaymentOptions] = useState(false);
    const [processingPayment, setProcessingPayment] = useState(false);
    
    useEffect(() => {
        fetchRestaurants();
    }, []);

    async function fetchRestaurants() {
        try {
            // For now, use config data as restaurants aren't in the API yet
            setRestaurants(window.QHopConfig.restaurantServices || []);
        } catch (error) {
            console.error('Failed to fetch restaurants:', error);
            setRestaurants([]);
        } finally {
            setLoading(false);
        }
    }
  
    const handleReservation = async () => {
      if (!consentChecked) {
        alert('Please confirm that you have read and agree to the terms and conditions.');
        return;
      }
      
      // Process payment if paying in advance
      if (paymentMethod === 'advance') {
        setProcessingPayment(true);
        try {
          await window.QHopPayment?.processGooglePay(0, 'USD', `Restaurant Reservation: ${selectedRestaurant.name}`);
        } catch (paymentError) {
          console.error('Payment error:', paymentError);
          alert(`Payment failed: ${paymentError.message || 'Please try again'}`);
          setProcessingPayment(false);
          return;
        }
        setProcessingPayment(false);
      }
      
      await onBookingComplete({
        type: 'restaurant',
        restaurant: selectedRestaurant,
        date: selectedDate,
        time: selectedTime,
        partySize,
        occasion,
        specialRequests,
        paymentMethod,
        total: 0 // No upfront payment for reservations
      });
    };
  
    if (selectedRestaurant && selectedDate) {
      return (
        <>
          <header className="header">
            <div className="header-left">
              <button className="back-btn" onClick={() => setSelectedDate('')}>←</button>
              <div className="logo">{t('selectTime', language)}</div>
            </div>
          </header>
          <div className="content">
            <div className="card mb-3">
              <h3>{selectedRestaurant.name}</h3>
              <p>{new Date(selectedDate).toLocaleDateString()} • Party of {partySize}</p>
            </div>
            
            <div className="time-slots">
              {generateRestaurantTimeSlots(selectedRestaurant, selectedDate, partySize).map(slot => (
                <div
                  key={slot.time}
                  className={`time-slot ${selectedTime === slot.time ? 'selected' : ''} ${!slot.available ? 'unavailable' : ''}`}
                  onClick={() => slot.available && setSelectedTime(slot.time)}
                >
                  {slot.time}
                  {slot.available && <div className="slot-info">{slot.tablesAvailable} tables</div>}
                </div>
              ))}
            </div>
            
            {selectedTime && !showPaymentOptions && (
              <>
                <div className="form-group">
                  <label className="form-label">{t('occasion', language)} (Optional)</label>
                  <select className="form-select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    <option value="">Select occasion</option>
                    {selectedRestaurant.specialOccasions?.map(occ => (
                      <option key={occ} value={occ}>{occ}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">{t('specialRequests', language)}</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Dietary restrictions, seating preferences..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    rows={4}
                  />
                </div>
                
                {/* Consent Checkbox */}
                <div className="card mb-3" style={{background: '#f8f9fa', border: '1px solid var(--border)'}}>
                  <label className="form-check" style={{display: 'flex', alignItems: 'start', gap: '0.75rem', cursor: 'pointer'}}>
                    <input 
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      style={{marginTop: '0.25rem'}}
                    />
                    <div>
                      <div style={{fontWeight: '600', marginBottom: '0.5rem'}}>Terms & Conditions</div>
                      <div style={{fontSize: '0.85rem', color: 'var(--text-light)', lineHeight: 1.6}}>
                        I confirm that I have read and understood the cancellation policy. Free cancellation up to 24 hours before reservation. 
                        Cancellations within 24 hours may be subject to a fee.
                      </div>
                    </div>
                  </label>
                </div>
                
                <button className="btn btn-primary btn-full" disabled={!consentChecked} onClick={() => setShowPaymentOptions(true)}>
                  Continue to Payment
                </button>
              </>
            )}
            
            {/* Payment Options */}
            {selectedTime && showPaymentOptions && (
              <>
                <div className="card mb-3">
                  <h3 className="mb-2">Select Payment Method</h3>
                  <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'free' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                      <input 
                        type="radio"
                        name="paymentMethod"
                        value="free"
                        checked={paymentMethod === 'free'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div style={{marginLeft: '0.75rem'}}>
                        <div style={{fontWeight: '600'}}>Pay on Site</div>
                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>No payment required now. Pay at the restaurant.</div>
                      </div>
                    </label>
                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'room' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                      <input 
                        type="radio"
                        name="paymentMethod"
                        value="room"
                        checked={paymentMethod === 'room'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div style={{marginLeft: '0.75rem'}}>
                        <div style={{fontWeight: '600'}}>Charge to Room</div>
                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Add to your room bill (Room {guest?.room})</div>
                      </div>
                    </label>
                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'advance' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                      <input 
                        type="radio"
                        name="paymentMethod"
                        value="advance"
                        checked={paymentMethod === 'advance'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div style={{marginLeft: '0.75rem'}}>
                        <div style={{fontWeight: '600'}}>Pay in Advance</div>
                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Pay now with Google Pay</div>
                      </div>
                    </label>
                    
                    {paymentMethod === 'advance' && (
                      <div style={{marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border)'}}>
                        {window.QHopPayment?.googlePayAvailable ? (
                          <div style={{padding: '0.75rem', background: 'white', borderRadius: '8px', border: '2px solid var(--primary)', fontSize: '0.9rem', fontWeight: '600', textAlign: 'center'}}>
                            Google Pay
                          </div>
                        ) : (
                          <div style={{padding: '0.75rem', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107', fontSize: '0.85rem', color: '#666', textAlign: 'center'}}>
                            Google Pay will be available for payment processing
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                
                <button className="btn btn-primary btn-full" onClick={handleReservation} disabled={processingPayment}>
                  {processingPayment ? 'Processing Payment...' : t('confirmReservation', language)}
                </button>
                <button className="btn btn-secondary btn-full mt-2" onClick={() => setShowPaymentOptions(false)}>
                  Back
                </button>
              </>
            )}
          </div>
        </>
      );
    }
  
    if (selectedRestaurant) {
      return (
        <>
          <header className="header">
            <div className="header-left">
              <button className="back-btn" onClick={() => setSelectedRestaurant(null)}>←</button>
              <div className="logo">{selectedRestaurant.name}</div>
            </div>
          </header>
          <div className="content">
            <div 
              key={`restaurant-detail-${selectedRestaurant.id}`}
              className="menu-hero-wrapper" 
              style={{ backgroundImage: `url(bg.png)` }}
            >
              <div className="menu-hero-overlay"></div>
              <div className="menu-hero-content" style={{ '--hero-accent': '#f59e0b' }}>
                <div className="menu-hero-text">
                  <div className="menu-hero-kicker">Reserve Your Table</div>
                  <h2 className="menu-hero-title">{selectedRestaurant.name}</h2>
                  <p className="menu-hero-subtitle">{selectedRestaurant.description || selectedRestaurant.cuisine}</p>
                  <ul className="menu-hero-highlights">
                    <li><span className="menu-hero-bullet" /><span>🍴 {selectedRestaurant.cuisine}</span></li>
                    <li><span className="menu-hero-bullet" /><span>⏰ {selectedRestaurant.openingHours.start} - {selectedRestaurant.openingHours.end}</span></li>
                    {selectedRestaurant.dressCode && <li><span className="menu-hero-bullet" /><span>👔 {selectedRestaurant.dressCode}</span></li>}
                    {selectedRestaurant.capacity && <li><span className="menu-hero-bullet" /><span>👥 Capacity: {selectedRestaurant.capacity} guests</span></li>}
                  </ul>
                </div>
                <div className="menu-hero-image">
                  <img
                    src="image/restaurant.png"
                    alt={selectedRestaurant.name}
                    loading="lazy"
                    onError={(e) => {
                      e.target.src = 'image/restaurant.png';
                      e.target.onerror = () => {
                        e.target.style.display = 'none';
                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                      };
                    }}
                  />
                  <div style={{display: 'none', fontSize: '4rem'}}>🍽️</div>
                </div>
              </div>
            </div>
            
            <div className="card mb-3">
              <h3 className="mb-2">{t('reservationDetails', language)}</h3>
              
              <div className="form-group">
                <label className="form-label">{t('partySize', language)}</label>
                <div className="party-size-selector">
                  {[2, 3, 4, 5, 6, 8].map(size => (
                    <button
                      key={size}
                      className={`size-btn ${partySize === size ? 'selected' : ''}`}
                      onClick={() => setPartySize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="form-group">
                <label className="form-label">{t('selectDate', language)}</label>
                <input
                  type="date"
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                  max={getMaxReservationDate()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>
            </div>
            
            {/* Cancellation Policy */}
            <div className="card mb-3" style={{background: '#e7f3ff', border: '1px solid #2196F3'}}>
              <h3 className="mb-2" style={{color: '#1976D2'}}>📋 Cancellation Policy</h3>
              <p style={{fontSize: '0.9rem', color: '#1976D2', lineHeight: 1.6}}>
                Free cancellation up to 24 hours before your reservation. Cancellations within 24 hours may be subject to a 50% charge. 
                No-shows will be charged the full amount.
              </p>
            </div>
            
            <button className="btn btn-primary btn-full" disabled={!selectedDate}>
              {t('seeAvailability', language)}
            </button>
          </div>
        </>
      );
    }
  
    const blurredBgImage = 'bg.png';
  
    return (
      <>
        <header className="header">
          <div className="header-left">
            <button className="back-btn" onClick={() => setScreen('home')}>←</button>
            <div className="logo">{t('restaurants', language)}</div>
          </div>
        </header>
        <div className="content">
          <div 
            key="restaurant-hero"
            className="menu-hero-wrapper" 
            style={{ backgroundImage: `url(${blurredBgImage})` }}
          >
            <div className="menu-hero-overlay"></div>
            <div className="menu-hero-content" style={{ '--hero-accent': '#f59e0b' }}>
              <div className="menu-hero-text">
                <div className="menu-hero-kicker">Fine Dining</div>
                <h2 className="menu-hero-title">Restaurant Reservations</h2>
                <p className="menu-hero-subtitle">Experience culinary excellence at our award-winning restaurants. Reserve your table for an unforgettable dining experience.</p>
                <ul className="menu-hero-highlights">
                  <li><span className="menu-hero-bullet" /><span>Curated menus by world-renowned chefs</span></li>
                  <li><span className="menu-hero-bullet" /><span>Private dining rooms & special occasions</span></li>
                  <li><span className="menu-hero-bullet" /><span>Wine pairings & sommelier service</span></li>
                </ul>
              </div>
              <div className="menu-hero-image">
                <img
                  src="image/restaurant.png"
                  alt="Restaurant"
                  loading="lazy"
                  onError={(e) => {
                    e.target.src = 'image/restaurant.png';
                    e.target.onerror = () => {
                      e.target.style.display = 'none';
                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                    };
                  }}
                />
                <div style={{display: 'none', fontSize: '4rem'}}>🍽️</div>
              </div>
            </div>
          </div>

          <div className="service-grid">
            {restaurants.map(restaurant => (
              <div key={restaurant.id} className="service-card" onClick={() => setSelectedRestaurant(restaurant)}>
                <div className="service-card-image">
                  <img 
                    src="image/restaurant.png" 
                    alt={restaurant.name}
                    onError={(e) => { 
                      e.target.src = 'image/restaurant.png';
                      e.target.onerror = () => {
                        e.target.style.display = 'none';
                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                      };
                    }}
                  />
                  <div className="service-card-icon-fallback" style={{display: 'none'}}>
                    🍽️
                  </div>
                </div>
                <div className="service-card-content">
                  <h3 className="service-card-title">{restaurant.name}</h3>
                  <p className="service-card-description">{restaurant.cuisine}</p>
                  <div className="service-card-meta">
                    <span>⏰ {restaurant.openingHours.start} - {restaurant.openingHours.end}</span>
                    {restaurant.capacity && <span>👥 Up to {restaurant.capacity} guests</span>}
                  </div>
                </div>
                <div className="service-card-arrow">→</div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }
// Spa Screen - Now pulls from live API
function SpaScreen({ setScreen, guest, onBookingComplete, language }) {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedService, setSelectedService] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [availability, setAvailability] = useState([]);
    const [therapists, setTherapists] = useState([]);
    const [selectedTherapist, setSelectedTherapist] = useState('');
    const [notes, setNotes] = useState('');
    const [consentChecked, setConsentChecked] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('free'); // 'free', 'deposit', 'full', 'room', 'card', 'apple', 'google'
    const [showPaymentOptions, setShowPaymentOptions] = useState(false);
    const [processingPayment, setProcessingPayment] = useState(false);
    const [selectedPaymentType, setSelectedPaymentType] = useState('deposit'); // 'deposit' or 'full'
    const [selectedPaymentProvider, setSelectedPaymentProvider] = useState('google'); // 'google'
    const [upsells, setUpsells] = useState([]);
    const [selectedUpsells, setSelectedUpsells] = useState([]);

    useEffect(() => {
        fetchServices();
    }, []);

    async function fetchServices() {
        try {
            const response = await APIService.get('/api/spa/services');
            setServices(response || []);
            
            // Fetch therapists
            try {
                const therapistsRes = await APIService.get('/api/spa/therapists');
                setTherapists(therapistsRes || []);
            } catch (e) {
                console.error('Failed to fetch therapists:', e);
            }
            
            // Set default upsells
            setUpsells([
                { id: 'upsell1', name: 'Aromatherapy Enhancement', price: 15, description: 'Add essential oils to your treatment' },
                { id: 'upsell2', name: 'Hot Stone Therapy', price: 25, description: 'Add hot stone therapy for deeper relaxation' },
                { id: 'upsell3', name: 'Scalp Massage', price: 10, description: 'Extend treatment with scalp massage' }
            ]);
        } catch (error) {
            console.error('Failed to fetch spa services:', error);
            setServices([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (selectedService && selectedDate) {
            fetchAvailability();
        }
    }, [selectedService, selectedDate]);
    
    // Initialize Stripe card element when card payment is selected
    useEffect(() => {
        // No longer needed - removed Stripe
    }, []);

    async function fetchAvailability() {
        try {
            const response = await APIService.get(`/api/spa/availability/${selectedService.id}/${selectedDate}`);
            setAvailability(response?.slots || []);
            
            // Fetch available therapists for this service
            try {
                const serviceRes = await APIService.get(`/api/spa/services/${selectedService.id}`);
                if (serviceRes?.availableTherapists) {
                    setTherapists(serviceRes.availableTherapists);
                }
            } catch (e) {
                console.error('Failed to fetch therapists:', e);
            }
        } catch (error) {
            console.error('Failed to fetch availability:', error);
            setAvailability([]);
        }
    }

    async function handleBooking() {
        if (!consentChecked) {
            alert('Please confirm that you have read and agree to the terms and conditions.');
            return;
        }
        
        // Process payment if required
        if (paymentMethod === 'deposit' || paymentMethod === 'full') {
            setProcessingPayment(true);
            try {
                const amountToPay = paymentMethod === 'deposit' ? calculateTotal() * 0.5 : calculateTotal();
                
                if (selectedPaymentProvider === 'google') {
                    await window.QHopPayment?.processGooglePay(amountToPay, 'USD', `Spa Booking: ${selectedService.name}`);
                }
            } catch (paymentError) {
                console.error('Payment error:', paymentError);
                alert(`Payment failed: ${paymentError.message || 'Please try again'}`);
                setProcessingPayment(false);
                return;
            }
            setProcessingPayment(false);
        }
        
        const bookingData = {
            type: 'spa',
            service: selectedService,
            date: selectedDate,
            time: selectedTime,
            therapistId: selectedTherapist,
            therapist: therapists.find(t => t.id === selectedTherapist),
            notes: notes,
            paymentMethod: paymentMethod,
            upsells: selectedUpsells,
            total: calculateTotal(),
            guest: guest
        };
        
        const booking = await onBookingComplete(bookingData);
        
        // Save to storage
        if (window.QHopStorage) {
            window.QHopStorage.saveBooking({
                ...bookingData,
                id: booking.id,
                status: 'confirmed',
                createdAt: new Date().toISOString()
            });
        }
        
        // Navigation is handled by createBooking
    }
    
    function calculateTotal() {
        let total = selectedService.price;
        selectedUpsells.forEach(upsellId => {
            const upsell = upsells.find(u => u.id === upsellId);
            if (upsell) total += upsell.price;
        });
        return total;
    }

    if (selectedService && selectedDate && selectedTime && !showPaymentOptions) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => { setSelectedTime(''); }}>←</button>
                        <div className="logo">Complete Booking</div>
                    </div>
                </header>
                <div className="content">
                    <div className="card mb-3">
                        <h3 className="mb-2">Booking Summary</h3>
                        <div className="summary-row">
                            <span>Service:</span>
                            <span>{selectedService.name}</span>
                        </div>
                        <div className="summary-row">
                            <span>Date:</span>
                            <span>{new Date(selectedDate).toLocaleDateString()}</span>
                        </div>
                        <div className="summary-row">
                            <span>Time:</span>
                            <span>{selectedTime}</span>
                        </div>
                        <div className="summary-row">
                            <span>Duration:</span>
                            <span>{selectedService.duration} minutes</span>
                        </div>
                    </div>
                    
                    {/* Therapist Selection */}
                    {therapists.length > 0 && (
                        <div className="form-group">
                            <label className="form-label">Select Therapist (Optional)</label>
                            <select 
                                className="form-input"
                                value={selectedTherapist}
                                onChange={(e) => setSelectedTherapist(e.target.value)}
                            >
                                <option value="">Any Available Therapist</option>
                                {therapists.map(therapist => (
                                    <option key={therapist.id} value={therapist.id}>
                                        {therapist.name} {therapist.specialty ? `- ${therapist.specialty}` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    
                    {/* Upsells */}
                    {upsells.length > 0 && (
                        <div className="card mb-3">
                            <h3 className="mb-2">Add Enhancements</h3>
                            {upsells.map(upsell => (
                                <label key={upsell.id} className="form-check" style={{display: 'flex', alignItems: 'start', gap: '0.75rem', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px', marginBottom: '0.5rem', cursor: 'pointer'}}>
                                    <input 
                                        type="checkbox"
                                        checked={selectedUpsells.includes(upsell.id)}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedUpsells([...selectedUpsells, upsell.id]);
                                            } else {
                                                setSelectedUpsells(selectedUpsells.filter(id => id !== upsell.id));
                                            }
                                        }}
                                    />
                                    <div style={{flex: 1}}>
                                        <div style={{fontWeight: '600'}}>{upsell.name}</div>
                                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>{upsell.description}</div>
                                        <div style={{fontWeight: '600', color: 'var(--primary)', marginTop: '0.25rem'}}>+{formatPrice(upsell.price)}</div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    )}
                    
                    {/* Notes Field */}
                    <div className="form-group">
                        <label className="form-label">Special Notes or Medical Information (e.g., injuries, allergies)</label>
                        <textarea 
                            className="form-textarea"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Please inform us of any injuries, medical conditions, or special requests..."
                            rows={4}
                        />
                    </div>
                    
                    {/* Consent Checkbox */}
                    <div className="card mb-3" style={{background: '#f8f9fa', border: '1px solid var(--border)'}}>
                        <label className="form-check" style={{display: 'flex', alignItems: 'start', gap: '0.75rem', cursor: 'pointer'}}>
                            <input 
                                type="checkbox"
                                checked={consentChecked}
                                onChange={(e) => setConsentChecked(e.target.checked)}
                                style={{marginTop: '0.25rem'}}
                            />
                            <div>
                                <div style={{fontWeight: '600', marginBottom: '0.5rem'}}>Terms & Conditions</div>
                                <div style={{fontSize: '0.85rem', color: 'var(--text-light)', lineHeight: 1.6}}>
                                    I confirm that I have read and understood the cancellation policy and agree to the terms and conditions. 
                                    I understand that I may be asked about medical conditions or injuries before treatment.
                                </div>
                            </div>
                        </label>
                    </div>
                    
                    {/* Total */}
                    <div className="card mb-3" style={{background: 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)', color: 'white'}}>
                        <div className="summary-row" style={{color: 'white'}}>
                            <span style={{fontWeight: '600'}}>Total:</span>
                            <span style={{fontSize: '1.25rem', fontWeight: '700'}}>{formatPrice(calculateTotal())}</span>
                        </div>
                    </div>
                    
                    <button 
                        className="btn btn-primary btn-full" 
                        disabled={!consentChecked}
                        onClick={() => setShowPaymentOptions(true)}
                    >
                        Continue to Payment
                    </button>
                </div>
            </>
        );
    }
    
    // Payment Options Screen
    if (selectedService && selectedDate && selectedTime && showPaymentOptions) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setShowPaymentOptions(false)}>←</button>
                        <div className="logo">Payment Options</div>
                    </div>
                </header>
                <div className="content">
                    <div className="card mb-3">
                        <h3 className="mb-2">Select Payment Method</h3>
                        
                        <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                            <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'free' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                <input 
                                    type="radio"
                                    name="paymentMethod"
                                    value="free"
                                    checked={paymentMethod === 'free'}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                />
                                <div style={{marginLeft: '0.75rem'}}>
                                    <div style={{fontWeight: '600'}}>Pay on Site</div>
                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>No payment required now. Pay at the spa reception.</div>
                                </div>
                            </label>
                            
                            <label className="form-check" style={{padding: '1rem', border: selectedPaymentType === 'deposit' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                <input 
                                    type="radio"
                                    name="paymentType"
                                    value="deposit"
                                    checked={selectedPaymentType === 'deposit'}
                                    onChange={() => {
                                        setSelectedPaymentType('deposit');
                                        setPaymentMethod('deposit');
                                    }}
                                />
                                <div style={{marginLeft: '0.75rem'}}>
                                    <div style={{fontWeight: '600'}}>Pay Deposit (50%)</div>
                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Pay {formatPrice(calculateTotal() * 0.5)} now, rest on site</div>
                                </div>
                            </label>
                            
                            <label className="form-check" style={{padding: '1rem', border: selectedPaymentType === 'full' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                <input 
                                    type="radio"
                                    name="paymentType"
                                    value="full"
                                    checked={selectedPaymentType === 'full'}
                                    onChange={() => {
                                        setSelectedPaymentType('full');
                                        setPaymentMethod('full');
                                    }}
                                />
                                <div style={{marginLeft: '0.75rem'}}>
                                    <div style={{fontWeight: '600'}}>Pay in Full</div>
                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Pay {formatPrice(calculateTotal())} now</div>
                                </div>
                            </label>
                            
                            {(paymentMethod === 'deposit' || paymentMethod === 'full') && (
                                <div style={{marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border)'}}>
                                    <h4 style={{marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-light)'}}>Select Payment Method</h4>
                                    <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
                                        {window.QHopPayment?.googlePayAvailable && (
                                            <label className="form-check" style={{padding: '0.75rem', border: selectedPaymentProvider === 'google' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer'}}>
                                                <input 
                                                    type="radio"
                                                    name="paymentProvider"
                                                    checked={selectedPaymentProvider === 'google'}
                                                    onChange={() => setSelectedPaymentProvider('google')}
                                                />
                                                <span style={{marginLeft: '0.5rem'}}>Google Pay</span>
                                            </label>
                                        )}
                                        {!window.QHopPayment?.googlePayAvailable && (
                                            <div style={{padding: '0.75rem', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107', fontSize: '0.85rem', color: '#666', textAlign: 'center'}}>
                                                Google Pay will be available for payment processing
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                            
                            <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'room' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                <input 
                                    type="radio"
                                    name="paymentMethod"
                                    value="room"
                                    checked={paymentMethod === 'room'}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                />
                                <div style={{marginLeft: '0.75rem'}}>
                                    <div style={{fontWeight: '600'}}>Charge to Room</div>
                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Add to your room bill (Room {guest?.room})</div>
                                </div>
                            </label>
                        </div>
                    </div>
                    
                    <div className="card mb-3">
                        <div className="summary-row">
                            <span>Total Amount:</span>
                            <span style={{fontSize: '1.1rem', fontWeight: '600'}}>{formatPrice(calculateTotal())}</span>
                        </div>
                        {paymentMethod === 'deposit' && (
                            <div className="summary-row" style={{color: 'var(--text-light)', fontSize: '0.9rem'}}>
                                <span>Deposit (50%):</span>
                                <span>{formatPrice(calculateTotal() * 0.5)}</span>
                            </div>
                        )}
                    </div>
                    
                    <button 
                        className="btn btn-primary btn-full" 
                        onClick={handleBooking}
                        disabled={processingPayment}
                    >
                        {processingPayment ? 'Processing Payment...' : 'Confirm Booking'}
                    </button>
                    <button className="btn btn-secondary btn-full mt-2" onClick={() => setShowPaymentOptions(false)}>
                        Back
                    </button>
                </div>
            </>
        );
    }

    if (selectedService && selectedDate) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => { setSelectedDate(''); setSelectedTime(''); setShowPaymentOptions(false); }}>←</button>
                        <div className="logo">{t('selectTime', language)}</div>
                    </div>
                </header>
                <div className="content">
                    <div className="calendar">
                        <div className="calendar-header">{new Date(selectedDate).toLocaleDateString()}</div>
                        <div className="time-slots">
                            {availability.map(slot => (
                                <div 
                                    key={slot.time}
                                    className={`time-slot ${selectedTime === slot.time ? 'selected' : ''} ${!slot.available ? 'unavailable' : ''}`}
                                    onClick={() => slot.available && setSelectedTime(slot.time)}
                                >
                                    {slot.time}
                                </div>
                            ))}
                        </div>
                    </div>
                    <button className="btn btn-primary btn-full mt-3" disabled={!selectedTime} onClick={() => {}}>
                        Continue
                    </button>
                </div>
            </>
        );
    }

    if (selectedService) {
        const blurredBgImage = 'image/spawellblur.png';
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setSelectedService(null)}>←</button>
                        <div className="logo">{selectedService.name}</div>
                    </div>
                </header>
                <div className="content">
                    <div 
                        key={`spa-detail-${selectedService.id}`}
                        className="menu-hero-wrapper" 
                        style={{ backgroundImage: `url(${blurredBgImage})` }}
                    >
                        <div className="menu-hero-overlay"></div>
                        <div className="menu-hero-content" style={{ '--hero-accent': '#ec4899' }}>
                            <div className="menu-hero-text">
                                <div className="menu-hero-kicker">Book Your Treatment</div>
                                <h2 className="menu-hero-title">{selectedService.name}</h2>
                                <p className="menu-hero-subtitle">
                        {selectedService.duration} {t('minutes', language)} • {formatPrice(selectedService.price)}
                    </p>
                            </div>
                            <div className="menu-hero-image">
                                <img
                                    src="image/spawellness.png"
                                    alt={selectedService.name}
                                    loading="lazy"
                                    onError={(e) => {
                                      e.target.src = 'image/spawellness.png';
                                      e.target.onerror = () => {
                                        e.target.style.display = 'none';
                                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                      };
                                    }}
                                />
                                <div style={{display: 'none', fontSize: '4rem'}}>💆</div>
                            </div>
                        </div>
                    </div>
                    <div className="card mb-3">
                        <h3 className="mb-2">Description</h3>
                        <p>{selectedService.description}</p>
                    </div>
                    
                    {/* Benefits */}
                    {selectedService.benefits && selectedService.benefits.length > 0 && (
                    <div className="card mb-3">
                        <h3 className="mb-2">Benefits</h3>
                        <ul style={{marginLeft: '1.5rem'}}>
                            {selectedService.benefits.map((benefit, index) => (
                                <li key={index}>{benefit}</li>
                            ))}
                        </ul>
                        </div>
                    )}
                    
                    {/* Inclusions */}
                    {selectedService.includes && selectedService.includes.length > 0 && (
                        <div className="card mb-3">
                            <h3 className="mb-2">What's Included</h3>
                            <ul style={{marginLeft: '1.5rem'}}>
                                {selectedService.includes.map((item, index) => (
                                    <li key={index}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    
                    {/* Contraindications */}
                    {selectedService.contraindications && selectedService.contraindications.length > 0 && (
                        <div className="card mb-3" style={{background: '#fff3cd', border: '1px solid #ffc107'}}>
                            <h3 className="mb-2" style={{color: '#856404'}}>⚠️ Important Information</h3>
                            <p style={{fontSize: '0.9rem', color: '#856404', marginBottom: '0.5rem'}}>This treatment may not be suitable if you have:</p>
                            <ul style={{marginLeft: '1.5rem', color: '#856404'}}>
                                {selectedService.contraindications.map((item, index) => (
                                    <li key={index} style={{fontSize: '0.9rem'}}>{item}</li>
                                ))}
                            </ul>
                            <p style={{fontSize: '0.85rem', color: '#856404', marginTop: '0.75rem', fontStyle: 'italic'}}>
                                Please inform us of any medical conditions before booking.
                            </p>
                        </div>
                    )}
                    
                    {/* Cancellation Policy */}
                    <div className="card mb-3" style={{background: '#e7f3ff', border: '1px solid #2196F3'}}>
                        <h3 className="mb-2" style={{color: '#1976D2'}}>📋 Cancellation Policy</h3>
                        <p style={{fontSize: '0.9rem', color: '#1976D2', lineHeight: 1.6}}>
                            {selectedService.cancellationPolicy || 'Free cancellation up to 24 hours before your appointment. Cancellations within 24 hours may be subject to a 50% charge. No-shows will be charged the full amount.'}
                        </p>
                    </div>
                    <div className="form-group">
                        <label className="form-label">{t('selectDate', language)}</label>
                        <input 
                            type="date"
                            className="form-input"
                            min={new Date().toISOString().split('T')[0]}
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary btn-full" disabled={!selectedDate}>
                        See Availability
                    </button>
                </div>
            </>
        );
    }

    if (loading) {
        return <window.QHopStartPage.LoadingScreen />;
    }

    const blurredBgImage = 'image/spawellblur.png';

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('spaWellness', language)}</div>
                </div>
            </header>
            <div className="content">
                <div 
                    key="spa-hero"
                    className="menu-hero-wrapper" 
                    style={{ backgroundImage: `url(${blurredBgImage})` }}
                >
                    <div className="menu-hero-overlay"></div>
                    <div className="menu-hero-content" style={{ '--hero-accent': '#ec4899' }}>
                        <div className="menu-hero-text">
                            <div className="menu-hero-kicker">Wellness & Relaxation</div>
                            <h2 className="menu-hero-title">Spa & Wellness</h2>
                            <p className="menu-hero-subtitle">Indulge in luxurious treatments designed to rejuvenate your mind, body, and spirit. Book your perfect escape.</p>
                            <ul className="menu-hero-highlights">
                                <li><span className="menu-hero-bullet" /><span>Signature massages & therapeutic treatments</span></li>
                                <li><span className="menu-hero-bullet" /><span>Premium skincare & beauty services</span></li>
                                <li><span className="menu-hero-bullet" /><span>Open daily: 9:00 AM - 8:00 PM</span></li>
                            </ul>
                </div>
                        <div className="menu-hero-image">
                            <img
                                src="image/spawellness.png"
                                alt="Spa & Wellness"
                                loading="lazy"
                                onError={(e) => {
                                  e.target.src = 'image/spawellness.png';
                                  e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                  };
                                }}
                            />
                            <div style={{display: 'none', fontSize: '4rem'}}>💆</div>
                        </div>
                    </div>
                </div>

                <div className="service-grid">
                    {services.map(service => (
                        <div key={service.id} className="service-card" onClick={() => setSelectedService(service)}>
                            <div className="service-card-image">
                                <img 
                                    src="image/spawellness.png" 
                                    alt={service.name}
                                    onError={(e) => { 
                                      e.target.src = 'image/spawellness.png';
                                      e.target.onerror = () => {
                                        e.target.style.display = 'none';
                                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                      };
                                    }}
                                />
                                <div className="service-card-icon-fallback" style={{display: 'none'}}>
                                    💆
                                </div>
                            </div>
                            <div className="service-card-content">
                                <h3 className="service-card-title">{service.name}</h3>
                                <p className="service-card-description">{service.description}</p>
                                <div className="service-card-meta">
                                    <span>⏱️ {service.duration} min</span>
                                    <span>💰 {formatPrice(service.price)}</span>
                                </div>
                            </div>
                            <div className="service-card-arrow">→</div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

function GymScreen({ setScreen, guest, onBookingComplete, language }) {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedService, setSelectedService] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [availability, setAvailability] = useState([]);
    const [notes, setNotes] = useState('');
    const [consentChecked, setConsentChecked] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('free');
    const [showPaymentOptions, setShowPaymentOptions] = useState(false);
    const [processingPayment, setProcessingPayment] = useState(false);

    useEffect(() => {
        fetchClasses();
    }, []);

    async function fetchClasses() {
        try {
            // For now, use config data as gym services aren't in the API yet
            setServices(window.QHopConfig.gymServices || []);
        } catch (error) {
            console.error('Failed to fetch gym classes:', error);
            setServices([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (selectedService && selectedDate) {
            setAvailability(MockDataService.generateTimeSlots(selectedDate));
        }
    }, [selectedService, selectedDate]);
    async function handleBooking() {
        if (!consentChecked) {
            alert('Please confirm that you have read and agree to the terms and conditions.');
            return;
        }
        
        // Process payment if paying in advance
        if (paymentMethod === 'advance') {
            setProcessingPayment(true);
            try {
                await window.QHopPayment?.processGooglePay(selectedService.price, 'USD', `Gym Booking: ${selectedService.name}`);
            } catch (paymentError) {
                console.error('Payment error:', paymentError);
                alert(`Payment failed: ${paymentError.message || 'Please try again'}`);
                setProcessingPayment(false);
                return;
            }
            setProcessingPayment(false);
        }
        
        await onBookingComplete({
            type: 'gym',
            service: selectedService,
            date: selectedDate,
            time: selectedTime,
            notes: notes,
            paymentMethod: paymentMethod,
            total: selectedService.price
        });
    }

    if (selectedService && selectedDate) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => { setSelectedDate(''); setSelectedTime(''); }}>←</button>
                        <div className="logo">{t('selectTime', language)}</div>
                    </div>
                </header>
                <div className="content">
                    <div className="calendar">
                        <div className="calendar-header">{new Date(selectedDate).toLocaleDateString()}</div>
                        <div className="time-slots">
                            {availability.map(slot => (
                                <div 
                                    key={slot.time}
                                    className={`time-slot ${selectedTime === slot.time ? 'selected' : ''} ${!slot.available ? 'unavailable' : ''}`}
                                    onClick={() => slot.available && setSelectedTime(slot.time)}
                                >
                                    {slot.time}
                                </div>
                            ))}
                        </div>
                    </div>
                    {selectedTime && !showPaymentOptions && (
                        <>
                            <div className="form-group">
                                <label className="form-label">Special Notes (e.g., fitness level, injuries, preferences)</label>
                                <textarea 
                                    className="form-textarea"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Please inform us of any injuries, fitness level, or special requests..."
                                    rows={4}
                                />
                            </div>
                            
                            {/* Consent Checkbox */}
                            <div className="card mb-3" style={{background: '#f8f9fa', border: '1px solid var(--border)'}}>
                                <label className="form-check" style={{display: 'flex', alignItems: 'start', gap: '0.75rem', cursor: 'pointer'}}>
                                    <input 
                                        type="checkbox"
                                        checked={consentChecked}
                                        onChange={(e) => setConsentChecked(e.target.checked)}
                                        style={{marginTop: '0.25rem'}}
                                    />
                                    <div>
                                        <div style={{fontWeight: '600', marginBottom: '0.5rem'}}>Terms & Conditions</div>
                                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)', lineHeight: 1.6}}>
                                            I confirm that I have read and understood the cancellation policy and agree to the terms and conditions. 
                                            I understand that I may be asked about fitness level or injuries before the class.
                                        </div>
                                    </div>
                                </label>
                            </div>
                            
                            <button className="btn btn-primary btn-full" disabled={!consentChecked} onClick={() => setShowPaymentOptions(true)}>
                                Continue to Payment - {formatPrice(selectedService.price)}
                    </button>
                        </>
                    )}
                    
                    {/* Payment Options */}
                    {selectedTime && showPaymentOptions && (
                        <>
                            <div className="card mb-3">
                                <h3 className="mb-2">Select Payment Method</h3>
                                <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'free' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                        <input 
                                            type="radio"
                                            name="paymentMethod"
                                            value="free"
                                            checked={paymentMethod === 'free'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div style={{marginLeft: '0.75rem'}}>
                                            <div style={{fontWeight: '600'}}>Pay on Site</div>
                                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>No payment required now. Pay at the gym reception.</div>
                                        </div>
                                    </label>
                                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'room' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                        <input 
                                            type="radio"
                                            name="paymentMethod"
                                            value="room"
                                            checked={paymentMethod === 'room'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div style={{marginLeft: '0.75rem'}}>
                                            <div style={{fontWeight: '600'}}>Charge to Room</div>
                                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Add to your room bill (Room {guest?.room})</div>
                                        </div>
                                    </label>
                                    <label className="form-check" style={{padding: '1rem', border: paymentMethod === 'advance' ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: '12px', cursor: 'pointer'}}>
                                        <input 
                                            type="radio"
                                            name="paymentMethod"
                                            value="advance"
                                            checked={paymentMethod === 'advance'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div style={{marginLeft: '0.75rem'}}>
                                            <div style={{fontWeight: '600'}}>Pay in Advance</div>
                                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)'}}>Pay now with Google Pay</div>
                                        </div>
                                    </label>
                                    
                                    {paymentMethod === 'advance' && (
                                        <div style={{marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px', border: '1px solid var(--border)'}}>
                                            {window.QHopPayment?.googlePayAvailable ? (
                                                <div style={{padding: '0.75rem', background: 'white', borderRadius: '8px', border: '2px solid var(--primary)', fontSize: '0.9rem', fontWeight: '600', textAlign: 'center'}}>
                                                    Google Pay
                                                </div>
                                            ) : (
                                                <div style={{padding: '0.75rem', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107', fontSize: '0.85rem', color: '#666', textAlign: 'center'}}>
                                                    Google Pay will be available for payment processing
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            <button className="btn btn-primary btn-full" onClick={handleBooking} disabled={processingPayment}>
                                {processingPayment ? 'Processing Payment...' : `${t('confirm', language)} - ${formatPrice(selectedService.price)}`}
                            </button>
                            <button className="btn btn-secondary btn-full mt-2" onClick={() => setShowPaymentOptions(false)}>
                                Back
                            </button>
                        </>
                    )}
                </div>
            </>
        );
    }

    if (selectedService) {
        const blurredBgImage = 'bg.png';
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setSelectedService(null)}>←</button>
                        <div className="logo">{selectedService.name}</div>
                    </div>
                </header>
                <div className="content">
                    <div 
                        key={`gym-detail-${selectedService.id}`}
                        className="menu-hero-wrapper" 
                        style={{ backgroundImage: `url(${blurredBgImage})` }}
                    >
                        <div className="menu-hero-overlay"></div>
                        <div className="menu-hero-content" style={{ '--hero-accent': '#0ea5e9' }}>
                            <div className="menu-hero-text">
                                <div className="menu-hero-kicker">Book Your Class</div>
                                <h2 className="menu-hero-title">{selectedService.name}</h2>
                                <p className="menu-hero-subtitle">
                        {selectedService.duration} {t('minutes', language)} • {formatPrice(selectedService.price)}
                                    {selectedService.instructor && ` • with ${selectedService.instructor}`}
                                </p>
                            </div>
                            <div className="menu-hero-image">
                            <img
                                src="image/gym.png"
                                alt={selectedService.name}
                                loading="lazy"
                                onError={(e) => {
                                  e.target.src = 'image/gym.png';
                                  e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                  };
                                }}
                            />
                            <div style={{display: 'none', fontSize: '4rem'}}>💪</div>
                            </div>
                        </div>
                    </div>
                    <div className="card mb-3">
                        <h3 className="mb-2">Description</h3>
                        <p>{selectedService.description}</p>
                        <div style={{marginTop: '1rem', display: 'flex', justifyContent: 'space-between'}}>
                            <span><strong>Instructor:</strong> {selectedService.instructor}</span>
                            <span><strong>Capacity:</strong> {selectedService.capacity} spots</span>
                        </div>
                    </div>
                    
                    {/* Cancellation Policy */}
                    <div className="card mb-3" style={{background: '#e7f3ff', border: '1px solid #2196F3'}}>
                        <h3 className="mb-2" style={{color: '#1976D2'}}>📋 Cancellation Policy</h3>
                        <p style={{fontSize: '0.9rem', color: '#1976D2', lineHeight: 1.6}}>
                            Free cancellation up to 24 hours before your class. Cancellations within 24 hours may be subject to a 50% charge. 
                            No-shows will be charged the full amount.
                        </p>
                    </div>
                    <div className="form-group">
                        <label className="form-label">{t('selectDate', language)}</label>
                        <input 
                            type="date"
                            className="form-input"
                            min={new Date().toISOString().split('T')[0]}
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary btn-full" disabled={!selectedDate}>
                        See Availability
                    </button>
                </div>
            </>
        );
    }

    if (loading) {
        return <window.QHopStartPage.LoadingScreen />;
    }

    const blurredBgImage = 'bg.png';

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('gymFitness', language)}</div>
                </div>
            </header>
            <div className="content">
                <div 
                    key="gym-hero"
                    className="menu-hero-wrapper" 
                    style={{ backgroundImage: `url(${blurredBgImage})` }}
                >
                    <div className="menu-hero-overlay"></div>
                    <div className="menu-hero-content" style={{ '--hero-accent': '#0ea5e9' }}>
                        <div className="menu-hero-text">
                            <div className="menu-hero-kicker">Fitness & Wellness</div>
                            <h2 className="menu-hero-title">Gym & Classes</h2>
                            <p className="menu-hero-subtitle">Elevate your fitness journey with expert-led classes and state-of-the-art facilities. Book your session today.</p>
                            <ul className="menu-hero-highlights">
                                <li><span className="menu-hero-bullet" /><span>Expert instructors & personalized training</span></li>
                                <li><span className="menu-hero-bullet" /><span>State-of-the-art equipment & facilities</span></li>
                                <li><span className="menu-hero-bullet" /><span>Open daily: 6:00 AM - 10:00 PM</span></li>
                            </ul>
                </div>
                        <div className="menu-hero-image">
                            <img
                                src="image/gym.png"
                                alt="Gym & Fitness"
                                loading="lazy"
                                onError={(e) => {
                                  e.target.src = 'image/gym.png';
                                  e.target.onerror = () => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                  };
                                }}
                            />
                            <div style={{display: 'none', fontSize: '4rem'}}>💪</div>
                        </div>
                    </div>
                </div>

                <div className="service-grid">
                    {services.map(service => (
                        <div key={service.id} className="service-card" onClick={() => setSelectedService(service)}>
                            <div className="service-card-image">
                                <img 
                                    src="image/gym.png" 
                                    alt={service.name}
                                    onError={(e) => { 
                                      e.target.src = 'image/gym.png';
                                      e.target.onerror = () => {
                                        e.target.style.display = 'none';
                                        if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                      };
                                    }}
                                />
                                <div className="service-card-icon-fallback" style={{display: 'none'}}>
                                    💪
                                </div>
                            </div>
                            <div className="service-card-content">
                                <h3 className="service-card-title">{service.name}</h3>
                                <p className="service-card-description">{service.description}</p>
                                <div className="service-card-meta">
                                    <span>⏱️ {service.duration} min</span>
                                    <span>💰 {formatPrice(service.price)}</span>
                                    {service.instructor && <span>👤 {service.instructor}</span>}
                                </div>
                            </div>
                            <div className="service-card-arrow">→</div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
function OrdersScreen({ setScreen, orders, language, guest, onCancelOrder }) {
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState({});
    const [showSupportChat, setShowSupportChat] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const { appSettings } = window.QHopConfig;

    // Update countdown timers for all active orders
    useEffect(() => {
        const interval = setInterval(() => {
            const newTimeRemaining = {};
            orders.forEach(order => {
                if (order.status !== 'delivered' && order.status !== 'cancelled' && order.createdAt && order.estimatedTime) {
                    const createdAt = typeof order.createdAt === 'number' ? order.createdAt : new Date(order.createdAt).getTime();
                    const elapsed = Date.now() - createdAt;
                    const estimatedMs = (order.estimatedTime || 30) * 60000;
                    const remaining = Math.max(0, estimatedMs - elapsed);
                    newTimeRemaining[order.id] = Math.floor(remaining / 1000);
                }
            });
            setTimeRemaining(newTimeRemaining);
        }, 1000);

        return () => clearInterval(interval);
    }, [orders]);

    const orderStatusFlow = [
        { status: 'pending', label: 'Order Submitted', icon: '📝' },
        { status: 'confirmed', label: 'Confirmed by Kitchen', icon: '✓' },
        { status: 'preparing', label: 'In Preparation', icon: '👨‍🍳' },
        { status: 'ready', label: 'Ready for Delivery', icon: '✅' },
        { status: 'delivering', label: 'Out for Delivery', icon: '🚗' },
        { status: 'delivered', label: 'Delivered', icon: '🎉' }
    ];

    function getStepStatus(order, status) {
        const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered'];
        const currentIndex = statuses.indexOf(order.status);
        const stepIndex = statuses.indexOf(status);
        
        if (stepIndex < currentIndex) return 'completed';
        if (stepIndex === currentIndex) return 'current';
        return 'pending';
    }

    function formatTime(timestamp) {
        if (!timestamp) return '';
        return new Date(timestamp).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false
        });
    }

    function formatCountdown(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    // Calculate estimated delivery time for an order
    const getEstimatedDeliveryTime = (order) => {
        if (!order || order.status === 'delivered' || order.status === 'cancelled') return null;
        const estimatedMinutes = order.estimatedTime || 25;
        const deliveryTime = new Date(order.createdAt);
        deliveryTime.setMinutes(deliveryTime.getMinutes() + estimatedMinutes);
        return deliveryTime;
    };

    const handleCancelOrderClick = async (order) => {
        if (!confirm('Are you sure you want to cancel this order?')) return;
        
        setCancelling(true);
        try {
            const response = await fetch(`/api/orders/${order.id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                window.QHopUtils.showNotification('Order Cancelled', 'Your order has been cancelled successfully');
                if (onCancelOrder) {
                    onCancelOrder(order.id);
                }
                setSelectedOrder(null);
            } else {
                throw new Error('Failed to cancel order');
            }
        } catch (error) {
            console.error('Cancel order error:', error);
            alert('Failed to cancel order. Please try again or contact support.');
        } finally {
            setCancelling(false);
        }
    };

    if (selectedOrder) {
        // Use the improved OrderTrackingScreen component
        return (
            <OrderTrackingScreen 
                order={selectedOrder}
                orders={orders}
                setScreen={(screen) => {
                    if (screen === 'home' || screen === 'orders') {
                        setSelectedOrder(null);
                        if (screen === 'home') setScreen('home');
                    } else {
                        setScreen(screen);
                    }
                }}
                language={language}
                guest={guest}
                onCancelOrder={handleCancelOrderClick}
            />
        );
    }

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('orders', language)}</div>
                </div>
                <div className="header-right">
                    <button 
                        className="icon-btn"
                        onClick={() => setShowSupportChat(true)}
                        title="Need Help?"
                    >
                        💬
                    </button>
                </div>
            </header>
            <div className="content">
                {orders.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📋</div>
                        <div className="empty-text">{t('noOrdersYet', language)}</div>
                    </div>
                ) : (
                    <div className="admin-list">
                        {orders.map(order => (
                            <div 
                                key={order.id} 
                                className="admin-item"
                                onClick={() => setSelectedOrder(order)}
                                style={{cursor: 'pointer'}}
                            >
                                <div className="admin-item-header">
                                    <div>
                                        <div className="admin-item-id">{order.id}</div>
                                        <div className="admin-item-meta">
                                            {order.createdAt ? (typeof order.createdAt === 'number' 
                                                ? new Date(order.createdAt).toLocaleString() 
                                                : new Date(order.createdAt).toLocaleString()) 
                                            : 'Recently'}
                                        </div>
                                        {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                            <div className="admin-item-meta" style={{color: 'var(--primary)', fontWeight: '600'}}>
                                                ⏱️ ETA: {formatCountdown(timeRemaining[order.id] || 0)}
                                            </div>
                                        )}
                                    </div>
                                    <span className={`status-badge status-${order.status}`}>
                                        {order.status}
                                    </span>
                                </div>
                                <div className="admin-item-content">
                                    <div style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                                        {order.items.map((item, idx) => (
                                            <div key={idx}>
                                                {item.name} × {item.quantity}
                                                {item.selectedAddOns && item.selectedAddOns.length > 0 && (
                                                    <span style={{color: 'var(--text-light)', fontSize: '0.8rem'}}>
                                                        {' '}(+ {item.selectedAddOns.map(a => a.name).join(', ')})
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <div style={{fontWeight: '600', marginTop: '0.5rem'}}>
                                        Total: {formatPrice(order.total)}
                                    </div>
                                    
                                    {/* Quick Status Progress Bar */}
                                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                        <div style={{marginTop: '0.75rem'}}>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                fontSize: '0.75rem',
                                                color: 'var(--text-light)',
                                                marginBottom: '0.25rem'
                                            }}>
                                                <span>Order Progress</span>
                                                <span>{order.status}</span>
                                            </div>
                                            <div style={{
                                                height: '4px',
                                                background: 'var(--border)',
                                                borderRadius: '2px',
                                                overflow: 'hidden'
                                            }}>
                                                <div style={{
                                                    height: '100%',
                                                    background: 'var(--primary)',
                                                    width: `${(orderStatusFlow.findIndex(s => s.status === order.status) + 1) / orderStatusFlow.length * 100}%`,
                                                    transition: 'width 0.3s ease'
                                                }}></div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="admin-item-actions">
                                    <button 
                                        className="btn btn-sm btn-primary"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedOrder(order);
                                        }}
                                    >
                                        Track Order
                                    </button>
                                    <button className="btn btn-sm btn-secondary">
                                        View Details
                                    </button>
                                    <button 
    className="btn btn-sm btn-secondary" 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            addToWallet(order);
                                        }}
>
                                        Add to Wallet
</button>
                                    {order.status === 'pending' && (
<button 
                                            className="btn btn-sm btn-danger"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleCancelOrderClick(order);
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showSupportChat && (
                <SupportChoiceModal 
                    orders={orders}
                    guest={guest}
                    onClose={() => setShowSupportChat(false)}
                    language={language}
                />
            )}
        </>
    );
}
// REPLACE BookingsScreen:
function BookingsScreen({ setScreen, bookings, language }) {
    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('bookings', language)}</div>
                </div>
            </header>
            <div className="content">
                {bookings.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📅</div>
                        <div className="empty-text">{t('noBookingsYet', language)}</div>
                    </div>
 ) : (
    <div className="admin-list">
        {bookings.map(booking => (
            <div key={booking.id} className="admin-item">
                <div className="admin-item-header">
                    <div>
                        <div className="admin-item-id">{booking.id}</div>
                        <div className="admin-item-meta">
                            {booking.createdAt ? (typeof booking.createdAt === 'number' 
                                ? new Date(booking.createdAt).toLocaleString() 
                                : new Date(booking.createdAt).toLocaleString()) 
                            : 'Recently'}
                        </div>
                    </div>
                    <span className={`status-badge status-${booking.status}`}>
                        {booking.status}
                    </span>
                </div>
                <div className="admin-item-content">
                    <div style={{fontSize: '1rem', fontWeight: '600'}}>
                        {booking.service?.name || booking.restaurant?.name || booking.type === 'restaurant' ? 'Restaurant Reservation' : 'Booking'}
                    </div>
                    <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                        {booking.date} at {booking.time} • {formatPrice(booking.total || 0)}
                        {booking.partySize && ` • Party of ${booking.partySize}`}
                    </div>
                    {booking.therapist && (
                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                            Therapist: {booking.therapist?.name || booking.therapistId}
                        </div>
                    )}
                    {booking.notes && (
                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem', fontStyle: 'italic'}}>
                            {booking.notes}
                        </div>
                    )}
                </div>
                <div className="admin-item-actions" style={{display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem'}}>
                    <button 
                        className="btn btn-sm btn-secondary"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (window.QHopCalendar) {
                                window.QHopCalendar.downloadICal(booking);
                            }
                        }}
                    >
                        Download iCal
                    </button>
                    <button 
                        className="btn btn-sm btn-secondary"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (window.QHopCalendar) {
                                window.QHopCalendar.openGoogleCalendar(booking);
                            }
                        }}
                    >
                        Google Calendar
                    </button>
                    <button 
                        className="btn btn-sm btn-secondary"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (window.QHopTicket) {
                                window.QHopTicket.downloadTicket(booking);
                            }
                        }}
                    >
                        Download Ticket
                    </button>
                </div>
            </div>
        ))}
    </div>
)}
</div>
</>
);
}

function AssistanceScreen({ setScreen, guest, selectedZone, onRequest, language }) {
    const [requestType, setRequestType] = useState('');
    const [details, setDetails] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit() {
        if (submitting) return;
        setSubmitting(true);
        const result = await onRequest(requestType, details);
        if (!result) {
            setSubmitting(false);
            return;
        }
        setSubmitted(true);
        setTimeout(() => setScreen('home'), 3000);
    }

    if (submitted) {
        return (
            <>
                <header className="header">
                    <div className="logo">{t('assistanceRequested', language)}</div>
                </header>
                <div className="content" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center'}}>
                    <div className="success-icon">✓</div>
                    <h2 className="success-title">{t('assistanceRequested', language)}</h2>
                    <p>{t('staffNotified', language)}</p>
                </div>
            </>
        );
    }

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('requestAssistance', language)}</div>
                </div>
            </header>
            <div className="content">
                <h3 className="mb-2">{t('assistanceType', language)}</h3>
                <div style={{marginBottom: '2rem'}}>
                    {['generalAssistance', 'billRequest', 'waiterService', 'housekeeping'].map(type => (
                        <label key={type} className="form-check">
                            <input 
                                type="radio"
                                checked={requestType === type}
                                onChange={() => setRequestType(type)}
                            />
                            <span>{t(type, language)}</span>
                        </label>
                    ))}
                </div>
                <div className="form-group">
                    <label className="form-label">Additional Details</label>
                    <textarea 
                        className="form-textarea"
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder="Please describe your request..."
                    />
                </div>
                <button className="btn btn-primary btn-full" onClick={handleSubmit} disabled={!requestType || submitting}>
                    {submitting ? 'Requesting…' : t('requestAssistance', language)}
                </button>
            </div>
        </>
    );
}

// ====================
// SUPPORT CHOICE MODAL
// ====================
function SupportChoiceModal({ orders, guest, onClose, language }) {
    const { appSettings } = window.QHopConfig;
    const [showChat, setShowChat] = useState(false);

    if (showChat) {
        return (
            <SupportChat 
                order={null}
                orders={orders}
                guest={guest}
                onClose={onClose}
                language={language}
            />
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '400px'}}>
                <div className="modal-header">
                    <h3 className="modal-title">Need Help?</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                <div className="modal-body" style={{padding: '2rem 1.5rem'}}>
                    <p style={{textAlign: 'center', marginBottom: '1.5rem', color: 'var(--text-light)'}}>
                        How would you like to contact support?
                    </p>
                    <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={() => window.location.href = `tel:${appSettings.support.phone}`}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.75rem',
                                padding: '1rem',
                                fontSize: '1rem'
                            }}
                        >
                            <span style={{fontSize: '1.5rem'}}>📞</span>
                            <div style={{textAlign: 'left', flex: 1}}>
                                <div style={{fontWeight: '600'}}>Call Support</div>
                                <div style={{fontSize: '0.85rem', opacity: 0.9}}>{appSettings.support.phoneDisplay}</div>
                            </div>
                        </button>
                        <button 
                            className="btn btn-secondary btn-full"
                            onClick={() => setShowChat(true)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.75rem',
                                padding: '1rem',
                                fontSize: '1rem'
                            }}
                        >
                            <span style={{fontSize: '1.5rem'}}>💬</span>
                            <div style={{textAlign: 'left', flex: 1}}>
                                <div style={{fontWeight: '600'}}>Chat Support</div>
                                <div style={{fontSize: '0.85rem', opacity: 0.9}}>{appSettings.support.quickResponse}</div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ====================
// SUPPORT CHAT COMPONENT
// ====================
function SupportChat({ order, orders, guest, onClose, language }) {
    const [selectedOrder, setSelectedOrder] = useState(order || null);
    const [showOrderSelect, setShowOrderSelect] = useState(!order);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const { appSettings } = window.QHopConfig;
    const { t, formatPrice } = window.QHopUtils;

    useEffect(() => {
        if (selectedOrder && !showOrderSelect) {
            // Initial greeting message with order context
            const greeting = {
                id: Date.now(),
                text: `Hello ${guest?.name || 'Guest'}! 👋 How can I help you with your order ${selectedOrder.id}?`,
                sender: 'support',
                timestamp: Date.now()
            };
            setMessages([greeting]);
        } else if (!selectedOrder && !showOrderSelect) {
            // General support greeting
            const greeting = {
                id: Date.now(),
                text: `Hello ${guest?.name || 'Guest'}! 👋 How can I assist you today?`,
                sender: 'support',
                timestamp: Date.now()
            };
            setMessages([greeting]);
        }
    }, [selectedOrder, showOrderSelect]);

    const handleOrderSelect = (order) => {
        setSelectedOrder(order);
        setShowOrderSelect(false);
    };

    const sendMessage = () => {
        if (!inputMessage.trim()) return;

        const userMessage = {
            id: Date.now(),
            text: inputMessage,
            sender: 'user',
            timestamp: Date.now()
        };

        setMessages(prev => [...prev, userMessage]);
        const messageText = inputMessage;
        setInputMessage('');

        // Instant response - no delay, no typing indicator
        const responses = [
            "I understand your concern. Let me help you with that.",
            "Thank you for reaching out. I'm looking into this for you.",
            "I can definitely assist you with that. One moment please.",
            "I've noted your request. Our team will address this shortly."
        ];
        
        const supportMessage = {
            id: Date.now() + 1,
            text: responses[Math.floor(Math.random() * responses.length)],
            sender: 'support',
            timestamp: Date.now()
        };
        
        // Add response immediately
        setMessages(prev => [...prev, supportMessage]);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // Order Selection Modal
    if (showOrderSelect) {
        return (
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal support-order-select-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '500px', borderRadius: '16px'}}>
                    <div className="modal-header">
                        <h3 className="modal-title">Select Order for Support</h3>
                        <button className="close-btn" onClick={onClose}>×</button>
                    </div>
                    <div className="modal-body" style={{maxHeight: '60vh', overflowY: 'auto'}}>
                        {orders && orders.length > 0 ? (
                            <>
                                <p style={{marginBottom: '1rem', color: 'var(--text-light)', fontSize: '0.9rem'}}>
                                    Select an order to get support, or continue for general assistance.
                                </p>
                                <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                                    {orders.map(orderItem => (
                                        <div 
                                            key={orderItem.id}
                                            className="card"
                                            onClick={() => handleOrderSelect(orderItem)}
                                            style={{
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                borderRadius: '12px'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                        >
                                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem'}}>
                                                <div>
                                                    <strong>Order {orderItem.id}</strong>
                                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                                                        {new Date(orderItem.createdAt).toLocaleString()}
                                                    </div>
                                                </div>
                                                <span className={`status-badge status-${orderItem.status}`}>
                                                    {orderItem.status}
                                                </span>
                                            </div>
                                            <div style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                                                {orderItem.items.slice(0, 2).map(item => `${item.name} × ${item.quantity}`).join(', ')}
                                                {orderItem.items.length > 2 && ` +${orderItem.items.length - 2} more`}
                                            </div>
                                            <div style={{fontSize: '0.9rem', fontWeight: '600', marginTop: '0.5rem', color: 'var(--primary)'}}>
                                                Total: {formatPrice(orderItem.total)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button 
                                    className="btn btn-secondary btn-full mt-2"
                                    onClick={() => {
                                        setSelectedOrder(null);
                                        setShowOrderSelect(false);
                                    }}
                                    style={{borderRadius: '12px'}}
                                >
                                    Continue without order (General Support)
                                </button>
                            </>
                        ) : (
                            <div className="empty-state">
                                <div className="empty-icon">📋</div>
                                <div className="empty-text">No orders found</div>
                                <button 
                                    className="btn btn-primary mt-2"
                                    onClick={() => {
                                        setSelectedOrder(null);
                                        setShowOrderSelect(false);
                                    }}
                                    style={{borderRadius: '12px'}}
                                >
                                    Continue without order
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal support-chat-modal" onClick={(e) => e.stopPropagation()} style={{maxWidth: '500px', height: '600px', display: 'flex', flexDirection: 'column', borderRadius: '16px'}}>
                <div className="modal-header" style={{borderBottom: '1px solid var(--border)', borderRadius: '16px 16px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1}}>
                        <div style={{width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.2rem'}}>
                            💬
                        </div>
                        <div style={{flex: 1}}>
                            <h3 className="modal-title" style={{margin: 0, fontSize: '1rem'}}>Support Chat</h3>
                            <p style={{margin: 0, fontSize: '0.75rem', color: 'var(--text-light)'}}>
                                {selectedOrder ? `Order ${selectedOrder.id}` : 'General Support'} • {appSettings.support.quickResponse}
                            </p>
                        </div>
                    </div>
                    <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                        <button 
                            className="icon-btn"
                            onClick={() => window.location.href = `tel:${appSettings.support.phone}`}
                            title="Call Support"
                            style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '8px',
                                border: '1px solid var(--border)',
                                background: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.2rem',
                                cursor: 'pointer'
                            }}
                        >
                            📞
                        </button>
                        <button className="close-btn" onClick={onClose}>×</button>
                    </div>
                </div>
                
                <div className="support-chat-messages" style={{flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                    {messages.map(msg => (
                        <div 
                            key={msg.id} 
                            style={{
                                display: 'flex',
                                justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                                animation: 'fadeIn 0.2s ease'
                            }}
                        >
                            <div style={{
                                maxWidth: '75%',
                                padding: '0.75rem 1rem',
                                borderRadius: '12px',
                                background: msg.sender === 'user' ? 'var(--primary)' : 'var(--surface)',
                                color: msg.sender === 'user' ? 'white' : 'var(--text-dark)',
                                fontSize: '0.9rem',
                                lineHeight: 1.5
                            }}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                </div>
                
                <div style={{padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem', borderRadius: '0 0 16px 16px'}}>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Type your message..."
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        style={{flex: 1, borderRadius: '12px'}}
                    />
                    <button 
                        className="btn btn-primary"
                        onClick={sendMessage}
                        disabled={!inputMessage.trim()}
                        style={{borderRadius: '12px'}}
                    >
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
}

function ZoneSelector({ selectedZone, onSelect, onClose, language, zones = [] }) {
    const IconBadgeComponent = window.QHopComponents?.IconBadge;

    const renderIconBadge = (icon, accent) => {
        if (IconBadgeComponent) {
            return <IconBadgeComponent icon={icon} accent={accent} size={22} />;
        }
        if (!icon) return '📍';
        return icon;
    };

    const list = zones.length > 0 ? zones : serviceZones;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">{t('selectLocation', language)}</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <div className="grid">
                        {list.map(zone => (
                            <div 
                                key={zone.id}
                                className={`card ${selectedZone === zone.id ? 'card-selected' : ''}`}
                                onClick={() => onSelect(zone.id)}
                                style={{border: selectedZone === zone.id ? '2px solid var(--primary)' : ''}}
                            >
                                <div className="card-icon">
                                    {renderIconBadge(zone.icon, zone.accentColor)}
                                </div>
                                <div className="card-title">{zone.name}</div>
                                <p className="card-description">~{zone.estimatedDeliveryTime || zone.deliveryTime} {t('minutes', language)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ====================
// ADMIN PANEL (Integrated)
// ====================
function AdminPanelLoader({ onClose, setScreen }) {
    const [authenticated, setAuthenticated] = useState(false);
    const [adminCode, setAdminCode] = useState('');
    const [activeTab, setActiveTab] = useState('stats');
    const [orders] = useState(window.QHopAdmin?.orders || []);
    const [bookings] = useState(window.QHopAdmin?.bookings || []);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => setRefreshKey(k => k + 1), 2000);
        return () => clearInterval(interval);
    }, []);

    async function verifyCode() {
        if (adminCode === 'admin123') {
            setAuthenticated(true);
        } else {
            alert('Invalid code. Try: admin123');
        }
    }

    if (!authenticated) {
        return (
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                    <div className="modal-header">
                        <h3 className="modal-title">Admin Access</h3>
                        <button className="close-btn" onClick={onClose}>×</button>
                    </div>
                    <div className="modal-body">
                        <div className="form-group">
                            <label className="form-label">Enter Admin Code</label>
                            <input 
                                type="password"
                                className="form-input"
                                placeholder="Enter code"
                                value={adminCode}
                                onChange={(e) => setAdminCode(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && verifyCode()}
                            />
                            <p style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.5rem'}}>
                                Demo code: admin123
                            </p>
                        </div>
                        <button className="btn btn-primary btn-full" onClick={verifyCode}>
                            Access Dashboard
                        </button>
                        <button 
    className="btn btn-primary" 
    onClick={() => {
        const qrGen = document.createElement('div');
        qrGen.id = 'qr-generator-root';
        document.body.appendChild(qrGen);
        ReactDOM.render(
            <QRCodeGenerator onClose={() => {
                document.body.removeChild(qrGen);
            }} />,
            qrGen
        );
    }}
    style={{marginTop: '1rem', width: '100%'}}
>
    Generate Guest QR Code
</button>
                    </div>
                </div>
            </div>
        );
    }

    const stats = {
        totalOrders: orders.length,
        pendingOrders: orders.filter(o => o.status === 'pending').length,
        totalBookings: bookings.length,
        totalRevenue: orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + (o.total || 0), 0)
    };

   // In AdminPanelLoader, UPDATE the updateOrderStatus function:
function updateOrderStatus(orderId, newStatus) {
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = newStatus;
        // ✅ ADD THIS:
        if (!order.statusTimestamps) order.statusTimestamps = {};
        order.statusTimestamps[newStatus] = Date.now();
        
        setRefreshKey(k => k + 1);
    }
}

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal admin-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">Admin Dashboard</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                
                <div className="modal-body" style={{padding: 0}}>
                    <div className="admin-tabs">
                        <button className={`admin-tab ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
                            Statistics
                        </button>
                        <button className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>
                            Orders ({orders.length})
                        </button>
                        <button className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
                            Bookings ({bookings.length})
                        </button>
                    </div>
                    
                    <div style={{padding: '1.5rem', maxHeight: '70vh', overflowY: 'auto'}}>
                        {activeTab === 'stats' && (
                            <div>
                                <h2 style={{marginBottom: '1.5rem'}}>Dashboard Overview</h2>
                                <div className="admin-stats">
                                    <div className="stat-card">
                                        <div className="stat-label">Total Orders</div>
                                        <div className="stat-value">{stats.totalOrders}</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Pending Orders</div>
                                        <div className="stat-value" style={{color: stats.pendingOrders > 0 ? 'var(--warning)' : 'var(--success)'}}>
                                            {stats.pendingOrders}
                                        </div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Total Bookings</div>
                                        <div className="stat-value">{stats.totalBookings}</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Total Revenue</div>
                                        <div className="stat-value">{formatPrice(stats.totalRevenue)}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        {activeTab === 'orders' && (
                            <div>
                                <h2 style={{marginBottom: '1.5rem'}}>Order Management</h2>
                                {orders.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">📋</div>
                                        <div className="empty-text">No orders yet</div>
                                    </div>
                                ) : (
                                    <div className="admin-list">
                                        {orders.map(order => (
                                            <div key={order.id} className="admin-item" onClick={() => setScreen('tracking-' + order.id)} // ✅ ADD THIS
                                            style={{cursor: 'pointer'}}>
                                                <div className="admin-item-header">
                                                    <div>
                                                        <div className="admin-item-id">{order.id}</div>
                                                        <div className="admin-item-meta">
                                                            Room {order.room} • {order.guestName}
                                                        </div>
                                                    </div>
                                                    <span className={`status-badge status-${order.status}`}>
                                                        {order.status}
                                                    </span>
                                                </div>
                                                <div className="admin-item-content">
                                                    <div style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                                                        {order.items.map((item, idx) => (
                                                            <div key={idx}>{item.name} × {item.quantity}</div>
                                                        ))}
                                                    </div>
                                                    <div style={{fontWeight: '600', marginTop: '0.5rem'}}>
                                                        Total: {formatPrice(order.total)}
                                                    </div>
                                                </div>
                                                <div className="admin-item-actions">
                                                    {order.status === 'pending' && (
                                                        <button className="btn btn-sm btn-primary" onClick={() => updateOrderStatus(order.id, 'confirmed')}>
                                                            Confirm
                                                        </button>
                                                    )}
                                                    {order.status === 'confirmed' && (
                                                        <button className="btn btn-sm btn-primary" onClick={() => updateOrderStatus(order.id, 'preparing')}>
                                                            Preparing
                                                        </button>
                                                    )}
                                                    {order.status === 'preparing' && (
                                                        <button className="btn btn-sm btn-success" onClick={() => updateOrderStatus(order.id, 'ready')}>
                                                            Ready
                                                        </button>
                                                    )}
                                                    {order.status === 'ready' && (
                                                        <button className="btn btn-sm btn-success" onClick={() => updateOrderStatus(order.id, 'delivered')}>
                                                            Delivered
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {activeTab === 'bookings' && (
                            <div>
                                <h2 style={{marginBottom: '1.5rem'}}>Booking Management</h2>
                                {bookings.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">📅</div>
                                        <div className="empty-text">No bookings yet</div>
                                    </div>
                                ) : (
                                    <div className="admin-list">
                                        {bookings.map(booking => (
                                            <div key={booking.id} className="admin-item">
                                                <div className="admin-item-header">
                                                    <div>
                                                        <div className="admin-item-id">{booking.id}</div>
                                                        <div className="admin-item-meta">
                                                            Room {booking.room} • {booking.guestName}
                                                        </div>
                                                    </div>
                                                    <span className={`status-badge status-${booking.status}`}>
                                                        {booking.status}
                                                    </span>
                                                </div>
                                                <div className="admin-item-content">
                                                    <div style={{fontSize: '1rem', fontWeight: '600'}}>
                                                        {booking.service?.name || booking.restaurant?.name || (booking.type === 'restaurant' ? 'Restaurant Reservation' : 'Booking')}
                                                    </div>
                                                    <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                                                        {booking.date} at {booking.time} • {formatPrice(booking.total || 0)}
                                                        {booking.partySize && ` • Party of ${booking.partySize}`}
                                                    </div>
                                                    {booking.therapist && (
                                                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                                                            👤 Therapist: {booking.therapist?.name || booking.therapistId}
                                                        </div>
                                                    )}
                                                    {booking.notes && (
                                                        <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem', fontStyle: 'italic'}}>
                                                            📝 {booking.notes}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Render App
ReactDOM.render(<App />, document.getElementById('root'));
