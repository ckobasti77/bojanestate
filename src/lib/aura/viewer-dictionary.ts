/**
 * Strings for the native apartment viewer (/stanovi, /en/apartments).
 * Hand-authored for the redesign; exposed as `dictionary[locale].viewer`.
 * Templates use {placeholders} filled with String.replace.
 */

const sr = {
  title: "Stanovi u Auri",
  loading: "Učitavanje prikaza zgrade…",
  hint: {
    pointer: "Izaberite stan na zgradi",
    touch: "Dodirnite stan na zgradi",
    turn: "Prevucite ili koristite strelice da okrenete zgradu",
    pan: "Prevucite levo-desno da okrenete zgradu",
  },
  sides: {
    group: "Strana zgrade",
    prev: "Prethodna strana",
    next: "Sledeća strana",
    goTo: "Prikaži stranu {side}",
    current: "Trenutno: {side}",
  },
  floorMarkers: {
    group: "Spratovi",
    /** Compact marker label for the ground floor; other floors show their number. */
    ground: "P",
  },
  floorFilter: {
    label: "Prikazan sprat: {floor}",
    clear: "Prikaži sve spratove",
  },
  compass: {
    label: "Kompas, izaberite stranu zgrade",
    north: "S",
  },
  view: {
    group: "Prikaz",
    building: "Zgrada",
    list: "Lista",
  },
  filters: {
    title: "Filteri",
    open: "Filteri",
    close: "Zatvori filtere",
    rooms: "Broj soba",
    floor: "Sprat",
    area: "Površina",
    areaMin: "Najmanja površina",
    areaMax: "Najveća površina",
    floorMin: "Od sprata",
    floorMax: "Do sprata",
    onlyAvailable: "Samo slobodni",
    reset: "Poništi filtere",
    shown: "Prikazano {shown} od {total}",
    none: "Nijedan stan ne odgovara filterima.",
    apply: "Prikaži stanove",
  },
  legend: {
    title: "Legenda",
    rooms: "Boja je broj soba",
    status: "Šara je status",
    show: "Prikaži legendu",
    hide: "Sakrij legendu",
    filterHint: "Kliknite broj soba da filtrirate",
  },
  rooms: {
    one: "{n} soba",
    few: "{n} sobe",
  },
  floor: {
    ground: "Prizemlje",
    nth: "{n}. sprat",
  },
  status: {
    available: "Slobodan",
    reserved: "Rezervisan",
    sold: "Prodat",
    unavailable: "Nije u prodaji",
  },
  unit: {
    label: "Stan",
    close: "Zatvori detalje stana",
    expand: "Prikaži sve detalje",
    collapse: "Skupi detalje",
    areaNet: "Površina stana",
    terrace: "Terasa",
    areaTotal: "Ukupno",
    rooms: "Sobe",
    floor: "Sprat",
    lamela: "Lamela",
    orientation: "Orijentacija",
    view: "Pogled",
    price: "Cena",
    vat: "+ PDV",
    priceOnRequest: "Cena na upit",
    parking: "Parking mesto",
    parkingOnRequest: "Cena na upit",
    floorPlan: "Tlocrt",
    keyPlan: "Položaj na spratu",
    roomsList: "Prostorije",
    pdf: "Preuzmi PDF",
    enquire: "Pošalji upit",
    zoomPlan: "Uvećaj tlocrt",
    closePlan: "Zatvori tlocrt",
    noPlan: "Tlocrt uskoro",
    soldNote: "Ovaj stan je prodat. Pošaljite upit za slične stanove.",
    unavailableNote: "Ovaj stan trenutno nije u prodaji.",
    reservedNote: "Stan je rezervisan. Možete se prijaviti za slučaj da se oslobodi.",
    onSide: "Na strani {side}",
    showOnBuilding: "Prikaži na zgradi",
    /** Accessible name of a hotspot. */
    hotspot: "Stan {id}, {rooms}, {area}, {floor}, {status}",
  },
  list: {
    title: "Lista stanova",
    sort: "Sortiraj po",
    sortFloor: "Spratu",
    sortArea: "Površini",
    sortPrice: "Ceni",
    colUnit: "Stan",
    colFloor: "Sprat",
    colRooms: "Sobe",
    colArea: "m²",
    colStatus: "Status",
    colPrice: "Cena",
    showBuilding: "Prikaži zgradu",
  },
  orientations: {
    jug: "Jug",
    sever: "Sever",
    istok: "Istok",
    zapad: "Zapad",
  },
  /** Serbian source room names → display (identity in SR). */
  roomNames: {
    Hodnik: "Hodnik",
    Kuhinja: "Kuhinja",
    "Dnevni boravak sa trpezarijom": "Dnevni boravak sa trpezarijom",
    WC: "WC",
    Kupatilo: "Kupatilo",
    "Spavaća soba": "Spavaća soba",
    "Master spavaća soba": "Master spavaća soba",
    Garderoba: "Garderoba",
    Degažman: "Degažman",
    Vešeraj: "Vešeraj",
    "Vešeraj - ostava": "Vešeraj i ostava",
    "T. Terasa": "Terasa",
    "T1 Terasa": "Terasa 1",
    "T2 Terasa": "Terasa 2",
    "T3 Terasa": "Terasa 3",
  } as Record<string, string>,
  /** Serbian source view text → display. */
  views: {
    "Ulica - ka Auri II": "Ulica, ka Auri II",
    "Dečije igralište - dvorište": "Dečije igralište u dvorištu",
  } as Record<string, string>,
  /** Mobile viewer (< 1024px): plain words for 40–65 year-old visitors. */
  mobile: {
    hint: {
      swipe: "Prevucite levo-desno da okrenete zgradu",
      floors: "Sprat birate oznakama desno od zgrade.",
      ok: "U redu",
    },
    floors: {
      label: "Sprat",
      group: "Izaberite sprat",
      ground: "P",
      /** Accessible name of a floor button. */
      button: "{floor}: slobodno {free} od {total}",
      none: "{floor}: nema stanova na ovoj strani",
    },
    floorSheet: {
      thisSide: "Na ovoj strani: {side}",
      otherSide: "Strana: {side}",
      empty: "Na ovom spratu nema stanova.",
      down: "Sprat niže",
      up: "Sprat više",
    },
    sheet: {
      close: "Zatvori",
      expand: "Prikaži više",
      collapse: "Prikaži manje",
    },
    units: {
      one: "{n} stan",
      few: "{n} stana",
      many: "{n} stanova",
    },
    unit: {
      area: "Površina",
      call: "Pozovi",
      whatsapp: "WhatsApp",
      whatsappText: "Dobar dan, zanima me stan {id} u projektu Aura Voždovac.",
      neighbors: "Susedni stanovi na istom spratu",
      prev: "Stan levo",
      next: "Stan desno",
    },
    zoom: {
      reset: "Vrati ceo prikaz",
    },
    legend: {
      filtersOn: "Uključeni filteri: {n}",
      clear: "Poništi",
    },
    list: {
      moreFilters: "Više filtera",
      areaAny: "Sve površine",
      areaUpTo: "Do {max} m²",
      areaBetween: "{min}–{max} m²",
      areaOver: "Preko {min} m²",
    },
  },
  header: {
    menu: "Otvori meni",
    home: "Aura Voždovac, početna",
    enquire: "Pošalji upit",
    language: "Jezik",
  },
};

