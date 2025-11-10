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
            <div className="modal" style={{maxWidth: '1200px', maxHeight: '95vh'}} onClick={(e) => e.stopPropagation()}>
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
                            📊 Statistics
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`}
                            onClick={() => setActiveTab('orders')}
                        >
                            🍽️ Orders ({AdminDataService.orders.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
                            onClick={() => setActiveTab('bookings')}
                        >
                            📅 Bookings ({AdminDataService.bookings.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'assistance' ? 'active' : ''}`}
                            onClick={() => setActiveTab('assistance')}
                        >
                            🔔 Assistance ({AdminDataService.assistanceRequests.length})
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'menu' ? 'active' : ''}`}
                            onClick={() => setActiveTab('menu')}
                        >
                            📋 Menu Management
                        </button>
                        <button 
                            className={`admin-tab ${activeTab === 'zones' ? 'active' : ''}`}
                            onClick={() => setActiveTab('zones')}
                        >
                            📍 Service Zones
                        </button>
                    </div>
                    
                    <div style={{padding: '1.5rem', maxHeight: 'calc(95vh - 200px)', overflowY: 'auto'}}>
                        {activeTab === 'stats' && <StatsView key={refreshKey} />}
                        {activeTab === 'orders' && <OrdersView key={refreshKey} />}
                        {activeTab === 'bookings' && <BookingsView key={refreshKey} />}
                        {activeTab === 'assistance' && <AssistanceView key={refreshKey} />}
                        {activeTab === 'menu' && <MenuManagementView key={refreshKey} />}
                        {activeTab === 'zones' && <ZonesView key={refreshKey} />}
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
// BOOKINGS VIEW
// ====================
function BookingsView() {
    const bookings = AdminDataService.bookings;

    function updateStatus(bookingId, newStatus) {
        AdminDataService.updateBookingStatus(bookingId, newStatus);
    }

    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>Booking Management</h2>

            {bookings.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📅</div>
                    <div className="empty-text">No bookings found</div>
                </div>
            ) : (
                <div className="admin-list">
                    {bookings.map(booking => (
                        <div key={booking.id} className="admin-item">
                            <div className="admin-item-header">
                                <div>
                                    <div className="admin-item-id">{booking.id}</div>
                                    <div className="admin-item-meta">
                                        Room {booking.room} • {booking.guestName} • 
                                        {new Date(booking.createdAt).toLocaleString()}
                                    </div>
                                </div>
                                <span className={`status-badge status-${booking.status}`}>
                                    {booking.status}
                                </span>
                            </div>
                            
                            <div className="admin-item-content">
                                <div style={{fontSize: '1rem', fontWeight: '600', marginBottom: '0.5rem'}}>
                                    {booking.service.name}
                                </div>
                                <div style={{fontSize: '0.9rem', color: 'var(--text-light)'}}>
                                    {booking.date} at {booking.time} • 
                                    {booking.service.duration} minutes • 
                                    {formatPrice(booking.total)}
                                </div>
                            </div>
                            
                            <div className="admin-item-actions">
                                {booking.status === 'confirmed' && (
                                    <>
                                        <button 
                                            className="btn btn-sm btn-success"
                                            onClick={() => updateStatus(booking.id, 'completed')}
                                        >
                                            Mark Completed
                                        </button>
                                        <button 
                                            className="btn btn-sm btn-danger"
                                            onClick={() => updateStatus(booking.id, 'cancelled')}
                                        >
                                            Cancel
                                        </button>
                                    </>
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
function MenuManagementView() {
    const [menuItems, setMenuItems] = useState([]);
    const [editingItem, setEditingItem] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);

    // Initialize with mock data if no items
    useEffect(() => {
        if (menuItems.length === 0) {
            setMenuItems([
                { id: '1', name: 'Classic Breakfast', description: 'Eggs, bacon, toast, coffee', price: 18.50, image: '🍳', categoryId: 'breakfast', allergens: [], dietary: ['High Protein'], preparationTime: 15, stockLevel: 50, available: true },
                { id: '2', name: 'Fresh Fruit Bowl', description: 'Seasonal fruits with honey yogurt', price: 12.00, image: '🥗', categoryId: 'breakfast', allergens: ['Dairy'], dietary: ['Vegetarian', 'Gluten Free'], preparationTime: 10, stockLevel: 30, available: true }
            ]);
        }
    }, []);

    const handleSaveItem = (item) => {
        if (item.id) {
            // Edit existing
            setMenuItems(prev => prev.map(i => i.id === item.id ? item : i));
        } else {
            // Add new
            const newItem = { ...item, id: `item_${Date.now()}` };
            setMenuItems(prev => [...prev, newItem]);
        }
        setEditingItem(null);
        setShowAddForm(false);
    };

    const handleDeleteItem = (itemId) => {
        if (confirm('Are you sure you want to delete this item?')) {
            setMenuItems(prev => prev.filter(i => i.id !== itemId));
        }
    };

    return (
        <div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
                <h2>Menu Management</h2>
                <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>
                    + Add New Item
                </button>
            </div>

            <div className="admin-list">
                {menuItems.map(item => (
                    <div key={item.id} className="admin-item">
                        <div className="admin-item-header">
                            <div>
                                <div className="admin-item-id">{item.name}</div>
                                <div className="admin-item-meta">
                                    {item.categoryId} • {formatPrice(item.price)}
                                </div>
                            </div>
                            <span className={`status-badge ${item.available ? 'status-ready' : 'status-cancelled'}`}>
                                {item.available ? 'Available' : 'Out of Stock'}
                            </span>
                        </div>
                        
                        <div className="admin-item-content">
                            <p style={{fontSize: '0.9rem', marginBottom: '0.5rem'}}>{item.description}</p>
                            <div style={{fontSize: '0.8rem', color: 'var(--text-light)'}}>
                                Stock: {item.stockLevel} • Prep Time: {item.preparationTime} min
                            </div>
                        </div>
                        
                        <div className="admin-item-actions">
                            <button className="btn btn-sm btn-primary" onClick={() => setEditingItem(item)}>
                                Edit
                            </button>
                            <button className="btn btn-sm btn-secondary" onClick={() => {
                                const updated = { ...item, available: !item.available };
                                handleSaveItem(updated);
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

            {(editingItem || showAddForm) && (
                <MenuItemEditor
                    item={editingItem}
                    onSave={handleSaveItem}
                    onCancel={() => { setEditingItem(null); setShowAddForm(false); }}
                />
            )}
        </div>
    );
}
  
function MenuItemEditor({ item, onSave, onCancel }) {
    const [formData, setFormData] = useState(item || {
        name: '',
        description: '',
        price: 0,
        categoryId: 'breakfast',
        image: '🍽️',
        allergens: [],
        dietary: [],
        preparationTime: 15,
        stockLevel: 50,
        available: true
    });

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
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
                        <label className="form-label">Description *</label>
                        <textarea
                            className="form-textarea"
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Price ($) *</label>
                        <input
                            type="number"
                            className="form-input"
                            step="0.01"
                            value={formData.price}
                            onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value)})}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Category *</label>
                        <select
                            className="form-select"
                            value={formData.categoryId}
                            onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                        >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="dinner">Dinner</option>
                            <option value="drinks">Drinks</option>
                            <option value="desserts">Desserts</option>
                        </select>
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Emoji Icon</label>
                        <input
                            type="text"
                            className="form-input"
                            value={formData.image}
                            onChange={(e) => setFormData({...formData, image: e.target.value})}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Preparation Time (minutes)</label>
                        <input
                            type="number"
                            className="form-input"
                            value={formData.preparationTime}
                            onChange={(e) => setFormData({...formData, preparationTime: parseInt(e.target.value)})}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="form-label">Stock Level</label>
                        <input
                            type="number"
                            className="form-input"
                            value={formData.stockLevel}
                            onChange={(e) => setFormData({...formData, stockLevel: parseInt(e.target.value)})}
                        />
                    </div>
                    
                    <button 
                        className="btn btn-primary btn-full"
                        onClick={() => onSave(formData)}
                        disabled={!formData.name || !formData.description || formData.price <= 0}
                    >
                        {item ? 'Save Changes' : 'Add Item'}
                    </button>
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
// MENU MANAGEMENT VIEW
// ====================
function MenuManagementView() {
    return (
        <div>
            <h2 style={{marginBottom: '1.5rem'}}>Menu Management</h2>
            <div className="card">
                <p style={{marginBottom: '1rem'}}>Menu management functionality includes:</p>
                <ul style={{marginLeft: '1.5rem', lineHeight: '2'}}>
                    <li>Add, edit, and delete menu items</li>
                    <li>Manage categories and scheduling</li>
                    <li>Set availability and stock levels</li>
                    <li>Update prices and descriptions</li>
                    <li>Manage allergens and dietary information</li>
                    <li>Upload and manage item images</li>
                </ul>
                <button className="btn btn-primary mt-3">
                    Add New Menu Item
                </button>
            </div>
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
