import { Shop, UserLocation, Order, User, PlatformSettings } from '../types';

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  appName: 'PickIt',
  tagline: 'Any Store • WhatsApp Direct • Fast Delivery',
  supportPhone: '+91 94409 87964',
  supportWhatsapp: '919440987964',
  supportEmail: 'support@pickit.local',
  defaultCity: 'Bengaluru',
  bannerNotice: '24/7 Local Pharmacy & Event Supply Delivery Live'
};

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-admin-shiva',
    name: 'Shiva Kumar',
    email: 'shivakumarkodityala@gmail.com',
    phone: '+91 94409 87964',
    role: 'super_admin',
    city: 'Bengaluru',
    isVerified: true,
    isActive: true,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'usr-vendor-1',
    name: 'Ramesh Gupta (Apollo Chemist)',
    email: 'apollo@pickit.com',
    phone: '+91 98450 11223',
    role: 'store_owner',
    assignedShopId: 'shop-med-1',
    area: 'Indiranagar',
    city: 'Bengaluru',
    isVerified: true,
    isActive: true,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-10T00:00:00.000Z'
  },
  {
    id: 'usr-vendor-2',
    name: 'Sardar Manjit Singh (Tent House)',
    email: 'royaltents@pickit.com',
    phone: '+91 99887 66554',
    role: 'store_owner',
    assignedShopId: 'shop-func-1',
    area: 'Indiranagar',
    city: 'Bengaluru',
    isVerified: true,
    isActive: true,
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-12T00:00:00.000Z'
  },
  {
    id: 'usr-driver-1',
    name: 'Alex Kumar',
    email: 'rider@pickit.com',
    phone: '+91 98112 33445',
    role: 'delivery_agent',
    vehicleType: 'bike',
    vehicleNumber: 'KA-03-HA-8821',
    area: 'Indiranagar',
    city: 'Bengaluru',
    isVerified: true,
    isActive: true,
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-15T00:00:00.000Z'
  },
  {
    id: 'usr-cust-1',
    name: 'Rahul Verma',
    email: 'rahul@gmail.com',
    phone: '+91 98765 43210',
    role: 'customer',
    address: 'Flat 402, Green Glen Layout, 100ft Road, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    pincode: '560038',
    coordinates: [12.9716, 77.6412],
    isVerified: true,
    isActive: true,
    avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-20T00:00:00.000Z'
  }
];

export const INITIAL_USER_LOCATION: UserLocation = {
  id: 'loc-1',
  name: 'Home',
  address: 'Flat 402, Green Glen Layout, 100ft Road, Indiranagar',
  area: 'Indiranagar',
  city: 'Bengaluru',
  pincode: '560038',
  lat: 12.9716,
  lng: 77.6412
};

export const POPULAR_LOCATIONS: UserLocation[] = [
  {
    id: 'loc-1',
    name: 'Home (Indiranagar)',
    address: 'Flat 402, Green Glen Layout, 100ft Road, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    pincode: '560038',
    lat: 12.9716,
    lng: 77.6412
  },
  {
    id: 'loc-2',
    name: 'Koramangala 4th Block',
    address: 'Near Sony World Signal, 80 Feet Road, Koramangala',
    area: 'Koramangala',
    city: 'Bengaluru',
    pincode: '560034',
    lat: 12.9352,
    lng: 77.6245
  },
  {
    id: 'loc-3',
    name: 'HSR Layout Sector 2',
    address: '27th Main, Sector 2, HSR Layout',
    area: 'HSR Layout',
    city: 'Bengaluru',
    pincode: '560102',
    lat: 12.9121,
    lng: 77.6446
  },
  {
    id: 'loc-4',
    name: 'Whitefield Main Road',
    address: 'Near Forum Shantiniketan, Whitefield',
    area: 'Whitefield',
    city: 'Bengaluru',
    pincode: '560066',
    lat: 12.9698,
    lng: 77.7499
  },
  {
    id: 'loc-5',
    name: 'Jayanagar 4th Block',
    address: 'Opposite Jayanagar Complex, 4th Block',
    area: 'Jayanagar',
    city: 'Bengaluru',
    pincode: '560011',
    lat: 12.9298,
    lng: 77.5828
  }
];

