const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bindingStore = require('./db');

const {
  getGuestFromToken,
  createOrUpdateBinding,
  getBindingByDevice,
  getActiveRoomBindings,
  touchBinding,
  unbindDevice,
  upsertDeviceLocation,
  getDeviceLocation,
  getLocationByToken,
  getGuestByRoom,
  getGuestById,
  saveQrCode,
  getRecentQrCodes
} = bindingStore;

function mapGuestRecord(guest) {
  if (!guest) return null;

  const firstName =
    guest.first_name ||
    guest.firstName ||
    (guest.name ? guest.name.split(' ').slice(0, -1).join(' ') : '') ||
    '';
  const lastName =
    guest.last_name ||
    guest.lastName ||
    guest.guest_last_name ||
    (guest.name ? guest.name.split(' ').slice(-1)[0] : '') ||
    '';
  const fallbackName = [firstName, lastName].filter(Boolean).join(' ');

  return {
    id: guest.id,
    name: guest.name || fallbackName || guest.guest_name || null,
    lastName,
    room: guest.room,
    email: guest.email || null,
    phone: guest.phone || null,
    preferences: guest.preferences || [],
    language: guest.language || 'en'
  };
}

function getGuestFromBinding(binding) {
  if (!binding) return null;
  if (binding.guest_id) {
    const guestRecord = getGuestById(binding.guest_id);
    if (guestRecord) {
      return mapGuestRecord({
        ...guestRecord,
        name:
          guestRecord.name ||
          [guestRecord.first_name, guestRecord.last_name].filter(Boolean).join(' ')
      });
    }
  }

  return mapGuestRecord({
    id: binding.guest_id,
    name: binding.guest_name,
    last_name: binding.guest_last_name,
    room: binding.room
  });
}

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Serve admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/admin/room-binding', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'room-binding-showcase.html'));
});

