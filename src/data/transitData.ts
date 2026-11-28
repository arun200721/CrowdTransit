export interface Stop {
  id: string;
  name: string;
  tamilName?: string;
  names: {
    en: string;
    ta: string;
    hi: string;
    ml: string;
    te: string;
  };
  lat: number;
  lng: number;
  landmark: string;
}

export interface TransitRoute {
  id: string;
  number: string;
  name: string;
  names: {
    en: string;
    ta: string;
    hi: string;
    ml: string;
    te: string;
  };
  via: string;
  color: string;
  origin: string;
  destination: string;
  frequencyMinutes: number;
  stopIds: string[];
}

export interface TripSchedule {
  tripId: string;
  routeId: string;
  departureTime: string;
  estimatedArrival: string;
  direction: string;
  initialStatus: 'live' | 'scheduled' | 'delayed' | 'completed';
  busRegNo?: string;
}

export interface RiderReport {
  sharingId: string;
  consent: boolean;
  routeId: string;
  fromStopId: string;
  toStopId: string;
  tripId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  timestamp: number;
}

export interface AggregatedTripLocation {
  tripId: string;
  routeId: string;
  status: 'live' | 'unavailable' | 'scheduled';
  position: {
    lat: number;
    lng: number;
  } | null;
  accuracyM?: number;
  activeRiderReports: number;
  updatedAt: string | null;
  ageSeconds?: number;
  nearestStopId?: string;
  speedKmh?: number;
  crowdsourceConfidence: 'single_rider' | 'multiple_verified' | 'none';
}

export interface BusTicket {
  ticketId: string;
  tripId: string;
  routeId: string;
  routeNumber: string;
  originStopId: string;
  originStopName: string;
  destStopId: string;
  destStopName: string;
  departureTime: string;
  adults: number;
  children: number;
  seniors: number;
  totalPassengers: number;
  totalFare: number;
  paymentMethod: 'upi' | 'card' | 'cash';
  bookingTime: string;
  validUntil: string;
  qrPayload: string;
  status: 'active' | 'used' | 'expired';
  busRegNo?: string;
  seniorSeatReserved?: boolean;
  seniorSeatNumbers?: string[];
}

