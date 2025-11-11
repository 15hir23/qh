# Payment & Map Integration Setup Guide

## 🔑 API Keys Required

### 1. Google Maps API Key
- **Location**: `public/index.html` line 440
- **Current**: `YOUR_API_KEY` (placeholder)
- **How to get**: 
  1. Go to [Google Cloud Console](https://console.cloud.google.com/)
  2. Create a project or select existing
  3. Enable "Maps JavaScript API" and "Static Maps API"
  4. Create credentials (API Key)
  5. Replace `YOUR_API_KEY` in `index.html`

### 2. Stripe API Keys
- **Location**: `public/payment-utils.js` line 20
- **Current**: `pk_test_51234567890abcdefghijklmnopqrstuvwxyz` (test key placeholder)
- **How to get**:
  1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
  2. Get your **Publishable Key** (starts with `pk_test_` or `pk_live_`)
  3. Replace in `payment-utils.js`
  4. For backend, add **Secret Key** to `server.js` payment endpoints

### 3. Apple Pay Merchant ID
- **Location**: `server.js` line 1457
- **Current**: `merchant.com.elmshirehotel` (placeholder)
- **How to get**:
  1. Register at [Apple Developer](https://developer.apple.com/)
  2. Create Merchant ID
  3. Update in `server.js` Apple Pay endpoints

### 4. Google Pay Merchant ID
- **Location**: `public/payment-utils.js` line 174
- **Current**: `BCR2DN6TZ5X6QZXX` (test merchant ID)
- **How to get**:
  1. Register at [Google Pay Business Console](https://pay.google.com/business/console)
  2. Get your Merchant ID
  3. Update in `payment-utils.js`

---

## ✅ Features Implemented

### 1. Location/Map Display ✅
- **Booking Success Screen**: Shows map with location of spa/restaurant/gym
- **Static Map Image**: Uses Google Static Maps (no API key required for basic usage)
- **Get Directions**: Button opens Google Maps directions
- **Location**: `public/App.jsx` SuccessScreen component

### 2. Live Delivery Tracking ✅
- **Order Tracking Screen**: Shows live map when order status is "delivering"
- **Real-time Updates**: Delivery marker moves on map every 2 seconds
- **Progress Indicator**: Shows delivery progress percentage
- **Markers**: Blue dot for delivery location, red dot for destination
- **Location**: `public/App.jsx` OrderTrackingScreen component

### 3. Payment Processing ✅
- **Stripe Card Payment**: 
  - Card input field using Stripe Elements
  - Secure payment processing
  - Backend endpoint: `/api/payments/create-intent`
  
- **Apple Pay**:
  - Automatic detection if available
  - One-tap payment
  - Backend endpoints: `/api/payments/apple-pay/validate` and `/api/payments/apple-pay/process`
  
- **Google Pay**:
  - Automatic detection if available
  - One-tap payment
  - Backend endpoint: `/api/payments/google-pay/process`

- **Charge to Room**: Existing option still available

---

## 📝 Implementation Details

### Map Integration (`public/map-utils.js`)
- `getLocationCoordinates()` - Gets coordinates for service types
- `renderMapEmbed()` - Renders static map image (no API key needed)
- `getGoogleMapsLink()` - Generates Google Maps link
- `getGoogleMapsDirectionsUrl()` - Generates directions URL
- `simulateDeliveryLocation()` - Simulates delivery tracking (for demo)

### Payment Integration (`public/payment-utils.js`)
- `PaymentProcessor` class handles all payment methods
- Automatic detection of Apple Pay and Google Pay availability
- Stripe Elements integration for card payments
- Error handling and user feedback

### Backend Endpoints (`server.js`)
- `POST /api/payments/create-intent` - Creates Stripe payment intent
- `POST /api/payments/apple-pay/validate` - Validates Apple Pay session
- `POST /api/payments/apple-pay/process` - Processes Apple Pay payment
- `POST /api/payments/google-pay/process` - Processes Google Pay payment

**Note**: Current endpoints return mock responses. For production, integrate with actual Stripe/Apple Pay/Google Pay APIs.

---

## 🚀 Next Steps for Production

1. **Replace API Keys**: Update all placeholder keys with real credentials
2. **Stripe Integration**: 
   - Install Stripe Node.js SDK: `npm install stripe`
   - Add secret key to environment variables
   - Implement actual payment intent creation
3. **Apple Pay**: 
   - Complete merchant registration
   - Implement actual validation endpoint
4. **Google Pay**: 
   - Complete merchant registration
   - Implement actual payment processing
5. **Google Maps**: 
   - Add API key to `index.html`
   - Enable required APIs in Google Cloud Console
   - Set up billing (Static Maps has free tier)

---

## 🧪 Testing

### Map Features
- ✅ Booking confirmation shows map
- ✅ Click map opens Google Maps
- ✅ Delivery tracking shows live map
- ✅ Map updates as delivery progresses

### Payment Features
- ✅ Card payment option appears
- ✅ Apple Pay appears if available
- ✅ Google Pay appears if available
- ✅ Payment processing calls backend
- ✅ Error handling works

---

## ⚠️ Important Notes

1. **Google Maps Static API**: Currently uses static images (no API key required for basic usage)
2. **Payment Processing**: Backend endpoints are mocked - need real Stripe integration for production
3. **API Keys**: All keys are placeholders - replace before production use
4. **Delivery Tracking**: Currently simulated - integrate with real delivery tracking system for production

