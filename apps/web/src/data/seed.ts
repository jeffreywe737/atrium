// @ts-nocheck -- sample data; its exports are typed below (Listing, Advertiser). Real data comes from the database.
import type { Listing, Advertiser } from '../domain/types';
/* Atrium demo data — every listing, agent, owner, price, metric and verification below is SAMPLE
   content for the prototype. Nothing here describes a real property or a real person. */
  // region (governorate), district (caza), city, neighbourhood, lat, lng
  const PLACES = [
    ['Beirut', 'Beirut', 'Beirut', 'Downtown', 33.8965, 35.5050],
    ['Beirut', 'Beirut', 'Beirut', 'Achrafieh', 33.8875, 35.5215],
    ['Beirut', 'Beirut', 'Beirut', 'Sursock', 33.8920, 35.5185],
    ['Beirut', 'Beirut', 'Beirut', 'Gemmayzeh', 33.8955, 35.5140],
    ['Beirut', 'Beirut', 'Beirut', 'Mar Mikhael', 33.8975, 35.5245],
    ['Beirut', 'Beirut', 'Beirut', 'Hamra', 33.8960, 35.4820],
    ['Beirut', 'Beirut', 'Beirut', 'Ras Beirut', 33.9010, 35.4760],
    ['Beirut', 'Beirut', 'Beirut', 'Verdun', 33.8830, 35.4840],
    ['Beirut', 'Beirut', 'Beirut', 'Badaro', 33.8735, 35.5135],
    ['Mount Lebanon', 'Metn', 'Rabieh', 'Rabieh Heights', 33.9250, 35.5900],
    ['Mount Lebanon', 'Metn', 'Broummana', 'Pine Ridge', 33.8820, 35.6200],
    ['Mount Lebanon', 'Metn', 'Dbayeh', 'Waterfront City', 33.9370, 35.5850],
    ['Mount Lebanon', 'Metn', 'Bikfaya', 'Village Centre', 33.9220, 35.6800],
    ['Mount Lebanon', 'Baabda', 'Baabda', 'Baabda Heights', 33.8340, 35.5440],
    ['Mount Lebanon', 'Baabda', 'Yarzeh', 'Embassy Hill', 33.8440, 35.5530],
    ['Mount Lebanon', 'Baabda', 'Hazmieh', 'Mar Takla', 33.8560, 35.5380],
    ['Keserwan-Jbeil', 'Keserwan', 'Jounieh', 'Kaslik', 33.9670, 35.6100],
    ['Keserwan-Jbeil', 'Keserwan', 'Jounieh', 'Sahel Alma', 33.9800, 35.6250],
    ['Keserwan-Jbeil', 'Keserwan', 'Kfardebian', 'Faqra', 34.0000, 35.8100],
    ['Keserwan-Jbeil', 'Jbeil', 'Byblos', 'Old Town', 34.1210, 35.6480],
    ['Keserwan-Jbeil', 'Jbeil', 'Byblos', 'Blat', 34.1330, 35.6610],
    ['North', 'Batroun', 'Batroun', 'Old Town', 34.2550, 35.6580],
    ['North', 'Batroun', 'Kfarabida', 'Kfarabida', 34.2290, 35.6560],
    ['South', 'Saida', 'Saida', 'Corniche', 33.5630, 35.3710],
  ].map(([region, district, city, hood, lat, lng]) => ({ region, district, city, hood, lat, lng }));

  const ORIGINS = [
    { id: 'downtown', label: 'Downtown Beirut', lat: 33.8965, lng: 35.5050 },
    { id: 'achrafieh', label: 'Achrafieh', lat: 33.8875, lng: 35.5215 },
    { id: 'jounieh', label: 'Jounieh', lat: 33.9800, lng: 35.6180 },
    { id: 'byblos', label: 'Byblos', lat: 34.1210, lng: 35.6480 },
    { id: 'baabda', label: 'Baabda', lat: 33.8340, lng: 35.5440 },
    { id: 'aub', label: 'AUB Campus, Hamra', lat: 33.9000, lng: 35.4800 },
  ];

  // Agency agents. respRate = % of enquiries answered, respHrs = median first reply, lastActive = hours ago. All simulated.
  const AGENTS = [
    { id: 'a1', kind: 'agent', name: 'Nour Khalil', agency: 'Cedar & Stone Realty', phone: '+961 70 412 118', email: 'nour@cedarstone.example', years: 11, deals: 214, langs: ['Arabic', 'English', 'French'], tone: '#4b5bd6', verified: true, respRate: 96, respHrs: 0.8, lastActive: 2, joined: 2021 },
    { id: 'a2', kind: 'agent', name: 'Karim Saad', agency: 'Litoral Estates', phone: '+961 71 220 974', email: 'karim@litoral.example', years: 7, deals: 132, langs: ['Arabic', 'English'], tone: '#2f7f86', verified: true, respRate: 88, respHrs: 3, lastActive: 6, joined: 2022 },
    { id: 'a3', kind: 'agent', name: 'Lea Farah', agency: 'Maison Levant', phone: '+961 76 851 302', email: 'lea@maisonlevant.example', years: 14, deals: 301, langs: ['Arabic', 'French', 'English'], tone: '#8b5a9b', verified: true, respRate: 98, respHrs: 0.5, lastActive: 1, joined: 2020 },
    { id: 'a4', kind: 'agent', name: 'Rami Aoun', agency: 'Highland Homes', phone: '+961 03 667 450', email: 'rami@highland.example', years: 9, deals: 168, langs: ['Arabic', 'English'], tone: '#6d7480', verified: false, respRate: 71, respHrs: 9, lastActive: 52, joined: 2023 },
    { id: 'a5', kind: 'agent', name: 'Yasmine Haddad', agency: 'Cedar & Stone Realty', phone: '+961 70 903 561', email: 'yasmine@cedarstone.example', years: 5, deals: 88, langs: ['Arabic', 'English', 'Spanish'], tone: '#b5643c', verified: true, respRate: 92, respHrs: 2, lastActive: 4, joined: 2022 },
    { id: 'a6', kind: 'agent', name: 'Ziad Khoury', agency: 'Badaro Commercial Partners', phone: '+961 81 330 207', email: 'ziad@badarocp.example', years: 12, deals: 96, langs: ['Arabic', 'English', 'French'], tone: '#3c6b4a', verified: true, respRate: 90, respHrs: 4, lastActive: 10, joined: 2021 },
  ];
  // Private owners advertising their own property.
  const OWNERS = [
    { id: 'o1', kind: 'owner', name: 'Georges Nassar', phone: '+961 70 118 442', email: 'georges.n@mail.example', langs: ['Arabic', 'French'], tone: '#7a6a4f', verified: true, respRate: 83, respHrs: 6, lastActive: 20, joined: 2025 },
    { id: 'o2', kind: 'owner', name: 'Rania Chidiac', phone: '+961 71 905 316', email: 'rania.c@mail.example', langs: ['Arabic', 'English'], tone: '#a0506a', verified: true, respRate: 94, respHrs: 1.5, lastActive: 3, joined: 2024 },
    { id: 'o3', kind: 'owner', name: 'Hadi Mansour', phone: '+961 76 442 019', email: 'hadi.m@mail.example', langs: ['Arabic', 'English'], tone: '#45618a', verified: false, respRate: 64, respHrs: 14, lastActive: 70, joined: 2025 },
    { id: 'o4', kind: 'owner', name: 'Carla Abi Nader', phone: '+961 03 210 877', email: 'carla.an@mail.example', langs: ['Arabic', 'English', 'French'], tone: '#5f7d6b', verified: true, respRate: 90, respHrs: 2.5, lastActive: 8, joined: 2024 },
  ];

  const place = (city, hood) => PLACES.find(p => p.city === city && p.hood === hood);

  /* id, title, type, deal, price, city, hood, beds, baths, size, plot, year, floor,
     added (days ago), confirmed (days ago), status, tour, featured, coast, advertiser, street,
     furnished (F/S/U), features (b balcony, g garden, p pool, s sea view, G generator 24/7, P parking, e elevator),
     verification (I identity, V visited, A availability, D documents) */
  const RAW = [
    ['p01', 'Marina Crown Penthouse', 'Penthouse', 'buy', 3450000, 'Beirut', 'Downtown', 4, 5, 420, 0, 2019, 24, 3, 1, 'available', true, true, true, 'a3', 'Park Avenue, Zaitunay Bay', 'S', 'bpsGPe', 'IVAD'],
    ['p02', 'Sursock Garden Residence', 'Apartment', 'buy', 640000, 'Beirut', 'Achrafieh', 3, 3, 210, 0, 2016, 6, 19, 2, 'available', true, true, false, 'a1', 'Rue Abdel Wahab El Inglizi', 'U', 'bGPe', 'IVA'],
    ['p03', 'Gemmayzeh Loft with Terrace', 'Apartment', 'rent', 2400, 'Beirut', 'Gemmayzeh', 2, 2, 135, 0, 1958, 3, 1, 1, 'available', true, false, false, 'a5', 'Rue Gouraud 41', 'F', 'bG', 'IVA'],
    ['p04', 'Mar Mikhael Studio Plus', 'Apartment', 'rent', 1350, 'Beirut', 'Mar Mikhael', 1, 1, 78, 0, 2012, 2, 34, 3, 'rented', false, false, false, 'a5', 'Armenia Street 112', 'F', 'Ge', 'IA'],
    ['p05', 'Hamra Classic Two-Bedroom', 'Apartment', 'buy', 295000, 'Beirut', 'Hamra', 2, 1, 112, 0, 1972, 5, 22, 4, 'under-offer', false, false, false, 'o1', 'Makdessi Street 18', 'U', 'be', 'IA'],
    ['p06', 'Ras Beirut Sea-View Penthouse', 'Penthouse', 'rent', 8500, 'Beirut', 'Ras Beirut', 3, 4, 310, 0, 2021, 18, 6, 2, 'available', true, true, true, 'a2', 'Manara Corniche', 'F', 'bpsGPe', 'IVA'],
    ['p07', 'Rabieh Hillside Villa', 'Villa', 'buy', 2850000, 'Rabieh', 'Rabieh Heights', 5, 6, 650, 1400, 2018, 0, 12, 5, 'available', true, true, false, 'a3', 'Rabieh Main Road, Block C', 'S', 'gpsGP', 'IVAD'],
    ['p08', 'Broummana Pine House', 'House', 'buy', 1150000, 'Broummana', 'Pine Ridge', 4, 3, 340, 900, 2014, 0, 41, 9, 'available', true, false, false, 'a4', 'Chemin des Pins 7', 'S', 'gGP', 'I'],
    ['p09', 'Faqra Ski Chalet Villa', 'Villa', 'rent', 6200, 'Kfardebian', 'Faqra', 4, 4, 380, 1100, 2010, 0, 2, 2, 'available', true, false, false, 'a4', 'Faqra Club Road', 'F', 'gpGP', 'IA'],
    ['p10', 'Kfarabida Sea-Facing Plot', 'Land', 'buy', 780000, 'Kfarabida', 'Kfarabida', 0, 0, 2600, 2600, 0, 0, 27, 12, 'available', false, false, true, 'a2', 'Coastal Road, Lot 412', 'U', 's', 'IVD'],
    ['p11', 'Kaslik Bayfront Apartment', 'Apartment', 'buy', 410000, 'Jounieh', 'Kaslik', 3, 2, 175, 0, 2017, 9, 30, 3, 'available', true, false, true, 'a1', 'Kaslik Seaside Drive 9', 'U', 'bpsGPe', 'IVA'],
    ['p12', 'Byblos Stone House', 'House', 'rent', 3100, 'Byblos', 'Old Town', 3, 2, 220, 400, 1932, 0, 5, 1, 'available', true, true, true, 'a3', 'Souk Lane 3', 'F', 'gsG', 'IVAD'],
    ['p13', 'Batroun Olive Grove Villa', 'Villa', 'buy', 1950000, 'Batroun', 'Old Town', 5, 5, 520, 1800, 2020, 0, 33, 6, 'available', true, false, true, 'a2', 'Phoenician Wall Road', 'U', 'gpsGP', 'IVA'],
    ['p14', 'Dbayeh Waterfront Residence', 'Apartment', 'rent', 2900, 'Dbayeh', 'Waterfront City', 2, 2, 150, 0, 2022, 11, 0, 0, 'available', true, false, true, 'a1', 'Waterfront City, Block W3', 'F', 'bpsGPe', 'IA'],
    ['p15', 'Baabda Panorama Land', 'Land', 'buy', 520000, 'Baabda', 'Baabda Heights', 0, 0, 1800, 1800, 0, 0, 41, 38, 'available', false, false, false, 'a4', 'Presidential Road, Lot 88', 'U', 's', ''],
    ['p16', 'Saida Corniche Family House', 'House', 'buy', 460000, 'Saida', 'Corniche', 4, 3, 280, 500, 2008, 0, 15, 15, 'available', false, false, true, 'o3', 'Riad El Solh Street 44', 'S', 'gsP', ''],
    ['p17', 'Yarzeh Quiet Apartment', 'Apartment', 'buy', 335000, 'Yarzeh', 'Embassy Hill', 3, 2, 160, 0, 2011, 4, 52, 10, 'sold', false, false, false, 'a4', 'Embassy Road 21', 'U', 'bGPe', 'I'],
    ['p18', 'Blat Skyline Penthouse', 'Penthouse', 'buy', 1280000, 'Byblos', 'Blat', 4, 4, 300, 0, 2023, 10, 1, 1, 'available', true, true, true, 'a3', 'Blat Heights Tower', 'U', 'bsGPe', 'IVA'],
    ['p19', 'Sursock Heritage Flat', 'Apartment', 'rent', 1800, 'Beirut', 'Sursock', 2, 2, 120, 0, 1965, 2, 11, 4, 'available', true, false, false, 'a1', 'Rue Sursock 27', 'S', 'bG', 'IA'],
    ['p20', 'Faqra Alpine Plot', 'Land', 'buy', 1350000, 'Kfardebian', 'Faqra', 0, 0, 3200, 3200, 0, 0, 60, 45, 'under-offer', false, false, false, 'a4', 'Faqra Upper Ridge, Lot 7', 'U', '', 'I'],
    ['p21', 'Verdun Family Apartment', 'Apartment', 'buy', 520000, 'Beirut', 'Verdun', 3, 3, 190, 0, 2015, 7, 8, 2, 'available', true, false, false, 'a5', 'Rachid Karame Street 60', 'U', 'bGPe', 'IVA'],
    ['p22', 'Badaro Corner Retail Unit', 'Commercial', 'rent', 3500, 'Beirut', 'Badaro', 0, 1, 140, 0, 2009, 0, 9, 3, 'available', false, false, false, 'a6', 'Badaro Main Street 14', 'U', 'G', 'IVA'],
    ['p23', 'Hazmieh Office Floor', 'Commercial', 'buy', 690000, 'Hazmieh', 'Mar Takla', 0, 2, 320, 0, 2016, 5, 26, 7, 'available', false, false, false, 'a6', 'Mar Takla Highway, Centre B', 'U', 'GPe', 'IVD'],
    ['p24', 'Bikfaya Stone Family House', 'House', 'buy', 690000, 'Bikfaya', 'Village Centre', 4, 3, 300, 700, 1998, 0, 14, 4, 'available', true, false, false, 'o3', 'Saydeh Square Road 3', 'S', 'gGP', 'I'],
    ['p25', 'Sahel Alma Bay-View Apartment', 'Apartment', 'rent', 1100, 'Jounieh', 'Sahel Alma', 2, 2, 130, 0, 2010, 6, 4, 1, 'available', false, false, true, 'o2', 'Sahel Alma Main Road 77', 'S', 'bsGPe', 'IA'],
    ['p26', 'Sursock Two-Bedroom with Balcony', 'Apartment', 'rent', 1750, 'Beirut', 'Sursock', 2, 2, 122, 0, 1966, 2, 3, 3, 'available', false, false, false, 'o2', 'Rue Sursock 29', 'S', 'bG', 'I'],
    ['p27', 'Mar Mikhael Café Space', 'Commercial', 'rent', 2800, 'Beirut', 'Mar Mikhael', 0, 1, 95, 0, 1950, 0, 18, 18, 'available', false, false, false, 'a6', 'Armenia Street 140', 'U', 'G', 'I'],
    ['p28', 'Ras Beirut Compact Studio', 'Apartment', 'rent', 950, 'Beirut', 'Ras Beirut', 1, 1, 55, 0, 2005, 3, 47, 30, 'rented', false, false, true, 'o4', 'Bliss Street 210', 'F', 'Ge', 'I'],
    ['p29', 'Batroun Seaside Apartment', 'Apartment', 'buy', 245000, 'Batroun', 'Old Town', 2, 2, 115, 0, 2019, 2, 7, 2, 'available', true, false, true, 'o4', 'Makaad El Mir Street 5', 'F', 'bsGP', 'IA'],
    ['p30', 'Gemmayzeh Heritage Duplex', 'Apartment', 'buy', 485000, 'Beirut', 'Gemmayzeh', 3, 2, 180, 0, 1938, 4, 2, 2, 'available', true, true, false, 'a1', 'Pasteur Street 22', 'S', 'bGe', 'IVA'],
  ];

  const DESC = {
    p01: 'A full-floor penthouse crowning one of Downtown’s most sought-after towers. Floor-to-ceiling glazing frames the marina and the Mediterranean on three sides, while a 90 m² wraparound terrace extends the living space outdoors. Finishes include Italian oak floors, a Boffi kitchen and a private elevator lobby.',
    p02: 'A bright corner residence on a tree-lined street a short walk from the Sursock Museum. The layout separates a generous reception and dining wing from three quiet bedrooms, each with its own bathroom. Renovated in 2023 with new joinery, underfloor heating and a sheltered balcony overlooking the gardens.',
    p03: 'High ceilings, original arched windows and polished concrete floors define this loft in a restored 1950s building. A private roof terrace looks over the Gemmayzeh stairs. Fully furnished, with fibre internet and 24-hour generator coverage included in the rent.',
    p04: 'A compact, well-planned one-bedroom in the heart of Mar Mikhael’s gallery and café district. A sliding partition opens the bedroom to the living area, and a built-in desk makes it ideal for remote work. Walking distance to Charles Helou and the port promenade.',
    p05: 'A classic Hamra apartment with solid stone walls, a deep balcony and a practical two-bedroom plan. Steps from AUB, cafés and Hamra Street. Sold directly by the owner and priced to allow a light renovation.',
    p06: 'A duplex penthouse above the Manara corniche with uninterrupted sunset views. The upper level opens onto a private plunge pool and outdoor kitchen. Delivered fully furnished by a local design studio; building amenities include a gym, concierge and two parking spaces.',
    p07: 'A contemporary villa set on a 1,400 m² landscaped plot with views across the Metn to the sea. The ground floor flows from a double-height living room to a 14-metre infinity pool. Five en-suite bedrooms, a home cinema, staff quarters and a four-car garage complete the house.',
    p08: 'A warm, timber-and-stone family house surrounded by umbrella pines. The open kitchen and dining room open onto a stone terrace with a wood-fired oven. Four bedrooms upstairs, a fireplace lounge and a mature garden make it a true year-round mountain home.',
    p09: 'A ski-in chalet villa inside the gated Faqra Club, minutes from the lifts. Exposed beams, a central fireplace and a heated boot room make winter stays effortless, while summer brings the club’s pools and tennis courts. Available for seasonal or annual lease.',
    p10: 'A rare 2,600 m² hillside plot with an open sea view over Batroun’s coastline. Zoned for residential use with an exploitation ratio suited to a boutique villa or a small cluster of houses. Road access, water and electricity are already at the boundary.',
    p11: 'A three-bedroom apartment directly overlooking Jounieh Bay, with a wide balcony for long breakfasts facing the water. The building offers a pool deck, gym and two covered parking spots. Ten minutes from Kaslik’s marina, restaurants and USEK.',
    p12: 'A restored 1930s sandstone house a few lanes from the Byblos old souk and harbour. Vaulted ceilings, cement-tile floors and a shaded courtyard garden keep the character, with a modern kitchen and bathrooms added in 2022. Let furnished.',
    p13: 'A new villa among century-old olive trees, five minutes from Batroun’s beaches and old town. Large sliding walls open the living spaces to a pool terrace and outdoor dining pavilion. Built to a high efficiency standard with solar power and rainwater collection.',
    p14: 'A modern two-bedroom in Dbayeh’s Waterfront City with direct promenade access. Smart-home controls, a fully equipped kitchen and a balcony over the marina. Residents enjoy the beach club, pools and 24/7 security.',
    p15: 'A gently sloping 1,800 m² plot in Baabda Heights with a sweeping view over Beirut and the coast. Quiet residential neighbourhood close to international schools.',
    p16: 'A spacious family house across from the Saida corniche with a walled garden and roof terrace facing the Sea Castle. Four bedrooms, a large family kitchen and a separate studio over the garage.',
    p17: 'A calm, light-filled three-bedroom in residential Yarzeh, near embassies and international schools. Double-glazed windows, a generous storage room and two parking spaces. Well maintained building with an active owners’ committee.',
    p18: 'A brand-new penthouse at the top of Blat Heights with a 70 m² terrace looking over Byblos and the sea. Four bedrooms, a family room and a chef’s kitchen with island. Delivered with smart lighting and VRV air conditioning.',
    p19: 'A characterful two-bedroom in a 1960s building on Rue Sursock, with herringbone parquet, tall double doors and a balcony over the street. Freshly painted and partly furnished.',
    p20: 'A 3,200 m² ridge plot above Faqra with views over the Keserwan valleys. Suited to a mountain retreat or a pair of chalets, with road access and a natural spring nearby.',
    p21: 'A practical three-bedroom family apartment on a quiet Verdun side street, close to schools, ABC Verdun and the Dunes. A through-plan reception gets morning and evening light, and the kitchen has a separate service balcony. Two parking spaces and a storage room in the basement.',
    p22: 'A ground-floor corner retail unit on Badaro’s main street with 14 metres of glazed frontage across two streets. Open-plan sales floor, a rear storage room and a WC. Suits a café, pharmacy, showroom or clinic reception. Generator subscription included.',
    p23: 'A full office floor in a 2016 commercial building directly on the Mar Takla highway. Currently laid out as an open-plan studio with three glass meeting rooms and a kitchenette, with raised floors and VRV air conditioning. Four dedicated parking spaces.',
    p24: 'A 1990s stone family house a short walk from Bikfaya’s main square, set in a terraced garden with fruit trees. Arched windows, a large family room with fireplace and four bedrooms upstairs. The roof was redone in 2021; some interior updating will add value.',
    p25: 'A bright two-bedroom on the Sahel Alma hillside with a wide view over Jounieh Bay. Let directly by the owner, partly furnished, with a generator subscription and one covered parking space. Ten minutes to Kaslik and the highway.',
    p26: 'A two-bedroom flat in a 1960s Sursock building with a street-facing balcony, parquet floors and high ceilings. Let directly by the owner. Bills and generator are paid separately.',
    p27: 'A street-level café or retail space on Armenia Street with an original stone arch, high ceilings and a small rear courtyard. Previously operated as a coffee bar; extraction and water connections are in place.',
    p28: 'A compact furnished studio a few minutes’ walk from AUB’s main gate, with a kitchenette and a small sea-facing window. Let directly by the owner.',
    p29: 'A recently built two-bedroom apartment a short walk from Batroun’s old town and the sea. Sold furnished, with a balcony looking toward the water, a generator connection and one parking space. A good holiday home or rental investment.',
    p30: 'A two-level apartment in a 1930s Gemmayzeh building, with a vaulted lower floor for living and dining and three bedrooms upstairs. Original cement tiles and timber shutters were kept during a 2024 restoration that replaced all wiring and plumbing.',
  };

  // Base amenities by type; flag-driven features (balcony, pool …) are added from the listing’s feature string.
  const AMEN = {
    Apartment: ['Air conditioning', 'Storage room', 'Double glazing', 'Fibre internet', 'Concierge', 'Gym'],
    Penthouse: ['Private terrace', 'Private elevator', 'Smart home', 'Air conditioning', 'Concierge', 'Gym'],
    Villa: ['Fireplace', 'Solar panels', 'Staff quarters', 'Outdoor kitchen', 'Security system', 'Underfloor heating'],
    House: ['Fireplace', 'Terrace', 'Storage', 'Solar water heating', 'Air conditioning', 'Fibre internet'],
    Land: ['Road access', 'Water at boundary', 'Electricity at boundary', 'Residential zoning', 'Survey available'],
    Commercial: ['Street frontage', 'Air conditioning', 'Fibre internet', 'Accessible entrance', 'Storage', 'Security system'],
  };
  const FLAG_LABEL = { b: 'Balcony', g: 'Garden', p: 'Swimming pool', s: 'Sea view', G: '24/7 generator', P: 'Parking', e: 'Elevator' };

  // Visual palettes for the generated photography and interiors.
  const PALETTES = [
    { facade: '#ece9e3', side: '#cfcac1', trim: '#2b2b2e', wood: '#a7774f', wall: '#efebe6', floor: '#b88f66', fabric: '#3d4656', accent: '#c9b08a' },
    { facade: '#dcd3c4', side: '#bdb3a3', trim: '#33302c', wood: '#8d6243', wall: '#ebe6df', floor: '#9b7452', fabric: '#5a6657', accent: '#d6c3a5' },
    { facade: '#c9cbc8', side: '#a7a9a6', trim: '#1f2123', wood: '#b98c62', wall: '#f1efeb', floor: '#c9a67f', fabric: '#2f3136', accent: '#9aa6b5' },
    { facade: '#f2efe9', side: '#d6d1c8', trim: '#3a3f46', wood: '#c29a6b', wall: '#e9e5de', floor: '#a98563', fabric: '#6b5a4c', accent: '#b8c2c9' },
  ];

  // Explicit listing histories (beyond "listed" and "availability confirmed", which are generated).
  const HISTORY = {
    p02: [{ d: 6, kind: 'price', from: 680000, to: 640000 }],
    p08: [{ d: 12, kind: 'price', from: 1250000, to: 1150000 }],
    p11: [{ d: 9, kind: 'price', from: 430000, to: 410000 }],
    p05: [{ d: 4, kind: 'status', text: 'Marked under offer by the owner' }],
    p04: [{ d: 3, kind: 'status', text: 'Marked rented by the agent' }],
    p17: [{ d: 10, kind: 'status', text: 'Marked sold by the agent' }],
    p28: [{ d: 30, kind: 'status', text: 'Marked rented by the owner' }],
    p20: [{ d: 20, kind: 'status', text: 'Marked under offer by the agent' }],
    p13: [{ d: 14, kind: 'photos', text: 'Photos updated' }, { d: 20, kind: 'price', from: 2100000, to: 1950000 }],
    p24: [{ d: 5, kind: 'price', from: 720000, to: 690000 }],
    p03: [{ d: 1, kind: 'photos', text: 'Virtual tour added' }],
  };
  const VER_DAYS = { I: 160, V: 21, A: 0, D: 45 };

  const PROPS = RAW.map((r, i) => {
    const [id, title, type, deal, price, city, hood, beds, baths, size, plot, year, floor, added, confirmed, status, tour, featured, coast, adv, street, furn, flags, ver] = r;
    const pl = place(city, hood);
    const f = k => flags.includes(k);
    const parkingN = !f('P') ? 0 : type === 'Villa' ? 4 : type === 'Penthouse' || type === 'Commercial' ? 2 : 1;
    const amenities = [...AMEN[type].filter((_, k) => (k + i) % 4 !== 3 || k < 3), ...[...flags].map(k => FLAG_LABEL[k]).filter(Boolean)];
    const verify = {};
    for (const k of ver) verify[{ I: 'identity', V: 'visited', A: 'availability', D: 'documents' }[k]] = k === 'A' ? confirmed : Math.min(added + 2 + (i % 5), VER_DAYS[k] + (i % 9));
    if (verify.visited != null && verify.visited > added + 3) verify.visited = Math.max(0, added - 1);
    const history = [{ d: added, kind: 'listed', text: 'Listed on Atrium' }, ...(HISTORY[id] || []), ...(confirmed < added ? [{ d: confirmed, kind: 'confirmed', text: 'Availability confirmed by the advertiser' }] : [])].sort((a, b) => b.d - a.d);
    return {
      id, title, type, deal, price, currency: 'USD', city, hood, region: pl.region, district: pl.district,
      lat: pl.lat + ((i * 37) % 9 - 4) * 0.0009, lng: pl.lng + ((i * 53) % 9 - 4) * 0.0009,
      beds, baths, size, plot, year, floor, added, confirmed, expires: Math.max(5, 90 - added), status,
      tour, featured, coast, advertiser: adv, agent: adv, street, address: `${street}, ${hood}, ${city}`,
      furnished: { F: 'furnished', S: 'semi', U: 'unfurnished' }[furn],
      balcony: f('b'), garden: f('g'), pool: f('p'), seaView: f('s'), generator: f('G'), elevator: f('e'), parking: parkingN,
      verify, history, desc: DESC[id], amenities, palette: PALETTES[i % PALETTES.length], seed: i * 7919 + 13,
      layout: type === 'Villa' || type === 'House' ? 'villa' : 'apartment', sample: true,
    };
  });


  /* Illustrative photography: free-licence Unsplash photos of real homes (unsplash.com/license).
     They are NOT photos of these sample listings; the UI labels them as illustrative. */
  const PH = {
    villa: ['1602343168117-bb8ffe3e2e9f', '1719887805632-de5be825f72b', '1745761320791-5ae142edee8c', '1613490493576-7fde63acd811', '1512917774080-9991f1c4c750', '1564013799919-ab600027ffc6', '1600596542815-ffad4c1539a9', '1580587771525-78b9dba3b914', '1678575326996-a1bf09b86158'],
    house: ['1722421492323-eaf9c401befe', '1698994705178-d244d73ea573', '1600047509807-ba8f99d2cdde', '1685514823717-7e1ff6ee0563', '1721815693498-cc28507c0ba2', '1600585154340-be6161a56a0c'],
    apt: ['1545324418-cc1a3fa10c00', '1624204386084-dd8c05e32226', '1579632652768-6cb9dcf85912', '1619994121345-b61cd610c5a6', '1592276040264-e10344a6a10e', '1610286986642-057ece0c3656', '1605267143746-999bf61d0d08', '1542309175-9b88d743f89f', '1590058582642-b130d1620a49', '1626273947634-823f04de159e', '1571236673892-13d222da2019', '1515263487990-61b07816b324'],
    pent: ['1624204386084-dd8c05e32226', '1779487552425-65861889810b', '1516501312919-d0cb0b7b60b8'],
    terrace: ['1572120360610-d971b9d7767c', '1571896349842-33c89424de2d', '1622015663381-d2e05ae91b72'],
    living: ['1600210492486-724fe5c67fb0', '1600607687939-ce8a6c25118c', '1616047006789-b7af5afb8c20', '1502672260266-1c1ef2d93688', '1522708323590-d24dbb6b0267', '1493809842364-78817add7ffb', '1560448204-e02f11c3d0e2', '1554995207-c18c203602cb', '1524758631624-e2822e304c36', '1586023492125-27b2c045efd7'],
    dining: ['1616046229478-9901c5536a45', '1725257928373-dc6d2ac7b145', '1635321350281-e2a91ecffd00', '1656402887556-e727ffe1f6d7'],
    kitchen: ['1600489000022-c2086d79f9d4', '1502005097973-6a7082348e28', '1610177534644-34d881503b83', '1592506119503-c0b18879bd5a', '1512916194211-3f2b7f5f7de3', '1663811396777-05505d999151', '1671197244266-73129c97c096', '1643034738686-d69e7bc047e1', '1759147960461-b74a7e9a75d4', '1484154218962-a197022b5858', '1643949915134-73a4c880f7c7'],
    bedroom: ['1616594039964-ae9021a400a0', '1615874959474-d609969a20ed', '1616486029423-aaa4789e8c9a', '1560185893-a55cbc8c57e8', '1595526114035-0d45ed16cfbf', '1566665797739-1674de7a421a', '1618221118493-9cfa1a1c00da', '1562438668-bcf0ca6578f0', '1598928636135-d146006ff4be', '1617098900591-3f90928e8c54', '1505691938895-1758d7feb511'],
    bath: ['1733426107854-ee00a25d72a7', '1650894622076-e09ab837c502', '1642755622932-d1e0cb783dc5', '1643949700215-e61cdca053f7', '1742134131017-44d377a611b1', '1754574741164-a41418029cfb', '1756079664354-34944e001f6d', '1744025098626-66c0b9cb1ba8', '1641870538417-c83e621d1425', '1754359667692-34308056cf0e'],
    office: ['1497366811353-6870744d04b2', '1497366754035-f200968a6e72', '1715593949273-09009558300a', '1706074793638-da28b90ea8ae', '1706074740295-d7a79c079562', '1497366412874-3415097a27e7', '1631193816258-28b44b21e78b'],
    retail: ['1441986300917-64674bd600d8', '1554118811-1e0d58224f24', '1501339847302-ac426a4a7cbb'],
    land: ['1500382017468-9049fed747ef', '1500076656116-558758c991c1', '1698994705178-d244d73ea573'],
  };
  const cursor = {}; const take = k => { const a = PH[k]; const n = cursor[k] = ((cursor[k] ?? -1) + 1); return a[n % a.length]; };
  const shotList = p => {
    const T = p.type;
    if (T === 'Land') return [['land', 'The plot'], ['land', 'Surroundings'], ['land', 'View']];
    if (T === 'Commercial') return p.size > 200 ? [['office', 'Open-plan floor'], ['office', 'Meeting room'], ['office', 'Reception'], ['office', 'Workspace']] : [['retail', 'Street frontage'], ['retail', 'Sales floor'], ['dining', 'Seating area']];
    const ext = T === 'Villa' ? 'villa' : T === 'House' ? 'house' : T === 'Penthouse' ? 'pent' : 'apt';
    return [[ext, 'Exterior'], ...(T === 'Villa' || T === 'Penthouse' || p.pool ? [['terrace', T === 'Villa' ? 'Pool terrace' : 'Terrace']] : []), ['living', 'Living room'], ['kitchen', 'Kitchen'], ...(p.beds > 2 ? [['dining', 'Dining']] : []), ['bedroom', 'Main bedroom'], ...(p.beds > 1 ? [['bedroom', 'Bedroom']] : []), ['bath', 'Bathroom']];
  };
  // 360° rooms: CC0 tonemapped panoramas from Poly Haven (polyhaven.com/license). Not photos of these listings.
  // Only panoramas verified to load (with cross-origin access) from Poly Haven are used.
  const PANO_SETS = {
    apartment: [{ entry: 'small_empty_house', living: 'lebombo', kitchen: 'kiara_interior', bedroom: 'hotel_room' }, { entry: 'small_empty_house', living: 'lebombo', kitchen: 'kiara_interior', bedroom: 'hotel_room' }],
    villa: [{ hall: 'small_empty_house', living: 'lebombo', kitchen: 'kiara_interior', bedroom: 'hotel_room' }, { hall: 'small_empty_house', living: 'lebombo', kitchen: 'kiara_interior', bedroom: 'hotel_room' }],
  };

  PROPS.forEach((p, i) => { p.gallery = shotList(p).map(([k, label]) => ({ u: take(k), label })); if (p.tour) p.panos = PANO_SETS[p.layout][i % 2]; });


  /* Lebanon-specific facts an agent gives buyers and tenants (sample values; typical market practice). */
  const VIEWS = { Beirut: 'City & sea', Metn: 'Mountain & sea', Baabda: 'City & mountain', Keserwan: 'Bay & sea', Jbeil: 'Sea', Batroun: 'Sea', Saida: 'Sea' };
  const NEARBY_BASE = { Beirut: [['school', 'International school', .8], ['hospital', 'Hospital', 1.4], ['shop', 'Supermarket', .3], ['uni', 'University', 1.6], ['beach', 'Corniche / sea', 2.1]], Metn: [['school', 'School', 1.2], ['hospital', 'Hospital', 4.5], ['shop', 'Supermarket', .9], ['uni', 'University', 6], ['beach', 'Beach', 8]], Baabda: [['school', 'International school', .9], ['hospital', 'Hospital', 2.2], ['shop', 'Supermarket', .7], ['uni', 'University', 3.5], ['beach', 'Beach', 9]], Keserwan: [['school', 'School', 1.1], ['hospital', 'Hospital', 2.4], ['shop', 'Supermarket', .6], ['uni', 'University (USEK)', 1.8], ['beach', 'Beach', 1]], Jbeil: [['school', 'School', 1.3], ['hospital', 'Hospital', 2.8], ['shop', 'Supermarket', .8], ['uni', 'University (LAU Byblos)', 3], ['beach', 'Beach', .9]], Batroun: [['school', 'School', 1.5], ['hospital', 'Hospital', 3.5], ['shop', 'Supermarket', 1], ['uni', 'University', 14], ['beach', 'Beach', .7]], Saida: [['school', 'School', .9], ['hospital', 'Hospital', 1.7], ['shop', 'Supermarket', .5], ['uni', 'University', 2.5], ['beach', 'Beach', .3]] };
  const DELIVERY = { p29: 'Q3 2027', p23: null };
  PROPS.forEach((p, i) => {
    const mountain = p.district === 'Metn' || p.city === 'Kfardebian';
    p.negotiable = i % 3 !== 1;
    p.completion = DELIVERY[p.id] ? 'under-construction' : 'ready'; p.delivery = DELIVERY[p.id] || null;
    p.payment = p.deal === 'rent' ? null : DELIVERY[p.id] ? 'Installments: 30% down, balance over 24 months' : ['Cash or bank transfer', 'Cash (USD)', 'Bank transfer', 'Cash or bank transfer'][i % 4];
    p.rentTerms = p.deal === 'rent' ? { advance: p.price > 3000 ? 6 : 3, deposit: 1, minLease: p.city === 'Kfardebian' ? 6 : 12 } : null;
    p.titleDeed = p.id === 'p16' ? 'Shares (co-owned title, 2,400 shares of 2,400 for sale)' : p.completion === 'under-construction' ? 'Title deed issued on delivery (sale contract registered)' : 'Green title deed — full ownership';
    p.view = p.seaView ? (VIEWS[p.district] || 'Sea') : mountain ? 'Mountain' : (VIEWS[p.district] || 'Open').replace(/ & sea| sea|Sea/g, '').trim() || 'Open';
    p.orientation = ['South-west', 'West', 'South', 'North-west', 'East', 'South-east'][i % 6];
    if (p.type !== 'Land') {
      p.edlHours = p.region === 'Beirut' ? 10 : mountain ? 6 : 8;
      p.genAmps = p.generator ? (p.type === 'Villa' ? 20 : p.type === 'Commercial' ? 15 : 10) : 0;
      p.genCost = p.genAmps ? Math.round(p.genAmps * 9) : 0;
      p.water = mountain ? 'Municipal + private well' : p.type === 'Villa' || p.type === 'House' ? 'Municipal + private tank' : 'Municipal + building well';
      p.heating = mountain ? 'Central heating (diesel)' : p.type === 'Villa' || p.type === 'Penthouse' ? 'VRV air conditioning' : 'Split A/C units';
      p.buildingFees = p.type === 'Villa' || p.type === 'House' ? 0 : Math.round(p.size * (p.type === 'Penthouse' ? .9 : .55) / 5) * 5;
      p.floors = p.type === 'Villa' || p.type === 'House' ? 2 : p.type === 'Commercial' ? 6 : Math.max(p.floor + (p.type === 'Penthouse' ? 0 : 3), 4);
      p.aptPerFloor = p.type === 'Apartment' ? (p.size > 160 ? 1 : 2) : null;
    }
    p.nearby = (NEARBY_BASE[p.district] || NEARBY_BASE.Beirut).map(([k, l, d], j) => ({ k, l, d: Math.round(d * (.7 + ((i * 7 + j * 3) % 7) / 10) * 10) / 10 }));
  });
  // Simulated 5-year asking-price index ($/m²) per district, for price-trend charts.
  const TREND = {}; ['Beirut', 'Metn', 'Baabda', 'Keserwan', 'Jbeil', 'Batroun', 'Saida'].forEach((d, k) => { const base = [2900, 1900, 2100, 2000, 1800, 1700, 1300][k]; TREND[d] = Array.from({ length: 21 }, (_, q) => Math.round(base * (0.9 - .04 * Math.sin(q / 3 + k) + q * (.006 + k * .0007)) / 10) * 10); });

  const TYPES = ['Apartment', 'House', 'Villa', 'Penthouse', 'Land', 'Commercial'];
const PROPS_: Listing[] = PROPS;
const AGENTS_: Advertiser[] = AGENTS;
const OWNERS_: Advertiser[] = OWNERS;
const PLACES_: any[] = PLACES;
const ORIGINS_: any[] = ORIGINS;
const AMEN_: any[] = AMEN;
const FLAG_LABEL_: Record<string, string> = FLAG_LABEL;
const PALETTES_: any = PALETTES;
const PANO_SETS_: Record<string, Record<string, string>> = PANO_SETS;
const TREND_: Record<string, number[]> = TREND;
const TYPES_: string[] = TYPES;
export { PLACES_ as PLACES, ORIGINS_ as ORIGINS, AGENTS_ as AGENTS, OWNERS_ as OWNERS, PROPS_ as PROPS, AMEN_ as AMEN, FLAG_LABEL_ as FLAG_LABEL, PALETTES_ as PALETTES, PANO_SETS_ as PANO_SETS, TREND_ as TREND, TYPES_ as TYPES };