export const STOPS: Record<string, Stop> = {
  periyar: {
    id: 'periyar',
    name: 'Periyar Central Bus Stand',
    tamilName: 'பெரியார் பேருந்து நிலையம்',
    names: {
      en: 'Periyar Central Bus Stand',
      ta: 'பெரியார் பேருந்து நிலையம்',
      hi: 'पेरियार सेंट्रल बस स्टैंड',
      ml: 'പെരിയാർ സെൻട്രൽ ബസ് സ്റ്റാൻഡ്',
      te: 'పెరియార్ సెంట్రల్ బస్ స్టాండ్',
    },
    lat: 9.9178,
    lng: 78.1132,
    landmark: 'Opposite Madurai Junction Railway Station',
  },
  simmakkal: {
    id: 'simmakkal',
    name: 'Simmakkal Circle',
    tamilName: 'சிம்மக்கல்',
    names: {
      en: 'Simmakkal Circle',
      ta: 'சிம்மக்கல் சந்திப்பு',
      hi: 'सिम्मक्कल सर्कल',
      ml: 'സിമ്മക്കൽ സർക്കിൾ',
      te: 'సిమ్మక్కల్ సర్కిల్',
    },
    lat: 9.9272,
    lng: 78.1198,
    landmark: 'Vaigai River North Bank Junction',
  },
  goripalayam: {
    id: 'goripalayam',
    name: 'Goripalayam Junction',
    tamilName: 'கோரிப்பாளையம்',
    names: {
      en: 'Goripalayam Junction',
      ta: 'கோரிப்பாளையம் சந்திப்பு',
      hi: 'गोरीपलायम जंक्शन',
      ml: 'ഗോരിപാളയം ജംഗ്ഷൻ',
      te: 'గోరిపాళయం జంక్షన్',
    },
    lat: 9.9328,
    lng: 78.1305,
    landmark: 'Thevar Statue & American College side',
  },
  tallakulam: {
    id: 'tallakulam',
    name: 'Tallakulam / Tamukkam Ground',
    tamilName: 'தல்லாகுளம்',
    names: {
      en: 'Tallakulam / Tamukkam',
      ta: 'தல்லாகுளம் / தமுக்கம்',
      hi: 'तल्लाकुलम / तमुक्कम ग्राउंड',
      ml: 'തല്ലാക്കുളം / തമുക്കം ഗ്രൗണ്ട്',
      te: 'తల్లాకుళం / తముక్కం గ్రౌండ్',
    },
    lat: 9.9360,
    lng: 78.1374,
    landmark: 'Gandhi Memorial Museum Road',
  },
  k_pudur: {
    id: 'k_pudur',
    name: 'K.Pudur Bus Terminal',
    tamilName: 'கே.புதூர்',
    names: {
      en: 'K.Pudur Bus Terminal',
      ta: 'கே.புதூர் பேருந்து நிலையம்',
      hi: 'के.पुदूर बस टर्मिनल',
      ml: 'കെ.പുതൂർ ബസ് ടെർമിനൽ',
      te: 'కె.పుదూర్ బస్ టెర్మినల్',
    },
    lat: 9.9405,
    lng: 78.1460,
    landmark: 'Alagar Kovil Road / Industrial Estate',
  },
  mattuthavani: {
    id: 'mattuthavani',
    name: 'Mattuthavani Integrated Bus Stand (MIBT)',
    tamilName: 'மாட்டுத்தாவணி பேருந்து நிலையம்',
    names: {
      en: 'Mattuthavani Integrated Bus Stand (MIBT)',
      ta: 'மாட்டுத்தாவணி பேருந்து நிலையம் (MIBT)',
      hi: 'मट्टुथावनी बस स्टैंड (MIBT)',
      ml: 'മാട്ടുത്താവണി ബസ് സ്റ്റാൻഡ് (MIBT)',
      te: 'మట్టుతావణి బస్ స్టాండ్ (MIBT)',
    },
    lat: 9.9431,
    lng: 78.1565,
    landmark: 'Madurai Integrated Bus Terminus',
  },
  arappalayam: {
    id: 'arappalayam',
    name: 'Arappalayam Bus Stand',
    tamilName: 'ஆரப்பாளையம்',
    names: {
      en: 'Arappalayam Bus Stand',
      ta: 'ஆரப்பாளையம் பேருந்து நிலையம்',
      hi: 'अराप्पलायम बस स्टैंड',
      ml: 'ആരപ്പാളയം ബസ് സ്റ്റാൻഡ്',
      te: 'అరప్పాలయం బస్ స్టాండ్',
    },
    lat: 9.9295,
    lng: 78.1065,
    landmark: 'Dindigul & Coimbatore side bus terminus',
  },
  teppakulam: {
    id: 'teppakulam',
    name: 'Mariamman Teppakulam',
    tamilName: 'தெப்பக்குளம்',
    names: {
      en: 'Mariamman Teppakulam',
      ta: 'மாரியம்மன் தெப்பக்குளம்',
      hi: 'मरियम्मन तेप्पाकुलम',
      ml: 'മരിയമ്മൻ തെപ്പക്കുളം',
      te: 'మరియమ్మన్ తెప్పకుళం',
    },
    lat: 9.9142,
    lng: 78.1481,
    landmark: 'Historic Vandiyur Lake Temple Tank',
  },
  anna_nagar: {
    id: 'anna_nagar',
    name: 'Anna Nagar 80 Feet Road',
    tamilName: 'அண்ணா நகர்',
    names: {
      en: 'Anna Nagar 80 Feet Road',
      ta: 'அண்ணா நகர் 80 அடி ரோடு',
      hi: 'अन्ना नगर 80 फीट रोड',
      ml: 'അണ്ണാ നഗർ 80 അടി റോഡ്',
      te: 'అన్నా నగర్ 80 అడుగుల రోడ్డు',
    },
    lat: 9.9238,
    lng: 78.1539,
    landmark: 'Near Apollo Hospital junction',
  },
  thiruparankundram: {
    id: 'thiruparankundram',
    name: 'Thiruparankundram Arch Stop',
    tamilName: 'திருப்பரங்குன்றம்',
    names: {
      en: 'Thiruparankundram Arch Stop',
      ta: 'திருப்பரங்குன்றம் வளைவு',
      hi: 'तिरुपरनकुंद्रम आर्च स्टॉप',
      ml: 'തിരുപ്പരൻകുണ്ട്രം ആർച്ച് സ്റ്റോപ്പ്',
      te: 'తిరుపరంకుండ్రం ఆర్చ్ స్టాప్',
    },
    lat: 9.8821,
    lng: 78.0716,
    landmark: 'Subramanya Swamy Temple foothill',
  },
  tirunagar: {
    id: 'tirunagar',
    name: 'Tirunagar 3rd Stop',
    tamilName: 'திருநகர்',
    names: {
      en: 'Tirunagar 3rd Stop',
      ta: 'திருநகர் 3-வது நிறுத்தம்',
      hi: 'तिरुनागर तीसरा स्टॉप',
      ml: 'തിരുനഗർ മൂന്നാം സ്റ്റോപ്പ്',
      te: 'తిరునగర్ 3వ స్టాప్',
    },
    lat: 9.8665,
    lng: 78.0581,
    landmark: 'Madurai South Residential Corridor',
  },
};

