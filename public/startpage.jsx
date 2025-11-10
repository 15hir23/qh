const { useState, useEffect } = React;

// Get configuration
const getConfig = () => window.QHopConfig || {};
const getUtils = () => window.QHopUtils || {};
const appSettings = getConfig().appSettings || { 
    hotelName: "Elmshire Hotel",
    hotelLogo: "https://icon-library.com/images/hotel-icon-png/hotel-icon-png-22.jpg",
    supportedLanguages: ["en"]
};
const t = (key, lang = 'en') => getUtils().t ? getUtils().t(key, lang) : key;

// Blurred background image (same as menu hero)
const blurredBgImage = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80';

// ====================
// LOADING SCREEN
// ====================
function LoadingScreen() {
    const [dots, setDots] = useState('');
    
    useEffect(() => {
        const interval = setInterval(() => {
            setDots(prev => {
                if (prev === '...') return '';
                return prev + '.';
            });
        }, 500);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="startpage-loading-screen">
            <div className="startpage-bg-wrapper" style={{ backgroundImage: `url(${blurredBgImage})` }}>
                <div className="startpage-bg-overlay"></div>
            </div>
            <div className="startpage-loading-content">
                <div className="startpage-logo-container">
                    <div className="startpage-logo-glow"></div>
                    <div className="startpage-logo-wrapper bounce-in">
                        <img 
                            src={appSettings.hotelLogo} 
                            alt="Hotel Logo" 
                            className="startpage-logo-img"
                            style={{
                                filter: 'brightness(0) invert(1) drop-shadow(0 4px 12px rgba(0,0,0,0.3))'
                            }}
                        />
                    </div>
                </div>
                <h1 className="startpage-title float-delay">
                    <span className="startpage-title-main">QHop</span>
                    <span className="startpage-title-sub">Hospitality Excellence</span>
                </h1>
                <div className="startpage-spinner-wrapper">
                    <div className="startpage-spinner"></div>
                </div>
                <p className="startpage-loading-text fade-in-delay">
                    Preparing your experience{dots}
                </p>
            </div>
        </div>
    );
}

// ====================
// WELCOME SCREEN
// ====================
function WelcomeScreen({ guest, language, onContinue }) {
    const [isVisible, setIsVisible] = useState(false);
    
    useEffect(() => {
        setIsVisible(true);
    }, []);

    const languageNames = {
        en: '🇬🇧 English',
        es: '🇪🇸 Español',
        fr: '🇫🇷 Français',
        ar: '🇸🇦 العربية',
        de: '🇩🇪 Deutsch'
    };

    return (
        <div className="startpage-welcome-screen" onClick={onContinue}>
            <div className="startpage-bg-wrapper" style={{ backgroundImage: `url(${blurredBgImage})` }}>
                <div className="startpage-bg-overlay"></div>
            </div>
            <div className={`startpage-welcome-content ${isVisible ? 'visible' : ''}`}>
                <div className="startpage-logo-container">
                    <div className="startpage-logo-glow"></div>
                    <div className="startpage-logo-wrapper slide-in-top">
                        <img 
                            src={appSettings.hotelLogo} 
                            alt="Hotel Logo" 
                            className="startpage-logo-img"
                            style={{
                                filter: 'brightness(0) invert(1) drop-shadow(0 4px 12px rgba(0,0,0,0.3))'
                            }}
                        />
                    </div>
                </div>
                
                <div className="startpage-welcome-text slide-in-bottom">
                    <h1 className="startpage-welcome-title float">
                        {t('welcome', language)}
                    </h1>
                    <h2 className="startpage-hotel-name">
                        {appSettings.hotelName}
                    </h2>
                    <p className="startpage-welcome-subtitle">
                        Your digital hospitality experience awaits
                    </p>
                </div>

                {guest && (
                    <div className="startpage-guest-card card-curved slide-in-up">
                        <div className="startpage-guest-icon">👋</div>
                        <div className="startpage-guest-name">
                            Welcome back, {guest.name.split(' ')[0]}
                        </div>
                        <div className="startpage-guest-room">
                            Room {guest.room} • Ready to serve you
                        </div>
                    </div>
                )}

                <div className="startpage-continue-hint fade-in-delay">
                    <div className="startpage-hint-icon">✨</div>
                    <span>Tap anywhere to continue</span>
                </div>
            </div>
        </div>
    );
}

// Export components
window.QHopStartPage = {
    LoadingScreen,
    WelcomeScreen
};