// Advanced Database with more features
const database = {
  guests: [
    { 
      id: 'G001', 
      name: 'Alexandra Victoria', 
      room: '512', 
      lastName: 'Victoria',
      email: 'alex.victoria@email.com',
      phone: '+1234567890',
      preferences: ['vegetarian'],
      language: 'en'
    },
    { 
      id: 'G002', 
      name: 'John Smith', 
      room: '305', 
      lastName: 'Smith',
      email: 'john.smith@email.com',
      phone: '+1234567891',
      preferences: [],
      language: 'en'
    }
  ],
  
  categories: [
    {
      id: 'breakfast',
      name: 'Breakfast & Brunch',
      icon: 'sunrise',
      accentColor: '#f59e0b',
      gradient: ['#fef3c7', '#f97316'],
      schedule: 'breakfast',
      description: 'Sunrise classics, cold-pressed juices, nourishing bowls',
      heroImage: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=1200&q=80',
      active: true,
      displayOrder: 1
    },
    {
      id: 'lunch',
      name: 'Daytime Dining',
      icon: 'utensils-crossed',
      accentColor: '#0ea5e9',
      gradient: ['#e0f2fe', '#0284c7'],
      schedule: 'lunch',
      description: 'Vibrant plates, salads, shareables and daytime comfort',
      heroImage: 'https://images.unsplash.com/photo-1551218808-94e220e084d2?auto=format&fit=crop&w=1200&q=80',
      active: true,
      displayOrder: 2
    },
    {
      id: 'dinner',
      name: 'Twilight Signatures',
      icon: 'sparkles',
      accentColor: '#8b5cf6',
      gradient: ['#ede9fe', '#7c3aed'],
      schedule: 'dinner',
      description: 'After-dark showstoppers, premium cuts and crafted mains',
      heroImage: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=1200&q=80',
      active: true,
      displayOrder: 3
    },
    {
      id: 'mixology',
      name: 'Mixology & Lounge',
      icon: 'martini',
      accentColor: '#f43f5e',
      gradient: ['#ffe4e6', '#be123c'],
      schedule: 'drinks',
      description: 'Signature cocktails, rare spirits and zero-proof elixirs',
      heroImage: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=1200&q=80',
      active: true,
      displayOrder: 4
    },
    {
      id: 'desserts',
      name: 'Dessert Atelier',
      icon: 'cupcake',
      accentColor: '#ec4899',
      gradient: ['#fce7f3', '#db2777'],
      schedule: 'allDay',
      description: 'Artisan pastries, hand-spun gelato & chocolate craft',
      heroImage: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=1200&q=80',
      active: true,
      displayOrder: 5
    }
  ],
  
  menuItems: [
    {
      id: 'ITEM001',
      name: 'Aurora Citrus Bowl',
      headline: 'Açai, brûléed citrus, coconut & toasted granola',
      description: 'A vibrant açai and coconut chia base finished with brûléed ruby grapefruit, passionfruit pearls, and lavender granola.',
      price: 17.5,
      image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Tree Nuts'],
      dietary: ['Vegetarian', 'Gluten Free'],
      badges: ['Signature', 'Vitamin Boost'],
      available: true,
      preparationTime: 8,
      nutritionalInfo: { calories: 420, protein: 12, carbs: 60, fat: 14 },
      addOns: ['ADDON_MACA', 'ADDON_PROTEIN'],
      stock: 48
    },
    {
      id: 'ITEM002',
      name: 'Truffle Cloud Eggs',
      headline: 'Soft eggs, whipped ricotta & shaved truffle',
      description: 'Silky soft-scrambled eggs folded with crème fraîche, served on brioche with wild mushrooms, roasted tomatoes, and black truffle.',
      price: 22,
      image: 'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1553163147-622ab57be1c7?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Gluten', 'Eggs', 'Dairy'],
      dietary: ['Vegetarian'],
      badges: ['Chef Recommended'],
      available: true,
      preparationTime: 12,
      nutritionalInfo: { calories: 510, protein: 24, carbs: 32, fat: 32 },
      addOns: ['ADDON_TRUFFLE_SHAVE', 'ADDON_AVOCADO_FAN'],
      stock: 36
    },
    {
      id: 'ITEM017',
      name: 'Luxe Ricotta Hotcakes',
      headline: 'Meyer lemon ricotta, berry compote & vanilla butter',
      description: 'Cloud-soft ricotta hotcakes finished with brûléed Meyer lemon, vanilla bean cultured butter, berry compote and maple verjus.',
      price: 19,
      image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1473093226795-af9932fe5856?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Gluten', 'Dairy', 'Eggs'],
      dietary: ['Vegetarian'],
      badges: ['Brunch Favorite'],
      available: true,
      preparationTime: 12,
      nutritionalInfo: { calories: 540, protein: 16, carbs: 64, fat: 24 },
      addOns: ['ADDON_PISTACHIO_GELATO', 'ADDON_ROSE_MIST'],
      stock: 44
    },
    {
      id: 'ITEM018',
      name: 'Caviar Soft Scramble',
      headline: 'Creamy eggs, Kaluga caviar & toasted soldiers',
      description: 'Farm eggs softly scrambled with crème fraîche, chive beurre blanc, Kaluga caviar and charred sourdough soldiers.',
      price: 34,
      image: 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Eggs', 'Dairy', 'Gluten'],
      dietary: [],
      badges: ['Luxe Breakfast'],
      available: true,
      preparationTime: 9,
      nutritionalInfo: { calories: 420, protein: 22, carbs: 24, fat: 28 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_AVOCADO_FAN'],
      stock: 28
    },
    {
      id: 'ITEM019',
      name: 'Dragonfruit Chia Parfait',
      headline: 'Coconut chia, dragonfruit gelée & cacao crunch',
      description: 'Layered coconut-chia parfait with dragonfruit gelée, tropical fruit, toasted quinoa crunch and passionfruit curd.',
      price: 15,
      image: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Tree Nuts'],
      dietary: ['Vegan', 'Gluten Free'],
      badges: ['Wellness Boost'],
      available: true,
      preparationTime: 6,
      nutritionalInfo: { calories: 360, protein: 10, carbs: 48, fat: 14 },
      addOns: ['ADDON_MACA', 'ADDON_PROTEIN'],
      stock: 52
    },
    {
      id: 'ITEM020',
      name: 'Crisped Lobster Bao',
      headline: 'Tempura lobster, yuzu kosho mayo & pickled papaya',
      description: 'Steamed charcoal bao with tempura lobster, yuzu kosho mayo, pickled papaya, Thai basil and chili threads.',
      price: 24,
      image: 'https://images.unsplash.com/photo-1579631796581-df2e86ea4f94?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1579631796581-df2e86ea4f94?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1582455703511-086295b62ae5?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Shellfish', 'Gluten', 'Eggs'],
      dietary: [],
      badges: ['Street Luxe'],
      available: true,
      preparationTime: 11,
      nutritionalInfo: { calories: 520, protein: 24, carbs: 46, fat: 26 },
      addOns: ['ADDON_FRIES_TRUFFLE', 'ADDON_SAKE_PAIRING'],
      stock: 40
    },
    {
      id: 'ITEM021',
      name: 'Ancient Grain Harvest Bowl',
      headline: 'Farro, roasted squash, feta & citrus tahini',
      description: 'Warm farro with maple-roasted squash, charred broccolini, feta whip, pickled grapes and citrus tahini dressing.',
      price: 18,
      image: 'https://images.unsplash.com/photo-1521302080334-4bebac2761fb?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1521302080334-4bebac2761fb?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Gluten', 'Tree Nuts'],
      dietary: ['Vegetarian'],
      badges: ['Power Lunch'],
      available: true,
      preparationTime: 9,
      nutritionalInfo: { calories: 480, protein: 18, carbs: 58, fat: 20 },
      addOns: ['ADDON_PROTEIN', 'ADDON_AVOCADO_FAN'],
      stock: 58
    },
    {
      id: 'ITEM022',
      name: 'Seared Tuna Niçoise',
      headline: 'Yellowfin tuna, confit potato & citrus olive tapenade',
      description: 'Line-caught tuna seared rare with confit fingerlings, soft egg, haricots verts, citrus olive tapenade and Champagne vinaigrette.',
      price: 26,
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Fish', 'Eggs'],
      dietary: ['Gluten Free'],
      badges: ['Coastal Classic'],
      available: true,
      preparationTime: 12,
      nutritionalInfo: { calories: 510, protein: 38, carbs: 28, fat: 24 },
      addOns: ['ADDON_SCALLOP_TOPPER', 'ADDON_ELEVATED_GARNISH'],
      stock: 46
    },
    {
      id: 'ITEM023',
      name: 'Porcini Cappelletti',
      headline: 'Handmade cappelletti, black truffle butter & parmesan crema',
      description: 'House-made porcini cappelletti in black truffle butter with parmesan crema, charred leek ribbons and aged balsamico.',
      price: 32,
      image: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: ['Gluten', 'Dairy'],
      dietary: ['Vegetarian'],
      badges: ['Hand Rolled Pasta'],
      available: true,
      preparationTime: 14,
      nutritionalInfo: { calories: 610, protein: 20, carbs: 58, fat: 32 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_SAKE_PAIRING'],
      stock: 34
    },
    {
      id: 'ITEM024',
      name: 'Smoked Wagyu Short Rib',
      headline: '48-hour wagyu short rib, parsnip silk & bordelaise',
      description: 'Wagyu short rib smoked over applewood with parsnip silk, charred cipollini, crispy shallots and bone marrow bordelaise.',
      price: 58,
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1555992336-cbf6c132bc49?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: [],
      dietary: ['High Protein'],
      badges: ["Chef's Table"],
      available: true,
      preparationTime: 18,
      nutritionalInfo: { calories: 780, protein: 48, carbs: 22, fat: 48 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_SAKE_PAIRING'],
      stock: 20
    },
    {
      id: 'ITEM025',
      name: 'Miso Glazed Black Cod',
      headline: 'Sake lees marinade, baby bok choy & ginger dashi',
      description: 'Alaskan black cod marinated in sake lees, roasted with miso glaze and served with ginger dashi, baby bok choy and lotus crisps.',
      price: 44,
      image: 'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1447078806655-40579c2520d6?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: ['Fish', 'Soy'],
      dietary: ['Gluten Free'],
      badges: ['Signature'],
      available: true,
      preparationTime: 15,
      nutritionalInfo: { calories: 540, protein: 42, carbs: 24, fat: 28 },
      addOns: ['ADDON_SCALLOP_TOPPER', 'ADDON_SAKE_PAIRING'],
      stock: 26
    },
    {
      id: 'ITEM026',
      name: 'Heritage Pork Chop',
      headline: 'Dry-aged pork, apple butter & charred endive',
      description: 'Heritage pork chop dry-aged 14 days, seared and finished with apple butter, charred endive, crispy sage and cider jus.',
      price: 38,
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: [],
      dietary: ['High Protein'],
      badges: ['Heritage Cut'],
      available: true,
      preparationTime: 16,
      nutritionalInfo: { calories: 680, protein: 52, carbs: 18, fat: 42 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_SAKE_PAIRING'],
      stock: 22
    },
    {
      id: 'ITEM027',
      name: 'Truffle Mushroom Risotto',
      headline: 'Carnaroli rice, wild mushrooms & parmesan foam',
      description: 'Creamy carnaroli risotto with wild mushrooms, black truffle shavings, parmesan foam and microgreens.',
      price: 28,
      image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: ['Dairy', 'Gluten'],
      dietary: ['Vegetarian'],
      badges: ['Comfort Classic'],
      available: true,
      preparationTime: 13,
      nutritionalInfo: { calories: 580, protein: 16, carbs: 62, fat: 28 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_EXTRA_SOURDOUGH'],
      stock: 38
    },
    {
      id: 'ITEM028',
      name: 'Mediterranean Quinoa Bowl',
      headline: 'Quinoa, roasted vegetables & tahini drizzle',
      description: 'Warm quinoa with roasted eggplant, zucchini, cherry tomatoes, feta crumbles, olives and lemon tahini drizzle.',
      price: 16,
      image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1521302080334-4bebac2761fb?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Dairy'],
      dietary: ['Vegetarian', 'Gluten Free'],
      badges: ['Garden Fresh'],
      available: true,
      preparationTime: 8,
      nutritionalInfo: { calories: 450, protein: 14, carbs: 52, fat: 20 },
      addOns: ['ADDON_PROTEIN', 'ADDON_AVOCADO_FAN'],
      stock: 55
    },
    {
      id: 'ITEM029',
      name: 'Crispy Duck Confit Salad',
      headline: 'Duck leg, frisée, pomegranate & walnut vinaigrette',
      description: 'Crispy duck confit leg over frisée, arugula, pomegranate seeds, goat cheese and walnut vinaigrette.',
      price: 24,
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1521302080334-4bebac2761fb?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Dairy', 'Tree Nuts'],
      dietary: [],
      badges: ['Chef Special'],
      available: true,
      preparationTime: 10,
      nutritionalInfo: { calories: 520, protein: 28, carbs: 22, fat: 34 },
      addOns: ['ADDON_PROSCIUTTO', 'ADDON_ELEVATED_GARNISH'],
      stock: 32
    },
    {
      id: 'ITEM030',
      name: 'French Toast Brioche',
      headline: 'Vanilla custard, maple syrup & berry compote',
      description: 'Thick-cut brioche soaked in vanilla custard, griddled golden and served with maple syrup, berry compote and whipped cream.',
      price: 16,
      image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'breakfast',
      allergens: ['Gluten', 'Eggs', 'Dairy'],
      dietary: ['Vegetarian'],
      badges: ['Brunch Classic'],
      available: true,
      preparationTime: 10,
      nutritionalInfo: { calories: 580, protein: 14, carbs: 68, fat: 26 },
      addOns: ['ADDON_PISTACHIO_GELATO', 'ADDON_ROSE_MIST'],
      stock: 48
    },
    {
      id: 'ITEM003',
      name: 'Herb Garden Burrata',
      headline: 'Slow-roasted tomatoes, basil oil & charred sourdough',
      description: 'Creamy burrata over heirloom tomato carpaccio, baby basil, and basil-chive oil with toasted pistachio praline.',
      price: 19,
      image: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Dairy', 'Tree Nuts', 'Gluten'],
      dietary: ['Vegetarian'],
      badges: ['Farm to Table'],
      available: true,
      preparationTime: 10,
      nutritionalInfo: { calories: 470, protein: 18, carbs: 34, fat: 30 },
      addOns: ['ADDON_PROSCIUTTO', 'ADDON_EXTRA_SOURDOUGH'],
      stock: 42
    },
    {
      id: 'ITEM004',
      name: 'Coastal Lobster Roll',
      headline: 'Butter-poached lobster, citrus aioli, brioche',
      description: 'North Atlantic lobster dressed in Meyer lemon aioli, pickled shallots, celery leaf, and micro herbs in a toasted brioche roll.',
      price: 34,
      image: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1554998171-89445d317414?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'lunch',
      allergens: ['Shellfish', 'Gluten', 'Dairy'],
      dietary: [],
      badges: ['Guest Favorite'],
      available: true,
      preparationTime: 14,
      nutritionalInfo: { calories: 640, protein: 32, carbs: 48, fat: 32 },
      addOns: ['ADDON_CAVIAR_SPOON', 'ADDON_FRIES_TRUFFLE'],
      stock: 28
    },
    {
      id: 'ITEM005',
      name: 'Ember-Seared Wagyu',
      headline: 'A5 wagyu, smoked miso butter & charred scallion',
      description: 'Japanese A5 wagyu striploin seared over binchotan charcoal with smoked miso butter, charred scallion, and black garlic jus.',
      price: 68,
      image: 'https://images.unsplash.com/photo-1541976076758-347942db1971?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1541976076758-347942db1971?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1555992336-cbf6c132bc49?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: ['Soy'],
      dietary: ['High Protein'],
      badges: ['Chef’s Table'],
      available: true,
      preparationTime: 18,
      nutritionalInfo: { calories: 780, protein: 46, carbs: 14, fat: 62 },
      addOns: ['ADDON_BLACK_TRUFFLE', 'ADDON_SAKE_PAIRING'],
      stock: 16
    },
    {
      id: 'ITEM006',
      name: 'Misoyaki Glacier Salmon',
      headline: 'White miso glaze, yuzu kosho & charred bok choy',
      description: 'Ora King salmon lacquered in white miso, finished with yuzu kosho, crispy lotus root, and black sesame forbidden rice.',
      price: 42,
      image: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'dinner',
      allergens: ['Fish', 'Soy', 'Sesame'],
      dietary: ['Gluten Free'],
      badges: ['Ocean Friendly'],
      available: true,
      preparationTime: 16,
      nutritionalInfo: { calories: 520, protein: 38, carbs: 28, fat: 24 },
      addOns: ['ADDON_SCALLOP_TOPPER', 'ADDON_SAKE_PAIRING'],
      stock: 24
    },
    {
      id: 'ITEM007',
      name: 'Velvet Espresso Martini',
      headline: 'Single-origin espresso, vanilla air & cacao dust',
      description: 'Cold brewed single-origin espresso shaken with vanilla bean vodka, cacao nib liqueur, and finished with tonka bean crema.',
      price: 18,
      image: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1527169402691-feff5539e52c?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'mixology',
      allergens: ['Dairy'],
      dietary: [],
      badges: ['Bar Signature'],
      available: true,
      preparationTime: 4,
      nutritionalInfo: { calories: 220, protein: 3, carbs: 18, fat: 8 },
      addOns: ['ADDON_SINGLE_ORIGIN_ICE', 'ADDON_ELEVATED_GARNISH'],
      stock: 80
    },
    {
      id: 'ITEM008',
      name: 'Botanical Garden Tonic',
      headline: 'Zero-proof cucumber, basil & Himalayan tonic',
      description: 'House-distilled cucumber and basil hydrosol, lemongrass cordial, pink peppercorn bitters, and elderflower tonic.',
      price: 14,
      image: 'https://images.unsplash.com/photo-1506354666786-959d6d497f1a?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1506354666786-959d6d497f1a?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'mixology',
      allergens: [],
      dietary: ['Vegan'],
      badges: ['Zero Proof', 'Refined Sugar-Free'],
      available: true,
      preparationTime: 4,
      nutritionalInfo: { calories: 90, protein: 1, carbs: 18, fat: 0 },
      addOns: ['ADDON_SMOKED_GLASSES', 'ADDON_ADAPTOGEN_DASH'],
      stock: 90
    },
    {
      id: 'ITEM009',
      name: 'Molten Valrhona Sphere',
      headline: '70% Guanaja chocolate, praline crunch & salted caramel',
      description: 'A hand-cast Valrhona chocolate sphere melting tableside over salted caramel crémeux, praline crunch and cocoa nib tuile.',
      price: 21,
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'desserts',
      allergens: ['Dairy', 'Tree Nuts'],
      dietary: ['Vegetarian'],
      badges: ['Tableside Theater'],
      available: true,
      preparationTime: 10,
      nutritionalInfo: { calories: 560, protein: 10, carbs: 58, fat: 34 },
      addOns: ['ADDON_GOLD_LEAF', 'ADDON_GELATO_SCOOP'],
      stock: 34
    },
    {
      id: 'ITEM010',
      name: 'Saffron Honey Mille-Feuille',
      headline: 'Saffron diplomat cream, raw honeycomb & pistachio',
      description: 'Crisp puff pastry layers with saffron diplomat cream, pistachio sponge, raw honeycomb and rose petal sugar.',
      price: 18,
      image: 'https://images.unsplash.com/photo-1514986888952-8cd320577b68?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1514986888952-8cd320577b68?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'desserts',
      allergens: ['Gluten', 'Dairy', 'Tree Nuts'],
      dietary: ['Vegetarian'],
      badges: ['Hand Layered'],
      available: true,
      preparationTime: 9,
      nutritionalInfo: { calories: 480, protein: 9, carbs: 46, fat: 28 },
      addOns: ['ADDON_PISTACHIO_GELATO', 'ADDON_ROSE_MIST'],
      stock: 38
    },
    {
      id: 'ITEM012',
      name: 'Tropical Sunset Spritz',
      headline: 'Passionfruit, mango shrub & sparkling rosé',
      description: 'Sunshine spritz of passionfruit, mango shrub, sparkling rosé, vanilla bean foam and dehydrated citrus wheel.',
      price: 16,
      image: 'https://images.unsplash.com/photo-1540914124281-342587941389?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1540914124281-342587941389?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1465308457961-87c97cc078e8?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'mixology',
      allergens: [],
      dietary: ['Vegan'],
      badges: ['Poolside Favorite'],
      available: true,
      preparationTime: 4,
      nutritionalInfo: { calories: 160, protein: 0, carbs: 22, fat: 0 },
      addOns: ['ADDON_ELEVATED_GARNISH', 'ADDON_ADAPTOGEN_DASH'],
      stock: 92
    },
    {
      id: 'ITEM013',
      name: 'Amber Maple Manhattan',
      headline: 'Rye whiskey, barrel-aged maple & black walnut',
      description: 'Rye whiskey stirred with barrel-aged maple, black walnut bitters, orange oils and a smoked bourbon cherry.',
      price: 19,
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'mixology',
      allergens: [],
      dietary: [],
      badges: ['Barrel Aged'],
      available: true,
      preparationTime: 5,
      nutritionalInfo: { calories: 205, protein: 0, carbs: 12, fat: 0 },
      addOns: ['ADDON_SINGLE_ORIGIN_ICE', 'ADDON_ELEVATED_GARNISH'],
      stock: 72
    },
    {
      id: 'ITEM014',
      name: 'Midnight Matcha Tiramisu',
      headline: 'Ceremonial matcha, mascarpone cloud & cocoa crumble',
      description: 'Layers of matcha-soaked ladyfingers, mascarpone cloud, yuzu zest dust and cocoa crumble with white chocolate lattice.',
      price: 17,
      image: 'https://images.unsplash.com/photo-1548940740-204726a19be3?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1548940740-204726a19be3?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1521305916504-4a1121188589?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'desserts',
      allergens: ['Gluten', 'Eggs', 'Dairy'],
      dietary: ['Vegetarian'],
      badges: ['Ceremonial Matcha'],
      available: true,
      preparationTime: 8,
      nutritionalInfo: { calories: 430, protein: 11, carbs: 45, fat: 22 },
      addOns: ['ADDON_GOLD_LEAF', 'ADDON_GELATO_SCOOP'],
      stock: 45
    },
    {
      id: 'ITEM015',
      name: 'Coconut Pandan Panna Cotta',
      headline: 'Coconut cream, pandan gel & tropical fruits',
      description: 'Silky coconut panna cotta infused with pandan, compressed pineapple, mango pearls and toasted coconut tuile.',
      price: 15,
      image: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'desserts',
      allergens: ['Dairy'],
      dietary: ['Gluten Free'],
      badges: ['Tropical Glow'],
      available: true,
      preparationTime: 6,
      nutritionalInfo: { calories: 360, protein: 7, carbs: 38, fat: 18 },
      addOns: ['ADDON_ROSE_MIST', 'ADDON_PISTACHIO_GELATO'],
      stock: 52
    },
    {
      id: 'ITEM016',
      name: 'Caramelized Banana Pavlova',
      headline: 'Brown sugar meringue, dulce chantilly & rum caramel',
      description: 'Crisp brown sugar meringue with roasted banana, dulce chantilly, macadamia praline and warm rum caramel drizzle.',
      price: 19,
      image: 'https://images.unsplash.com/photo-1548943487-a2e4e43b4853?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1548943487-a2e4e43b4853?auto=format&fit=crop&w=600&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=1200&q=80'
      ],
      categoryId: 'desserts',
      allergens: ['Eggs', 'Tree Nuts', 'Dairy'],
      dietary: ['Vegetarian'],
      badges: ['Tableside Caramel'],
      available: true,
      preparationTime: 9,
      nutritionalInfo: { calories: 520, protein: 9, carbs: 54, fat: 28 },
      addOns: ['ADDON_GELATO_SCOOP', 'ADDON_GOLD_LEAF'],
      stock: 41
    }
  ],
  
  addOns: [
    { id: 'ADDON_MACA', name: 'Organic Maca Boost', icon: 'pulse', price: 2.5, available: true },
    { id: 'ADDON_PROTEIN', name: 'Vanilla Plant Protein', icon: 'dumbbell', price: 3, available: true },
    { id: 'ADDON_TRUFFLE_SHAVE', name: 'Extra Black Truffle Shavings', icon: 'sparkles', price: 9, available: true },
    { id: 'ADDON_AVOCADO_FAN', name: 'Avocado Fan', icon: 'leaf', price: 4, available: true },
    { id: 'ADDON_PROSCIUTTO', name: 'San Daniele Prosciutto', icon: 'meat', price: 6, available: true },
    { id: 'ADDON_EXTRA_SOURDOUGH', name: 'Artisan Sourdough', icon: 'bread', price: 3.5, available: true },
    { id: 'ADDON_CAVIAR_SPOON', name: 'Royal Baerii Caviar Spoon', icon: 'gem', price: 18, available: true },
    { id: 'ADDON_FRIES_TRUFFLE', name: 'Truffle Parmesan Fries', icon: 'fries', price: 8, available: true },
    { id: 'ADDON_BLACK_TRUFFLE', name: 'Shaved Périgord Truffle', icon: 'sparkle', price: 22, available: true },
    { id: 'ADDON_SAKE_PAIRING', name: 'Junmai Daiginjo Pairing', icon: 'wine', price: 16, available: true },
    { id: 'ADDON_SCALLOP_TOPPER', name: 'Seared Hokkaido Scallop', icon: 'shell', price: 14, available: true },
    { id: 'ADDON_SINGLE_ORIGIN_ICE', name: 'Single-Origin Coffee Ice', icon: 'coffee', price: 3.5, available: true },
    { id: 'ADDON_ELEVATED_GARNISH', name: 'Edible Flower Garnish', icon: 'flower', price: 2, available: true },
    { id: 'ADDON_SMOKED_GLASSES', name: 'Smoked Glass Presentation', icon: 'smoke', price: 4.5, available: true },
    { id: 'ADDON_ADAPTOGEN_DASH', name: 'Adaptogen Cordyceps Dash', icon: 'droplet', price: 3, available: true },
    { id: 'ADDON_GOLD_LEAF', name: '24k Gold Leaf Accent', icon: 'crown', price: 6.5, available: true },
    { id: 'ADDON_GELATO_SCOOP', name: 'Tableside Gelato Scoop', icon: 'ice-cream', price: 5, available: true },
    { id: 'ADDON_PISTACHIO_GELATO', name: 'Pistachio Gelato Cloud', icon: 'ice-cream', price: 5.5, available: true },
    { id: 'ADDON_ROSE_MIST', name: 'Rosewater Tableside Mist', icon: 'spray', price: 2.5, available: true }
  ],
  
  serviceZones: [
    { 
      id: 'room', 
      name: 'In-Suite Dining', 
      icon: 'bed',
      accentColor: '#1d4ed8',
      active: true, 
      requiresLocation: false,
      deliveryFee: 0,
      estimatedDeliveryTime: 25,
      description: 'Deliveries direct to your suite with silent-service option.',
      amenities: ['Silent Service', 'Trolley Delivery', 'Turn-down Coordination']
    },
    { 
      id: 'poolside', 
      name: 'Azure Pool Deck', 
      icon: 'waves',
      accentColor: '#0ea5e9',
      active: true,
      requiresLocation: true,
      geoFence: { lat: 40.7128, lng: -74.0060, radius: 110 },
      deliveryFee: 0,
      estimatedDeliveryTime: 18,
      description: 'Daybeds, cabanas and lap pool loungers with waterproof plating.',
      amenities: ['Cabana Sync', 'Sunscreen Concierge', 'Fresh Towel Drop']
    },
    { 
      id: 'beach', 
      name: 'Marina Beach Club', 
      icon: 'sun',
      accentColor: '#f97316',
      active: true,
      requiresLocation: true,
      geoFence: { lat: 40.7130, lng: -74.0058, radius: 160 },
      deliveryFee: 3.5,
      estimatedDeliveryTime: 22,
      description: 'Private shoreline service with GPS mat tracking.',
      amenities: ['Beach Butler', 'Shade Set-up', 'Chilled Towels']
    },
    { 
      id: 'rooftop', 
      name: 'Luna Sky Lounge', 
      icon: 'moon',
      accentColor: '#7c3aed',
      active: true,
      requiresLocation: false,
      deliveryFee: 0,
      estimatedDeliveryTime: 15,
      description: 'Twilight cocktails and stargazing terraces.',
      amenities: ['Tableside Mixology', 'Firepit Seating', 'Acoustic Sets']
    }
  ],
  
  spaServices: [
    {
      id: 'SPA001',
      name: 'Swedish Massage',
      description: 'Full-body relaxation massage with medium pressure',
      duration: 60,
      price: 85,
      image: '💆',
      category: 'Massage',
      benefits: ['Reduces muscle tension', 'Improves circulation', 'Promotes relaxation'],
      contraindications: ['Recent surgery', 'Severe skin conditions'],
      available: true,
      therapists: ['STAFF001', 'STAFF002']
    },
    {
      id: 'SPA002',
      name: 'Deep Tissue Massage',
      description: 'Intense pressure targeting deep muscle layers',
      duration: 90,
      price: 125,
      image: '💪',
      category: 'Massage',
      benefits: ['Relieves chronic pain', 'Improves mobility', 'Breaks down scar tissue'],
      contraindications: ['Blood clots', 'Recent injuries', 'Osteoporosis'],
      available: true,
      therapists: ['STAFF001']
    },
    {
      id: 'SPA003',
      name: 'Aromatherapy Massage',
      description: 'Gentle massage with essential oils',
      duration: 75,
      price: 95,
      image: '🌸',
      category: 'Massage',
      benefits: ['Stress relief', 'Better sleep', 'Mood enhancement'],
      contraindications: ['Allergies to essential oils', 'Pregnancy'],
      available: true,
      therapists: ['STAFF002', 'STAFF003']
    },
    {
      id: 'SPA004',
      name: 'Luxury Facial',
      description: 'Deep cleansing facial with premium products',
      duration: 60,
      price: 90,
      image: '✨',
      category: 'Facial',
      benefits: ['Cleanses pores', 'Hydrates skin', 'Anti-aging'],
      contraindications: ['Active acne', 'Recent chemical peels'],
      available: true,
      therapists: ['STAFF003']
    }
  ],
  
  staff: [
    { id: 'STAFF001', name: 'Maria Johnson', specialty: 'Massage Therapy', available: true },
    { id: 'STAFF002', name: 'Carlos Rodriguez', specialty: 'Massage Therapy', available: true },
    { id: 'STAFF003', name: 'Emily Chen', specialty: 'Facial Specialist', available: true }
  ],
  
  orders: [],
  bookings: [],
  orderCounter: 1234,
  bookingCounter: 15432
};

// Helper Functions
function generateOrderId() {
  return `ORD${database.orderCounter++}`;
}

function generateBookingId() {
  return `BKG${database.bookingCounter++}`;
}

function calculateOrderTotal(items) {
  const subtotal = items.reduce((sum, item) => {
    const itemTotal = item.price * item.quantity;
    const addOnsTotal = (item.selectedAddOns || []).reduce((aSum, addon) => aSum + addon.price, 0) * item.quantity;
    return sum + itemTotal + addOnsTotal;
  }, 0);
  
  const tax = subtotal * 0.1;
  const serviceFee = 3.50;
  
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    tax: parseFloat(tax.toFixed(2)),
    serviceFee,
    total: parseFloat((subtotal + tax + serviceFee).toFixed(2))
  };
}