export const ROUTES: TransitRoute[] = [
  {
    id: 'route-77',
    number: '77',
    name: 'Periyar ⇄ Mattuthavani',
    names: {
      en: 'Periyar ⇄ Mattuthavani',
      ta: 'பெரியார் ⇄ மாட்டுத்தாவணி',
      hi: 'पेरियार ⇄ मट्टुथावनी',
      ml: 'പെരിയാർ ⇄ മാട്ടുത്താവണി',
      te: 'పెరియార్ ⇄ మట్టుతావణి',
    },
    via: 'via Simmakkal, Goripalayam & Tallakulam',
    color: '#059669', // Emerald
    origin: 'Periyar Bus Stand',
    destination: 'Mattuthavani MIBT',
    frequencyMinutes: 10,
    stopIds: ['periyar', 'simmakkal', 'goripalayam', 'tallakulam', 'k_pudur', 'mattuthavani'],
  },
  {
    id: 'route-3',
    number: '3',
    name: 'Periyar ⇄ Mattuthavani Express',
    names: {
      en: 'Periyar ⇄ Mattuthavani Express',
      ta: 'பெரியார் ⇄ மாட்டுத்தாவணி எக்ஸ்பிரஸ்',
      hi: 'पेरियार ⇄ मट्टुथावनी एक्सप्रेस',
      ml: 'പെരിയാർ ⇄ മാട്ടുത്താവണി എക്സ്പ്രസ്സ്',
      te: 'పెరియార్ ⇄ మట్టుతావణి ఎక్స్‌ప్రెస్',
    },
    via: 'Direct bypass via North Vaigai & Goripalayam',
    color: '#2563eb', // Blue
    origin: 'Periyar Bus Stand',
    destination: 'Mattuthavani MIBT',
    frequencyMinutes: 15,
    stopIds: ['periyar', 'simmakkal', 'goripalayam', 'mattuthavani'],
  },
  {
    id: 'route-48',
    number: '48',
    name: 'Arappalayam ⇄ Tirunagar',
    names: {
      en: 'Arappalayam ⇄ Tirunagar',
      ta: 'ஆரப்பாளையம் ⇄ திருநகர்',
      hi: 'अराप्पलायम ⇄ तिरुनागर',
      ml: 'ആരപ്പാളയം ⇄ തിരുനഗർ',
      te: 'అరప్పాలయం ⇄ తిరునగర్',
    },
    via: 'via Periyar, Teppakulam & Thiruparankundram',
    color: '#d97706', // Amber
    origin: 'Arappalayam Bus Stand',
    destination: 'Tirunagar 3rd Stop',
    frequencyMinutes: 12,
    stopIds: ['arappalayam', 'periyar', 'teppakulam', 'thiruparankundram', 'tirunagar'],
  },
  {
    id: 'route-23',
    number: '23',
    name: 'Periyar ⇄ Anna Nagar',
    names: {
      en: 'Periyar ⇄ Anna Nagar',
      ta: 'பெரியார் ⇄ அண்ணா நகர்',
      hi: 'पेरियार ⇄ अन्ना नगर',
      ml: 'പെരിയാർ ⇄ അണ്ണാ നഗർ',
      te: 'పెరియార్ ⇄ అన్నా నగర్',
    },
    via: 'via Simmakkal & Teppakulam Roundabout',
    color: '#7c3aed', // Purple
    origin: 'Periyar Bus Stand',
    destination: 'Anna Nagar 80ft Rd',
    frequencyMinutes: 15,
    stopIds: ['periyar', 'simmakkal', 'teppakulam', 'anna_nagar'],
  },
];

