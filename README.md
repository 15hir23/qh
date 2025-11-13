# 🏨 QHOP - Advanced Hospitality Management Platform

<div align="center">

**A comprehensive digital hospitality experience system for hotels, resorts, and hospitality venues**

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.18-blue.svg)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://reactjs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[Features](#-features) • [Quick Start](#-quick-start) • [Documentation](#-documentation) • [API Reference](#-api-reference)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [Usage Guide](#-usage-guide)
- [API Reference](#-api-reference)
- [Payment Integration](#-payment-integration)
- [Internationalization](#-internationalization)
- [Admin Dashboard](#-admin-dashboard)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

QHOP is a modern, app-free hospitality platform that enables guests to order room service, book facilities (spa, restaurant, gym), and manage their entire hotel experience directly from their mobile device—no app download required. Accessible via QR code scan or shortlink, QHOP provides a seamless, multilingual experience with real-time order tracking, live delivery updates, and integrated payment processing.

### Key Highlights

- 🚀 **Zero App Installation** - Works directly in browser via QR code
- 🌍 **Multilingual Support** - Auto-detects language with manual override
- 💳 **Multiple Payment Options** - Google Pay, Charge to Room, Pay on Site
- 📍 **Live Tracking** - Real-time order and delivery tracking with maps
- 📅 **Smart Bookings** - Calendar integration, therapist selection, upsells
- 🎨 **Modern UI** - Beautiful animations, responsive design, glassmorphism effects
- 📊 **Admin Dashboard** - Comprehensive management and analytics

---

## ✨ Features

### 🍽️ Room Service Ordering

- **Time-Based Menus** - Breakfast, Lunch, Dinner, Drinks, Desserts with automatic scheduling
- **Smart Filtering** - Allergen filters, dietary preferences, dietary restrictions
- **Add-ons & Upsells** - Customize orders with add-ons and combo options
- **Scheduled Orders** - Order now or schedule for later within service hours
- **Delivery Options** - Leave at door or deliver to room
- **Live Order Tracking** - Real-time status updates with ETA countdown
- **Order History** - View past orders with detailed information

### 📅 Facility Bookings

#### Spa & Wellness
- Browse spa services with detailed descriptions
- Therapist selection (optional)
- Upsells (aromatherapy, hot stone therapy, scalp massage)
- Notes field for injuries/medical information
- Consent checkbox for terms & conditions
- Cancellation policy display
- Payment options: Pay on Site, Deposit (50%), Full Payment, Charge to Room

#### Restaurant Reservations
- Table availability in real-time
- Party size selection
- Special occasion options
- Dietary restrictions and special requests
- Payment options: Pay on Site, Charge to Room, Pay in Advance

#### Gym & Fitness Classes
- Class schedules and availability
- Instructor information
- Capacity limits
- Fitness level notes
- Payment options: Pay on Site, Charge to Room, Pay in Advance

### 💳 Payment Processing

- **Google Pay** - One-tap payment processing
- **Charge to Room** - Direct billing to guest room
- **Pay on Site** - No upfront payment required
- **Pay in Advance** - Secure advance payment for bookings
- **Deposit Options** - 50% deposit for spa bookings
- **Payment Confirmation** - Instant payment processing with error handling

### 📍 Location & Tracking

- **Live Delivery Tracking** - Real-time map updates showing delivery vehicle location
- **Location Display** - Map view for booking locations
- **Get Directions** - One-click directions to booking locations
- **Zone-Based Service** - Location-aware ordering for poolside, beach, garden areas

### 💬 Support & Communication

- **Support Chat** - In-app chat with order selection
- **Call Support** - One-click phone support
- **Request Assistance** - General assistance requests
- **Order-Specific Help** - Context-aware support for specific orders

### 📅 Calendar Integration

- **iCal Download** - Add bookings to Apple Calendar, Outlook
- **Google Calendar** - Direct integration with Google Calendar
- **Booking Tickets** - Downloadable booking confirmation tickets
- **Event Details** - Complete booking information in calendar events

### 🎨 User Experience

- **Welcome Splash** - Personalized welcome screen with guest name and room
- **Smooth Animations** - Beautiful transitions and hover effects
- **Responsive Design** - Optimized for mobile, tablet, and desktop
- **Dark Mode Ready** - Modern color scheme with CSS variables
- **Accessibility** - Screen reader support, keyboard navigation

---

## 🛠️ Technology Stack

### Frontend
- **React 18** - Modern UI library with hooks
- **JSX** - Component-based architecture
- **CSS3** - Modern styling with animations, gradients, glassmorphism
- **Iconify** - Scalable icon library
- **Leaflet/OpenStreetMap** - Map integration (no API key required)

### Backend
- **Node.js** - Server runtime
- **Express.js** - Web framework
- **CORS** - Cross-origin resource sharing
- **Body Parser** - Request parsing middleware

### Utilities
- **Payment Utils** - Google Pay integration
- **Map Utils** - Location services and delivery tracking
- **Calendar Utils** - iCal and Google Calendar generation
- **Data Storage** - LocalStorage and JSON-based persistence

### Development Tools
- **UUID** - Unique identifier generation
- **Express Static** - Static file serving

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16+ ([Download](https://nodejs.org/))
- **npm** or **yarn** package manager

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

4. **Access the application**
   - **Guest App**: http://localhost:3005
   - **Admin Dashboard**: http://localhost:3005/admin

### Default Credentials

- **Admin Code**: `admin123` (configurable in `server.js`)
- **Test Guest**: Room `512`, Last Name `Victoria`

---

## 📁 Project Structure

```
QHOP-PROJ/
├── server.js                 # Express server with API endpoints
├── package.json              # Dependencies and scripts
├── README.md                 # This file
├── IMPLEMENTATION_STATUS.md  # Feature implementation status
├── PAYMENT_MAP_SETUP.md      # Payment and map setup guide
│
├── public/                   # Frontend files
│   ├── index.html           # Main guest application entry point
│   ├── admin.html           # Admin dashboard entry point
│   ├── App.jsx              # Main React application component
│   ├── Admin.jsx            # Admin panel component
│   ├── config.js            # App configuration and translations
│   ├── styles.css           # Global styles and animations
│   │
│   ├── payment-utils.js     # Payment processing utilities
│   ├── map-utils.js         # Map and location utilities
│   ├── calendar-utils.js    # Calendar integration utilities
│   ├── data-storage.js      # Data persistence utilities
│   ├── qr-generator.js      # QR code generation
│   │
│   └── image/              # Image assets
│       ├── Roomservice.png
│       ├── restaurant.png
│       ├── spawellness.png
│       ├── spawellblur.png
│       ├── gym.png
│       ├── callassist.png
│       └── bg.png
│
└── node_modules/           # Dependencies (auto-generated)
```

---

## 📖 Usage Guide

### For Guests

#### 1. **Access the Platform**
   - Scan QR code provided by hotel
   - Or visit the hotel's shortlink
   - Welcome splash screen appears with your name and room number

#### 2. **Order Room Service**
   - Browse menus by time (Breakfast, Lunch, Dinner, etc.)
   - Select items and customize with add-ons
   - Add special instructions
   - Review cart and select delivery method
   - Choose payment: Charge to Room or Pay in Advance (Google Pay)
   - Track order in real-time with live map updates

#### 3. **Book Facilities**
   - **Spa**: Select service → Choose date/time → Select therapist → Add notes → Choose payment
   - **Restaurant**: Select restaurant → Choose date/time → Party size → Special requests → Payment
   - **Gym**: Select class → Choose date/time → Add notes → Payment

#### 4. **Manage Bookings**
   - View all bookings in "My Bookings"
   - Download iCal or add to Google Calendar
   - Download booking tickets
   - View booking details and location map

#### 5. **Get Support**
   - Click "Need Help?" in header
   - Choose Call Support or Chat Support
   - Select order for context-aware help
   - Chat with support team

### For Administrators

#### 1. **Access Admin Dashboard**
   - Navigate to `/admin`
   - Enter admin code (default: `admin123`)

#### 2. **Manage Orders**
   - View all orders in real-time
   - Update order status
   - View order details and customer information
   - Cancel orders if needed

#### 3. **Manage Bookings**
   - View all bookings across services
   - Filter by status, date, service type
   - Update booking status
   - View booking details

#### 4. **Menu Management**
   - Add/edit/delete menu items
   - Set menu schedules (breakfast, lunch, dinner)
   - Configure add-ons and pricing
   - Manage categories

#### 5. **Generate QR Codes**
   - Generate QR codes for guests
   - Customize QR code data
   - Download QR codes

---

## 🔌 API Reference

### Guest Endpoints

#### Orders
- `GET /api/orders` - Get orders for current guest
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order details
- `DELETE /api/orders/:id` - Cancel order

#### Bookings
- `GET /api/bookings` - Get bookings for current guest
- `POST /api/bookings` - Create new booking
- `GET /api/spa/services` - Get spa services
- `GET /api/spa/availability/:serviceId/:date` - Get availability
- `GET /api/spa/therapists` - Get available therapists

#### Menu
- `GET /api/categories` - Get menu categories
- `GET /api/menu-items` - Get menu items
- `GET /api/zones` - Get service zones
- `GET /api/add-ons` - Get add-on options

#### Payment
- `POST /api/payments/google-pay/process` - Process Google Pay payment

### Admin Endpoints

- `POST /api/admin/verify` - Admin authentication
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/menu-items` - Manage menu items
- `GET /api/admin/bookings` - View all bookings

---

## 💳 Payment Integration

### Supported Payment Methods

1. **Google Pay** ✅
   - One-tap payment processing
   - Automatic availability detection
   - Secure payment handling

2. **Charge to Room** ✅
   - Direct billing to guest room
   - No payment processing required
   - Instant confirmation

3. **Pay on Site** ✅
   - No upfront payment
   - Pay at reception/service location
   - Available for bookings

4. **Pay in Advance** ✅
   - Secure advance payment
   - Available for orders and bookings
   - Google Pay integration

### Payment Flow

1. User selects payment method
2. If Google Pay: Payment processing initiated
3. Payment confirmation received
4. Order/booking confirmed
5. Receipt generated

**Note**: Payment endpoints currently use mock responses for demo purposes. For production, integrate with actual payment gateways.

---

## 🌐 Internationalization

### Supported Languages

- 🇺🇸 **English** (en) - Default
- 🇪🇸 **Spanish** (es)
- 🇫🇷 **French** (fr)
- 🇸🇦 **Arabic** (ar)
- 🇩🇪 **German** (de)

### Language Features

- **Auto-detection** - Detects browser language automatically
- **Manual Override** - Language switcher in header
- **Persistent** - Language preference saved in localStorage
- **Complete Coverage** - All UI elements translated

---

## 👨‍💼 Admin Dashboard

### Features

- **Real-time Order Management** - View and update orders instantly
- **Booking Management** - Manage all facility bookings
- **Menu Builder** - Create and edit menu items
- **Stock Management** - Track inventory and availability
- **Analytics Dashboard** - View sales and usage statistics
- **QR Code Generator** - Generate guest QR codes
- **User Management** - View guest information

### Access

Navigate to `/admin` and enter admin code.

---

## 🎨 Design Features

### UI/UX Highlights

- **Modern Card Design** - Rounded corners, shadows, gradients
- **Smooth Animations** - Fade-ins, slide-ins, hover effects
- **Glassmorphism** - Frosted glass effects on modals
- **Responsive Grid** - Adaptive layouts for all screen sizes
- **Color-Coded Services** - Visual distinction between service types
- **Loading States** - Smooth loading indicators
- **Error Handling** - User-friendly error messages

### Mobile Optimization

- **Touch-Friendly** - Large tap targets
- **Curved Edges** - Rounded corners on mobile modals
- **Swipe Gestures** - Natural mobile interactions
- **Fast Loading** - Optimized for mobile networks
- **Offline Support** - Basic functionality works offline

---

## 🔒 Security Features

- **Guest Verification** - Room number + last name authentication
- **Admin Access Control** - Code-based authentication
- **Input Validation** - Server-side validation on all inputs
- **XSS Protection** - Sanitized user inputs
- **HTTPS Ready** - Secure connection support
- **Payment Security** - Secure payment processing

---

## 📊 Real-time Features

- **Live Order Tracking** - Status updates every 3 seconds
- **Delivery Tracking** - Real-time map updates showing delivery location
- **Order Status Timeline** - Visual progress indicator
- **ETA Countdown** - Live countdown timer
- **Admin Dashboard** - Auto-refreshing statistics
- **Push Notifications** - Browser notifications (ready for implementation)

---

## 🧪 Testing

### Manual Testing

1. **Order Flow**
   - Place an order
   - Track order status
   - Test payment processing
   - Verify order completion

2. **Booking Flow**
   - Create spa booking
   - Create restaurant reservation
   - Create gym booking
   - Test calendar integration

3. **Payment Flow**
   - Test Google Pay
   - Test Charge to Room
   - Test Pay on Site
   - Verify payment confirmation

### Test Data

- **Guest**: Room `512`, Last Name `Victoria`
- **Admin Code**: `admin123`

---

## 🚀 Deployment

### Production Checklist

- [ ] Update payment API keys
- [ ] Configure environment variables
- [ ] Set up HTTPS/SSL
- [ ] Configure database (replace in-memory storage)
- [ ] Set up monitoring and logging
- [ ] Configure backup system
- [ ] Test all payment flows
- [ ] Verify all API endpoints

### Environment Variables

```env
PORT=3005
NODE_ENV=production
GOOGLE_PAY_MERCHANT_ID=your_merchant_id
```

---

## 📝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Make your changes**
4. **Commit your changes** (`git commit -m 'Add amazing feature'`)
5. **Push to the branch** (`git push origin feature/amazing-feature`)
6. **Open a Pull Request**

### Code Style

- Use consistent indentation (2 spaces)
- Follow React best practices
- Add comments for complex logic
- Keep components modular and reusable

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🆘 Support

### Getting Help

- **Documentation**: Check `IMPLEMENTATION_STATUS.md` for feature status
- **Issues**: Create an issue in the repository
- **Email**: support@qhop.com

### Common Issues

**Payment not working?**
- Check browser console for errors
- Verify Google Pay is available in your browser
- Check network connectivity

**Orders not showing?**
- Verify guest room number and last name
- Check browser localStorage
- Refresh the page

**Admin dashboard not loading?**
- Verify admin code is correct
- Check server is running
- Clear browser cache

---

## 🗺️ Roadmap

### Upcoming Features

- [ ] **Push Notifications** - Real-time browser notifications
- [ ] **Loyalty Program** - Points and rewards system
- [ ] **Advanced Analytics** - Detailed reporting and insights
- [ ] **Multi-Property Support** - Manage multiple locations
- [ ] **PMS Integration** - Connect with Property Management Systems
- [ ] **POS Integration** - Connect with Point of Sale systems
- [ ] **Mobile Apps** - Native iOS and Android apps
- [ ] **Voice Ordering** - Voice-activated ordering
- [ ] **AI Recommendations** - Personalized recommendations

---

## 🙏 Acknowledgments

- **React Team** - For the amazing React framework
- **Express.js** - For the robust web framework
- **OpenStreetMap** - For free map tiles
- **Iconify** - For beautiful icons
- **All Contributors** - For their valuable contributions

---

<div align="center">

**Made with ❤️ for the hospitality industry**

**QHOP** - Transforming hospitality through technology

[Website](https://qhop.com) • [Documentation](#) • [Support](#-support)

</div>