// ============ GUEST ENDPOINTS ============

// Guest verification
app.post('/api/guest/verify', (req, res) => {
  const { room, lastName } = req.body;

  if (!room) {
    return res.status(400).json({ success: false, message: 'Room number is required' });
  }

  const guestRecord = getGuestByRoom(room);
  if (!guestRecord) {
    return res.status(404).json({ success: false, message: 'Guest not found' });
  }

  if (lastName && guestRecord.last_name && guestRecord.last_name.toLowerCase() !== lastName.toLowerCase()) {
    return res.status(403).json({ success: false, message: 'Guest verification failed' });
  }

  res.json({ success: true, guest: mapGuestRecord(guestRecord) });
});

// Room binding endpoints
app.post('/api/room/bind', (req, res) => {
  const { deviceId, token } = req.body;
  console.log('[ROOM BIND] request', {
    deviceId,
    tokenPreview: token ? `${token.slice(0, 12)}...` : null,
    time: new Date().toISOString()
  });

  if (!deviceId || !token) {
    console.warn('[ROOM BIND] missing deviceId or token', { deviceIdPresent: Boolean(deviceId), tokenPresent: Boolean(token) });
    return res.status(400).json({ success: false, message: 'deviceId and token are required' });
  }

  const guestFromToken = getGuestFromToken(token);
  if (!guestFromToken) {
    console.warn('[ROOM BIND] token did not resolve to guest', { deviceId });
    return res.status(404).json({ success: false, message: 'No active guest found for this room' });
  }

  const guestRecord = getGuestByRoom(guestFromToken.room);
  const guest = guestRecord ? mapGuestRecord(guestRecord) : guestFromToken;

  const binding = createOrUpdateBinding({
    deviceId,
    guest: {
      id: guest.id,
      room: guest.room,
      name: guest.name,
      lastName: guest.lastName
    }
  });

  touchBinding(deviceId);
  console.log('[ROOM BIND] success', {
    deviceId,
    room: guest.room,
    guestId: guest.id,
    storedBindingId: binding.id,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    binding,
    guest
  });
});

