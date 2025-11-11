// QHop - Complete Admin Panel
const { useState, useEffect, useMemo } = React;
const { formatPrice, t } = window.QHopUtils;
const { appSettings, serviceZones, staffRoles } = window.QHopConfig;

// ====================
// ADMIN DATA STORAGE
// ====================
class AdminDataService {
    static orders = [];
    static bookings = [];
    static assistanceRequests = [];
    static menuItems = [];
    static stats = {
        totalOrders: 0,
        pendingOrders: 0,
        totalBookings: 0,
        totalRevenue: 0,
        todayRevenue: 0
    };

    static addOrder(order) {
        this.orders.unshift(order);
        this.updateStats();
        this.notifyObservers();
    }

    static addBooking(booking) {
        this.bookings.unshift(booking);
        this.updateStats();
        this.notifyObservers();
    }

    static addAssistanceRequest(request) {
        this.assistanceRequests.unshift(request);
        this.notifyObservers();
    }

    static updateOrderStatus(orderId, newStatus) {
        const order = this.orders.find(o => o.id === orderId);
        if (order) {
            order.status = newStatus;
            order.updatedAt = Date.now();
            this.updateStats();
            this.notifyObservers();
        }
    }

    static updateBookingStatus(bookingId, newStatus) {
        const booking = this.bookings.find(b => b.id === bookingId);
        if (booking) {
            booking.status = newStatus;
            booking.updatedAt = Date.now();
            this.notifyObservers();
        }
    }

    static updateStats() {
        this.stats.totalOrders = this.orders.length;
        this.stats.pendingOrders = this.orders.filter(o => o.status === 'pending').length;
        this.stats.totalBookings = this.bookings.length;
        this.stats.totalRevenue = this.orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + (o.total || 0), 0);
        
        const today = new Date().toDateString();
        this.stats.todayRevenue = this.orders
            .filter(o => new Date(o.createdAt).toDateString() === today && o.status === 'delivered')
            .reduce((sum, o) => sum + (o.total || 0), 0);
    }

    static observers = [];
    static subscribe(callback) {
        this.observers.push(callback);
        return () => {
            this.observers = this.observers.filter(cb => cb !== callback);
        };
    }

    static notifyObservers() {
        this.observers.forEach(cb => cb());
    }
}

// Expose to window for cross-component communication
window.QHopAdmin = AdminDataService;

// ====================
// MAIN ADMIN PANEL
// ====================
function AdminPanel({ onClose }) {
    const [authenticated, setAuthenticated] = useState(false);
    const [adminCode, setAdminCode] = useState('');
    const [activeTab, setActiveTab] = useState('stats');
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const unsubscribe = AdminDataService.subscribe(() => {
            setRefreshKey(prev => prev + 1);
        });
        return unsubscribe;
    }, []);

    async function verifyCode() {
        // Simple admin authentication (in production, use secure backend)
        if (adminCode === 'admin123') {
            setAuthenticated(true);
            AdminDataService.updateStats();
        } else {
            alert('Invalid admin code. Try: admin123');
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
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={verifyCode}
                        >
                            Access Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal admin-modal" style={{maxWidth: '1200px', maxHeight: '95vh', width: '95%'}} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">
                        <span style={{marginRight: '0.5rem'}}>⚙</span>
                        Admin Dashboard - {appSettings.hotelName}
                    </h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                
                <div className="modal-body" style={{padding: 0}}>
                    <div className="admin-tabs">
                        <button 
                            className={`admin-tab ${activeTab === 'stats' ? 'active' : ''}`}
                            onClick={() => setActiveTab('stats')}
                        >
                            Statistics
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`}
                            onClick={() => setActiveTab('orders')}
                        >
                            Orders ({AdminDataService.orders.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
                            onClick={() => setActiveTab('bookings')}
                        >
                            Bookings ({AdminDataService.bookings.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'assistance' ? 'active' : ''}`}
                            onClick={() => setActiveTab('assistance')}
                        >
                            Assistance ({AdminDataService.assistanceRequests.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'menu' ? 'active' : ''}`}
                            onClick={() => setActiveTab('menu')}
                        >
                            Menu Management
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'stock' ? 'active' : ''}`}
                            onClick={() => setActiveTab('stock')}
                        >
                            Stock Management
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'zones' ? 'active' : ''}`}
                            onClick={() => setActiveTab('zones')}
                        >
                            Service Zones
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'qr' ? 'active' : ''}`}
                            onClick={() => setActiveTab('qr')}
                        >
                            QR Generator
                        </button>
                    </div>
                    
                    <div style={{padding: '1.5rem', maxHeight: 'calc(95vh - 200px)', overflowY: 'auto'}}>
                        {activeTab === 'stats' && <StatsView key={refreshKey} />}
                        {activeTab === 'orders' && <OrdersView key={refreshKey} />}
                        {activeTab === 'bookings' && <BookingsView key={refreshKey} />}
                        {activeTab === 'assistance' && <AssistanceView key={refreshKey} />}
                        {activeTab === 'menu' && <MenuManagementView key={refreshKey} />}
                        {activeTab === 'stock' && <StockManagementView key={refreshKey} />}
                        {activeTab === 'zones' && <ZonesView key={refreshKey} />}
                        {activeTab === 'qr' && <QRGeneratorView />}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ====================
