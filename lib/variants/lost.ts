export type LostSeed = [string, number, string, string, string];
export type LostVariant = {
  slug: string;
  title: string;
  blurb: string;
  places: string[];
  cats: string[];
  seeds: LostSeed[];
};

/** The twenty five lost and found settings, each with its own places and seeds. */
export const LOST_VARIANTS: LostVariant[] = [
  {
    slug: "library",
    title: "Central Library",
    blurb: "Reading rooms, the returns desk and the silent floor",
    places: ["Reading room, ground floor", "Returns desk", "Second floor silent zone", "Periodicals section"],
    cats: ["Wallets", "Spectacles", "Chargers", "Notebooks"],
    seeds: [
      ["Black leather wallet", 0, "black", "stitched edge, ID window", "NIAT ID card and two library slips"],
      ["Round-framed spectacles", 2, "tortoise brown", "left arm taped", "blue hard case"],
      ["65W laptop charger", 1, "white", "HP logo, cable frayed at the plug", "wrapped in a rubber band"],
    ],
  },
  {
    slug: "hostel",
    title: "Hostel Blocks",
    blurb: "Block corridors, the mess and the laundry line",
    places: ["Block A corridor", "Block B mess", "Laundry room", "Common room"],
    cats: ["Keys", "ID cards", "Towels", "Slippers"],
    seeds: [
      ["Room key with a red tag", 0, "red", "tag reads B-214", "braided lanyard attached"],
      ["Grey bath towel", 2, "grey", "name in black marker", "folded around a soap bar"],
      ["College ID card", 1, "blue", "photo corner torn", "clear plastic sleeve"],
    ],
  },
  {
    slug: "metro",
    title: "Metro Station",
    blurb: "Platform, ticket gates and the concourse",
    places: ["Platform 1", "Ticket gates", "Concourse", "Lift lobby"],
    cats: ["Cards", "Earbuds", "Umbrellas", "Phones"],
    seeds: [
      ["Metro card", 1, "yellow", "cat sticker on the back", "balance around 240 rupees"],
      ["White earbuds case", 0, "white", "lid cracked at the hinge", "one earbud inside"],
      ["Black umbrella", 2, "black", "wooden hook handle", "folded with a strap"],
    ],
  },
  {
    slug: "airport",
    title: "Airport Terminal",
    blurb: "Check-in, security and the baggage belt",
    places: ["Check-in row C", "Security tray lane", "Gate 14 seating", "Baggage belt 3"],
    cats: ["Passports", "Laptops", "Jackets", "Neck pillows"],
    seeds: [
      ["Navy passport holder", 1, "navy", "gold initials R.K.", "boarding pass tucked inside"],
      ["Grey laptop sleeve", 2, "grey", "coffee stain on one corner", "charger and a mouse inside"],
      ["Beige linen jacket", 3, "beige", "missing top button", "boarding pass in the pocket"],
    ],
  },
  {
    slug: "railway",
    title: "Railway Station",
    blurb: "Platform, sleeper coach and the cloak room",
    places: ["Platform 2", "Sleeper coach S4", "Waiting hall", "Cloak room counter"],
    cats: ["Bags", "Tickets", "Bottles", "Chargers"],
    seeds: [
      ["Blue duffel bag", 1, "blue", "airline tag still attached", "clothes and a paperback"],
      ["Steel water bottle", 0, "steel", "dent on the base", "temple sticker, half full"],
      ["Phone charger", 2, "white", "Type-C, taped joint", "coiled with a rubber band"],
    ],
  },
  {
    slug: "mall",
    title: "City Mall",
    blurb: "Atrium, food court and parking levels",
    places: ["Central atrium", "Food court", "Parking level 2", "Escalator landing"],
    cats: ["Phones", "Shopping bags", "Toys", "Jackets"],
    seeds: [
      ["Black smartphone", 1, "black", "cracked screen protector", "clear case with a photo inside"],
      ["Paper shopping bag", 0, "brown", "store stamp in green", "two shirts still tagged"],
      ["Child's toy car", 2, "red", "one wheel missing", "inside a small cloth bag"],
    ],
  },
  {
    slug: "hospital",
    title: "Hospital Block",
    blurb: "OPD, pharmacy and the ward corridors",
    places: ["OPD waiting area", "Pharmacy counter", "Ward 3 corridor", "Canteen"],
    cats: ["Reports", "Spectacles", "Hearing aids", "ID bands"],
    seeds: [
      ["Bundle of scan reports", 0, "manila", "name written in blue ink", "chest X-ray and blood work"],
      ["Reading spectacles", 1, "black", "right lens scratched", "brown case with a cloth"],
      ["Hearing aid", 2, "beige", "serial number on the inner side", "spare battery taped to it"],
    ],
  },
  {
    slug: "gym",
    title: "Fitness Centre",
    blurb: "Weights floor, locker room and the studio",
    places: ["Free weights floor", "Locker room", "Studio 2", "Pool deck"],
    cats: ["Earbuds", "Bottles", "Wraps", "Towels"],
    seeds: [
      ["Wireless earbuds", 1, "black", "charging case lid loose", "one bud and a short cable"],
      ["Shaker bottle", 0, "green", "name in white marker", "half full of a protein shake"],
      ["Wrist wraps", 2, "black", "velcro frayed at the end", "rolled inside a towel"],
    ],
  },
  {
    slug: "beach",
    title: "Beach Front",
    blurb: "Shoreline, shacks and the lifeguard tower",
    places: ["Shoreline near tower 2", "Shack row", "Lifeguard tower", "Changing rooms"],
    cats: ["Slippers", "Sunglasses", "Towels", "Keys"],
    seeds: [
      ["Rubber slippers", 0, "blue", "one strap mended with thread", "left at the water line"],
      ["Sunglasses", 1, "black", "scratch across the left lens", "folded in a cloth pouch"],
      ["Car key", 2, "black", "keyring with a bottle opener", "single key, no fob"],
    ],
  },
  {
    slug: "festival",
    title: "Music Festival",
    blurb: "Main stage, food stalls and the camping field",
    places: ["Main stage front", "Food stall row", "Camping field", "Gate 3"],
    cats: ["Phones", "Wristbands", "Bags", "Jackets"],
    seeds: [
      ["Smartphone", 0, "graphite", "cracked back corner", "clear case with a bus ticket"],
      ["Festival wristband", 3, "orange", "number 04412", "cut strap, kept as a souvenir"],
      ["Canvas tote bag", 2, "cream", "band logo printed on it", "water bottle and a rain jacket"],
    ],
  },
  {
    slug: "office",
    title: "Office Floor",
    blurb: "Reception, meeting rooms and the pantry",
    places: ["Reception desk", "Meeting room Neem", "Pantry", "Basement parking"],
    cats: ["Badges", "Laptops", "Chargers", "Umbrellas"],
    seeds: [
      ["Access badge", 0, "white", "photo worn at the corner", "lanyard with a team pin"],
      ["Laptop charger", 1, "black", "Dell barrel plug", "cable tie wrapped around it"],
      ["Folding umbrella", 2, "navy", "one broken rib", "drip sleeve still on"],
    ],
  },
  {
    slug: "school",
    title: "School Campus",
    blurb: "Classrooms, playground and the school bus",
    places: ["Classroom 8B", "Playground", "Canteen", "Bus bay"],
    cats: ["Bottles", "Tiffin boxes", "Sweaters", "ID cards"],
    seeds: [
      ["Steel water bottle", 1, "pink", "name sticker peeling", "cartoon print, half full"],
      ["Tiffin box", 2, "steel", "three tiers, one clip bent", "rice and dal inside"],
      ["Navy sweater", 0, "navy", "name on the collar tag", "school crest on the chest"],
    ],
  },
  {
    slug: "examhall",
    title: "Exam Hall",
    blurb: "Desk rows, invigilator desk and the cloakroom",
    places: ["Row D, desk 12", "Invigilator desk", "Cloakroom shelf", "Corridor bench"],
    cats: ["Hall tickets", "Calculators", "Watches", "Pens"],
    seeds: [
      ["Hall ticket", 1, "white", "roll number circled in red", "attached to a photo ID"],
      ["Scientific calculator", 0, "grey", "name scratched on the back", "sliding cover included"],
      ["Wrist watch", 2, "silver", "strap link missing", "analog dial, date window"],
    ],
  },
  {
    slug: "busdepot",
    title: "Bus Depot",
    blurb: "Bays, platform and the ticket counter",
    places: ["Bay 4", "Platform bench", "Ticket counter", "Parcel office"],
    cats: ["Bags", "Passes", "Phones", "Umbrellas"],
    seeds: [
      ["Grey backpack", 0, "grey", "rain cover in the front pocket", "laptop and a notebook"],
      ["Bus pass", 2, "laminated", "photo faded", "route 14, valid this month"],
      ["Folding umbrella", 1, "black", "handle cracked", "wet, left on the bench"],
    ],
  },
  {
    slug: "temple",
    title: "Temple Complex",
    blurb: "Queue line, prasadam counter and the footwear stand",
    places: ["Main queue line", "Prasadam counter", "Footwear stand", "Rest area"],
    cats: ["Footwear", "Phones", "Purses", "Spectacles"],
    seeds: [
      ["Leather sandals", 2, "brown", "size 9, worn sole", "pair tied with a cloth strip"],
      ["Cloth purse", 1, "maroon", "gold zipper", "cash and a small idol"],
      ["Reading spectacles", 3, "gold frame", "left arm loose", "red cloth pouch"],
    ],
  },
  {
    slug: "stadium",
    title: "Stadium",
    blurb: "Stands, gates and the concession counters",
    places: ["Stand C, row 12", "Gate 5", "Concession counter", "Parking lot B"],
    cats: ["Tickets", "Flags", "Phones", "Binoculars"],
    seeds: [
      ["Match ticket", 1, "white", "seat block C12", "torn stub, barcode intact"],
      ["Team flag", 0, "yellow", "pole missing", "folded into a square"],
      ["Binoculars", 2, "black", "strap frayed", "compact 8x21, lens cap on"],
    ],
  },
  {
    slug: "cinema",
    title: "Cinema",
    blurb: "Screen, lobby and the snack counter",
    places: ["Screen 3, row F", "Lobby sofa", "Snack counter", "Parking lift"],
    cats: ["Phones", "Jackets", "Glasses", "Keys"],
    seeds: [
      ["Smartphone", 0, "blue", "pop socket on the back", "lock screen shows a dog photo"],
      ["Denim jacket", 1, "blue", "band pin on the collar", "wallet in the inner pocket"],
      ["Bike key", 3, "black", "keyring with a red tag", "single key, scratched"],
    ],
  },
  {
    slug: "hotel",
    title: "Hotel",
    blurb: "Lobby, restaurant and the pool deck",
    places: ["Lobby lounge", "Restaurant table 7", "Pool deck", "Lift lobby, floor 4"],
    cats: ["Passports", "Chargers", "Jewellery", "Jackets"],
    seeds: [
      ["Passport", 0, "burgundy", "corner bent", "visa pages marked with a clip"],
      ["Phone charger", 1, "white", "Apple plug, cable worn", "in a small pouch"],
      ["Gold earring", 2, "gold", "single earring", "found near a sun lounger"],
    ],
  },
  {
    slug: "coworking",
    title: "Co-working Space",
    blurb: "Hot desks, phone booths and the kitchen",
    places: ["Hot desk 14", "Phone booth 2", "Kitchen counter", "Locker row"],
    cats: ["Laptops", "Adapters", "Notebooks", "Keys"],
    seeds: [
      ["Laptop", 0, "silver", "sticker of a mountain", "charger not with it"],
      ["USB-C adapter", 1, "grey", "HDMI and two USB ports", "in a felt pouch"],
      ["Locker key", 3, "brass", "number 27 stamped", "on a blue coil"],
    ],
  },
  {
    slug: "parking",
    title: "Parking Facility",
    blurb: "Levels, bays and the payment kiosk",
    places: ["Level 1, bay 22", "Level 2 ramp", "Payment kiosk", "Stairwell B"],
    cats: ["Keys", "Slips", "Helmets", "Bags"],
    seeds: [
      ["Car key", 0, "black", "remote with a worn button", "keyring with a garage tag"],
      ["Parking slip", 2, "white", "timestamp 18:42", "two hours paid"],
      ["Helmet", 1, "black", "visor scratched", "size L, strap intact"],
    ],
  },
  {
    slug: "wedding",
    title: "Wedding Venue",
    blurb: "Mandap, dining hall and the guest rooms",
    places: ["Mandap side aisle", "Dining hall", "Parking lawn", "Guest room corridor"],
    cats: ["Phones", "Jewellery", "Shawls", "Keys"],
    seeds: [
      ["Smartphone", 1, "rose gold", "cracked corner", "photo of a couple as wallpaper"],
      ["Gold bangle", 0, "gold", "single bangle, engraved", "found under a chair"],
      ["Silk shawl", 3, "maroon", "gold border", "folded on a chair back"],
    ],
  },
  {
    slug: "sports",
    title: "Sports Academy",
    blurb: "Track, practice nets and the changing room",
    places: ["Track, lane 3", "Practice nets", "Changing room", "Equipment store"],
    cats: ["Kit bags", "Shoes", "Guards", "Bottles"],
    seeds: [
      ["Cricket kit bag", 2, "black", "team logo stitched", "bat, pads and a helmet"],
      ["Running shoes", 0, "white", "size 9, sole worn", "left near the water station"],
      ["Batting gloves", 1, "blue", "left glove only", "sweat-stained palm"],
    ],
  },
  {
    slug: "conference",
    title: "Conference Centre",
    blurb: "Registration desk, halls and the exhibition floor",
    places: ["Registration desk", "Hall 2", "Exhibition booth 11", "Coffee lounge"],
    cats: ["Badges", "Laptops", "Chargers", "Jackets"],
    seeds: [
      ["Delegate badge", 0, "white", "company name on the lanyard", "QR code on the back"],
      ["Laptop", 1, "grey", "sticker of a rocket", "in a sleeve with a charger"],
      ["Notebook", 3, "black", "name inside the cover", "half-filled with notes"],
    ],
  },
  {
    slug: "cruise",
    title: "Cruise Terminal",
    blurb: "Check-in, departure lounge and the gangway",
    places: ["Check-in counter 4", "Departure lounge", "Gangway", "Baggage drop"],
    cats: ["Passports", "Luggage tags", "Phones", "Medicines"],
    seeds: [
      ["Passport", 0, "blue", "boarding stamp inside", "in a plastic wallet"],
      ["Luggage tag", 3, "orange", "cabin number 8124", "detached from a suitcase"],
      ["Medicine pouch", 1, "white", "pharmacy label with a name", "daily tablets, three strips"],
    ],
  },
  {
    slug: "musicfest",
    title: "Music Festival Grounds",
    blurb: "Stages, camping and the bar row",
    places: ["Main stage pit", "Second stage lawn", "Camping zone C", "Bar row"],
    cats: ["Phones", "Wristbands", "Bags", "Hearing protection"],
    seeds: [
      ["Phone", 0, "black", "case with a band sticker", "lock screen cracked"],
      ["Earplugs in a case", 1, "green", "aluminium case", "foam plugs, one missing"],
      ["Bum bag", 2, "black", "zipper pull broken", "cash, cards and a lighter"],
    ],
  },
];