app.get('/api/room/bindings/:deviceId', (req, res) => {
  const { deviceId } = req.params;
  if (!deviceId) {
    return res.status(400).json({ success: false, message: 'deviceId is required' });
  }

  const binding = getBindingByDevice(deviceId);
  if (!binding) {
    return res.status(404).json({ success: false, message: 'Binding not found' });
  }

  touchBinding(deviceId);

  res.json({
    success: true,
    binding,
    guest: getGuestFromBinding(binding)
  });
});

app.post('/api/room/unbind', (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) {
    return res.status(400).json({ success: false, message: 'deviceId is required' });
  }

  unbindDevice(deviceId);
  res.json({ success: true });
});

// QR code endpoints
app.get('/api/qrcodes', (req, res) => {
  const limit = Number(req.query.limit) || 50;
  const qrCodes = getRecentQrCodes(limit);

  res.json({
    success: true,
    qrCodes
  });
});

app.post('/api/qrcodes', (req, res) => {
  const { guestName, room, email, token, url } = req.body;

  if (!guestName || !room || !token || !url) {
    return res.status(400).json({ success: false, message: 'guestName, room, token, and url are required' });
  }

  const qrCode = saveQrCode({ guestName, room, email, token, url });

  res.json({
    success: true,
    qrCode
  });
});