// STATS VIEW
// ====================
function StatsView() {
    const stats = AdminDataService.stats;

    return (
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
                <div className="stat-card">
                    <div className="stat-label">Today's Revenue</div>
                    <div className="stat-value" style={{color: 'var(--success)'}}>{formatPrice(stats.todayRevenue)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Avg Order Value</div>
                    <div className="stat-value">
                        {stats.totalOrders > 0 ? formatPrice(stats.totalRevenue / stats.totalOrders) : formatPrice(0)}
                    </div>
                </div>
            </div>

            <div style={{marginTop: '2rem'}}>
                <h3 style={{marginBottom: '1rem'}}>Recent Activity</h3>
                <div className="card">
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                        <span>Last Order:</span>
                        <span>{AdminDataService.orders[0] ? new Date(AdminDataService.orders[0].createdAt).toLocaleString() : 'No orders yet'}</span>
                    </div>
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                        <span>Last Booking:</span>
                        <span>{AdminDataService.bookings[0] ? new Date(AdminDataService.bookings[0].createdAt).toLocaleString() : 'No bookings yet'}</span>
                    </div>
                    <div style={{display: 'flex', justifyContent: 'space-between'}}>
                        <span>Active Zones:</span>
                        <span>{serviceZones.length}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ====================
// ORDERS VIEW
// ====================
function OrdersView() {
    const orders = AdminDataService.orders;
    const [filterStatus, setFilterStatus] = useState('all');

    const filteredOrders = filterStatus === 'all' 
        ? orders 
        : orders.filter(o => o.status === filterStatus);

    function updateStatus(orderId, newStatus) {
        AdminDataService.updateOrderStatus(orderId, newStatus);
    }

    const statusFlow = {
        'pending': 'confirmed',
        'confirmed': 'preparing',
        'preparing': 'ready',
        'ready': 'delivering',
        'delivering': 'delivered'
    };

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2>Order Management</h2>
                <div className="filter-tabs" style={{marginBottom: 0}}>
                    {['all', 'pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered'].map(status => (
                        <button
                            key={status}
                            className={`filter-tab ${filterStatus === status ? 'active' : ''}`}
                            onClick={() => setFilterStatus(status)}
                        >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {filteredOrders.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <div className="empty-text">No orders found</div>
                </div>
            ) : (
                <div className="admin-list">
                    {filteredOrders.map(order => (
                        <div key={order.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{order.id}</div>
                                    <div className="admin-item-meta">
                                        Room {order.room} • {order.guestName} • 
                                        {new Date(order.createdAt).toLocaleString()}
                                    </div>
                                    <div className="admin-item-meta">
                                        Zone: {serviceZones.find(z => z.id === order.zone)?.name || order.zone}
                                    </div>
                                </div>
                                <span className={`status-badge status-${order.status}`}>
                                    {order.status}
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <strong>Items:</strong>
                                <div style={{fontSize: '0.9rem', marginTop: '0.5rem'}}>
                                    {order.items.map((item, idx) => (
                                        <div key={idx}>
                                            {item.name} × {item.quantity}
                                            {item.selectedAddOns && item.selectedAddOns.length > 0 && (
                                                <span style={{color: 'var(--text-light)'}}> + {item.selectedAddOns.map(a => a.name).join(', ')}</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <div style={{fontWeight: '600', marginTop: '0.5rem'}}>
                                    Total: {formatPrice(order.total)} • 
                                    Payment: {order.paymentMethod === 'room' ? 'Charge to Room' : 'Card'} •
                                    Delivery: {order.deliveryMethod}
                                </div>
                            </div>
                            
                            <div className="admin-item-actions">
                                {statusFlow[order.status] && (
                                    <button 
                                        className="btn btn-sm btn-primary"
                                        onClick={() => updateStatus(order.id, statusFlow[order.status])}
                                    >
                                        Mark as {statusFlow[order.status]}
                                    </button>
                                )}
                                {order.status === 'pending' && (
                                    <button 
                                        className="btn btn-sm btn-danger"
                                        onClick={() => updateStatus(order.id, 'cancelled')}
                                    >
                                        Cancel
                                    </button>
                                )}
                                <button className="btn btn-sm btn-secondary">
                                    View Details
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ====================
// BOOKINGS VIEW (Enhanced with Reschedule/Cancel)
// ====================
function BookingsView() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reschedulingBooking, setReschedulingBooking] = useState(null);
    const [filterStatus, setFilterStatus] = useState('all');

    useEffect(() => {
        fetchBookings();
        const interval = setInterval(fetchBookings, 5000);
        return () => clearInterval(interval);
    }, []);

    async function fetchBookings() {
        try {
            const response = await fetch('/api/bookings');
            const data = await response.json();
            setBookings(data);
            AdminDataService.bookings = data;
            AdminDataService.updateStats();
        } catch (error) {
            console.error('Failed to fetch bookings:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleReschedule(bookingId, date, time) {
        try {
            const response = await fetch(`/api/bookings/${bookingId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date, time })
            });
            if (response.ok) {
                await fetchBookings();
                setReschedulingBooking(null);
                alert('Booking rescheduled successfully!');
            }
        } catch (error) {
            console.error('Failed to reschedule:', error);
            alert('Failed to reschedule booking');
        }
    }

    async function handleCancel(bookingId) {
        if (!confirm('Are you sure you want to cancel this booking?')) return;
        
        try {
            const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
                method: 'PATCH'
            });
            if (response.ok) {
                await fetchBookings();
                alert('Booking cancelled successfully!');
            }
        } catch (error) {
            console.error('Failed to cancel:', error);
            alert('Failed to cancel booking');
        }
    }

    const filteredBookings = filterStatus === 'all' 
        ? bookings 
        : bookings.filter(b => b.status === filterStatus);

    if (loading) {
        return <div className="empty-state"><div className="empty-icon">⏳</div><div className="empty-text">Loading bookings...</div></div>;
    }

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2>Booking Management</h2>
                <select 
                    className="form-input" 
                    style={{width: '200px'}}
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                >
                    <option value="all">All Statuses</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>

            {filteredBookings.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📅</div>
                    <div className="empty-text">No bookings found</div>
                </div>
            ) : (
                <div className="admin-list">
                    {filteredBookings.map(booking => (
                        <div key={booking.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{booking.id}</div>
                                    <div className="admin-item-meta">
                                        Room {booking.room} • {booking.guestName || 'Guest'} • 
                                        {new Date(booking.createdAt).toLocaleString()}
                                    </div>
                                </div>
                                <span className={`status-badge status-${booking.status}`}>
                                    {booking.status}
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <div style={{fontSize: '1rem', fontWeight: '600', marginBottom: '0.5rem'}}>
                                    {booking.service?.name || 'Service'}
                                </div>
                                <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                                    📅 {booking.date} at {booking.time} • 
                                    ⏱️ {booking.service?.duration || 60} minutes • 
                                    💰 {formatPrice(booking.total || booking.service?.price || 0)}
                                </div>
                                {booking.therapist && (
                                    <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                                        👤 Therapist: {booking.therapist?.name || booking.therapistId}
                                    </div>
                                )}
                            </div>
                            
                            <div className="admin-item-actions">
                                {booking.status === 'confirmed' && (
                                    <>
                                        <button 
                                            className="btn btn-sm btn-primary"
                                            onClick={() => setReschedulingBooking(booking)}
                                        >
                                            Reschedule
                                        </button>
                                        <button 
                                            className="btn btn-sm btn-danger"
                                            onClick={() => handleCancel(booking.id)}
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            className="btn btn-sm btn-success"
                                            onClick={async () => {
                                                const response = await fetch(`/api/bookings/${booking.id}/status`, {
                                                    method: 'PATCH',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify({ status: 'completed' })
                                                });
                                                if (response.ok) await fetchBookings();
                                            }}
                                        >
                                            Complete
                                        </button>
                                    </>
                                )}
                                {booking.status === 'completed' && (
                                    <span className="status-badge status-completed">Completed</span>
                                )}
                                {booking.status === 'cancelled' && (
                                    <span className="status-badge status-cancelled">Cancelled</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {reschedulingBooking && (
                <RescheduleModal 
                    booking={reschedulingBooking}
                    onSave={(date, time) => handleReschedule(reschedulingBooking.id, date, time)}
                    onCancel={() => setReschedulingBooking(null)}
                />
            )}
        </div>
    );
}

function RescheduleModal({ booking, onSave, onCancel }) {
    const [selectedDate, setSelectedDate] = useState(booking.date);
    const [selectedTime, setSelectedTime] = useState(booking.time);
    const [availableSlots, setAvailableSlots] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (selectedDate && booking.serviceId) {
            fetchAvailability();
        }
    }, [selectedDate, booking.serviceId]);

    async function fetchAvailability() {
        setLoading(true);
        try {
            const response = await fetch(`/api/spa/availability/${booking.serviceId}/${selectedDate}`);
            const data = await response.json();
            setAvailableSlots(data.slots || []);
        } catch (error) {
            console.error('Failed to fetch availability:', error);
        } finally {
            setLoading(false);
        }
    }

    const minDate = new Date().toISOString().split('T')[0];
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    const maxDateStr = maxDate.toISOString().split('T')[0];

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">Reschedule Booking</h3>
                    <button className="close-btn" onClick={onCancel}>×</button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label className="form-label">Select Date</label>
                        <input 
                            type="date"
                            className="form-input"
                            min={minDate}
                            max={maxDateStr}
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Select Time</label>
                        {loading ? (
                            <div>Loading available slots...</div>
                        ) : (
                            <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto'}}>
                                {availableSlots.filter(slot => slot.available).map(slot => (
                                    <button
                                        key={slot.time}
                                        className={`btn btn-sm ${selectedTime === slot.time ? 'btn-primary' : 'btn-secondary'}`}
                                        onClick={() => setSelectedTime(slot.time)}
                                    >
                                        {slot.time}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="form-group" style={{marginTop: '1rem', display: 'flex', gap: '0.5rem'}}>
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={() => onSave(selectedDate, selectedTime)}
                            disabled={!selectedDate || !selectedTime}
                        >
                            Confirm Reschedule
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
// ====================
// MENU MANAGEMENT VIEW (Full API Integration)
// ====================
function MenuManagementView() {
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [editingItem, setEditingItem] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filterCategory, setFilterCategory] = useState('all');

    useEffect(() => {
        fetchMenuItems();
        fetchCategories();
    }, []);

    async function fetchMenuItems() {
        try {
            setLoading(true);
            const response = await fetch('/api/admin/menu-items');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            setMenuItems(data || []);
        } catch (error) {
            console.error('Failed to fetch menu items:', error);
            alert('Failed to load menu items. Please check the server connection.');
        } finally {
            setLoading(false);
        }
    }

    async function fetchCategories() {
        try {
            const response = await fetch('/api/categories');
            const data = await response.json();
            setCategories(data);
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    }

    async function handleSaveItem(item) {
        try {
            if (item.id && item.id.startsWith('ITEM')) {
                // Update existing
                const response = await fetch(`/api/admin/menu-items/${item.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item)
                });
                if (response.ok) {
                    await fetchMenuItems();
                    setEditingItem(null);
                    setShowAddForm(false);
                    alert('Menu item updated successfully!');
                }
            } else {
                // Create new
                const response = await fetch('/api/admin/menu-items', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(item)
                });
                if (response.ok) {
                    await fetchMenuItems();
                    setShowAddForm(false);
                    alert('Menu item added successfully!');
                }
            }
        } catch (error) {
            console.error('Failed to save item:', error);
            alert('Failed to save menu item');
        }
    }

    async function handleDeleteItem(itemId) {
        if (!confirm('Are you sure you want to deactivate this item?')) return;
        
        try {
            const response = await fetch(`/api/admin/menu-items/${itemId}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                await fetchMenuItems();
                alert('Item deactivated successfully!');
            }
        } catch (error) {
            console.error('Failed to delete item:', error);
            alert('Failed to deactivate item');
        }
    }

    const filteredItems = filterCategory === 'all' 
        ? menuItems 
        : menuItems.filter(item => item.categoryId === filterCategory);

    if (loading) {
        return <div className="empty-state"><div className="empty-icon">⏳</div><div className="empty-text">Loading menu items...</div></div>;
    }

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2>Menu Management</h2>
                <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>
                    + Add New Item
                </button>
            </div>

            <div style={{marginBottom: '1rem'}}>
                <select 
                    className="form-input" 
                    style={{width: '200px'}}
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                >
                    <option value="all">All Categories</option>
                    {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                </select>
            </div>

            {filteredItems.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🍽️</div>
                    <div className="empty-text">
                        {menuItems.length === 0 
                            ? 'No menu items found. Click "Add New Item" to create your first menu item.'
                            : `No items found in "${filterCategory === 'all' ? 'All Categories' : categories.find(c => c.id === filterCategory)?.name || filterCategory}" category.`
                        }
                    </div>
                </div>
            ) : (
                <div className="admin-list">
                    {filteredItems.map(item => (
                        <div key={item.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{item.name}</div>
                                    <div className="admin-item-meta">
                                        {categories.find(c => c.id === item.categoryId)?.name || item.categoryId} • {formatPrice(item.price)}
                                    </div>
                                </div>
                                <span className={`status-badge ${item.available ? 'status-ready' : 'status-cancelled'}`}>
                                    {item.available ? 'Available' : 'Unavailable'}
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <p style={{fontSize: '0.9rem', marginBottom: '0.5rem'}}>{item.description || item.headline}</p>
                                <div style={{fontSize: '0.8rem', color: 'var(--text-light)'}}>
                                    📦 Stock: {item.stock || 0} • ⏱️ Prep: {item.preparationTime || 15} min
                                    {item.allergens && item.allergens.length > 0 && (
                                        <span> • ⚠️ Allergens: {item.allergens.join(', ')}</span>
                                    )}
                                </div>
                            </div>
                            
                            <div className="admin-item-actions">
                                <button className="btn btn-sm btn-primary" onClick={() => setEditingItem(item)}>
                                    Edit
                                </button>
                                <button className="btn btn-sm btn-secondary" onClick={async () => {
                                    const updated = { ...item, available: !item.available };
                                    await handleSaveItem(updated);
                                }}>
                                    {item.available ? 'Disable' : 'Enable'}
                                </button>
                                <button className="btn btn-sm btn-danger" onClick={() => handleDeleteItem(item.id)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {(editingItem || showAddForm) && (
                <MenuItemEditor
                    item={editingItem}
                    categories={categories}
                    onSave={handleSaveItem}
                    onCancel={() => { setEditingItem(null); setShowAddForm(false); }}
                />
            )}
        </div>
    );
}

function MenuItemEditor({ item, categories, onSave, onCancel }) {
    const [formData, setFormData] = useState(item ? { ...item } : {
        name: '',
        headline: '',
        description: '',
        price: 0,
        categoryId: categories[0]?.id || 'CAT001',
        image: '',
        allergens: [],
        dietary: [],
        preparationTime: 15,
        stock: 50,
        available: true,
        badges: []
    });

    const commonAllergens = ['Gluten', 'Dairy', 'Eggs', 'Nuts', 'Soy', 'Shellfish', 'Fish', 'Tree Nuts'];
    const commonDietary = ['Vegetarian', 'Vegan', 'Gluten Free', 'Dairy Free', 'Keto', 'Paleo', 'High Protein'];

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" style={{maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto'}} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">{item ? 'Edit Menu Item' : 'Add New Item'}</h3>
                    <button className="close-btn" onClick={onCancel}>×</button>
                </div>
                
                <div className="modal-body">
                    <div className="form-group">
                        <label className="form-label">Item Name *</label>
                        <input
                            type="text"
                            className="form-input"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Headline</label>
                        <input
                            type="text"
                            className="form-input"
                            value={formData.headline || ''}
                            onChange={(e) => setFormData({...formData, headline: e.target.value})}
                            placeholder="Short catchy description"
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Description *</label>
                        <textarea
                            className="form-textarea"
                            rows="3"
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        />
                    </div>
                    
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                        <div className="form-group">
                            <label className="form-label">Price ($) *</label>
                            <input
                                type="number"
                                className="form-input"
                                step="0.01"
                                value={formData.price}
                                onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                            />
                        </div>
                        
                        <div className="form-group">
                            <label className="form-label">Category *</label>
                            <select
                                className="form-input"
                                value={formData.categoryId}
                                onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                            >
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Image URL</label>
                        <input
                            type="url"
                            className="form-input"
                            value={formData.image || ''}
                            onChange={(e) => setFormData({...formData, image: e.target.value})}
                            placeholder="https://..."
                        />
                    </div>
                    
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                        <div className="form-group">
                            <label className="form-label">Preparation Time (min)</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.preparationTime || 15}
                                onChange={(e) => setFormData({...formData, preparationTime: parseInt(e.target.value) || 15})}
                            />
                        </div>
                        
                        <div className="form-group">
                            <label className="form-label">Stock Level</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.stock || 0}
                                onChange={(e) => setFormData({...formData, stock: parseInt(e.target.value) || 0})}
                            />
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Allergens</label>
                        <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.5rem'}}>
                            {commonAllergens.map(allergen => (
                                <label key={allergen} className="form-check" style={{margin: 0}}>
                                    <input
                                        type="checkbox"
                                        checked={(formData.allergens || []).includes(allergen)}
                                        onChange={(e) => {
                                            const allergens = formData.allergens || [];
                                            if (e.target.checked) {
                                                setFormData({...formData, allergens: [...allergens, allergen]});
                                            } else {
                                                setFormData({...formData, allergens: allergens.filter(a => a !== allergen)});
                                            }
                                        }}
                                    />
                                    <span>{allergen}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Dietary Tags</label>
                        <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.5rem'}}>
                            {commonDietary.map(diet => (
                                <label key={diet} className="form-check" style={{margin: 0}}>
                                    <input
                                        type="checkbox"
                                        checked={(formData.dietary || []).includes(diet)}
                                        onChange={(e) => {
                                            const dietary = formData.dietary || [];
                                            if (e.target.checked) {
                                                setFormData({...formData, dietary: [...dietary, diet]});
                                            } else {
                                                setFormData({...formData, dietary: dietary.filter(d => d !== diet)});
                                            }
                                        }}
                                    />
                                    <span>{diet}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-check">
                            <input
                                type="checkbox"
                                checked={formData.available}
                                onChange={(e) => setFormData({...formData, available: e.target.checked})}
                            />
                            <span>Available</span>
                        </label>
                    </div>
                    
                    <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={() => onSave(formData)}
                            disabled={!formData.name || !formData.description || formData.price <= 0}
                        >
                            {item ? 'Save Changes' : 'Add Item'}
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
// ====================
// STOCK MANAGEMENT VIEW (Enhanced with Edit/Delete)
// ====================
function StockManagementView() {
    const [stockSummary, setStockSummary] = useState(null);
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingStock, setEditingStock] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [stockAction, setStockAction] = useState('set');
    const [stockValue, setStockValue] = useState(0);

    useEffect(() => {
        fetchStockSummary();
        fetchMenuItems();
        fetchCategories();
        const interval = setInterval(() => {
            fetchStockSummary();
            fetchMenuItems();
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    async function fetchStockSummary() {
        try {
            const response = await fetch('/api/admin/stock-summary');
            const data = await response.json();
            setStockSummary(data);
        } catch (error) {
            console.error('Failed to fetch stock summary:', error);
        } finally {
            setLoading(false);
        }
    }

    async function fetchMenuItems() {
        try {
            const response = await fetch('/api/admin/menu-items');
            const data = await response.json();
            setMenuItems(data);
        } catch (error) {
            console.error('Failed to fetch menu items:', error);
        }
    }

    async function fetchCategories() {
        try {
            const response = await fetch('/api/categories');
            const data = await response.json();
            setCategories(data);
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    }

    async function updateStock(itemId, stock, action) {
        try {
            const response = await fetch(`/api/admin/menu-items/${itemId}/stock`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ stock, action })
            });
            if (response.ok) {
                await fetchStockSummary();
                await fetchMenuItems();
                setEditingStock(null);
                
                // Trigger frontend refresh
                window.dispatchEvent(new CustomEvent('qhop-catalog-update'));
                
                alert('Stock updated successfully! Frontend will refresh automatically.');
            }
        } catch (error) {
            console.error('Failed to update stock:', error);
            alert('Failed to update stock');
        }
    }

    async function deleteItem(itemId) {
        if (!confirm('Are you sure you want to deactivate this item? It will be hidden from the menu.')) return;
        
        try {
            const response = await fetch(`/api/admin/menu-items/${itemId}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                await fetchStockSummary();
                await fetchMenuItems();
                
                // Trigger frontend refresh
                window.dispatchEvent(new CustomEvent('qhop-catalog-update'));
                
                alert('Item deactivated successfully!');
            }
        } catch (error) {
            console.error('Failed to delete item:', error);
            alert('Failed to deactivate item');
        }
    }

    async function updateItem(itemData) {
        try {
            const response = await fetch(`/api/admin/menu-items/${itemData.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(itemData)
            });
            if (response.ok) {
                await fetchStockSummary();
                await fetchMenuItems();
                setEditingItem(null);
                
                // Trigger frontend refresh
                window.dispatchEvent(new CustomEvent('qhop-catalog-update'));
                
                alert('Item updated successfully! Frontend will refresh automatically.');
            }
        } catch (error) {
            console.error('Failed to update item:', error);
            alert('Failed to update item');
        }
    }

    if (loading) {
        return <div className="empty-state"><div className="empty-icon">⏳</div><div className="empty-text">Loading stock data...</div></div>;
    }

    if (!stockSummary) {
        return <div className="empty-state"><div className="empty-icon">❌</div><div className="empty-text">Failed to load stock data</div></div>;
    }

    const lowStockItems = stockSummary.items.filter(item => item.stock < 10 && item.stock > 0);
    const outOfStockItems = stockSummary.items.filter(item => item.stock === 0);

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>Stock Management</h2>

            {/* Summary Cards */}
            <div className="admin-stats" style={{marginBottom: '2rem'}}>
                <div className="stat-card">
                    <div className="stat-label">Total Items</div>
                    <div className="stat-value">{stockSummary.totalItems}</div>
                </div>
                <div className="stat-card" style={{borderColor: stockSummary.lowStock > 0 ? 'var(--warning)' : 'transparent'}}>
                    <div className="stat-label">Low Stock</div>
                    <div className="stat-value" style={{color: stockSummary.lowStock > 0 ? 'var(--warning)' : 'inherit'}}>
                        {stockSummary.lowStock}
                    </div>
                </div>
                <div className="stat-card" style={{borderColor: stockSummary.outOfStock > 0 ? 'var(--danger)' : 'transparent'}}>
                    <div className="stat-label">Out of Stock</div>
                    <div className="stat-value" style={{color: stockSummary.outOfStock > 0 ? 'var(--danger)' : 'inherit'}}>
                        {stockSummary.outOfStock}
                    </div>
                </div>
            </div>

            {/* Alerts */}
            {lowStockItems.length > 0 && (
                <div className="card" style={{background: '#fef3c7', borderColor: '#f59e0b', marginBottom: '1rem'}}>
                    <h3 style={{marginBottom: '0.5rem', color: '#92400e'}}>⚠️ Low Stock Alert</h3>
                    <div style={{fontSize: '0.9rem', color: '#78350f'}}>
                        {lowStockItems.length} item{lowStockItems.length > 1 ? 's' : ''} running low on stock
                    </div>
                </div>
            )}

            {outOfStockItems.length > 0 && (
                <div className="card" style={{background: '#fee2e2', borderColor: '#ef4444', marginBottom: '1rem'}}>
                    <h3 style={{marginBottom: '0.5rem', color: '#991b1b'}}>🚨 Out of Stock</h3>
                    <div style={{fontSize: '0.9rem', color: '#7f1d1d'}}>
                        {outOfStockItems.length} item{outOfStockItems.length > 1 ? 's' : ''} currently out of stock
                    </div>
                </div>
            )}

            {/* Stock List */}
            <div className="admin-list">
                {stockSummary.items.map(item => {
                    const fullItem = menuItems.find(mi => mi.id === item.id) || item;
                    return (
                        <div key={item.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{item.name}</div>
                                    <div className="admin-item-meta">
                                        Category: {categories.find(c => c.id === item.categoryId)?.name || item.categoryId}
                                        {fullItem.preparationTime && ` • Prep: ${fullItem.preparationTime} min`}
                                    </div>
                                </div>
                                <span className={`status-badge ${
                                    item.stock === 0 ? 'status-cancelled' : 
                                    item.stock < 10 ? 'status-warning' : 
                                    'status-ready'
                                }`}>
                                    {item.stock === 0 ? 'Out of Stock' : 
                                     item.stock < 10 ? 'Low Stock' : 
                                     'In Stock'} ({item.stock})
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
                                    <div style={{flex: 1}}>
                                        <div style={{fontSize: '0.9rem', marginBottom: '0.5rem'}}>
                                            Current Stock: <strong>{item.stock}</strong>
                                        </div>
                                        <div style={{width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden'}}>
                                            <div 
                                                style={{
                                                    width: `${Math.min(100, (item.stock / 50) * 100)}%`,
                                                    height: '100%',
                                                    background: item.stock === 0 ? '#ef4444' : item.stock < 10 ? '#f59e0b' : '#10b981',
                                                    transition: 'width 0.3s ease'
                                                }}
                                            />
                                        </div>
                                        {fullItem.available !== undefined && (
                                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.5rem'}}>
                                            Status: {fullItem.available ? '✅ Available' : '❌ Unavailable'}
                                        </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="admin-item-actions">
                                <button 
                                    className="btn btn-sm btn-primary"
                                    onClick={() => {
                                        setEditingStock(item);
                                        setStockValue(item.stock);
                                        setStockAction('set');
                                    }}
                                >
                                    Update Stock
                                </button>
                                <button 
                                    className="btn btn-sm btn-secondary"
                                    onClick={() => setEditingItem(fullItem)}
                                >
                                    Edit Item
                                </button>
                                <button 
                                    className="btn btn-sm btn-danger"
                                    onClick={() => deleteItem(item.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Stock Update Modal */}
            {editingStock && (
                <StockUpdateModal
                    item={editingStock}
                    stockValue={stockValue}
                    stockAction={stockAction}
                    onStockValueChange={setStockValue}
                    onStockActionChange={setStockAction}
                    onSave={(stock, action) => updateStock(editingStock.id, stock, action)}
                    onCancel={() => setEditingStock(null)}
                />
            )}

            {/* Item Edit Modal */}
            {editingItem && (
                <StockItemEditModal
                    item={editingItem}
                    categories={categories}
                    onSave={updateItem}
                    onCancel={() => setEditingItem(null)}
                />
            )}
        </div>
    );
}

function StockUpdateModal({ item, stockValue, stockAction, onStockValueChange, onStockActionChange, onSave, onCancel }) {
    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">Update Stock: {item.name}</h3>
                    <button className="close-btn" onClick={onCancel}>×</button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label className="form-label">Current Stock</label>
                        <div style={{fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)'}}>
                            {item.stock}
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Action</label>
                        <select
                            className="form-input"
                            value={stockAction}
                            onChange={(e) => {
                                onStockActionChange(e.target.value);
                                onStockValueChange(0);
                            }}
                        >
                            <option value="set">Set to specific value</option>
                            <option value="add">Add stock</option>
                            <option value="subtract">Subtract stock</option>
                        </select>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">
                            {stockAction === 'set' ? 'New Stock Level' : 
                             stockAction === 'add' ? 'Amount to Add' : 
                             'Amount to Subtract'}
                        </label>
                        <input
                            type="number"
                            className="form-input"
                            min="0"
                            value={stockValue}
                            onChange={(e) => onStockValueChange(parseInt(e.target.value) || 0)}
                        />
                        {stockAction === 'add' && (
                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                                New total: {item.stock + stockValue}
                            </div>
                        )}
                        {stockAction === 'subtract' && (
                            <div style={{fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem'}}>
                                New total: {Math.max(0, item.stock - stockValue)}
                            </div>
                        )}
                    </div>
                    
                    <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={() => onSave(stockValue, stockAction)}
                            disabled={stockValue < 0 || (stockAction === 'subtract' && stockValue > item.stock)}
                        >
                            Update Stock
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StockItemEditModal({ item, categories, onSave, onCancel }) {
    const [formData, setFormData] = useState({
        ...item,
        schedule: item.schedule || 'allDay'
    });

    const scheduleOptions = [
        { value: 'allDay', label: 'All Day (24/7)' },
        { value: 'breakfast', label: 'Breakfast (6:00 - 11:00)' },
        { value: 'lunch', label: 'Lunch (11:00 - 16:00)' },
        { value: 'dinner', label: 'Dinner (16:00 - 23:00)' },
        { value: 'drinks', label: 'Drinks (24/7)' },
        { value: 'lateNight', label: 'Late Night (23:00 - 02:00)' }
    ];

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" style={{maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto'}} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">Edit Item: {item.name}</h3>
                    <button className="close-btn" onClick={onCancel}>×</button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label className="form-label">Item Name *</label>
                        <input
                            type="text"
                            className="form-input"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                        />
                    </div>
                    
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                        <div className="form-group">
                            <label className="form-label">Price ($) *</label>
                            <input
                                type="number"
                                className="form-input"
                                step="0.01"
                                value={formData.price}
                                onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                            />
                        </div>
                        
                        <div className="form-group">
                            <label className="form-label">Stock Level</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.stock || 0}
                                onChange={(e) => setFormData({...formData, stock: parseInt(e.target.value) || 0})}
                            />
                        </div>
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                        <div className="form-group">
                            <label className="form-label">Category</label>
                            <select
                                className="form-input"
                                value={formData.categoryId}
                                onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                            >
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Availability Schedule</label>
                            <select
                                className="form-input"
                                value={formData.schedule}
                                onChange={(e) => setFormData({...formData, schedule: e.target.value})}
                            >
                                {scheduleOptions.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                        <div className="form-group">
                            <label className="form-label">Preparation Time (min)</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.preparationTime || 15}
                                onChange={(e) => setFormData({...formData, preparationTime: parseInt(e.target.value) || 15})}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Available Status</label>
                            <select
                                className="form-input"
                                value={formData.available ? 'true' : 'false'}
                                onChange={(e) => setFormData({...formData, available: e.target.value === 'true'})}
                            >
                                <option value="true">Available</option>
                                <option value="false">Unavailable</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description</label>
                        <textarea
                            className="form-textarea"
                            rows="3"
                            value={formData.description || ''}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        />
                    </div>
                    
                    <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
                        <button 
                            className="btn btn-primary btn-full"
                            onClick={() => onSave(formData)}
                            disabled={!formData.name || formData.price <= 0}
                        >
                            Save Changes
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ====================
// ASSISTANCE VIEW
// ====================
function AssistanceView() {
    const requests = AdminDataService.assistanceRequests;

    function markResolved(requestId) {
        const request = requests.find(r => r.id === requestId);
        if (request) {
            request.status = 'resolved';
            request.resolvedAt = Date.now();
            AdminDataService.notifyObservers();
        }
    }

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>Assistance Requests</h2>

            {requests.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🔔</div>
                    <div className="empty-text">No assistance requests</div>
                </div>
            ) : (
                <div className="admin-list">
                    {requests.map(request => (
                        <div key={request.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{request.id}</div>
                                    <div className="admin-item-meta">
                                        Room {request.room} • {request.guestName} • 
                                        {new Date(request.createdAt).toLocaleString()}
                                    </div>
                                    <div className="admin-item-meta">
                                        Zone: {serviceZones.find(z => z.id === request.zone)?.name || request.zone}
                                    </div>
                                </div>
                                <span className={`status-badge status-${request.status}`}>
                                    {request.status}
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <div style={{fontSize: '1rem', fontWeight: '600', marginBottom: '0.5rem'}}>
                                    Type: {request.type}
                                </div>
                                {request.details && (
                                    <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                                        {request.details}
                                    </div>
                                )}
                            </div>
                            
                            <div className="admin-item-actions">
                                {request.status === 'pending' && (
                                    <button 
                                        className="btn btn-sm btn-primary"
                                        onClick={() => markResolved(request.id)}
                                    >
                                        Mark Resolved
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ====================
// QR GENERATOR VIEW
// ====================
function QRGeneratorView() {
    const [showQRModal, setShowQRModal] = useState(false);

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>QR Code Generator</h2>
            
            <div className="card" style={{padding: '2rem', textAlign: 'center'}}>
                <div style={{fontSize: '3rem', marginBottom: '1rem'}}>📱</div>
                <h3 style={{marginBottom: '0.5rem'}}>Generate Guest QR Codes</h3>
                <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>
                    Create unique QR codes for guests that automatically load their room and guest information when scanned.
                </p>
                <button 
                    className="btn btn-primary"
                    onClick={() => setShowQRModal(true)}
                >
                    Generate QR Code
                </button>
            </div>

            {showQRModal && (
                <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000, backgroundColor: 'rgba(0,0,0,0.5)'}}>
                    {window.QRCodeGenerator ? (
                        React.createElement(window.QRCodeGenerator, {
                            onClose: () => setShowQRModal(false)
                        })
                    ) : (
                        <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
                            <div className="modal" onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <h3 className="modal-title">QR Generator</h3>
                                    <button className="close-btn" onClick={() => setShowQRModal(false)}>×</button>
                                </div>
                                <div className="modal-body">
                                    <p>QR Code Generator is loading... Please refresh the page if this persists.</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ====================
// ZONES VIEW
// ====================
function ZonesView() {
    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>Service Zones Management</h2>
            
            <div className="grid grid-2">
                {serviceZones.map(zone => (
                    <div key={zone.id} className="card">
                        <div style={{fontSize: '2rem', marginBottom: '0.5rem'}}>{zone.icon}</div>
                        <h3 style={{marginBottom: '0.5rem'}}>{zone.name}</h3>
                        <div style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '1rem'}}>
                            <div>Delivery Time: {zone.deliveryTime} minutes</div>
                            <div>Location Required: {zone.requiresLocation ? 'Yes' : 'No'}</div>
                            {zone.deliveryFee > 0 && <div>Delivery Fee: {formatPrice(zone.deliveryFee)}</div>}
                            {zone.zones && <div>Subzones: {zone.zones.length}</div>}
                        </div>
                        <button className="btn btn-sm btn-secondary">
                            Edit Zone
                        </button>
                    </div>
                ))}
            </div>

            <button className="btn btn-primary mt-3">
                Add New Zone
            </button>
        </div>
    );
}

// Expose AdminPanel to window for external access
window.QHopAdminPanel = AdminPanel;

// If being loaded dynamically, render immediately if needed
if (document.getElementById('admin-root')) {
    ReactDOM.render(<AdminPanel onClose={() => {}} />, document.getElementById('admin-root'));
}
