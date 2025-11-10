const { useMemo } = React;

(function initQHopFeatures() {
    const gradientMemo = {};

    function createBadgeGradient(accent) {
        if (!accent || accent.length < 4) {
            return 'linear-gradient(135deg, #2563eb, #1d4ed8)';
        }

        if (gradientMemo[accent]) {
            return gradientMemo[accent];
        }

        const alpha = accent.length === 4 ? `${accent}${accent.slice(1)}` : `${accent}33`;
        const gradient = `linear-gradient(135deg, ${accent} 0%, ${alpha} 100%)`;
        gradientMemo[accent] = gradient;
        return gradient;
    }

    const IconGlyph = ({ icon, size = 20, className = '', style = {} }) => {
        if (!icon) return null;
        const inlineStyle = useMemo(() => ({
            fontSize: `${size}px`,
            lineHeight: 1,
            ...style
        }), [size, style]);

        return (
            <iconify-icon
                icon={icon}
                class={`iconify ${className}`.trim()}
                style={inlineStyle}
            />
        );
    };

    const IconBadge = ({ icon, accent, size = 18, className = '', style = {} }) => {
        const background = useMemo(() => createBadgeGradient(accent), [accent]);

        return (
            <span
                className={`icon-badge ${className}`.trim()}
                style={{ background, ...style }}
            >
                <IconGlyph icon={icon} size={size} className="icon-badge__icon" />
            </span>
        );
    };

    const FeatureCard = ({ icon, accent, title, description, items }) => (
        <div className="feature-card">
            <IconBadge icon={icon} accent={accent} />
            <div className="feature-card__body">
                <h4>{title}</h4>
                {description && <p>{description}</p>}
                {Array.isArray(items) && items.length > 0 && (
                    <ul>
                        {items.map((item, index) => (
                            <li key={index}>{item}</li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );

    const homeActions = [
        {
            id: 'menu',
            icon: 'lucide:concierge-bell',
            labelKey: 'roomService',
            descriptionKey: 'roomServiceDesc'
        },
        {
            id: 'restaurant',
            icon: 'lucide:utensils-crossed',
            labelKey: 'restaurants',
            descriptionKey: 'roomServiceDesc'
        },
        {
            id: 'spa',
            icon: 'lucide:spa',
            labelKey: 'spaWellness',
            descriptionKey: 'spaWellnessDesc'
        },
        {
            id: 'gym',
            icon: 'lucide:dumbbell',
            labelKey: 'gymFitness',
            descriptionKey: 'gymFitnessDesc'
        },
        {
            id: 'assistance',
            icon: 'lucide:message-circle',
            labelKey: 'callAssistance',
            descriptionKey: 'callAssistanceDesc'
        }
    ];

    const productOverview = [
        {
            icon: 'lucide:smartphone',
            accent: '#2563eb',
            title: 'Core Digital Ordering & Guest Experience',
            description: 'Beautiful, app-free ordering with deep menu intelligence.',
            items: [
                'App-free QR access with multilingual UX',
                'Smart menu scheduling with dietary filters & allergen data',
                'Add-ons, combo upsell and nutritional transparency',
                'Secure payments via card, Apple Pay & Google Pay',
                'Real-time order tracking and waiter assistance'
            ]
        },
        {
            icon: 'lucide:map-pinned',
            accent: '#f97316',
            title: 'Outdoor & Location-Aware Service',
            description: 'Delight guests across pool, beach and gardens effortlessly.',
            items: [
                'Geofenced service zones with GPS/NFC check-in',
                'Dynamic menus per location with live staff routing',
                'Heatmaps, zone analytics and inventory by area',
                'Push/SMS progress notifications & delivery ETA'
            ]
        },
        {
            icon: 'lucide:calendar-clock',
            accent: '#14b8a6',
            title: 'Facility Booking & Scheduling',
            description: 'Spa, wellness and experiences managed from a single console.',
            items: [
                'Real-time availability for spa, salon, gym & leisure',
                'Guest self-service reschedule/cancel & reminders',
                'Staff shift orchestration with conflict prevention',
                'Cross-sell packages and automated upsell suggestions'
            ]
        }
    ];

    window.QHopComponents = {
        IconGlyph,
        IconBadge,
        FeatureCard,
        createBadgeGradient,
        productOverview,
        homeActions
    };
})();