// Location tagging endpoints
app.post('/api/location/tag', (req, res) => {
  const { deviceId, token } = req.body;

  if (!deviceId || !token) {
    return res.status(400).json({ success: false, message: 'deviceId and token are required' });
  }

  const location = getLocationByToken(token);
  if (!location) {
    return res.status(404).json({ success: false, message: 'Location not found' });
  }

  const record = upsertDeviceLocation({
    deviceId,
    locationId: location.id,
    locationLabel: location.label
  });

  res.json({
    success: true,
    location: {
      id: location.id,
      label: location.label,
      description: location.description,
      type: location.type,
      zoneId: location.zone_id
    },
    scannedAt: record.scanned_at
  });
});

app.get('/api/location/device/:deviceId', (req, res) => {
  const { deviceId } = req.params;
  if (!deviceId) {
    return res.status(400).json({ success: false, message: 'deviceId is required' });
  }

  const record = getDeviceLocation(deviceId);
  if (!record) {
    return res.status(404).json({ success: false, message: 'No location recorded for this device' });
  }

  res.json({
    success: true,
    location: {
      id: record.location_id,
      label: record.location_label
    },
    scannedAt: record.scanned_at
  });
});

// ============ MENU ENDPOINTS ============

// Get all categories
app.get('/api/categories', (req, res) => {
  res.json(database.categories.filter(c => c.active));
});

