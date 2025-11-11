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
    
    const startDate = new Date(order.createdAt);
    const endDate = new Date(startDate.getTime() + (order.estimatedTime || 30) * 60000);
    
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART:${formatICS(startDate)}
DTEND:${formatICS(endDate)}
SUMMARY:Order from ${appSettings.hotelName}
DESCRIPTION:Order ID: ${order.id}
LOCATION:${appSettings.hotelName}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;
    
    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `order-${order.id}.ics`;
    link.click();
    URL.revokeObjectURL(url);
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
    const [stripe, setStripe] = useState(null);
    const [pollingIntervals, setPollingIntervals] = useState([]);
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
                    `Your ${booking.service.name} appointment is in 1 hour`
                );
            }
            
            // Remind 15 minutes before
            if (diffMinutes <= 15 && diffMinutes > 14) {
                window.QHopUtils.showNotification(
                    'Booking Starting Soon',
                    `Your ${booking.service.name} starts in 15 minutes. Please arrive 10 minutes early.`
                );
            }
        });
    }, 60000);
    
    return () => clearInterval(checkBookingReminders);
}, [bookings]);
// ADD: After BookingsScreen component, add CalendarExport utility


// ADD: Apple Wallet pass generator (simplified)
    useEffect(() => {
        // Check if guest data is in URL (from QR code scan)
        const urlParams = new URLSearchParams(window.location.search);
        const guestToken = urlParams.get('guest');
        
        if (guestToken) {
            try {
                const guestData = JSON.parse(atob(guestToken));
                const mockGuest = {
                    id: `g${Date.now()}`,
                    name: guestData.name,
                    room: guestData.room,
                email: guestData.email || '',
                preferences: { language: 'en', dietary: [], allergies: [] }
            };
            setGuest(mockGuest);
            
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        } catch (error) {
            console.error('Invalid QR code data:', error);
        }
    }
}, []);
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

    async function initializeApp() {
        try {
            // Auto-detect language
            const detectedLang = window.QHopUtils.detectLanguage();
            const savedLang = storage.get('language');
            setLanguage(savedLang || detectedLang);
    
            const mockGuest = {
                id: 'g001',
                name: 'Alexandra Victoria',
                room: '512',
                email: 'alex@example.com',
                preferences: { language: savedLang || detectedLang, dietary: [], allergies: [] }
            };
            setGuest(mockGuest);
    
            const savedCart = storage.get('cart');
            if (savedCart) setCart(savedCart);
    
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

    const placeOrder = async (orderData) => {
        const newOrder = {
            id: `ORD-${Date.now()}`,
            ...orderData,
            items: cart,
            status: 'pending',
            createdAt: Date.now(),
            estimatedTime: 25,
            guestId: guest.id,
            guestName: guest.name,
            room: guest.room,
            statusTimestamps: {  // ✅ ADD THIS
                pending: Date.now()
            }  // ✅ Close the statusTimestamps object
        };  // ✅ Close the newOrder object
     
        setOrders(prev => [...prev, newOrder]);
        setLastOrder(newOrder);
        
        // Store in global admin
        if (!window.QHopAdmin.orders) window.QHopAdmin.orders = [];
        window.QHopAdmin.orders.unshift(newOrder);
        
        clearCart();
        
        // Start polling for order updates
        const interval = setInterval(() => {
            const updatedOrder = window.QHopAdmin.orders.find(o => o.id === newOrder.id);
            if (updatedOrder && updatedOrder.status !== newOrder.status) {
                // ✅ ADD TIMESTAMP when status changes
                if (!updatedOrder.statusTimestamps) {
                    updatedOrder.statusTimestamps = {};
                }
                updatedOrder.statusTimestamps[updatedOrder.status] = Date.now();
                
                setOrders(prev => prev.map(o => 
                    o.id === updatedOrder.id ? updatedOrder : o
                ));
                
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
        
        return newOrder;
    };

    const createBooking = async (bookingData) => {
        const newBooking = {
            id: `BKG-${Date.now()}`,
            ...bookingData,
            status: 'confirmed',
            createdAt: Date.now(),
            guestId: guest.id,
            guestName: guest.name,
            room: guest.room
        };

        setBookings(prev => [...prev, newBooking]);
        
        // Store in global admin
        if (!window.QHopAdmin.bookings) window.QHopAdmin.bookings = [];
        window.QHopAdmin.bookings.unshift(newBooking);
        
        return newBooking;
    };

    const requestAssistance = async (type, details) => {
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
        setScreen={setCurrentScreen}
        language={language}
    />
)}
            {currentScreen === 'welcome' && <window.QHopStartPage.WelcomeScreen guest={guest} language={language} onContinue={() => setCurrentScreen('home')} />}
            {currentScreen === 'home' && <HomeScreen setScreen={setCurrentScreen} guest={guest} cartCount={cartCount} onCartClick={() => setShowCart(true)} language={language} selectedZone={selectedZone} />}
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
            {currentScreen === 'checkout' && <CheckoutScreen setScreen={setCurrentScreen} cart={cart} guest={guest} selectedZone={selectedZone} onPlaceOrder={placeOrder} language={language} />}
            {currentScreen === 'success' && <SuccessScreen setScreen={setCurrentScreen} order={lastOrder} language={language} />}
            {currentScreen === 'orders' && <OrdersScreen setScreen={setCurrentScreen} orders={orders} language={language} />}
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
  
  // Live ETA countdown component
  function OrderTrackingScreen({ order, setScreen, language }) {
    const [timeRemaining, setTimeRemaining] = useState(order?.estimatedTime * 60 || 0);
    
    useEffect(() => {
        if (!order) return;
        
        const timer = setInterval(() => {
            setTimeRemaining(prev => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [order]);

    if (!order) {
        return (
            <div className="content">
                <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <div className="empty-text">Order not found</div>
                    <button className="btn btn-primary mt-2" onClick={() => setScreen('home')}>
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    const orderStatusFlow = [
        { status: 'pending', label: 'Order Submitted', icon: '📝' },
        { status: 'confirmed', label: 'Confirmed by Kitchen', icon: '✓' },
        { status: 'preparing', label: 'In Preparation', icon: '👨‍🍳' },
        { status: 'ready', label: 'Ready for Delivery', icon: '✅' },
        { status: 'delivering', label: 'Out for Delivery', icon: '🚗' },
        { status: 'delivered', label: 'Delivered', icon: '🎉' }
    ];

    function getStepStatus(status) {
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

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('orders')}>←</button>
                    <div className="logo">Order Tracking</div>
                </div>
            </header>
            
            <div className="order-tracking">
                <div className="eta-countdown">
                    <div className="eta-time">
                        {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
                    </div>
                    <div className="eta-label">Estimated Time Remaining</div>
                </div>
                
                <div className="status-timeline">
                    {orderStatusFlow.map((step, idx) => (
                        <div key={step.status} className={`timeline-step ${getStepStatus(step.status)}`}>
                            <div className="step-icon">{step.icon}</div>
                            <div className="step-label">{step.label}</div>
                            {order.statusTimestamps?.[step.status] && (
                                <div className="step-time">{formatTime(order.statusTimestamps[step.status])}</div>
                            )}
                        </div>
                    ))}
                </div>
                
                <div className="card mt-3">
                    <h3>Order Details</h3>
                    <div className="summary-row">
                        <span>Order ID:</span>
                        <span>{order.id}</span>
                    </div>
                    <div className="summary-row">
                        <span>Total:</span>
                        <span>{formatPrice(order.total)}</span>
                    </div>
                    <div className="summary-row">
                        <span>Items:</span>
                        <span>
                            {order.items.map(item => `${item.name} × ${item.quantity}`).join(', ')}
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}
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
function HomeScreen({ setScreen, guest, cartCount, onCartClick, language, selectedZone }) {
    const IconBadge = window.QHopComponents?.IconBadge;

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

                <div className="home-grid">
                    <div className="home-card home-card-primary" onClick={() => setScreen('menu')}>
                        <img 
                            src="image/Roomservice.png" 
                            alt="Room Service"
                            className="home-card-image"
                        />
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
                        />
                        <div className="home-card-content">
                            <div className="card-title">Restaurants</div>
                            <p className="card-description">Make table reservations</p>
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                    
                    <div className="home-card home-card-purple" onClick={() => setScreen('spa')}>
                        <img 
                            src="image/spawellness.png" 
                            alt="Spa & Wellness"
                            className="home-card-image"
                        />
                        <div className="home-card-content">
                            <div className="card-title">{t('spaWellness', language)}</div>
                            <p className="card-description">{t('spaWellnessDesc', language)}</p>
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                    
                    <div className="home-card home-card-red" onClick={() => setScreen('gym')}>
                        <img 
                            src="image/gym.png" 
                            alt="Gym & Fitness"
                            className="home-card-image"
                        />
                        <div className="home-card-content">
                            <div className="card-title">{t('gymFitness', language)}</div>
                            <p className="card-description">{t('gymFitnessDesc', language)}</p>
                        </div>
                        <div className="home-card-arrow">→</div>
                    </div>
                    
                    <div className="home-card home-card-cyan" onClick={() => setScreen('assistance')}>
                        <img 
                            src="image/callassist.png" 
                            alt="Call Assistance"
                            className="home-card-image"
                        />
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
                        <div className="menu-hero-wrapper" style={{ backgroundImage: `url(${blurredBgImage})` }}>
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
function SuccessScreen({ setScreen, order, language }) {
    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('orderConfirmed', language)}</div>
                </div>
            </header>
            
            <div className="content" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center'}}>
                <div className="success-icon">✓</div>
                <h2 className="success-title">{t('orderConfirmed', language)}</h2>
                <p style={{marginBottom: '2rem', color: 'var(--text-light)'}}>
                    {t('orderPlaced', language)}
                </p>
                
                {order && (
                    <div className="card" style={{maxWidth: '400px', width: '100%'}}>
                        <h3 style={{marginBottom: '1rem'}}>{t('orderNumber', language)}</h3>
                        <div style={{fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '1rem'}}>
                            {order.id}
                        </div>
                        <div style={{marginBottom: '1rem'}}>
                            <strong>{t('estimatedTime', language)}:</strong> {order.estimatedTime} {t('minutes', language)}
                        </div>
                        <div style={{marginBottom: '1rem'}}>
                            <strong>Total:</strong> {formatPrice(order.total)}
                        </div>
                    </div>
                )}
                
                <div style={{marginTop: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center'}}>
                    <button className="btn btn-primary" onClick={() => setScreen('tracking-' + order.id)}>
                        {t('trackOrder', language)}
                    </button>
                    <button className="btn btn-secondary" onClick={() => setScreen('home')}>
                        {t('backHome', language)}
                    </button>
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
function CheckoutScreen({ setScreen, cart, guest, selectedZone, onPlaceOrder, language }) {
    const [deliveryMethod, setDeliveryMethod] = useState('room');
    const [paymentMethod, setPaymentMethod] = useState('room');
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
  
    async function handlePlaceOrder() {
        setProcessing(true);
        
        try {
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
                scheduledTime: orderType === 'scheduled' ? scheduledTime : null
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
                    <label className="form-check">
                        <input type="radio" checked={paymentMethod === 'room'} onChange={() => setPaymentMethod('room')} />
                        <span>Charge to Room {guest?.room}</span>
                    </label>
                    <label className="form-check">
                        <input type="radio" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                        <span>Pay by Card</span>
                    </label>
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
      await onBookingComplete({
        type: 'restaurant',
        restaurant: selectedRestaurant,
        date: selectedDate,
        time: selectedTime,
        partySize,
        occasion,
        specialRequests,
        total: 0 // No upfront payment for reservations
      });
      setScreen('success');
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
            
            {selectedTime && (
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
                  />
                </div>
                
                <button className="btn btn-primary btn-full" onClick={handleReservation}>
                  {t('confirmReservation', language)}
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
            <div className="restaurant-hero">
              <div className="hero-image">{selectedRestaurant.image}</div>
              <h2>{selectedRestaurant.name}</h2>
              <p>{selectedRestaurant.description}</p>
              <div className="restaurant-info">
                <span>🍴 {selectedRestaurant.cuisine}</span>
                <span>⏰ {selectedRestaurant.openingHours.start} - {selectedRestaurant.openingHours.end}</span>
                {selectedRestaurant.dressCode && <span>👔 {selectedRestaurant.dressCode}</span>}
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
            
            <button className="btn btn-primary btn-full" disabled={!selectedDate}>
              {t('seeAvailability', language)}
            </button>
          </div>
        </>
      );
    }
  
    return (
      <>
        <header className="header">
          <div className="header-left">
            <button className="back-btn" onClick={() => setScreen('home')}>←</button>
            <div className="logo">{t('restaurants', language)}</div>
          </div>
        </header>
        <div className="content">
          <div className="grid">
            {restaurants.map(restaurant => (
              <div key={restaurant.id} className="card" onClick={() => setSelectedRestaurant(restaurant)}>
                <div className="card-icon">{restaurant.image}</div>
                <div className="card-title">{restaurant.name}</div>
                <p className="card-description">{restaurant.cuisine}</p>
                <p className="card-description" style={{fontSize: '0.8rem'}}>
                  {restaurant.openingHours.start} - {restaurant.openingHours.end}
                </p>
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

    useEffect(() => {
        fetchServices();
    }, []);

    async function fetchServices() {
        try {
            const response = await APIService.get('/api/spa/services');
            setServices(response || []);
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

    async function fetchAvailability() {
        try {
            const response = await APIService.get(`/api/spa/availability/${selectedService.id}/${selectedDate}`);
            setAvailability(response?.slots || []);
        } catch (error) {
            console.error('Failed to fetch availability:', error);
            setAvailability([]);
        }
    }

    async function handleBooking() {
        await onBookingComplete({
            service: selectedService,
            date: selectedDate,
            time: selectedTime,
            total: selectedService.price
        });
        setScreen('success');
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
                    <button className="btn btn-primary btn-full mt-3" disabled={!selectedTime} onClick={handleBooking}>
                        {t('confirm', language)}
                    </button>
                </div>
            </>
        );
    }

    if (selectedService) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setSelectedService(null)}>←</button>
                        <div className="logo">{selectedService.name}</div>
                    </div>
                </header>
                <div className="content">
                    <div className="item-image" style={{fontSize: '5rem', textAlign: 'center', marginBottom: '1rem'}}>{selectedService.image}</div>
                    <h2 style={{textAlign: 'center', marginBottom: '0.5rem'}}>{selectedService.name}</h2>
                    <p style={{textAlign: 'center', color: 'var(--text-light)', marginBottom: '2rem'}}>
                        {selectedService.duration} {t('minutes', language)} • {formatPrice(selectedService.price)}
                    </p>
                    <div className="card mb-3">
                        <h3 className="mb-2">Description</h3>
                        <p>{selectedService.description}</p>
                    </div>
                    <div className="card mb-3">
                        <h3 className="mb-2">Benefits</h3>
                        <ul style={{marginLeft: '1.5rem'}}>
                            {selectedService.benefits.map((benefit, index) => (
                                <li key={index}>{benefit}</li>
                            ))}
                        </ul>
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

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('spaWellness', language)}</div>
                </div>
            </header>
            <div className="content">
                <div style={{textAlign: 'center', marginBottom: '2rem'}}>
                    <h2>Unwind and Relax</h2>
                    <p style={{color: 'var(--text-light)'}}>Open daily: 9:00 AM - 8:00 PM</p>
                </div>
                <div className="grid">
                    {services.map(service => (
                        <div key={service.id} className="card" onClick={() => setSelectedService(service)}>
                            <div className="card-icon">{service.image}</div>
                            <div className="card-title">{service.name}</div>
                            <p className="card-description">
                                {service.duration} min • {formatPrice(service.price)}
                            </p>
                            <p className="card-description">{service.description}</p>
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
        await onBookingComplete({
            service: selectedService,
            date: selectedDate,
            time: selectedTime,
            total: selectedService.price
        });
        
        window.QHopUtils.showNotification(
            'Booking Confirmed',
            `${selectedService.name} on ${selectedDate} at ${selectedTime}`
        );
        
        setScreen('success');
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
                    <button className="btn btn-primary btn-full mt-3" disabled={!selectedTime} onClick={handleBooking}>
                        {t('confirm', language)} - {formatPrice(selectedService.price)}
                    </button>
                </div>
            </>
        );
    }

    if (selectedService) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setSelectedService(null)}>←</button>
                        <div className="logo">{selectedService.name}</div>
                    </div>
                </header>
                <div className="content">
                    <div className="item-image" style={{fontSize: '5rem', textAlign: 'center', marginBottom: '1rem'}}>{selectedService.image}</div>
                    <h2 style={{textAlign: 'center', marginBottom: '0.5rem'}}>{selectedService.name}</h2>
                    <p style={{textAlign: 'center', color: 'var(--text-light)', marginBottom: '2rem'}}>
                        {selectedService.duration} {t('minutes', language)} • {formatPrice(selectedService.price)}
                    </p>
                    <div className="card mb-3">
                        <h3 className="mb-2">Description</h3>
                        <p>{selectedService.description}</p>
                        <div style={{marginTop: '1rem', display: 'flex', justifyContent: 'space-between'}}>
                            <span><strong>Instructor:</strong> {selectedService.instructor}</span>
                            <span><strong>Capacity:</strong> {selectedService.capacity} spots</span>
                        </div>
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

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('gymFitness', language)}</div>
                </div>
            </header>
            <div className="content">
                <div style={{textAlign: 'center', marginBottom: '2rem'}}>
                    <h2>Fitness & Wellness</h2>
                    <p style={{color: 'var(--text-light)'}}>Open daily: 6:00 AM - 10:00 PM</p>
                </div>
                <div className="grid">
                    {services.map(service => (
                        <div key={service.id} className="card" onClick={() => setSelectedService(service)}>
                            <div className="card-icon">{service.image}</div>
                            <div className="card-title">{service.name}</div>
                            <p className="card-description">
                                {service.duration} min • {formatPrice(service.price)}
                            </p>
                            <p className="card-description" style={{fontSize: '0.8rem', color: 'var(--text-lighter)'}}>
                                with {service.instructor}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
function OrdersScreen({ setScreen, orders, language }) {
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState({});

    // Update countdown timers for all active orders
    useEffect(() => {
        const interval = setInterval(() => {
            const newTimeRemaining = {};
            orders.forEach(order => {
                if (order.status !== 'delivered' && order.status !== 'cancelled') {
                    const elapsed = Date.now() - order.createdAt;
                    const remaining = Math.max(0, (order.estimatedTime * 60000) - elapsed);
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
        return new Date(timestamp).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    function formatCountdown(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    if (selectedOrder) {
        return (
            <>
                <header className="header">
                    <div className="header-left">
                        <button className="back-btn" onClick={() => setSelectedOrder(null)}>←</button>
                        <div className="logo">Order Tracking</div>
                    </div>
                </header>
                
                <div className="order-tracking">
                    {/* ETA Countdown */}
                    {selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                        <div className="eta-countdown">
                            <div className="eta-time">
                                {formatCountdown(timeRemaining[selectedOrder.id] || 0)}
                            </div>
                            <div className="eta-label">Estimated Time Remaining</div>
                        </div>
                    )}

                    {/* Status Timeline */}
                    <div className="status-timeline">
                        {orderStatusFlow.map((step, idx) => (
                            <div key={step.status} className={`timeline-step ${getStepStatus(selectedOrder, step.status)}`}>
                                <div className="step-icon">{step.icon}</div>
                                <div className="step-label">{step.label}</div>
                                {selectedOrder.statusTimestamps?.[step.status] && (
                                    <div className="step-time">{formatTime(selectedOrder.statusTimestamps[step.status])}</div>
                                )}
                            </div>
                        ))}
                    </div>
                    
                    {/* Order Details */}
                    <div className="card mt-3">
                        <h3>Order Details</h3>
                        <div className="summary-row">
                            <span>Order ID:</span>
                            <span>{selectedOrder.id}</span>
                        </div>
                        <div className="summary-row">
                            <span>Status:</span>
                            <span className={`status-badge status-${selectedOrder.status}`}>
                                {selectedOrder.status}
                            </span>
                        </div>
                        <div className="summary-row">
                            <span>Total:</span>
                            <span>{formatPrice(selectedOrder.total)}</span>
                        </div>
                        <div className="summary-row">
                            <span>Placed:</span>
                            <span>{new Date(selectedOrder.createdAt).toLocaleString()}</span>
                        </div>
                        
                        <div style={{marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)'}}>
                            <strong>Items:</strong>
                            {selectedOrder.items.map((item, idx) => (
                                <div key={idx} style={{marginTop: '0.5rem', fontSize: '0.9rem'}}>
                                    {item.name} × {item.quantity}
                                    {item.selectedAddOns && item.selectedAddOns.length > 0 && (
                                        <div style={{color: 'var(--text-light)', fontSize: '0.8rem'}}>
                                            + {item.selectedAddOns.map(a => a.name).join(', ')}
                                        </div>
                                    )}
                                    {item.specialInstructions && (
                                        <div style={{color: 'var(--text-light)', fontSize: '0.8rem', fontStyle: 'italic'}}>
                                            Note: {item.specialInstructions}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{marginTop: '1.5rem', display: 'flex', gap: '0.75rem'}}>
                        <button className="btn btn-secondary btn-full" onClick={() => setSelectedOrder(null)}>
                            Back to Orders
                        </button>
                        {selectedOrder.status === 'pending' && (
                            <button className="btn btn-danger btn-full">
                                Cancel Order
                            </button>
                        )}
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <header className="header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => setScreen('home')}>←</button>
                    <div className="logo">{t('orders', language)}</div>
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
                                            {new Date(order.createdAt).toLocaleString()}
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
    onClick={() => addToCalendar(order)}
>
    📅 Add to Calendar
</button>
<button 
    className="btn btn-sm btn-secondary" 
    onClick={() => addToWallet(order)}
>
    📲 Add to Wallet
</button>
                                    {order.status === 'pending' && (
                                        <button className="btn btn-sm btn-danger">
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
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
                            {new Date(booking.createdAt).toLocaleString()}
                        </div>
                    </div>
                    <span className={`status-badge status-${booking.status}`}>
                        {booking.status}
                    </span>
                </div>
                <div className="admin-item-content">
                    <div style={{fontSize: '1rem', fontWeight: '600'}}>
                        {booking.service.name}
                    </div>
                    <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                        {booking.date} at {booking.time} • {formatPrice(booking.total)}
                    </div>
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

    async function handleSubmit() {
        await onRequest(requestType, details);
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
                <button className="btn btn-primary btn-full" onClick={handleSubmit} disabled={!requestType}>
                    {t('requestAssistance', language)}
                </button>
            </div>
        </>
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
                                                        {booking.service.name}
                                                    </div>
                                                    <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                                                        {booking.date} at {booking.time} • {formatPrice(booking.total)}
                                                    </div>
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
