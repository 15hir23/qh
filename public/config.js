// QHop Configuration & System Settings
(function() {
    'use strict';
    
    if (window.QHopConfig) return;

    // Activity Services
    const activityServices = [
        {
            id: 'a1',
            name: 'Scuba Diving',
            description: 'Explore underwater reefs',
            price: 120,
            duration: 180,
            image: '🤿',
            maxGuests: 6,
            equipment: ['Wetsuit', 'Oxygen tank', 'Mask & fins'],
            requirements: ['Swimming ability', 'Medical clearance'],
            includes: ['Equipment rental', 'Instructor', 'Transportation'],
            difficulty: 'Intermediate'
        },
        {
            id: 'a2',
            name: 'Sunset Yacht Tour',
            description: 'Private yacht cruise at sunset',
            price: 350,
            duration: 120,
            image: '⛵',
            maxGuests: 12,
            includes: ['Captain', 'Snacks', 'Beverages', 'Snorkeling gear'],
            difficulty: 'Easy'
        }
    ];

    // Restaurant Services
    const restaurantServices = [
        {
            id: 'r1',
            name: 'Main Dining Room',
            description: 'Fine dining experience',
            cuisine: 'International',
            image: '🍽️',
            capacity: 80,
            openingHours: { start: '07:00', end: '23:00' },
            tables: [
                { id: 't1', capacity: 2, type: 'window' },
                { id: 't2', capacity: 4, type: 'standard' }
            ],
            specialOccasions: ['Birthday', 'Anniversary', 'Business Dinner']
        }
    ];

    // Gym Services
    const gymServices = [
        { 
            id: 'g1', 
            name: 'Yoga Class', 
            description: 'Morning flow yoga', 
            price: 35, 
            duration: 60, 
            image: '🧘', 
            capacity: 20, 
            instructor: 'Sarah Johnson', 
            category: 'class' 
        }
    ];

    // API Configuration
    const API_CONFIG = {
        baseURL: window.location.origin,
        endpoints: {
            // Guest APIs
            menu: '/api/menu',
            menuItem: '/api/menu-items',
            categories: '/api/categories',
            order: '/api/orders',
            orderStatus: '/api/orders/:id',
            
            // Booking APIs
            spaServices: '/api/spa/services',
            availability: '/api/spa/availability/:serviceId/:date',
            bookings: '/api/bookings',
            bookingStatus: '/api/bookings/:id',
            
            // Location APIs
            zones: '/api/zones',
            validateLocation: '/api/location/validate',
            
            // Guest Management
            guestVerify: '/api/guest/verify',
            guestProfile: '/api/guest/profile',
            
            // Admin APIs
            adminVerify: '/api/admin/verify',
            adminStats: '/api/admin/stats',
            adminOrders: '/api/admin/orders',
            adminBookings: '/api/admin/bookings',
            adminMenuItems: '/api/admin/menu-items',
            adminZones: '/api/admin/zones',
            adminStaff: '/api/admin/staff',
            
            // Payment APIs
            payment: '/api/payment/process',
            paymentIntent: '/api/payment/intent',
            
            // Notifications
            waiterCall: '/api/assistance/request',
            notifications: '/api/notifications'
        },
        timeout: 15000,
        retryAttempts: 3
    };

    // Translations
    const translations = {
        en: {
            // General
            welcome: "Welcome to",
            loading: "Loading",
            platform: "Hospitality Management Platform",
            backHome: "Back to Home",
            confirm: "Confirm",
            cancel: "Cancel",
            save: "Save",
            delete: "Delete",
            edit: "Edit",
            close: "Close",
            
            // Navigation
            home: "Home",
            menu: "Menu",
            cart: "Cart",
            checkout: "Checkout",
            orders: "My Orders",
            bookings: "My Bookings",
            profile: "Profile",
            
            // Home Screen
            whatToDo: "What would you like to do?",
            roomService: "Room Service",
            roomServiceDesc: "Order food and drinks",
            spaWellness: "Spa & Wellness",
            spaWellnessDesc: "Book treatments and services",
            gymFitness: "Gym & Fitness",
            gymFitnessDesc: "Book classes and facilities",
            callAssistance: "Call Assistance",
            callAssistanceDesc: "Request help from staff",
            
            // Menu
            searchMenu: "Search menu...",
            allItems: "All Items",
            breakfast: "Breakfast",
            lunch: "Lunch",
            dinner: "Dinner",
            drinks: "Drinks",
            desserts: "Desserts",
            snacks: "Snacks",
            availableNow: "Available Now",
            availableAt: "Available at",
            comingSoon: "Coming Soon",
            outOfStock: "Out of Stock",
            inStock: "In Stock",
            lowStock: "Low Stock",
            viewDetails: "View Details",
            
            // Item Details
            price: "Price",
            addToCart: "Add to Cart",
            allergens: "Allergens",
            dietary: "Dietary Info",
            nutrition: "Nutrition",
            calories: "Calories",
            protein: "Protein",
            carbs: "Carbs",
            fat: "Fat",
            addOns: "Add-ons",
            specialInstructions: "Special Instructions",
            
            // Cart & Checkout
            viewCart: "View Cart",
            emptyCart: "Your cart is empty",
            subtotal: "Subtotal",
            tax: "Tax",
            serviceFee: "Service Fee",
            deliveryFee: "Delivery Fee",
            total: "Total",
            proceedCheckout: "Proceed to Checkout",
            placeOrder: "Place Order",
            processing: "Processing",
            
            // Order Confirmation
            orderConfirmed: "Order Confirmed",
            orderPlaced: "Your order has been placed successfully",
            orderNumber: "Order Number",
            estimatedTime: "Estimated Time",
            trackOrder: "Track Order",
            
            // Location & Zones
            selectLocation: "Select Your Location",
            currentLocation: "Use Current Location",
            room: "Room",
            poolside: "Poolside",
            beach: "Beach",
            garden: "Garden",
            restaurant: "Restaurant",
            terrace: "Terrace",
            lobby: "Lobby",
            myLocation: "My Location",
            
            // Payment
            paymentMethod: "Payment Method",
            chargeToRoom: "Charge to Room",
            payByCard: "Pay by Card",
            applePay: "Apple Pay",
            googlePay: "Google Pay",
            payAtTable: "Pay at Table",
            cardNumber: "Card Number",
            expiryDate: "Expiry Date",
            cvv: "CVV",
            
            // Delivery
            deliveryMethod: "Delivery Method",
            leaveAtDoor: "Leave at door",
            deliverToRoom: "Deliver to room",
            deliverToLocation: "Deliver to my location",
            pickUp: "Pick up",
            minutes: "minutes",
            
            // Order Status
            pending: "Pending",
            confirmed: "Confirmed",
            preparing: "Preparing",
            ready: "Ready",
            delivering: "Delivering",
            delivered: "Delivered",
            completed: "Completed",
            cancelled: "Cancelled",
            
            // Bookings
            bookNow: "Book Now",
            selectDate: "Select Date",
            selectTime: "Select Time",
            selectService: "Select Service",
            duration: "Duration",
            therapist: "Therapist",
            anyTherapist: "Any Available",
            bookingConfirmed: "Booking Confirmed",
            bookingNumber: "Booking Number",
            arriveEarly: "Please arrive 10 minutes early",
            modifyBooking: "Modify Booking",
            cancelBooking: "Cancel Booking",
            
            // Assistance
            requestAssistance: "Request Assistance",
            assistanceType: "What do you need?",
            generalAssistance: "General Assistance",
            billRequest: "Request Bill",
            waiterService: "Waiter Service",
            technicalSupport: "Technical Support",
            housekeeping: "Housekeeping",
            assistanceRequested: "Assistance Requested",
            staffNotified: "A staff member will assist you shortly",
            
            // Admin
            adminDashboard: "Admin Dashboard",
            statistics: "Statistics",
            totalOrders: "Total Orders",
            pendingOrders: "Pending Orders",
            totalBookings: "Total Bookings",
            totalRevenue: "Total Revenue",
            todayRevenue: "Today's Revenue",
            menuManagement: "Menu Management",
            orderManagement: "Order Management",
            bookingManagement: "Booking Management",
            zoneManagement: "Zone Management",
            staffManagement: "Staff Management",
            analytics: "Analytics",
            settings: "Settings",
            
            // Filters & Preferences
            filterBy: "Filter By",
            sortBy: "Sort By",
            vegetarian: "Vegetarian",
            vegan: "Vegan",
            glutenFree: "Gluten Free",
            dairyFree: "Dairy Free",
            nutFree: "Nut Free",
            halal: "Halal",
            kosher: "Kosher",
            spicy: "Spicy",
            
            // Errors & Messages
            errorOccurred: "An error occurred",
            tryAgain: "Try Again",
            noItemsFound: "This meal time has ended.",
            noOrdersYet: "No orders yet",
            noBookingsYet: "No bookings yet",
            connectionError: "Connection error. Please check your internet.",
            sessionExpired: "Session expired. Please scan QR code again.",
            
            // Time
            now: "Now",
            today: "Today",
            tomorrow: "Tomorrow",
            am: "AM",
            pm: "PM"
        },
        ar: {
        // عام
        welcome: "مرحبًا بك في",
        loading: "جاري التحميل",
        platform: "منصة إدارة الضيافة",
        backHome: "العودة إلى الرئيسية",
        confirm: "تأكيد",
        cancel: "إلغاء",
        save: "حفظ",
        delete: "حذف",
        edit: "تعديل",
        close: "إغلاق",
        
        // التنقل
        home: "الرئيسية",
        menu: "القائمة",
        cart: "عربة التسوق",
        checkout: "الدفع",
        orders: "طلباتي",
        bookings: "حجوزاتي",
        profile: "الملف الشخصي",
        
        // الشاشة الرئيسية
        whatToDo: "ماذا تريد أن تفعل؟",
        roomService: "خدمة الغرف",
        roomServiceDesc: "طلب الطعام والمشروبات",
        spaWellness: "السبا والعافية",
        spaWellnessDesc: "حجز العلاجات والخدمات",
        gymFitness: "الصالة الرياضية",
        gymFitnessDesc: "حجز الفصول والمرافق",
        callAssistance: "طلب المساعدة",
        callAssistanceDesc: "طلب المساعدة من الموظفين",
        
        // القائمة
        searchMenu: "البحث في القائمة...",
        allItems: "جميع العناصر",
        breakfast: "الإفطار",
        lunch: "الغداء",
        dinner: "العشاء",
        drinks: "المشروبات",
        desserts: "الحلويات",
        snacks: "الوجبات الخفيفة",
        availableNow: "متاح الآن",
        availableAt: "متاح في",
        comingSoon: "قريبًا",
        outOfStock: "غير متوفر",
        inStock: "متوفر",
        lowStock: "كمية محدودة",
        viewDetails: "عرض التفاصيل",
        
        // تفاصيل العنصر
        price: "السعر",
        addToCart: "إضافة إلى العربة",
        allergens: "مسببات الحساسية",
        dietary: "معلومات غذائية",
        nutrition: "التغذية",
        calories: "السعرات الحرارية",
        protein: "البروتين",
        carbs: "الكربوهيدرات",
        fat: "الدهون",
        addOns: "الإضافات",
        specialInstructions: "تعليمات خاصة",
        
        // العربة والدفع
        viewCart: "عرض العربة",
        emptyCart: "عربة التسوق فارغة",
        subtotal: "المجموع الفرعي",
        tax: "الضريبة",
        serviceFee: "رسوم الخدمة",
        deliveryFee: "رسوم التوصيل",
        total: "المجموع",
        proceedCheckout: "المتابعة إلى الدفع",
        placeOrder: "تقديم الطلب",
        processing: "جاري المعالجة",
        
        // تأكيد الطلب
        orderConfirmed: "تم تأكيد الطلب",
        orderPlaced: "تم تقديم طلبك بنجاح",
        orderNumber: "رقم الطلب",
        estimatedTime: "الوقت المقدر",
        trackOrder: "تتبع الطلب",
        
        // الموقع والمناطق
        selectLocation: "اختر موقعك",
        currentLocation: "استخدام الموقع الحالي",
        room: "الغرفة",
        poolside: "بجانب المسبح",
        beach: "الشاطئ",
        garden: "الحديقة",
        restaurant: "المطعم",
        terrace: "الشرفة",
        lobby: "اللوبي",
        myLocation: "موقعي",
        
        // الدفع
        paymentMethod: "طريقة الدفع",
        chargeToRoom: "الدفع على الغرفة",
        payByCard: "الدفع بالبطاقة",
        applePay: "Apple Pay",
        googlePay: "Google Pay",
        payAtTable: "الدفع على الطاولة",
        cardNumber: "رقم البطاقة",
        expiryDate: "تاريخ الانتهاء",
        cvv: "CVV",
        
        // التوصيل
        deliveryMethod: "طريقة التوصيل",
        leaveAtDoor: "ترك عند الباب",
        deliverToRoom: "التوصيل إلى الغرفة",
        deliverToLocation: "التوصيل إلى موقعي",
        pickUp: "استلام",
        minutes: "دقائق",
        
        // حالة الطلب
        pending: "قيد الانتظار",
        confirmed: "تم التأكيد",
        preparing: "قيد التحضير",
        ready: "جاهز",
        delivering: "قيد التوصيل",
        delivered: "تم التوصيل",
        completed: "مكتمل",
        cancelled: "ملغى",
        
        // الحجوزات
        bookNow: "احجز الآن",
        selectDate: "اختر التاريخ",
        selectTime: "اختر الوقت",
        selectService: "اختر الخدمة",
        duration: "المدة",
        therapist: "المعالج",
        anyTherapist: "أي معالج متاح",
        bookingConfirmed: "تم تأكيد الحجز",
        bookingNumber: "رقم الحجز",
        arriveEarly: "يرجى الحضور قبل 10 دقائق",
        modifyBooking: "تعديل الحجز",
        cancelBooking: "إلغاء الحجز",
        
        // المساعدة
        requestAssistance: "طلب المساعدة",
        assistanceType: "ماذا تحتاج؟",
        generalAssistance: "مساعدة عامة",
        billRequest: "طلب الفاتورة",
        waiterService: "خدمة النادل",
        technicalSupport: "الدعم الفني",
        housekeeping: "خدمة الغرف",
        assistanceRequested: "تم طلب المساعدة",
        staffNotified: "سيقوم أحد الموظفين بمساعدتك قريبًا",
        
        // الإدارة
        adminDashboard: "لوحة التحكم",
        statistics: "الإحصائيات",
        totalOrders: "إجمالي الطلبات",
        pendingOrders: "الطلبات المعلقة",
        totalBookings: "إجمالي الحجوزات",
        totalRevenue: "إجمالي الإيرادات",
        todayRevenue: "إيرادات اليوم",
        menuManagement: "إدارة القائمة",
        orderManagement: "إدارة الطلبات",
        bookingManagement: "إدارة الحجوزات",
        zoneManagement: "إدارة المناطق",
        staffManagement: "إدارة الموظفين",
        analytics: "التحليلات",
        settings: "الإعدادات",
        
        // الفلاتر والتفضيلات
        filterBy: "تصفية حسب",
        sortBy: "ترتيب حسب",
        vegetarian: "نباتي",
        vegan: "نباتي صرف",
        glutenFree: "خالي من الغلوتين",
        dairyFree: "خالي من الألبان",
        nutFree: "خالي من المكسرات",
        halal: "حلال",
        kosher: "كوشير",
        spicy: "حار",
        
        // الأخطاء والرسائل
        errorOccurred: "حدث خطأ",
        tryAgain: "حاول مرة أخرى",
        noItemsFound: "انتهى وقت هذه الوجبة.",
        noOrdersYet: "لا توجد طلبات بعد",
        noBookingsYet: "لا توجد حجوزات بعد",
        connectionError: "خطأ في الاتصال. يرجى التحقق من الإنترنت.",
        sessionExpired: "انتهت الجلسة. يرجى مسح رمز QR مرة أخرى.",
        
        // الوقت
        now: "الآن",
        today: "اليوم",
        tomorrow: "غدًا",
        am: "ص",
        pm: "م"
    },
    de: {
        // Allgemein
        welcome: "Willkommen im",
        loading: "Lädt",
        platform: "Hospitality Management Plattform",
        backHome: "Zurück zur Startseite",
        confirm: "Bestätigen",
        cancel: "Abbrechen",
        save: "Speichern",
        delete: "Löschen",
        edit: "Bearbeiten",
        close: "Schließen",
        
        // Navigation
        home: "Startseite",
        menu: "Menü",
        cart: "Warenkorb",
        checkout: "Kasse",
        orders: "Meine Bestellungen",
        bookings: "Meine Buchungen",
        profile: "Profil",
        
        // Startbildschirm
        whatToDo: "Was möchten Sie tun?",
        roomService: "Zimmerservice",
        roomServiceDesc: "Essen und Getränke bestellen",
        spaWellness: "Spa & Wellness",
        spaWellnessDesc: "Behandlungen und Services buchen",
        gymFitness: "Fitnessstudio",
        gymFitnessDesc: "Kurse und Einrichtungen buchen",
        callAssistance: "Hilfe rufen",
        callAssistanceDesc: "Hilfe vom Personal anfordern",
        
        // Menü
        searchMenu: "Menü durchsuchen...",
        allItems: "Alle Artikel",
        breakfast: "Frühstück",
        lunch: "Mittagessen",
        dinner: "Abendessen",
        drinks: "Getränke",
        desserts: "Desserts",
        snacks: "Snacks",
        availableNow: "Jetzt verfügbar",
        availableAt: "Verfügbar um",
        comingSoon: "Demnächst",
        outOfStock: "Nicht vorrätig",
        inStock: "Auf Lager",
        lowStock: "Wenige verfügbar",
        viewDetails: "Details anzeigen",
        
        // Artikeldetails
        price: "Preis",
        addToCart: "In den Warenkorb",
        allergens: "Allergene",
        dietary: "Ernährungsinformation",
        nutrition: "Ernährung",
        calories: "Kalorien",
        protein: "Protein",
        carbs: "Kohlenhydrate",
        fat: "Fett",
        addOns: "Extras",
        specialInstructions: "Besondere Anweisungen",
        
        // Warenkorb & Kasse
        viewCart: "Warenkorb anzeigen",
        emptyCart: "Ihr Warenkorb ist leer",
        subtotal: "Zwischensumme",
        tax: "Steuer",
        serviceFee: "Servicegebühr",
        deliveryFee: "Liefergebühr",
        total: "Gesamtsumme",
        proceedCheckout: "Zur Kasse gehen",
        placeOrder: "Bestellung aufgeben",
        processing: "Wird verarbeitet",
        
        // Bestellbestätigung
        orderConfirmed: "Bestellung Bestätigt",
        orderPlaced: "Ihre Bestellung wurde erfolgreich aufgegeben",
        orderNumber: "Bestellnummer",
        estimatedTime: "Geschätzte Zeit",
        trackOrder: "Bestellung verfolgen",
        
        // Standort & Zonen
        selectLocation: "Wählen Sie Ihren Standort",
        currentLocation: "Aktuellen Standort verwenden",
        room: "Zimmer",
        poolside: "Am Pool",
        beach: "Strand",
        garden: "Garten",
        restaurant: "Restaurant",
        terrace: "Terrasse",
        lobby: "Lobby",
        myLocation: "Mein Standort",
        
        // Zahlung
        paymentMethod: "Zahlungsmethode",
        chargeToRoom: "Auf Zimmer berechnen",
        payByCard: "Mit Karte bezahlen",
        applePay: "Apple Pay",
        googlePay: "Google Pay",
        payAtTable: "Am Tisch bezahlen",
        cardNumber: "Kartennummer",
        expiryDate: "Ablaufdatum",
        cvv: "CVV",
        
        // Lieferung
        deliveryMethod: "Liefermethode",
        leaveAtDoor: "An der Tür abstellen",
        deliverToRoom: "Zum Zimmer liefern",
        deliverToLocation: "An meinen Standort liefern",
        pickUp: "Abholen",
        minutes: "Minuten",
        
        // Bestellstatus
        pending: "Ausstehend",
        confirmed: "Bestätigt",
        preparing: "Wird zubereitet",
        ready: "Fertig",
        delivering: "Wird geliefert",
        delivered: "Geliefert",
        completed: "Abgeschlossen",
        cancelled: "Storniert",
        
        // Buchungen
        bookNow: "Jetzt buchen",
        selectDate: "Datum auswählen",
        selectTime: "Uhrzeit auswählen",
        selectService: "Service auswählen",
        duration: "Dauer",
        therapist: "Therapeut",
        anyTherapist: "Beliebiger verfügbarer Therapeut",
        bookingConfirmed: "Buchung Bestätigt",
        bookingNumber: "Buchungsnummer",
        arriveEarly: "Bitte kommen Sie 10 Minuten früher",
        modifyBooking: "Buchung ändern",
        cancelBooking: "Buchung stornieren",
        
        // Hilfe
        requestAssistance: "Hilfe anfordern",
        assistanceType: "Was benötigen Sie?",
        generalAssistance: "Allgemeine Hilfe",
        billRequest: "Rechnung anfordern",
        waiterService: "Kellnerservice",
        technicalSupport: "Technischer Support",
        housekeeping: "Zimmerservice",
        assistanceRequested: "Hilfe Angefordert",
        staffNotified: "Ein Mitarbeiter wird Ihnen bald helfen",
        
        // Admin
        adminDashboard: "Admin-Dashboard",
        statistics: "Statistiken",
        totalOrders: "Gesamtbestellungen",
        pendingOrders: "Ausstehende Bestellungen",
        totalBookings: "Gesamtbuchungen",
        totalRevenue: "Gesamteinnahmen",
        todayRevenue: "Heutige Einnahmen",
        menuManagement: "Menüverwaltung",
        orderManagement: "Bestellverwaltung",
        bookingManagement: "Buchungsverwaltung",
        zoneManagement: "Zonenverwaltung",
        staffManagement: "Personalverwaltung",
        analytics: "Analysen",
        settings: "Einstellungen",
        
        // Filter & Präferenzen
        filterBy: "Filtern nach",
        sortBy: "Sortieren nach",
        vegetarian: "Vegetarisch",
        vegan: "Vegan",
        glutenFree: "Glutenfrei",
        dairyFree: "Laktosefrei",
        nutFree: "Nussfrei",
        halal: "Halal",
        kosher: "Koscher",
        spicy: "Scharf",
        
        // Fehler & Nachrichten
        errorOccurred: "Ein Fehler ist aufgetreten",
        tryAgain: "Erneut versuchen",
        noItemsFound: "Diese Essenszeit ist beendet.",
        noOrdersYet: "Noch keine Bestellungen",
        noBookingsYet: "Noch keine Buchungen",
        connectionError: "Verbindungsfehler. Bitte überprüfen Sie Ihr Internet.",
        sessionExpired: "Sitzung abgelaufen. Bitte scannen Sie den QR-Code erneut.",
        
        // Zeit
        now: "Jetzt",
        today: "Heute",
        tomorrow: "Morgen",
        am: "AM",
        pm: "PM"
    },
    es: {
        // General
        welcome: "Bienvenido a",
        loading: "Cargando",
        platform: "Plataforma de Gestión Hotelera",
        backHome: "Volver al Inicio",
        confirm: "Confirmar",
        cancel: "Cancelar",
        save: "Guardar",
        delete: "Eliminar",
        edit: "Editar",
        close: "Cerrar",
        
        // Navigation
        home: "Inicio",
        menu: "Menú",
        cart: "Carrito",
        checkout: "Pago",
        orders: "Mis Pedidos",
        bookings: "Mis Reservas",
        profile: "Perfil",
        
        // Home Screen
        whatToDo: "¿Qué te gustaría hacer?",
        roomService: "Servicio a la Habitación",
        roomServiceDesc: "Pedir comida y bebidas",
        spaWellness: "Spa y Bienestar",
        spaWellnessDesc: "Reservar tratamientos y servicios",
        gymFitness: "Gimnasio",
        gymFitnessDesc: "Reservar clases e instalaciones",
        callAssistance: "Llamar Asistencia",
        callAssistanceDesc: "Solicitar ayuda del personal",
        
        // Menu
        searchMenu: "Buscar en el menú...",
        allItems: "Todos los artículos",
        breakfast: "Desayuno",
        lunch: "Almuerzo",
        dinner: "Cena",
        drinks: "Bebidas",
        desserts: "Postres",
        snacks: "Aperitivos",
        availableNow: "Disponible ahora",
        availableAt: "Disponible a las",
        comingSoon: "Próximamente",
        outOfStock: "Agotado",
        inStock: "En stock",
        lowStock: "Stock bajo",
        viewDetails: "Ver detalles",
        
        // Item Details
        price: "Precio",
        addToCart: "Añadir al carrito",
        allergens: "Alérgenos",
        dietary: "Información dietética",
        nutrition: "Nutrición",
        calories: "Calorías",
        protein: "Proteínas",
        carbs: "Carbohidratos",
        fat: "Grasas",
        addOns: "Complementos",
        specialInstructions: "Instrucciones especiales",
        
        // Cart & Checkout
        viewCart: "Ver carrito",
        emptyCart: "Tu carrito está vacío",
        subtotal: "Subtotal",
        tax: "Impuestos",
        serviceFee: "Tarifa de servicio",
        deliveryFee: "Gastos de envío",
        total: "Total",
        proceedCheckout: "Proceder al pago",
        placeOrder: "Realizar pedido",
        processing: "Procesando",
        
        // Order Confirmation
        orderConfirmed: "Pedido Confirmado",
        orderPlaced: "Tu pedido se ha realizado con éxito",
        orderNumber: "Número de pedido",
        estimatedTime: "Tiempo estimado",
        trackOrder: "Seguir pedido",
        
        // Location & Zones
        selectLocation: "Selecciona tu ubicación",
        currentLocation: "Usar ubicación actual",
        room: "Habitación",
        poolside: "Junto a la piscina",
        beach: "Playa",
        garden: "Jardín",
        restaurant: "Restaurante",
        terrace: "Terraza",
        lobby: "Vestíbulo",
        myLocation: "Mi ubicación",
        
        // Payment
        paymentMethod: "Método de pago",
        chargeToRoom: "Cargar a la habitación",
        payByCard: "Pagar con tarjeta",
        applePay: "Apple Pay",
        googlePay: "Google Pay",
        payAtTable: "Pagar en mesa",
        cardNumber: "Número de tarjeta",
        expiryDate: "Fecha de caducidad",
        cvv: "CVV",
        
        // Delivery
        deliveryMethod: "Método de entrega",
        leaveAtDoor: "Dejar en la puerta",
        deliverToRoom: "Entregar en habitación",
        deliverToLocation: "Entregar en mi ubicación",
        pickUp: "Recoger",
        minutes: "minutos",
        
        // Order Status
        pending: "Pendiente",
        confirmed: "Confirmado",
        preparing: "Preparando",
        ready: "Listo",
        delivering: "En entrega",
        delivered: "Entregado",
        completed: "Completado",
        cancelled: "Cancelado",
        
        // Bookings
        bookNow: "Reservar ahora",
        selectDate: "Seleccionar fecha",
        selectTime: "Seleccionar hora",
        selectService: "Seleccionar servicio",
        duration: "Duración",
        therapist: "Terapeuta",
        anyTherapist: "Cualquier terapeuta disponible",
        bookingConfirmed: "Reserva Confirmada",
        bookingNumber: "Número de reserva",
        arriveEarly: "Por favor, llegue 10 minutos antes",
        modifyBooking: "Modificar reserva",
        cancelBooking: "Cancelar reserva",
        
        // Assistance
        requestAssistance: "Solicitar asistencia",
        assistanceType: "¿Qué necesitas?",
        generalAssistance: "Asistencia general",
        billRequest: "Solicitar cuenta",
        waiterService: "Servicio de camarero",
        technicalSupport: "Soporte técnico",
        housekeeping: "Limpieza",
        assistanceRequested: "Asistencia Solicitada",
        staffNotified: "Un miembro del personal le atenderá pronto",
        
        // Admin
        adminDashboard: "Panel de Administración",
        statistics: "Estadísticas",
        totalOrders: "Total de pedidos",
        pendingOrders: "Pedidos pendientes",
        totalBookings: "Total de reservas",
        totalRevenue: "Ingresos totales",
        todayRevenue: "Ingresos de hoy",
        menuManagement: "Gestión de menú",
        orderManagement: "Gestión de pedidos",
        bookingManagement: "Gestión de reservas",
        zoneManagement: "Gestión de zonas",
        staffManagement: "Gestión de personal",
        analytics: "Analíticas",
        settings: "Configuración",
        
        // Filters & Preferences
        filterBy: "Filtrar por",
        sortBy: "Ordenar por",
        vegetarian: "Vegetariano",
        vegan: "Vegano",
        glutenFree: "Sin gluten",
        dairyFree: "Sin lactosa",
        nutFree: "Sin frutos secos",
        halal: "Halal",
        kosher: "Kosher",
        spicy: "Picante",
        
        // Errors & Messages
        errorOccurred: "Ha ocurrido un error",
        tryAgain: "Intentar de nuevo",
        noItemsFound: "Este horario de comida ha terminado.",
        noOrdersYet: "Aún no hay pedidos",
        noBookingsYet: "Aún no hay reservas",
        connectionError: "Error de conexión. Por favor, verifica tu internet.",
        sessionExpired: "Sesión expirada. Por favor, escanea el código QR nuevamente.",
        
        // Time
        now: "Ahora",
        today: "Hoy",
        tomorrow: "Mañana",
        am: "AM",
        pm: "PM"
    },
        fr: {
        // Général
        welcome: "Bienvenue à",
        loading: "Chargement",
        platform: "Plateforme de Gestion Hôtelière",
        backHome: "Retour à l'accueil",
        confirm: "Confirmer",
        cancel: "Annuler",
        save: "Sauvegarder",
        delete: "Supprimer",
        edit: "Modifier",
        close: "Fermer",
        
        // Navigation
        home: "Accueil",
        menu: "Menu",
        cart: "Panier",
        checkout: "Paiement",
        orders: "Mes Commandes",
        bookings: "Mes Réservations",
        profile: "Profil",
        
        // Écran d'accueil
        whatToDo: "Que souhaitez-vous faire ?",
        roomService: "Service en Chambre",
        roomServiceDesc: "Commander nourriture et boissons",
        spaWellness: "Spa & Bien-être",
        spaWellnessDesc: "Réserver soins et services",
        gymFitness: "Salle de Sport",
        gymFitnessDesc: "Réserver cours et équipements",
        callAssistance: "Appeler Assistance",
        callAssistanceDesc: "Demander de l'aide au personnel",
        
        // Menu
        searchMenu: "Rechercher dans le menu...",
        allItems: "Tous les articles",
        breakfast: "Petit-déjeuner",
        lunch: "Déjeuner",
        dinner: "Dîner",
        drinks: "Boissons",
        desserts: "Desserts",
        snacks: "En-cas",
        availableNow: "Disponible maintenant",
        availableAt: "Disponible à",
        comingSoon: "Bientôt disponible",
        outOfStock: "Rupture de stock",
        inStock: "En stock",
        lowStock: "Stock faible",
        viewDetails: "Voir détails",
        
        // Détails article
        price: "Prix",
        addToCart: "Ajouter au panier",
        allergens: "Allergènes",
        dietary: "Info diététique",
        nutrition: "Nutrition",
        calories: "Calories",
        protein: "Protéines",
        carbs: "Glucides",
        fat: "Lipides",
        addOns: "Suppléments",
        specialInstructions: "Instructions spéciales",
        
        // Panier & Paiement
        viewCart: "Voir le panier",
        emptyCart: "Votre panier est vide",
        subtotal: "Sous-total",
        tax: "Taxe",
        serviceFee: "Frais de service",
        deliveryFee: "Frais de livraison",
        total: "Total",
        proceedCheckout: "Procéder au paiement",
        placeOrder: "Passer la commande",
        processing: "Traitement en cours",
        
        // Confirmation commande
        orderConfirmed: "Commande Confirmée",
        orderPlaced: "Votre commande a été passée avec succès",
        orderNumber: "Numéro de commande",
        estimatedTime: "Temps estimé",
        trackOrder: "Suivre la commande",
        
        // Localisation & Zones
        selectLocation: "Sélectionnez votre emplacement",
        currentLocation: "Utiliser la position actuelle",
        room: "Chambre",
        poolside: "Au bord de la piscine",
        beach: "Plage",
        garden: "Jardin",
        restaurant: "Restaurant",
        terrace: "Terrasse",
        lobby: "Hall",
        myLocation: "Ma position",
        
        // Paiement
        paymentMethod: "Méthode de paiement",
        chargeToRoom: "Facturer à la chambre",
        payByCard: "Payer par carte",
        applePay: "Apple Pay",
        googlePay: "Google Pay",
        payAtTable: "Payer à table",
        cardNumber: "Numéro de carte",
        expiryDate: "Date d'expiration",
        cvv: "CVV",
        
        // Livraison
        deliveryMethod: "Méthode de livraison",
        leaveAtDoor: "Déposer à la porte",
        deliverToRoom: "Livrer en chambre",
        deliverToLocation: "Livrer à mon emplacement",
        pickUp: "À emporter",
        minutes: "minutes",
        
        // Statut commande
        pending: "En attente",
        confirmed: "Confirmée",
        preparing: "En préparation",
        ready: "Prête",
        delivering: "En livraison",
        delivered: "Livrée",
        completed: "Terminée",
        cancelled: "Annulée",
        
        // Réservations
        bookNow: "Réserver maintenant",
        selectDate: "Sélectionner la date",
        selectTime: "Sélectionner l'heure",
        selectService: "Sélectionner le service",
        duration: "Durée",
        therapist: "Thérapeute",
        anyTherapist: "Tout thérapeute disponible",
        bookingConfirmed: "Réservation Confirmée",
        bookingNumber: "Numéro de réservation",
        arriveEarly: "Veuillez arriver 10 minutes à l'avance",
        modifyBooking: "Modifier la réservation",
        cancelBooking: "Annuler la réservation",
        
        // Assistance
        requestAssistance: "Demander de l'assistance",
        assistanceType: "De quoi avez-vous besoin ?",
        generalAssistance: "Assistance générale",
        billRequest: "Demander l'addition",
        waiterService: "Service en salle",
        technicalSupport: "Support technique",
        housekeeping: "Service des chambres",
        assistanceRequested: "Assistance Demandée",
        staffNotified: "Un membre du personnel vous assistera sous peu",
        
        // Admin
        adminDashboard: "Tableau de Bord Admin",
        statistics: "Statistiques",
        totalOrders: "Commandes totales",
        pendingOrders: "Commandes en attente",
        totalBookings: "Réservations totales",
        totalRevenue: "Revenu total",
        todayRevenue: "Revenu du jour",
        menuManagement: "Gestion du menu",
        orderManagement: "Gestion des commandes",
        bookingManagement: "Gestion des réservations",
        zoneManagement: "Gestion des zones",
        staffManagement: "Gestion du personnel",
        analytics: "Analytiques",
        settings: "Paramètres",
        
        // Filtres & Préférences
        filterBy: "Filtrer par",
        sortBy: "Trier par",
        vegetarian: "Végétarien",
        vegan: "Végétalien",
        glutenFree: "Sans gluten",
        dairyFree: "Sans lactose",
        nutFree: "Sans noix",
        halal: "Halal",
        kosher: "Cacher",
        spicy: "Épicé",
        
        // Erreurs & Messages
        errorOccurred: "Une erreur est survenue",
        tryAgain: "Réessayer",
        noItemsFound: "Ce service de repas est terminé.",
        noOrdersYet: "Aucune commande pour le moment",
        noBookingsYet: "Aucune réservation pour le moment",
        connectionError: "Erreur de connexion. Veuillez vérifier votre internet.",
        sessionExpired: "Session expirée. Veuillez scanner le QR code à nouveau.",
        
        // Temps
        now: "Maintenant",
        today: "Aujourd'hui",
        tomorrow: "Demain",
        am: "AM",
        pm: "PM"
    }
};

    // Menu Schedules (24-hour format)
    const menuSchedules = {
        breakfast: { start: "06:00", end: "11:00", icon: "☀️" },
        lunch: { start: "11:00", end: "16:00", icon: "🍽️" },
        dinner: { start: "16:00", end: "23:00", icon: "🌙" },
        allDay: { start: "00:00", end: "23:59", icon: "🕐" },
        drinks: { start: "00:00", end: "23:59", icon: "🍹" },
        lateNight: { start: "23:00", end: "02:00", icon: "🌃" }
    };

    // Service Zones Configuration
    const serviceZones = [
        {
            id: "room",
            name: "Room Service",
            icon: "🏨",
            requiresLocation: false,
            deliveryTime: 25,
            minOrder: 0,
            deliveryFee: 0
        },
        {
            id: "poolside",
            name: "Poolside",
            icon: "🏊",
            requiresLocation: true,
            deliveryTime: 15,
            zones: ["pool-north", "pool-south", "pool-deck", "cabana-1", "cabana-2", "cabana-3"],
            minOrder: 0,
            deliveryFee: 0
        }
    ];

    // Staff Roles & Permissions
    const staffRoles = {
        admin: {
            name: "Administrator",
            permissions: ["all"]
        }
    };

    // Payment Configuration
    const paymentConfig = {
        supportedMethods: ["room_charge", "card", "apple_pay", "google_pay", "pay_at_table"],
        currency: "USD",
        taxRate: 0.10,
        serviceFeeFixed: 3.50,
        serviceFeePercent: 0,
        tipSuggestions: [10, 15, 20, 25],
        stripe: {
            publishableKey: "pk_test_YOUR_KEY_HERE"
        }
    };

    // Notification Configuration
    const notificationConfig = {
        enabled: true,
        types: {
            orderConfirmed: { title: "Order Confirmed", priority: "high" },
            orderPreparing: { title: "Order Being Prepared", priority: "medium" },
            orderReady: { title: "Order Ready", priority: "high" },
            orderDelivering: { title: "Order On the Way", priority: "high" },
            orderDelivered: { title: "Order Delivered", priority: "medium" }
        },
        sound: true,
        vibrate: true
    };

    // App Settings
    const appSettings = {
        hotelName: "Elmshire Hotel",
        hotelLogo: "https://icon-library.com/images/hotel-icon-png/hotel-icon-png-22.jpg",
        defaultLanguage: "en",
        supportedLanguages: ["en", "es", "fr", "ar", "de"],
        rtlLanguages: ["ar"],
        enableGPS: true,
        enableNFC: false,
        sessionTimeout: 3600000, // 1 hour
        orderRefreshInterval: 5000, // 5 seconds
        maxCartItems: 50,
        maxOrderValue: 10000,
        enableGuestTracking: true,
        enableAnalytics: true,
        maintenanceMode: false,
        support: {
            phone: "+1-555-0123",
            phoneDisplay: "(555) 012-3456",
            email: "support@elmshirehotel.com",
            chatEnabled: true,
            hours: "24/7",
            quickResponse: "We typically respond within 2 minutes"
        }
    };
const spaServices = [
    { 
        id: 's1', 
        name: 'Swedish Massage', 
        description: 'Full body relaxation massage with essential oils',
        longDescription: 'Experience deep relaxation with our signature Swedish massage. This therapeutic treatment uses long, flowing strokes to relieve muscle tension and improve circulation.',
        price: 120, 
        duration: 60, 
        image: '💆',
        category: 'massage',
        benefits: ['Stress relief', 'Muscle relaxation', 'Improved circulation', 'Better sleep'],
        contraindications: ['Recent surgery', 'Deep vein thrombosis', 'Severe osteoporosis'],
        includes: ['Aromatherapy', 'Hot towels', 'Herbal tea'],
        cancellationPolicy: 'Free cancellation up to 24 hours before appointment',
        therapists: ['t1', 't2', 't3']
    },
    { 
        id: 's2', 
        name: 'Deep Tissue Massage', 
        description: 'Therapeutic deep muscle treatment',
        longDescription: 'Targets chronic muscle tension using slow, deep strokes and focused pressure on tight areas.',
        price: 140, 
        duration: 75, 
        image: '💪',
        category: 'massage',
        benefits: ['Pain relief', 'Tension release', 'Posture improvement', 'Injury recovery'],
        contraindications: ['Blood clots', 'Open wounds', 'Recent fractures'],
        includes: ['Muscle assessment', 'Hot stone therapy', 'Stretch guidance'],
        cancellationPolicy: 'Free cancellation up to 24 hours before appointment',
        therapists: ['t2', 't3']
    },
    { 
        id: 's3', 
        name: 'Hydrating Facial', 
        description: 'Rejuvenating facial therapy',
        longDescription: 'A luxurious facial treatment designed to deeply hydrate and revitalize your skin.',
        price: 90, 
        duration: 50, 
        image: '🧖',
        category: 'facial',
        benefits: ['Skin hydration', 'Anti-aging', 'Deep cleansing', 'Radiant glow'],
        contraindications: ['Active acne', 'Sunburn', 'Recent chemical peels'],
        includes: ['Cleansing', 'Exfoliation', 'Face mask', 'Moisturizer'],
        cancellationPolicy: 'Free cancellation up to 12 hours before appointment',
        therapists: ['t4', 't5']
    },
    { 
        id: 's4', 
        name: 'Couples Massage', 
        description: 'Side-by-side relaxation experience',
        longDescription: 'Share a peaceful experience with your partner in our private couples suite.',
        price: 220, 
        duration: 60, 
        image: '💑',
        category: 'massage',
        benefits: ['Bonding experience', 'Shared relaxation', 'Romantic atmosphere'],
        includes: ['Private suite', 'Champagne', 'Chocolate-covered strawberries'],
        cancellationPolicy: 'Free cancellation up to 48 hours before appointment',
        therapists: ['t1', 't2', 't3']
    },
    { 
        id: 's5', 
        name: 'Hot Stone Therapy', 
        description: 'Heated stones for deep muscle relief',
        price: 150, 
        duration: 90, 
        image: '🔥',
        category: 'massage',
        benefits: ['Deep muscle relaxation', 'Stress reduction', 'Better sleep'],
        cancellationPolicy: 'Free cancellation up to 24 hours before appointment',
        therapists: ['t2', 't3']
    }
];

    // Export Configuration - ALL properties included here
    window.QHopConfig = {
    API_CONFIG,
    translations,
    menuSchedules,
    serviceZones,
    staffRoles,
    paymentConfig,
    notificationConfig,  // ← ADD THIS
    appSettings,
    activityServices,    // ← ADD THIS
    restaurantServices,  // ← ADD THIS
    gymServices,         // ← ADD THIS
    spaServices          // ← ADD THIS (was missing complete data)
};

    // Utility Functions
    window.QHopUtils = {
        // Translation helper
        t: function(key, lang = 'en') {
            const translations = window.QHopConfig?.translations || {};
            return translations[lang]?.[key] || translations.en?.[key] || key;
        },
        
        // Check if menu is available now
        isMenuAvailable: function(scheduleType) {
            const menuSchedules = window.QHopConfig?.menuSchedules || {};
            const schedule = menuSchedules[scheduleType];
            if (!schedule) return true;
            
            const now = new Date();
            const currentTime = now.getHours() * 60 + now.getMinutes();
            
            const [startH, startM] = schedule.start.split(':').map(Number);
            const [endH, endM] = schedule.end.split(':').map(Number);
            
            const startTime = startH * 60 + startM;
            const endTime = endH * 60 + endM;
            
            if (endTime < startTime) {
                return currentTime >= startTime || currentTime <= endTime;
            }
            return currentTime >= startTime && currentTime <= endTime;
        },
        
        getNextAvailability: function(scheduleType) {
            const menuSchedules = window.QHopConfig?.menuSchedules || {};
            const schedule = menuSchedules[scheduleType];
            if (!schedule) return null;

            const now = new Date();
            const currentMinutes = now.getHours() * 60 + now.getMinutes();

            const [startH, startM] = schedule.start.split(':').map(Number);
            const [endH, endM] = schedule.end.split(':').map(Number);

            const startMinutes = startH * 60 + startM;
            const endMinutes = endH * 60 + endM;

            const formatTime = (minutes, dayOffset = 0) => {
                const target = new Date(now);
                target.setDate(target.getDate() + dayOffset);
                target.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
                return {
                    label: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(target),
                    isTomorrow: dayOffset > 0
                };
            };

            if (startMinutes === endMinutes) {
                return null;
            }

            const isOvernight = endMinutes < startMinutes;

            if (isOvernight) {
                if (currentMinutes >= startMinutes || currentMinutes <= endMinutes) {
                    return null;
                }
                const { label } = formatTime(startMinutes, currentMinutes > startMinutes ? 1 : 0);
                return {
                    label,
                    isTomorrow: currentMinutes > startMinutes,
                    message: `Will be available at – ${label}${currentMinutes > startMinutes ? ' tomorrow' : ''}`
                };
            }

            if (currentMinutes < startMinutes) {
                const { label } = formatTime(startMinutes);
                return {
                    label,
                    isTomorrow: false,
                    message: `Will be available at – ${label}`
                };
            }

            if (currentMinutes >= endMinutes) {
                const { label } = formatTime(startMinutes, 1);
                return {
                    label,
                    isTomorrow: true,
                    message: `Will be available at – ${label} tomorrow`
                };
            }

            return null;
        },
        
        // Notification helper
        showNotification: function(title, body) {
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(title, { body });
            }
        },
        
        detectLanguage: function() {
            const appSettings = window.QHopConfig?.appSettings || {};
            const browserLang = navigator.language.split('-')[0];
            return appSettings.supportedLanguages?.includes(browserLang) ? browserLang : 'en';
        },
        
        // Format price
        formatPrice: function(amount, currency = 'USD') {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: currency
            }).format(amount);
        },
        
        // Calculate total with tax and fees
        calculateTotal: function(subtotal) {
            const paymentConfig = window.QHopConfig?.paymentConfig || {};
            const taxRate = paymentConfig.taxRate || 0.10;
            const serviceFeeFixed = paymentConfig.serviceFeeFixed || 3.50;
            const serviceFeePercent = paymentConfig.serviceFeePercent || 0;
            
            const tax = subtotal * taxRate;
            const serviceFee = serviceFeeFixed + (subtotal * serviceFeePercent);
            return {
                subtotal,
                tax,
                serviceFee,
                total: subtotal + tax + serviceFee
            };
        },
        
        // Get current location permission
        getCurrentLocation: function() {
            return new Promise((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Error('Geolocation not supported'));
                    return;
                }
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });
        },
        
        // Local storage helpers
        storage: {
            set: function(key, value) {
                try {
                    localStorage.setItem(`qhop_${key}`, JSON.stringify(value));
                } catch (e) {
                    console.error('Storage error:', e);
                }
            },
            get: function(key) {
                try {
                    const value = localStorage.getItem(`qhop_${key}`);
                    return value ? JSON.parse(value) : null;
                } catch (e) {
                    return null;
                }
            },
            remove: function(key) {
                try {
                    localStorage.removeItem(`qhop_${key}`);
                } catch (e) {
                    console.error('Storage error:', e);
                }
            }
        }
    };

    console.log('✅ QHop Configuration loaded successfully');
})();