// Get all menu items (with optional filters)
app.get('/api/menu-items', (req, res) => {
  const { categoryId, dietary, search } = req.query;
  
  // Return all items (including unavailable ones) so frontend can display them as greyed out
  let items = [...database.menuItems];
  
  if (categoryId) {
    items = items.filter(item => item.categoryId === categoryId);
  }
  
  if (dietary) {
    items = items.filter(item => item.dietary.includes(dietary));
  }
  
  if (search) {
    const searchLower = search.toLowerCase();
    items = items.filter(item => 
      item.name.toLowerCase().includes(searchLower) ||
      item.description.toLowerCase().includes(searchLower)
    );
  }
  
  res.json(items);
});

// Get single menu item
app.get('/api/menu-items/:itemId', (req, res) => {
  const item = database.menuItems.find(i => i.id === req.params.itemId);
  if (item) {
    const addOns = database.addOns.filter(a => item.addOns.includes(a.id));
    res.json({ ...item, availableAddOns: addOns });
  } else {
    res.status(404).json({ message: 'Item not found' });
  }
});

// Get add-ons
app.get('/api/add-ons', (req, res) => {
  res.json(database.addOns.filter(a => a.available));
});

// ============ ZONE ENDPOINTS ============

// Get service zones
app.get('/api/zones', (req, res) => {
  res.json(database.serviceZones.filter(z => z.active));
});

// ============ ORDER ENDPOINTS ============

// Create order
app.post('/api/orders', (req, res) => {
  const {
    deviceId,
    guestId: rawGuestId,
    items,
    zoneId,
    deliveryMethod,
    scheduledTime,
    paymentMethod,
    notes,
    room: rawRoom,
    location,
    locationToken
  } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Order items are required' });
  }
  
  const orderId = generateOrderId();
  const pricing = calculateOrderTotal(items);
  const zone = database.serviceZones.find(z => z.id === zoneId);

  let binding = null;
  if (deviceId) {
    binding = getBindingByDevice(deviceId);
    if (binding) {
      touchBinding(deviceId);
    }
  }

  if (paymentMethod === 'room' && !binding) {
    return res.status(403).json({
      success: false,
      message: 'Room charge is only available for registered guests'
    });
  }

  let guestId = rawGuestId;
  let room = rawRoom;
  let guestDetails = null;

  if (binding) {
    guestDetails = getGuestFromBinding(binding);
    guestId = binding.guest_id || guestDetails?.id || guestId;
    room = binding.room || guestDetails?.room || room;
  }

  const isGuestOrder = Boolean(binding && room);

  if (paymentMethod === 'room' && !room) {
    return res.status(400).json({
      success: false,
      message: 'Room binding is required for room charge'
    });
  }

  let resolvedLocation = null;
  if (location && (location.id || location.label)) {
    resolvedLocation = location;
  } else if (locationToken) {
    const locationRecord = getLocationByToken(locationToken);
    if (locationRecord) {
      resolvedLocation = {
        id: locationRecord.id,
        label: locationRecord.label,
        description: locationRecord.description,
        type: locationRecord.type,
        zoneId: locationRecord.zone_id
      };
    }
  }

  if (!resolvedLocation && deviceId) {
    const storedLocation = getDeviceLocation(deviceId);
    if (storedLocation) {
      resolvedLocation = {
        id: storedLocation.location_id,
        label: storedLocation.location_label,
        scannedAt: storedLocation.scanned_at
      };
    }
  }
  
  const order = {
    id: orderId,
    guestId,
    guestName: guestDetails?.name || null,
    room,
    items,
    zoneId,
    zoneName: zone?.name || 'Room Service',
    location: resolvedLocation,
    deliveryMethod,
    scheduledTime: scheduledTime || 'ASAP',
    paymentMethod,
    notes,
    customerType: isGuestOrder ? 'guest' : 'walk_in',
    ...pricing,
    status: 'pending',
    statusHistory: [
      { status: 'pending', time: new Date().toISOString(), note: 'Order placed' }
    ],
    estimatedDeliveryTime: zone?.estimatedDeliveryTime || 25,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  database.orders.push(order);
  
  // Simulate status progression
  setTimeout(() => {
    order.status = 'confirmed';
    order.statusHistory.push({
      status: 'confirmed',
      time: new Date().toISOString(),
      note: 'Kitchen confirmed'
    });
    order.updatedAt = new Date().toISOString();
  }, 3000);
  
  res.json({ success: true, order });
});

