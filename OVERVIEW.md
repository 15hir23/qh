# QHOP - Project Overview

**QHOP** is a modern, app-free digital hospitality management platform that enables hotel guests to order services, book facilities, and manage their entire stay experience directly from their mobile device—no app download required.

## 🎯 Core Concept

Accessible via QR code scan or shortlink, QHOP provides a seamless, multilingual web-based experience for hotels, resorts, and hospitality venues. Guests can order room service, book spa treatments, reserve restaurant tables, and access gym facilities all through their browser.

## 🛠️ Technology Stack

- **Backend**: Node.js + Express.js
- **Frontend**: React 18 (JSX components)
- **Database**: SQLite (better-sqlite3) with in-memory data structures
- **Styling**: CSS3 with modern animations and glassmorphism effects
- **Maps**: Leaflet/OpenStreetMap integration
- **Payment**: Google Pay integration, Stripe-ready
- **Icons**: Iconify library

## ✨ Key Features

### Room Service Ordering
- Time-based menus (Breakfast, Lunch, Dinner, Drinks, Desserts)
- Allergen filtering and dietary preferences
- Add-ons and upsells
- Scheduled orders with delivery options
- Real-time order tracking with live map updates
- Multiple payment methods (Google Pay, Charge to Room, Pay on Site)

### Facility Bookings
- **Spa & Wellness**: Service selection, therapist choice, upsells, notes
- **Restaurant**: Table availability, party size, special occasions
- **Gym & Fitness**: Class schedules, instructor info, capacity limits
- Calendar integration (iCal, Google Calendar)
- Booking tickets and confirmation

### Payment Processing
- Google Pay one-tap payments
- Charge to Room billing
- Pay on Site option
- Deposit options for bookings
- Payment confirmation and receipts

### Admin Dashboard
- Real-time order management
- Booking management across services
- Menu item management (CRUD operations)
- Stock management
- Analytics and statistics
- QR code generation

### Guest Experience
- Personalized welcome screen with guest name and room
- Multilingual support (English, Spanish, French, Arabic, German)
- Location-based services (poolside, beach, garden zones)
- In-app support chat and call assistance
- Order history and booking management

## 📁 Project Structure

```
QHOP-MAIN/
├── server.js          # Express server with REST API endpoints
├── db.js              # Database operations (SQLite)
├── package.json       # Dependencies and scripts
├── public/            # Frontend files
│   ├── index.html     # Guest application entry
│   ├── admin.html     # Admin dashboard entry
│   ├── App.jsx        # Main React component
│   ├── Admin.jsx      # Admin panel component
│   ├── config.js      # Configuration and translations
│   ├── styles.css     # Global styles
│   └── components/    # React components
└── data/              # Database file (qhop.db)
```

## 🚀 Quick Start

1. **Install dependencies**: `npm install`
2. **Start server**: `npm start`
3. **Access guest app**: http://localhost:3005
4. **Access admin**: http://localhost:3005/admin (code: `123456`)

## 🔑 Key Endpoints

- Guest: `/api/orders`, `/api/bookings`, `/api/menu-items`, `/api/spa/services`
- Admin: `/api/admin/stats`, `/api/admin/menu-items`, `/api/admin/orders`
- Payment: `/api/payments/google-pay/process`
- Room Binding: `/api/room/bind`, `/api/qrcodes`

## 💡 Design Highlights

- Modern UI with glassmorphism effects and smooth animations
- Fully responsive (mobile, tablet, desktop)
- Touch-friendly interface optimized for mobile devices
- Real-time updates with auto-refreshing order status
- Location-aware services with GPS integration
- Offline-capable storage using localStorage

## 📊 Current Status

Fully functional demo platform with mock data. Ready for production integration with:
- Real payment gateway connections
- Property Management System (PMS) integration
- Database migration from in-memory to persistent storage
- Production deployment configuration

---

**Version**: 2.0.0 | **License**: MIT | **Node.js**: 18+

