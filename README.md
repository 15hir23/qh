# QHop - Advanced Hospitality Management Platform

QHop is a comprehensive digital hospitality experience system that enables guests to browse menus, place orders, make payments, and book facilities—all from their own devices without downloading an app. It combines digital ordering, outdoor service management, and facility booking in a single seamless platform for hotels, resorts, and hospitality venues.

## 🚀 Features

### Core Digital Ordering & Guest Experience

**Guest Features**
- **App-free access** via QR code or shortlink
- **Multilingual interface** with auto language detection
- **Menu browsing** with time-based scheduling (breakfast/lunch/dinner)
- **Product filtering** for allergens, dietary preferences, etc.
- **Add-ons and combo upselling** options
- **Display of allergen and nutritional data**
- **Secure payment** via cards, Apple Pay, or Google Pay
- **"Call a waiter" / request assistance** button
- **Real-time order updates** (e.g., preparation time, on-the-way status)

**Admin Features**
- **Real-time order dashboard**
- **Menu builder** with scheduling and availability control
- **Sales and usage analytics**
- **Stock and item availability tracking**
- **Role-based staff access control**
- **Integration with POS/PMS systems** (Stripe payment processing)

### Outdoor and Location-Aware Ordering

**Guest Features**
- **Service coverage** for poolside, beach, and garden zones
- **Location-based guest check-in** (GPS or Wi-Fi)
- **Dynamic menus** that adjust by area
- **NFC/QR-enabled smart seat or table tagging**
- **Optional live location sharing** for delivery tracking
- **Push/SMS notifications** (e.g., "Your order is on the way")

**Admin Features**
- **Define and manage service zones** (geofenced areas)
- **Live tracking of delivery staff**
- **Automated order routing** by zone or service area
- **Heatmaps showing location-based demand**
- **Inventory monitoring per service area**

### Facility Booking and Scheduling

**Guest Features**
- **Browse and book** spa sessions, salon services, gym classes, or sports facilities
- **Real-time slot availability**
- **Mobile-based booking management** (reschedule/cancel)
- **Automated reminders and notifications**

**Admin Features**
- **Staff and facility calendar management**
- **Booking conflict prevention**
- **Cross-service upselling** (e.g., spa + retail product bundle)
- **Integration with external scheduling systems**
- **Automated staff allocation and shift logic**

## 🛠️ Technology Stack

- **Frontend**: React 18, JSX, CSS3 with modern animations
- **Backend**: Node.js, Express.js
- **Icons**: Iconify (modern, scalable icons)
- **Payments**: Stripe integration with fallback options
- **Database**: In-memory JSON store (production-ready for external DB)
- **Real-time**: WebSocket support for live updates
- **Mobile**: Progressive Web App (PWA) features

## 📁 Project Structure

```
QHOP-PROJ/
├── server.js              # Express server with API endpoints
├── package.json           # Dependencies and scripts
├── public/
│   ├── index.html         # Main guest app
│   ├── admin.html         # Admin dashboard (separate route)
│   ├── App.jsx            # Main React application
│   ├── Admin.jsx          # Admin panel component
│   ├── config.js          # App configuration and translations
│   ├── features.jsx       # Shared UI components and icons
│   └── styles.css         # Global styles and animations
├── README.md              # This file
└── qr-generator.js        # QR code generation utility
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd QHOP-PROJ
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open in browser**
   - Guest app: http://localhost:3000
   - Admin dashboard: http://localhost:3000/admin

## 📱 Usage

### For Guests

1. **Scan QR Code** or visit the hotel's shortlink
2. **Language Selection** (optional) - Auto-detects browser language
3. **Browse Services** - Choose from food ordering, spa bookings, gym classes, etc.
4. **Place Orders/Bookings** - Real-time availability and instant confirmation
5. **Track Orders** - Live status updates and delivery tracking
6. **Request Assistance** - Call staff for help with any needs

### For Staff/Admin

1. **Access Admin Dashboard** at `/admin`
2. **Authenticate** with admin code (default: `admin123`)
3. **Monitor Orders** - Real-time order management and status updates
4. **Manage Bookings** - View and manage facility reservations
5. **Handle Assistance Requests** - Respond to guest needs
6. **View Analytics** - Sales data and usage statistics

## 🎨 Design Features

- **Modern UI**: Curved cards, glassmorphism effects, smooth animations
- **Responsive Design**: Optimized for mobile and desktop
- **Accessibility**: Screen reader support, keyboard navigation
- **Progressive Enhancement**: Works without JavaScript for basic functionality
- **Performance**: Lazy loading, optimized images, efficient re-renders

## 🔧 API Endpoints

### Guest Endpoints
- `GET /api/categories` - Get menu categories
- `GET /api/menu-items` - Get menu items with filters
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order details
- `PATCH /api/orders/:id/status` - Update order status
- `GET /api/spa/services` - Get spa services
- `POST /api/bookings` - Create booking
- `POST /api/assistance/request` - Request assistance

### Admin Endpoints
- `POST /api/admin/verify` - Admin authentication
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/orders` - List all orders
- `GET /api/bookings` - List all bookings

## 🔐 Security Features

- **Guest Verification**: Room number + last name authentication
- **Admin Access Control**: Code-based authentication
- **Payment Security**: Stripe PCI compliance
- **Data Encryption**: HTTPS everywhere
- **Input Validation**: Server-side validation on all inputs
- **Rate Limiting**: Prevents abuse and spam

## 🌐 Internationalization

Supports multiple languages:
- English (en)
- Spanish (es)
- French (fr)
- Arabic (ar)
- German (de)

Auto-detects browser language with manual override option.

## 📊 Real-time Features

- **Live Order Tracking**: Status updates every 3 seconds
- **Push Notifications**: Browser notifications for order updates
- **Admin Dashboard**: Auto-refreshing statistics and order lists
- **Location Services**: GPS-based zone detection
- **Scheduled Reminders**: Automatic notifications for bookings

## 🛒 Payment Integration

- **Stripe Integration**: Secure payment processing
- **Multiple Methods**: Credit cards, Apple Pay, Google Pay
- **Room Charging**: Direct billing to guest room
- **Split Payments**: Support for multiple payment methods
- **Refunds**: Automated refund processing

## 📱 PWA Features

- **Installable**: Add to home screen on mobile devices
- **Offline Support**: Basic functionality works offline
- **Push Notifications**: Real-time updates even when app is closed
- **Responsive**: Adapts to any screen size
- **Fast Loading**: Optimized for mobile networks

## 🧪 Testing

Run tests with:
```bash
npm test
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For support, email support@qhop.com or create an issue in the repository.

## 🚀 Future Enhancements

- [ ] Loyalty program integration
- [ ] Advanced analytics dashboard
- [ ] Multi-property support
- [ ] Third-party integrations (PMS, POS)
- [ ] Advanced customization options
- [ ] Mobile apps (iOS/Android)
- [ ] Voice ordering support
- [ ] AI-powered recommendations

---

**QHop** - Transforming hospitality through technology. Making every guest experience exceptional.