// Get all orders (with filters)
app.get('/api/orders', (req, res) => {
  const { guestId, status } = req.query;
  
  let orders = [...database.orders];
  
  if (guestId) {
    orders = orders.filter(o => o.guestId === guestId);
  }
  
  
  if (status) {
    orders = orders.filter(o => o.status === status);
  }
  
  res.json(orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

// Get single order
app.get('/api/orders/:orderId', (req, res) => {
  const order = database.orders.find(o => o.id === req.params.orderId);
  if (order) {
    res.json(order);
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
});

// Update order status
app.patch('/api/orders/:orderId/status', (req, res) => {
  const { status, note } = req.body;
  const order = database.orders.find(o => o.id === req.params.orderId);
  
  if (order) {
    order.status = status;
    order.statusHistory.push({ 
      status, 
      time: new Date().toISOString(), 
      note: note || `Status changed to ${status}` 
    });
    order.updatedAt = new Date().toISOString();
    res.json({ success: true, order });
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
});

// Cancel order
app.delete('/api/orders/:orderId', (req, res) => {
  const orderIndex = database.orders.findIndex(o => o.id === req.params.orderId);
  
  if (orderIndex !== -1) {
    const order = database.orders[orderIndex];
    order.status = 'cancelled';
    order.statusHistory.push({ 
      status: 'cancelled', 
      time: new Date().toISOString(), 
      note: 'Order cancelled by guest' 
    });
    res.json({ success: true, message: 'Order cancelled' });
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
});

// ============ SPA/BOOKING ENDPOINTS ============

// Get all spa services
app.get('/api/spa/services', (req, res) => {
  const { category } = req.query;
  
  let services = database.spaServices.filter(s => s.available);
  
  if (category) {
    services = services.filter(s => s.category === category);
  }
  
  res.json(services);
});

// Get therapists
app.get('/api/spa/therapists', (req, res) => {
  res.json(database.staff.filter(st => st.available !== false));
});

// Get single spa service
app.get('/api/spa/services/:serviceId', (req, res) => {
  const service = database.spaServices.find(s => s.id === req.params.serviceId);
  if (service) {
    const therapists = database.staff.filter(st => service.therapists.includes(st.id));
    res.json({ ...service, availableTherapists: therapists });
  } else {
    res.status(404).json({ message: 'Service not found' });
  }
});

// Get availability for a service
app.get('/api/spa/availability/:serviceId/:date', (req, res) => {
  const { serviceId, date } = req.params;
  const service = database.spaServices.find(s => s.id === serviceId);
  
  if (!service) {
    return res.status(404).json({ message: 'Service not found' });
  }
  
  // Generate time slots (9 AM - 6 PM)
  const slots = [];
  const hours = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  
  // Check existing bookings for this date
  const existingBookings = database.bookings.filter(b => 
    b.serviceId === serviceId && 
    b.date === date &&
    b.status !== 'cancelled'
  );
  
  hours.forEach(time => {
    const isBooked = existingBookings.some(b => b.time === time);
    const available = !isBooked && Math.random() > 0.2; // Some random unavailability
    
    slots.push({
      time,
      available,
      therapistId: available ? service.therapists[0] : null
    });
  });
  
  res.json({ date, slots });
});

// Create booking
app.post('/api/bookings', (req, res) => {
  const { guestId, serviceId, date, time, therapistId, notes, paymentMethod, room, upsells, total, service, restaurant, type, partySize, occasion, specialRequests } = req.body;
  
  const bookingId = generateBookingId();
  let bookingService = null;
  let bookingTherapist = null;
  
  // Handle different booking types
  if (type === 'restaurant') {
    bookingService = restaurant;
  } else if (service) {
    bookingService = service;
    if (serviceId && !bookingService?.id) {
      const spaService = database.spaServices.find(s => s.id === serviceId);
      if (spaService) bookingService = spaService;
    }
  } else if (serviceId) {
    // Try to find service from database
    const spaService = database.spaServices.find(s => s.id === serviceId);
    if (spaService) bookingService = spaService;
  }
  
  if (therapistId) {
    bookingTherapist = database.staff.find(st => st.id === therapistId);
  }
  
  const booking = {
    id: bookingId,
    guestId,
    room,
    serviceId: serviceId || service?.id,
    service: bookingService,
    therapistId,
    therapist: bookingTherapist,
    date,
    time,
    notes,
    paymentMethod: paymentMethod || 'free',
    upsells: upsells || [],
    total: total || 0,
    type: type || 'spa',
    partySize,
    occasion,
    specialRequests,
    status: 'confirmed',
    statusHistory: [
      { status: 'confirmed', time: new Date().toISOString(), note: 'Booking confirmed' }
    ],
    instructions: bookingService && bookingService.name 
      ? `Please arrive at the ${type === 'restaurant' ? 'Restaurant' : (type === 'gym' ? 'Gym' : 'Spa')} Reception 10 minutes before your ${bookingService.name}.` 
      : 'Please arrive on time.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  database.bookings.push(booking);
  
  res.json({ success: true, booking });
});

// Update booking (reschedule)
app.patch('/api/bookings/:bookingId', (req, res) => {
  const { date, time, notes } = req.body;
  const booking = database.bookings.find(b => b.id === req.params.bookingId);
  
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  
  if (date) booking.date = date;
  if (time) booking.time = time;
  if (notes !== undefined) booking.notes = notes;
  
  booking.statusHistory.push({
    status: booking.status,
    time: new Date().toISOString(),
    note: date || time ? 'Booking rescheduled' : 'Booking updated'
  });
  booking.updatedAt = new Date().toISOString();
  
  res.json({ success: true, booking });
});

// Cancel booking
app.patch('/api/bookings/:bookingId/cancel', (req, res) => {
  const booking = database.bookings.find(b => b.id === req.params.bookingId);
  
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  
  booking.status = 'cancelled';
  booking.statusHistory.push({
    status: 'cancelled',
    time: new Date().toISOString(),
    note: 'Booking cancelled'
  });
  booking.updatedAt = new Date().toISOString();
  
  res.json({ success: true, booking });
});

// Get all bookings
app.get('/api/bookings', (req, res) => {
  const { guestId, status } = req.query;
  
  let bookings = [...database.bookings];
  
  if (guestId) {
    bookings = bookings.filter(b => b.guestId === guestId);
  }
  
  if (status) {
    bookings = bookings.filter(b => b.status === status);
  }
  
  res.json(bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

// Get single booking
app.get('/api/bookings/:bookingId', (req, res) => {
  const booking = database.bookings.find(b => b.id === req.params.bookingId);
  if (booking) {
    res.json(booking);
  } else {
    res.status(404).json({ message: 'Booking not found' });
  }
});

// Update booking status
app.patch('/api/bookings/:bookingId/status', (req, res) => {
  const { status, note } = req.body;
  const booking = database.bookings.find(b => b.id === req.params.bookingId);
  
  if (booking) {
    booking.status = status;
    booking.statusHistory.push({ 
      status, 
      time: new Date().toISOString(), 
      note: note || `Status changed to ${status}` 
    });
    booking.updatedAt = new Date().toISOString();
    res.json({ success: true, booking });
  } else {
    res.status(404).json({ message: 'Booking not found' });
  }
});

// Cancel booking
app.delete('/api/bookings/:bookingId', (req, res) => {
  const bookingIndex = database.bookings.findIndex(b => b.id === req.params.bookingId);
  
  if (bookingIndex !== -1) {
    const booking = database.bookings[bookingIndex];
    booking.status = 'cancelled';
    booking.statusHistory.push({ 
      status: 'cancelled', 
      time: new Date().toISOString(), 
      note: 'Booking cancelled' 
    });
    res.json({ success: true, message: 'Booking cancelled' });
  } else {
    res.status(404).json({ message: 'Booking not found' });
  }
});

// ============ ADMIN ENDPOINTS ============

// Admin verification
app.post('/api/admin/verify', (req, res) => {
  const { code } = req.body;
  if (code === '123456') {
    res.json({ success: true, message: 'Admin access granted' });
  } else {
    res.status(401).json({ success: false, message: 'Invalid admin code' });
  }
});

// Admin - Get dashboard stats
app.get('/api/admin/stats', (req, res) => {
  const stats = {
    totalOrders: database.orders.length,
    pendingOrders: database.orders.filter(o => o.status === 'pending').length,
    completedOrders: database.orders.filter(o => o.status === 'delivered').length,
    totalBookings: database.bookings.length,
    upcomingBookings: database.bookings.filter(b => b.status === 'confirmed').length,
    totalRevenue: database.orders.reduce((sum, o) => sum + o.total, 0),
    averageOrderValue: database.orders.length > 0 ? 
      (database.orders.reduce((sum, o) => sum + o.total, 0) / database.orders.length).toFixed(2) : 0
  };
  
  res.json(stats);
});

app.get('/api/admin/room-bindings', (req, res) => {
  const limit = Number(req.query.limit) || 100;
  const bindings = getActiveRoomBindings(limit);
  res.json({
    success: true,
    count: bindings.length,
    bindings
  });
});

// Admin - Get all menu items
app.get('/api/admin/menu-items', (req, res) => {
  res.json(database.menuItems);
});

// Admin - Get single menu item
app.get('/api/admin/menu-items/:itemId', (req, res) => {
  const item = database.menuItems.find(i => i.id === req.params.itemId);
  if (item) {
    res.json(item);
  } else {
    res.status(404).json({ message: 'Item not found' });
  }
});

// Admin - Add menu item
app.post('/api/admin/menu-items', (req, res) => {
  const newItem = {
    id: `ITEM${String(database.menuItems.length + 1).padStart(3, '0')}`,
    ...req.body,
    available: true
  };
  
  database.menuItems.push(newItem);
  res.json({ success: true, item: newItem });
});

// Admin - Update menu item
app.put('/api/admin/menu-items/:itemId', (req, res) => {
  const itemIndex = database.menuItems.findIndex(i => i.id === req.params.itemId);
  
  if (itemIndex !== -1) {
    database.menuItems[itemIndex] = {
      ...database.menuItems[itemIndex],
      ...req.body
    };
    res.json({ success: true, item: database.menuItems[itemIndex] });
  } else {
    res.status(404).json({ message: 'Item not found' });
  }
});

// Admin - Update stock level
app.patch('/api/admin/menu-items/:itemId/stock', (req, res) => {
  const { stock, action } = req.body; // action: 'set', 'add', 'subtract'
  const itemIndex = database.menuItems.findIndex(i => i.id === req.params.itemId);
  
  if (itemIndex === -1) {
    return res.status(404).json({ message: 'Item not found' });
  }
  
  const item = database.menuItems[itemIndex];
  
  if (action === 'set') {
    item.stock = stock;
  } else if (action === 'add') {
    item.stock = (item.stock || 0) + stock;
  } else if (action === 'subtract') {
    item.stock = Math.max(0, (item.stock || 0) - stock);
  }
  
  // Auto-disable if stock is 0, re-enable if stock > 0
  if (item.stock <= 0) {
    item.available = false;
  } else if (item.stock > 0 && !item.available) {
    // Re-enable if stock was added back
    item.available = true;
  }
  
  res.json({ success: true, item });
});

// Admin - Get stock summary
app.get('/api/admin/stock-summary', (req, res) => {
  const summary = {
    totalItems: database.menuItems.length,
    lowStock: database.menuItems.filter(i => (i.stock || 0) < 10 && i.stock > 0).length,
    outOfStock: database.menuItems.filter(i => (i.stock || 0) === 0).length,
    items: database.menuItems.map(item => ({
      id: item.id,
      name: item.name,
      stock: item.stock || 0,
      available: item.available,
      categoryId: item.categoryId
    }))
  };
  
  res.json(summary);
});

// Admin - Delete menu item
app.delete('/api/admin/menu-items/:itemId', (req, res) => {
  const itemIndex = database.menuItems.findIndex(i => i.id === req.params.itemId);
  
  if (itemIndex !== -1) {
    database.menuItems[itemIndex].available = false;
    res.json({ success: true, message: 'Item deactivated' });
  } else {
    res.status(404).json({ message: 'Item not found' });
  }
});

// ============ PAYMENT ENDPOINTS ============

// Create payment intent for Stripe
app.post('/api/payments/create-intent', (req, res) => {
  const { amount, currency = 'usd', description } = req.body;
  
  // In production, you would call Stripe API here
  // For now, return a mock client secret
  const clientSecret = `pi_test_${Date.now()}_secret_${Math.random().toString(36).substring(7)}`;
  
  res.json({ clientSecret });
});

// Validate Apple Pay merchant session
app.post('/api/payments/apple-pay/validate', async (req, res) => {
  const { validationURL } = req.body;
  
  // In production, you would call Apple Pay API here
  // For now, return a mock merchant session
  const merchantSession = {
    epochTimestamp: Date.now(),
    expiresAt: Date.now() + 3600000,
    merchantSessionIdentifier: `merchant_${Date.now()}`,
    nonce: Math.random().toString(36),
    merchantIdentifier: 'merchant.com.elmshirehotel',
    domainName: 'elmshirehotel.com',
    displayName: 'Elmshire Hotel'
  };
  
  res.json({ merchantSession });
});

// Process Apple Pay payment
app.post('/api/payments/apple-pay/process', async (req, res) => {
  const { token, amount, currency } = req.body;
  
  // In production, you would process the payment with Stripe/Apple Pay
  // For now, simulate successful payment
  console.log('Processing Apple Pay payment:', { amount, currency });
  
  res.json({ 
    success: true, 
    paymentId: `pay_apple_${Date.now()}`,
    amount,
    currency
  });
});

// Process Google Pay payment
app.post('/api/payments/google-pay/process', async (req, res) => {
  const { paymentData, amount, currency } = req.body;
  
  // In production, you would process the payment with Stripe/Google Pay
  // For now, simulate successful payment
  console.log('Processing Google Pay payment:', { amount, currency });
  
  res.json({ 
    success: true, 
    paymentId: `pay_google_${Date.now()}`,
    amount,
    currency
  });
});

// ============ END PAYMENT ENDPOINTS ============

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n╔═══════════════════════════════════════════════════════════════╗`);
  console.log(`║  🎉  QHop Advanced Platform - Server Running  🎉              ║`);
  console.log(`╚═══════════════════════════════════════════════════════════════╝`);
  console.log(`\n✅ Server: http://localhost:${PORT}`);
  console.log(`🔐 Admin Code: 123456`);
  console.log(`📱 Guest Room: 512 | Last Name: Victoria`);
  console.log(`\n🚀 Ready for orders and bookings!\n`);
});