type ViewerStrings = typeof sr;

const en: ViewerStrings = {
  title: "Apartments at Aura",
  loading: "Loading the building view…",
  hint: {
    pointer: "Pick an apartment on the building",
    touch: "Tap an apartment on the building",
    turn: "Drag or use the arrow keys to turn the building",
    pan: "Swipe left or right to turn the building",
  },
  sides: {
    group: "Building side",
    prev: "Previous side",
    next: "Next side",
    goTo: "Show the {side} side",
    current: "Now showing: {side}",
  },
  floorMarkers: {
    group: "Floors",
    ground: "G",
  },
  floorFilter: {
    label: "Showing floor: {floor}",
    clear: "Show all floors",
  },
  compass: {
    label: "Compass, choose a side of the building",
    north: "N",
  },
  view: {
    group: "View",
    building: "Building",
    list: "List",
  },
  filters: {
    title: "Filters",
    open: "Filters",
    close: "Close filters",
    rooms: "Rooms",
    floor: "Floor",
    area: "Area",
    areaMin: "Smallest area",
    areaMax: "Largest area",
    floorMin: "From floor",
    floorMax: "To floor",
    onlyAvailable: "Available only",
    reset: "Reset filters",
    shown: "Showing {shown} of {total}",
    none: "No apartment matches these filters.",
    apply: "Show apartments",
  },
  legend: {
    title: "Legend",
    rooms: "Colour is the room count",
    status: "Pattern is the status",
    show: "Show legend",
    hide: "Hide legend",
    filterHint: "Click a room count to filter",
  },
  rooms: {
    one: "{n} room",
    few: "{n} rooms",
  },
  floor: {
    ground: "Ground floor",
    nth: "Floor {n}",
  },
  status: {
    available: "Available",
    reserved: "Reserved",
    sold: "Sold",
    unavailable: "Not for sale",
  },
  unit: {
    label: "Apartment",
    close: "Close apartment details",
    expand: "Show all details",
    collapse: "Collapse details",
    areaNet: "Living area",
    terrace: "Terrace",
    areaTotal: "Total",
    rooms: "Rooms",
    floor: "Floor",
    lamela: "Wing",
    orientation: "Orientation",
    view: "View",
    price: "Price",
    vat: "+ VAT",
    priceOnRequest: "Price on request",
    parking: "Parking space",
    parkingOnRequest: "Price on request",
    floorPlan: "Floor plan",
    keyPlan: "Position on the floor",
    roomsList: "Rooms",
    pdf: "Download PDF",
    enquire: "Send enquiry",
    zoomPlan: "Enlarge floor plan",
    closePlan: "Close floor plan",
    noPlan: "Floor plan coming soon",
    soldNote: "This apartment is sold. Send an enquiry for similar ones.",
    unavailableNote: "This apartment is not for sale at the moment.",
    reservedNote: "This apartment is reserved. Register your interest in case it frees up.",
    onSide: "On the {side} side",
    showOnBuilding: "Show on the building",
    hotspot: "Apartment {id}, {rooms}, {area}, {floor}, {status}",
  },
  list: {
    title: "Apartment list",
    sort: "Sort by",
    sortFloor: "Floor",
    sortArea: "Area",
    sortPrice: "Price",
    colUnit: "Apartment",
    colFloor: "Floor",
    colRooms: "Rooms",
    colArea: "m²",
    colStatus: "Status",
    colPrice: "Price",
    showBuilding: "Show the building",
  },
  orientations: {
    jug: "South",
    sever: "North",
    istok: "East",
    zapad: "West",
  },
  roomNames: {
    Hodnik: "Hallway",
    Kuhinja: "Kitchen",
    "Dnevni boravak sa trpezarijom": "Living and dining room",
    WC: "WC",
    Kupatilo: "Bathroom",
    "Spavaća soba": "Bedroom",
    "Master spavaća soba": "Master bedroom",
    Garderoba: "Walk-in wardrobe",
    Degažman: "Inner hall",
    Vešeraj: "Laundry",
    "Vešeraj - ostava": "Laundry and storage",
    "T. Terasa": "Terrace",
    "T1 Terasa": "Terrace 1",
    "T2 Terasa": "Terrace 2",
    "T3 Terasa": "Terrace 3",
  },
  views: {
    "Ulica - ka Auri II": "Street, towards Aura II",
    "Dečije igralište - dvorište": "Children's playground in the courtyard",
  },
  mobile: {
    hint: {
      swipe: "Swipe left or right to turn the building",
      floors: "Pick a floor with the markers to the right of the building.",
      ok: "Got it",
    },
    floors: {
      label: "Floor",
      group: "Choose a floor",
      ground: "G",
      button: "{floor}: {free} of {total} available",
      none: "{floor}: no apartments on this side",
    },
    floorSheet: {
      thisSide: "On this side: {side}",
      otherSide: "Side: {side}",
      empty: "There are no apartments on this floor.",
      down: "Floor down",
      up: "Floor up",
    },
    sheet: {
      close: "Close",
      expand: "Show more",
      collapse: "Show less",
    },
    units: {
      one: "{n} apartment",
      few: "{n} apartments",
      many: "{n} apartments",
    },
    unit: {
      area: "Area",
      call: "Call",
      whatsapp: "WhatsApp",
      whatsappText: "Hello, I am interested in apartment {id} at Aura Voždovac.",
      neighbors: "Neighbouring apartments on the same floor",
      prev: "Apartment on the left",
      next: "Apartment on the right",
    },
    zoom: {
      reset: "Show the whole building",
    },
    legend: {
      filtersOn: "Filters on: {n}",
      clear: "Clear",
    },
    list: {
      moreFilters: "More filters",
      areaAny: "Any size",
      areaUpTo: "Up to {max} m²",
      areaBetween: "{min}–{max} m²",
      areaOver: "Over {min} m²",
    },
  },
  header: {
    menu: "Open menu",
    home: "Aura Voždovac, home",
    enquire: "Send enquiry",
    language: "Language",
  },
};

export const viewerStrings = { sr, en };
export type { ViewerStrings };

/** "1 soba", "3 sobe" / "1 room", "3 rooms" */
export function roomsText(t: ViewerStrings, n: number): string {
  return (n === 1 ? t.rooms.one : t.rooms.few).replace("{n}", String(n));
}

/** "Prizemlje", "5. sprat" / "Ground floor", "Floor 5" */
export function floorText(t: ViewerStrings, n: number): string {
  return n === 0 ? t.floor.ground : t.floor.nth.replace("{n}", String(n));
}

/** "1 stan", "3 stana", "12 stanova" / "1 apartment", "3 apartments" (Serbian one / few / many). */
export function unitsText(t: ViewerStrings, n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  const form =
    m10 === 1 && m100 !== 11 ? t.mobile.units.one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? t.mobile.units.few : t.mobile.units.many;
  return form.replace("{n}", String(n));
}
