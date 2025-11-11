// Map Integration Utilities for QHOP
// Supports map display and live tracking WITHOUT API keys

class MapIntegration {
    // Get location coordinates for a service type
    static getLocationCoordinates(type) {
        const locations = {
            spa: { lat: 40.7128, lng: -74.0060, name: 'Spa Reception, Elmshire Hotel' },
            restaurant: { lat: 40.7128, lng: -74.0060, name: 'Restaurant, Elmshire Hotel' },
            gym: { lat: 40.7128, lng: -74.0060, name: 'Gym & Fitness Center, Elmshire Hotel' },
            default: { lat: 40.7128, lng: -74.0060, name: 'Elmshire Hotel' }
        };
        return locations[type] || locations.default;
    }

    // Generate Google Maps link (no API key needed)
    static getGoogleMapsLink(location) {
        const coords = typeof location === 'string' ? this.getLocationCoordinates(location) : location;
        return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
    }

    // Generate Google Maps directions URL (no API key needed)
    static getGoogleMapsDirectionsUrl(destination, origin = null) {
        const dest = typeof destination === 'string' ? this.getLocationCoordinates(destination) : destination;
        const originStr = origin ? `${origin.lat},${origin.lng}` : '';
        const destStr = `${dest.lat},${dest.lng}`;
        return `https://www.google.com/maps/dir/${originStr ? originStr + '/' : ''}${destStr}`;
    }

    // Render map using OpenStreetMap (free, no API key)
    static renderMapEmbed(location, containerId, options = {}) {
        const { width = '100%', height = '300px', zoom = 15 } = options;
        const coords = typeof location === 'string' ? this.getLocationCoordinates(location) : location;
        
        // Use OpenStreetMap (free, no API key required)
        const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01},${coords.lat - 0.01},${coords.lng + 0.01},${coords.lat + 0.01}&layer=mapnik&marker=${coords.lat},${coords.lng}`;
        
        const iframe = document.createElement('iframe');
        iframe.width = width;
        iframe.height = height;
        iframe.style.width = width;
        iframe.style.height = height;
        iframe.style.border = '0';
        iframe.style.borderRadius = '12px';
        iframe.frameBorder = '0';
        iframe.src = osmUrl;
        iframe.allowFullscreen = true;
        
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '';
            container.appendChild(iframe);
        }
        
        return iframe;
    }

    // Create interactive map using Leaflet (free, no API key)
    static createInteractiveMap(containerId, location, options = {}) {
        const { width = '100%', height = '300px', zoom = 15 } = options;
        const coords = typeof location === 'string' ? this.getLocationCoordinates(location) : location;
        
        const container = document.getElementById(containerId);
        if (!container) return null;
        
        // Load Leaflet CSS and JS if not already loaded
        if (!document.querySelector('link[href*="leaflet"]')) {
            const leafletCSS = document.createElement('link');
            leafletCSS.rel = 'stylesheet';
            leafletCSS.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(leafletCSS);
        }
        
        if (!window.L) {
            const leafletJS = document.createElement('script');
            leafletJS.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            leafletJS.onload = () => {
                this._initLeafletMap(container, coords, zoom, width, height);
            };
            document.body.appendChild(leafletJS);
        } else {
            this._initLeafletMap(container, coords, zoom, width, height);
        }
    }
    
    static _initLeafletMap(container, coords, zoom, width, height) {
        container.style.width = width;
        container.style.height = height;
        container.style.borderRadius = '12px';
        
        const map = window.L.map(container).setView([coords.lat, coords.lng], zoom);
        
        // Add OpenStreetMap tiles (free, no API key)
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);
        
        // Add marker
        window.L.marker([coords.lat, coords.lng])
            .addTo(map)
            .bindPopup(coords.name)
            .openPopup();
        
        return map;
    }

    // Simulate delivery tracking (for demo purposes)
    static simulateDeliveryLocation(orderId, callback) {
        // Simulate delivery person moving from restaurant to room
        const startLocation = { lat: 40.7128, lng: -74.0060 }; // Restaurant
        const endLocation = { lat: 40.7135, lng: -74.0055 }; // Room 512 (slightly different)
        
        let currentLat = startLocation.lat;
        let currentLng = startLocation.lng;
        const steps = 20;
        const latStep = (endLocation.lat - startLocation.lat) / steps;
        const lngStep = (endLocation.lng - startLocation.lng) / steps;
        
        let step = 0;
        const interval = setInterval(() => {
            currentLat += latStep;
            currentLng += lngStep;
            step++;
            
            callback({
                orderId,
                lat: currentLat,
                lng: currentLng,
                progress: (step / steps) * 100,
                isDelivered: step >= steps
            });
            
            if (step >= steps) {
                clearInterval(interval);
            }
        }, 2000); // Update every 2 seconds
        
        return interval;
    }

    // Get current location (geolocation API - no API key needed)
    static getCurrentLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported by your browser'));
                return;
            }
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    resolve({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    });
                },
                (error) => {
                    reject(error);
                }
            );
        });
    }
}

// Make available globally
window.QHopMap = MapIntegration;