export const TRIPS: TripSchedule[] = [
  {
    tripId: 'trip-77-0830',
    routeId: 'route-77',
    departureTime: '08:30 AM',
    estimatedArrival: '09:12 AM',
    direction: 'Periyar → Mattuthavani',
    initialStatus: 'live',
    busRegNo: 'TN 58 N 2489',
  },
  {
    tripId: 'trip-77-0915',
    routeId: 'route-77',
    departureTime: '09:15 AM',
    estimatedArrival: '09:55 AM',
    direction: 'Periyar → Mattuthavani',
    initialStatus: 'live',
    busRegNo: 'TN 58 N 3102',
  },
  {
    tripId: 'trip-77-1000',
    routeId: 'route-77',
    departureTime: '10:00 AM',
    estimatedArrival: '10:40 AM',
    direction: 'Periyar → Mattuthavani',
    initialStatus: 'scheduled',
    busRegNo: 'TN 58 N 1944',
  },
  {
    tripId: 'trip-3-0845',
    routeId: 'route-3',
    departureTime: '08:45 AM',
    estimatedArrival: '09:20 AM',
    direction: 'Periyar → Mattuthavani Express',
    initialStatus: 'live',
    busRegNo: 'TN 58 N 2811',
  },
  {
    tripId: 'trip-3-0930',
    routeId: 'route-3',
    departureTime: '09:30 AM',
    estimatedArrival: '10:05 AM',
    direction: 'Periyar → Mattuthavani Express',
    initialStatus: 'scheduled',
    busRegNo: 'TN 58 N 2890',
  },
  {
    tripId: 'trip-48-0850',
    routeId: 'route-48',
    departureTime: '08:50 AM',
    estimatedArrival: '09:42 AM',
    direction: 'Arappalayam → Tirunagar',
    initialStatus: 'live',
    busRegNo: 'TN 58 N 4018',
  },
  {
    tripId: 'trip-48-0940',
    routeId: 'route-48',
    departureTime: '09:40 AM',
    estimatedArrival: '10:30 AM',
    direction: 'Arappalayam → Tirunagar',
    initialStatus: 'scheduled',
    busRegNo: 'TN 58 N 4099',
  },
  {
    tripId: 'trip-23-0910',
    routeId: 'route-23',
    departureTime: '09:10 AM',
    estimatedArrival: '09:45 AM',
    direction: 'Periyar → Anna Nagar',
    initialStatus: 'live',
    busRegNo: 'TN 58 N 1776',
  },
];