export const INITIAL_SHOPS: Shop[] = [
  // --- MEDICINE & PHARMACY ---
  {
    id: 'shop-med-1',
    name: 'Apollo 24/7 Care Pharmacy',
    category: 'medicine',
    categoryLabel: 'Medicine & Healthcare',
    rating: 4.8,
    reviewCount: 340,
    address: 'Shop 12, 100ft Road, near CMH Road Metro, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9782, 77.6425],
    phone: '+91 98450 11223',
    whatsappNumber: '919845011223',
    isVerified: true,
    isActive: true,
    ownerId: 'usr-vendor-1',
    ownerName: 'Ramesh Gupta',
    ownerEmail: 'apollo@pickit.com',
    ownerPhone: '+91 98450 11223',
    bannerImage: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=700&q=80',
    openTime: '00:00',
    closeTime: '23:59',
    isOpen: true,
    description: 'All prescription medicines, emergency first aid, baby care, BP/Sugar kits, and health supplements.',
    specialities: ['Prescription Medicines', '24/7 Urgent Delivery', 'Surgical Items', 'Ayurvedic Essentials'],
    sampleCatalog: [
      { id: 'm1', name: 'Paracetamol 650mg (Strip of 15)', price: 35, unit: 'strip', inStock: true },
      { id: 'm2', name: 'Digital Thermometer & Pulse Oximeter', price: 499, unit: 'piece', inStock: true },
      { id: 'm3', name: 'Dettol Antiseptic Liquid (250ml)', price: 120, unit: 'bottle', inStock: true },
      { id: 'm4', name: 'Cough & Cold Relief Syrup', price: 95, unit: 'bottle', inStock: true },
      { id: 'm5', name: 'First Aid Kit & Bandages', price: 250, unit: 'kit', inStock: true }
    ],
    minDeliveryTimeMins: 20
  },
  {
    id: 'shop-med-2',
    name: 'MedPlus Chemist & Surgicals',
    category: 'medicine',
    categoryLabel: 'Medicine & Healthcare',
    rating: 4.6,
    reviewCount: 195,
    address: '14th Main, HAL 2nd Stage, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9665, 77.6385],
    phone: '+91 98710 44556',
    whatsappNumber: '919871044556',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=700&q=80',
    openTime: '08:00',
    closeTime: '23:00',
    isOpen: true,
    description: 'Genuine pharmacy with fast medicine dispatch. Send prescription on WhatsApp for direct billing.',
    specialities: ['Prescription Fulfilment', 'Diabetes Supplies', 'Baby Nutrition'],
    sampleCatalog: [
      { id: 'mp1', name: 'Blood Pressure Monitor (Automatic)', price: 1290, unit: 'box', inStock: true },
      { id: 'mp2', name: 'Vitamin C & Zinc Chewables (60 tabs)', price: 180, unit: 'bottle', inStock: true },
      { id: 'mp3', name: 'Pain Relief Spray (Volini/Moov)', price: 140, unit: 'can', inStock: true }
    ],
    minDeliveryTimeMins: 25
  },

  // --- BIG FUNCTION & EVENT NEEDS ---
  {
    id: 'shop-func-1',
    name: 'Royal Grand Tent House & Shamiyana',
    category: 'functions',
    categoryLabel: 'Big Function & Event Needs',
    rating: 4.9,
    reviewCount: 512,
    address: 'Plot 45, Old Airport Road, Kodihalli, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9612, 77.6492],
    phone: '+91 99887 66554',
    whatsappNumber: '919988766554',
    isVerified: true,
    isActive: true,
    ownerId: 'usr-vendor-2',
    ownerName: 'Sardar Manjit Singh',
    ownerEmail: 'royaltents@pickit.com',
    ownerPhone: '+91 99887 66554',
    bannerImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=80',
    openTime: '07:00',
    closeTime: '22:00',
    isOpen: true,
    description: 'Complete marriage, birthday & family function setup: waterproof shamiyana, VIP banquet chairs, red carpets, stage arches, generators & cooler fans.',
    specialities: ['Shamiyana / Waterproof Tents', 'Banquet & Plastic Chairs', 'Stage Platforms', 'Generator & Mist Fans'],
    sampleCatalog: [
      { id: 'f1', name: 'Banquet Cushioned Chairs with White Covers (Set of 50)', price: 2500, unit: 'set', inStock: true },
      { id: 'f2', name: 'Waterproof Shamiyana Canopy (20x30 ft)', price: 4500, unit: 'setup', inStock: true },
      { id: 'f3', name: 'Heavy Industrial Mist Fans (Pack of 2)', price: 1800, unit: 'day rent', inStock: true },
      { id: 'f4', name: 'VIP Red Carpet Roll (50 ft)', price: 1200, unit: 'roll', inStock: true },
      { id: 'f5', name: 'Round Buffet Dining Tables (10 tables)', price: 3000, unit: 'set', inStock: true }
    ],
    minDeliveryTimeMins: 60
  },
  {
    id: 'shop-func-2',
    name: 'Celebration Catering Supplies & Bulk Vessels',
    category: 'functions',
    categoryLabel: 'Big Function & Event Needs',
    rating: 4.7,
    reviewCount: 228,
    address: '88, 6th Cross, Michaelpalya, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9795, 77.6488],
    phone: '+91 97400 33441',
    whatsappNumber: '919740033441',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=700&q=80',
    openTime: '06:00',
    closeTime: '21:30',
    isOpen: true,
    description: 'Bulk party & wedding cooking utensils, food warmers/chafing dishes, commercial gas burners, crockery sets, and bulk disposable meal trays.',
    specialities: ['Bulk Cooking Degchi / Vessels', 'Buffet Chafing Dishes', 'Disposable Eco Plates (1000 pcs)', 'Commercial Burners'],
    sampleCatalog: [
      { id: 'c1', name: 'Stainless Steel Chafing Dish Buffet Warmers (4 Sets)', price: 1600, unit: 'day rent', inStock: true },
      { id: 'c2', name: 'Areca Leaf Dining Plates & Spoons (Bundle 250 pcs)', price: 1100, unit: 'pack', inStock: true },
      { id: 'c3', name: 'Large 50L Biryani Cooking Handi with Lid', price: 900, unit: 'day rent', inStock: true },
      { id: 'c4', name: 'Commercial Two-Burner High Pressure Stove', price: 750, unit: 'day rent', inStock: true }
    ],
    minDeliveryTimeMins: 45
  },
  {
    id: 'shop-func-3',
    name: 'Star Sound Systems, Stage Lights & DJ',
    category: 'functions',
    categoryLabel: 'Big Function & Event Needs',
    rating: 4.8,
    reviewCount: 310,
    address: '22, CMH Road, Stage 1, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9798, 77.6368],
    phone: '+91 98860 99882',
    whatsappNumber: '919886099882',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=700&q=80',
    openTime: '09:00',
    closeTime: '23:00',
    isOpen: true,
    description: 'High-power speakers, wireless microphones, LED stage wash lights, laser disco lights, and smoke machines for functions & parties.',
    specialities: ['JBL/Yamaha Sound Setup', 'Cordless Mics', 'Stage LED Floodlights', 'DJ Consoles'],
    sampleCatalog: [
      { id: 's1', name: 'Party PA Sound System (2 Top Speakers + Amp + 2 Mics)', price: 3500, unit: 'setup', inStock: true },
      { id: 's2', name: 'RGB LED Par Cans & Stage Lighting (Set of 8)', price: 2200, unit: 'set', inStock: true },
      { id: 's3', name: 'Cordless Collar & Handheld Microphone Kit', price: 800, unit: 'kit', inStock: true }
    ],
    minDeliveryTimeMins: 50
  },

  // --- GROCERIES & PROVISIONS ---
  {
    id: 'shop-groc-1',
    name: 'Sri Lakshmi SuperMart & Organic Store',
    category: 'groceries',
    categoryLabel: 'Daily Groceries & Wholesale',
    rating: 4.7,
    reviewCount: 410,
    address: '234, Double Road, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9734, 77.6342],
    phone: '+91 94480 55667',
    whatsappNumber: '919448055667',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
    openTime: '06:30',
    closeTime: '22:30',
    isOpen: true,
    description: 'Bulk rice bags, cooking oils, fresh atta, lentils, spices, dairy products, and all monthly household groceries at wholesale prices.',
    specialities: ['Wholesale Rates', 'Fresh Farm Grains', 'Bulk 25kg Rice Sacks', 'Quick WhatsApp Packing'],
    sampleCatalog: [
      { id: 'g1', name: 'Sona Masoori Premium Rice (25kg Bag)', price: 1450, unit: 'bag', inStock: true },
      { id: 'g2', name: 'Freedom Refined Sunflower Oil (5L Can)', price: 680, unit: 'can', inStock: true },
      { id: 'g3', name: 'Aashirvaad Shudh Chakki Atta (10kg)', price: 440, unit: 'bag', inStock: true },
      { id: 'g4', name: 'Toor Dal Organic Unpolished (2kg)', price: 340, unit: 'pack', inStock: true }
    ],
    minDeliveryTimeMins: 25
  },

  // --- ELECTRONICS & HARDWARE ---
  {
    id: 'shop-elec-1',
    name: 'Metro Electricals & Hardware Supplies',
    category: 'hardware',
    categoryLabel: 'Hardware & Electricals',
    rating: 4.5,
    reviewCount: 167,
    address: '51, Chinmaya Mission Hospital Rd, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9772, 77.6455],
    phone: '+91 98444 88221',
    whatsappNumber: '919844488221',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=700&q=80',
    openTime: '08:30',
    closeTime: '21:00',
    isOpen: true,
    description: 'Heavy duty cables, extension boards, switches, LED emergency bulbs, plumbing pipes, taps, water motor pumps & power tools.',
    specialities: ['Function Power Extension Boards', 'Plumbing Parts', 'Emergency Bulbs', 'Drills & Fasteners'],
    sampleCatalog: [
      { id: 'h1', name: 'Heavy Duty 4-Way 16A Extension Spike Strip (10 Meter)', price: 650, unit: 'piece', inStock: true },
      { id: 'h2', name: 'Philips 20W Cool Day LED Tube Light (Pack of 2)', price: 420, unit: 'pack', inStock: true },
      { id: 'h3', name: 'Multi-Tool Plier & Screwdriver Repair Set', price: 380, unit: 'box', inStock: true }
    ],
    minDeliveryTimeMins: 30
  },

  // --- FOOD & SWEETS (BULK ORDERS) ---
  {
    id: 'shop-food-1',
    name: 'Anand Sweets & Snack Caterers',
    category: 'food',
    categoryLabel: 'Sweets, Snacks & Party Food',
    rating: 4.9,
    reviewCount: 680,
    address: '8, 100 Feet Rd, HAL 2nd Stage, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    coordinates: [12.9701, 77.6433],
    phone: '+91 99000 12345',
    whatsappNumber: '919900012345',
    isVerified: true,
    isActive: true,
    bannerImage: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=700&q=80',
    openTime: '09:00',
    closeTime: '22:30',
    isOpen: true,
    description: 'Bulk boxes for wedding returns, festival boxes, freshly fried samosas, kachoris, jalebi, kaju katli & gift hampers.',
    specialities: ['Bulk Function Sweet Boxes', 'Party Samosa Trays', 'Dry Fruit Boxes'],
    sampleCatalog: [
      { id: 'sw1', name: 'Special Kaju Katli (1kg Festive Box)', price: 950, unit: 'box', inStock: true },
      { id: 'sw2', name: 'Mini Cocktail Samosas (Party Box of 50 pcs)', price: 600, unit: 'box', inStock: true },
      { id: 'sw3', name: 'Assorted Mithai Gift Box (500g)', price: 480, unit: 'box', inStock: true }
    ],
    minDeliveryTimeMins: 30
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-101',
    orderNumber: 'PK-9281',
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    customerId: 'usr-cust-1',
    customerName: 'Rahul Verma',
    customerPhone: '+91 98765 43210',
    customerAddress: 'Flat 402, Green Glen Layout, 100ft Road, Indiranagar',
    customerArea: 'Indiranagar',
    customerCoordinates: [12.9716, 77.6412],
    shopId: 'shop-med-1',
    shopName: 'Apollo 24/7 Care Pharmacy',
    shopPhone: '+91 98450 11223',
    shopWhatsapp: '919845011223',
    shopAddress: 'Shop 12, 100ft Road, near CMH Road Metro, Indiranagar',
    shopCoordinates: [12.9782, 77.6425],
    itemsText: '1x Paracetamol 650mg strip, 1x Digital Thermometer, 1x Dettol 250ml',
    itemsList: [
      { name: 'Paracetamol 650mg strip', quantity: 1, price: 35 },
      { name: 'Digital Thermometer', quantity: 1, price: 499 },
      { name: 'Dettol 250ml', quantity: 1, price: 120 }
    ],
    parcelType: 'medicine',
    parcelWeightEstimateKg: 0.8,
    deliveryNotes: 'Please ring bell twice, 4th floor elevator is working.',
    estimatedDeliveryFee: 45,
    itemSubtotal: 654,
    deliveryPartnerId: 'usr-driver-1',
    deliveryPartnerName: 'Alex Kumar',
    deliveryPartnerPhone: '+91 98112 33445',
    status: 'out_for_delivery',
    timeline: [
      { status: 'inquiry_sent', label: 'Inquiry Sent on WhatsApp', time: '45 mins ago', note: 'Customer contacted shop directly on WhatsApp' },
      { status: 'accepted_by_vendor', label: 'Order Accepted & Packed', time: '30 mins ago', note: 'Apollo pharmacist verified prescription & boxed medicines' },
      { status: 'delivery_assigned', label: 'Delivery Partner Assigned', time: '20 mins ago', note: 'Rider Alex Kumar accepted pickup' },
      { status: 'out_for_delivery', label: 'Out for Delivery', time: '10 mins ago', note: 'Rider on the way to delivery address' }
    ]
  },
  {
    id: 'ord-102',
    orderNumber: 'PK-9282',
    createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    customerName: 'Priya Sharma (Event Coordinator)',
    customerPhone: '+91 98123 76540',
    customerAddress: 'Community Hall, 5th Main, Defense Colony, Indiranagar',
    customerArea: 'Indiranagar',
    customerCoordinates: [12.9740, 77.6440],
    shopId: 'shop-func-1',
    shopName: 'Royal Grand Tent House & Shamiyana',
    shopPhone: '+91 99887 66554',
    shopWhatsapp: '919988766554',
    shopAddress: 'Plot 45, Old Airport Road, Kodihalli, Indiranagar',
    shopCoordinates: [12.9612, 77.6492],
    itemsText: '50x Banquet Cushioned Chairs with White Covers, 2x Industrial Mist Fans',
    itemsList: [
      { name: 'Banquet Cushioned Chairs with Covers', quantity: 50, price: 2500 },
      { name: 'Industrial Mist Fans', quantity: 2, price: 1800 }
    ],
    parcelType: 'event_equipment',
    parcelWeightEstimateKg: 120,
    deliveryNotes: 'Need mini-truck / load auto. Gate entry pass provided at security.',
    estimatedDeliveryFee: 450,
    itemSubtotal: 4300,
    status: 'accepted_by_vendor',
    timeline: [
      { status: 'inquiry_sent', label: 'Inquiry Sent on WhatsApp', time: '20 mins ago', note: 'Tent house owner discussed setup details on WhatsApp' },
      { status: 'accepted_by_vendor', label: 'Order Accepted by Vendor', time: '5 mins ago', note: 'Items loaded and ready. Waiting for delivery partner dispatch' }
    ]
  }
];
