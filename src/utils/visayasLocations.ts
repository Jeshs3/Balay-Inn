/**
 * Visayas Regional Geographical Data (Provinces, Cities/Municipalities, and Barangays)
 * Provides cascading dropdown options and real-time filtering for property registration.
 */

export interface CityData {
  name: string;
  lat: number;
  lng: number;
  barangays: string[];
}

export interface ProvinceData {
  name: string;
  cities: CityData[];
}

export const VISAYAS_PROVINCES_DATA: ProvinceData[] = [
  {
    name: 'Cebu',
    cities: [
      {
        name: 'Lapu-Lapu City',
        lat: 10.3157,
        lng: 123.9789,
        barangays: [
          'Pajo', 'Pusok', 'Basak', 'Gun-ob', 'Ibo', 'Mactan', 'Marigondon', 
          'Maribago', 'Bankal', 'Subabasbas', 'Pajac', 'Agus', 'Buaya', 
          'Looc', 'Canjulao', 'Babag', 'San Vicente', 'Santa Rosa', 'Punta Engaño'
        ]
      },
      {
        name: 'Cebu City',
        lat: 10.3157,
        lng: 123.8854,
        barangays: [
          'Lahug', 'Mabolo', 'Guadalupe', 'Banilad', 'Kamputhaw', 'Capitol Site', 
          'Sambag I', 'Sambag II', 'Talamban', 'Kasambagan', 'Apas', 'Punta Princesa', 
          'Tisa', 'Labangon', 'Kalunasan', 'San Antonio', 'Pardo', 'Mambaling', 'Inayawan'
        ]
      },
      {
        name: 'Mandaue City',
        lat: 10.3323,
        lng: 123.9409,
        barangays: [
          'Subangdaku', 'Tipolo', 'Bakilid', 'Banilad', 'Guizo', 'Mantuyong', 
          'Centro', 'Maguikay', 'Tabok', 'Tingub', 'Alang-alang', 'Ibabao-Estancia', 
          'Looc', 'Paknaan', 'Umapad', 'Cabancalan', 'Casuntingan', 'Canduman', 'Jagobiao'
        ]
      },
      {
        name: 'Talisay City',
        lat: 10.2447,
        lng: 123.8494,
        barangays: [
          'Bulacao', 'Tabunok', 'Dumlog', 'Poblacion', 'San Roque', 'Lawaan I', 
          'Lawaan II', 'Mohon', 'Pooc', 'Cansojong', 'Tangke', 'Biasong', 'Camp IV'
        ]
      },
      {
        name: 'Consolacion',
        lat: 10.3776,
        lng: 123.9576,
        barangays: [
          'Poblacion Occidental', 'Poblacion Oriental', 'Cansaga', 'Casili', 
          'Jugan', 'Nangka', 'Pitogo', 'Pulpogan', 'Tayud', 'Tugbongan', 'Lamac'
        ]
      },
      {
        name: 'Liloan',
        lat: 10.4005,
        lng: 123.9961,
        barangays: [
          'Poblacion', 'Yati', 'Cotcot', 'Catarman', 'Jubay', 'Tayud', 
          'San Vicente', 'Calero', 'Lataban', 'San Roque'
        ]
      },
      {
        name: 'Cordova',
        lat: 10.2528,
        lng: 123.9514,
        barangays: [
          'Poblacion', 'Bangbang', 'Day-as', 'Gabi', 'Gilutongan', 'Ibabao', 
          'Pilipog', 'San Miguel', 'Alegria', 'Catarman', 'Buagsong'
        ]
      },
      {
        name: 'Minglanilla',
        lat: 10.2450,
        lng: 123.7967,
        barangays: [
          'Poblacion Ward I', 'Poblacion Ward II', 'Calajo-an', 'Tungkil', 
          'Linao', 'Pakigne', 'Tunghaan', 'Tulay', 'Cadulawan', 'Tubod'
        ]
      },
      {
        name: 'Toledo City',
        lat: 10.3789,
        lng: 123.6417,
        barangays: [
          'Poblacion', 'Luray I', 'Luray II', 'Sangi', 'Cantabaco', 'DAS (Don Andres Soriano)', 
          'Ibo', 'Bato', 'Matab-ang', 'Poog', 'Dumlog'
        ]
      },
      {
        name: 'Carcar City',
        lat: 10.1086,
        lng: 123.6425,
        barangays: [
          'Poblacion I', 'Poblacion II', 'Poblacion III', 'Valladolid', 'Liburon', 
          'Perrelos', 'Ocana', 'Bolinawan', 'Tuyom', 'Can-asujan'
        ]
      },
      {
        name: 'Danao City',
        lat: 10.5284,
        lng: 124.0253,
        barangays: [
          'Poblacion', 'Looc', 'Suba', 'Sabang', 'Guinsay', 'Dunggoan', 
          'Maslog', 'Tuburan Sur', 'Taytay', 'Cogon-Cruz'
        ]
      },
      {
        name: 'Bogo City',
        lat: 11.0505,
        lng: 124.0055,
        barangays: [
          'Poblacion', 'Cogon', 'Carbon', 'La Paz', 'Dakit', 'Gairan', 
          'San Vicente', 'Nailon', 'Marangog', 'Lourdes'
        ]
      }
    ]
  },
  {
    name: 'Bohol',
    cities: [
      {
        name: 'Tagbilaran City',
        lat: 9.6444,
        lng: 123.8547,
        barangays: [
          'Poblacion I', 'Poblacion II', 'Poblacion III', 'Bool', 'Mansasa', 
          'Cogon', 'Dampas', 'Taloto', 'Ubujan', 'Booy', 'Dao', 'Manga', 
          'Cabawan', 'San Isidro', 'Tiptip'
        ]
      },
      {
        name: 'Sagbayan',
        lat: 9.8924,
        lng: 124.1165,
        barangays: [
          'Poblacion', 'Canmano', 'San Agustin', 'San Isidro', 'San Ramon', 
          'San Roque', 'Katipunan', 'Santa Catalina', 'Libertad Norte', 
          'Libertad Sur', 'Kagawasan', 'Mantalongon', 'Calangahan'
        ]
      },
      {
        name: 'Panglao',
        lat: 9.5786,
        lng: 123.7483,
        barangays: [
          'Poblacion', 'Tawala', 'Bolod', 'Danao', 'Doljo', 'Libaong', 
          'Tangnan', 'Bil-isan', 'Looc'
        ]
      },
      {
        name: 'Dauis',
        lat: 9.6267,
        lng: 123.8653,
        barangays: [
          'Poblacion', 'Bingag', 'Songculan', 'Tabalong', 'Mariveles', 
          'Totolan', 'Catarman', 'Mayacabac', 'Biking', 'San Isidro'
        ]
      },
      {
        name: 'Tubigon',
        lat: 9.9511,
        lng: 123.9631,
        barangays: [
          'Centro', 'Pooc Occidental', 'Pooc Oriental', 'Tinangnan', 'Macaas', 
          'Guiwanon', 'Pinayagan Norte', 'Pinayagan Sur', 'Bunacan'
        ]
      },
      {
        name: 'Carmen',
        lat: 9.8242,
        lng: 124.1953,
        barangays: [
          'Poblacion Norte', 'Poblacion Sur', 'Buenos Aires', 'Guadalupe', 
          'Katipunan', 'Alegria', 'Biking', 'Matina-o'
        ]
      },
      {
        name: 'Ubay',
        lat: 10.0547,
        lng: 124.4756,
        barangays: [
          'Poblacion', 'Bood', 'Fatima', 'Casate', 'San Pascual', 'Tubog', 
          'Calanggaman', 'Humayhumay', 'Biabas'
        ]
      },
      {
        name: 'Talibon',
        lat: 10.1500,
        lng: 124.3333,
        barangays: [
          'Poblacion', 'San Jose', 'San Francisco', 'Guindacpan', 'Tanghaligue', 
          'Burgos', 'Magsaysay', 'Rizal'
        ]
      }
    ]
  },
  {
    name: 'Iloilo',
    cities: [
      {
        name: 'Iloilo City',
        lat: 10.7202,
        lng: 122.5621,
        barangays: [
          'City Proper', 'Jaro', 'La Paz', 'Mandurriao', 'Molo', 'Arevalo', 
          'Lapuz', 'Quintin Salas', 'Bakhaw', 'Bolilao', 'San Rafael'
        ]
      },
      {
        name: 'Pavia',
        lat: 10.7761,
        lng: 122.5408,
        barangays: [
          'Purok 1', 'Purok 2', 'Aganan', 'Ungka I', 'Ungka II', 'Jibao-an', 
          'Malisbog', 'Pandac', 'Balabag'
        ]
      },
      {
        name: 'Oton',
        lat: 10.6975,
        lng: 122.4772,
        barangays: [
          'Poblacion South', 'Poblacion North', 'Trapiche', 'Buray', 'Botong', 
          'Cagbang', 'San Antonio', 'Santa Clara'
        ]
      },
      {
        name: 'Santa Barbara',
        lat: 10.8208,
        lng: 122.5350,
        barangays: [
          'Poblacion', 'Buyo', 'Cabugao', 'Alibunan', 'Bolong Oeste', 'Bolong Este', 
          'Tigbauan Road', 'Daga'
        ]
      },
      {
        name: 'Passi City',
        lat: 11.1072,
        lng: 122.6417,
        barangays: [
          'Poblacion Ilawod', 'Poblacion Ilaya', 'Sablogon', 'Gemumua Agahon', 
          'Man-it', 'Agdayao', 'Gines Viejo'
        ]
      }
    ]
  },
  {
    name: 'Negros Occidental',
    cities: [
      {
        name: 'Bacolod City',
        lat: 10.6765,
        lng: 122.9509,
        barangays: [
          'Mandalagan', 'Bata', 'Villamonte', 'Mansilingan', 'Singcang', 
          'Alijis', 'Tangub', 'Estefania', 'Taculing', 'Banago', 'Granada', 
          'Sum-ag', 'Pahanocoy', 'Handumanan', 'Cabug', 'Barangay 1', 'Barangay 2'
        ]
      },
      {
        name: 'Talisay City',
        lat: 10.7383,
        lng: 122.9692,
        barangays: [
          'Zone 1', 'Zone 2', 'Zone 3', 'Zone 4', 'Matab-ang', 'Bubog', 
          'Dos Hermanas', 'Concepcion', 'San Fernando'
        ]
      },
      {
        name: 'Silay City',
        lat: 10.7978,
        lng: 122.9767,
        barangays: [
          'Barangay 1', 'Barangay 2', 'Barangay 3', 'Guinhalaran', 'Mambulac', 
          'Rizal', 'Eustaquio Lopez', 'Guimbala-on'
        ]
      },
      {
        name: 'Bago City',
        lat: 10.5333,
        lng: 122.8333,
        barangays: [
          'Poblacion', 'Balingasag', 'Caridad', 'Ma-ao', 'Sampinit', 'Taloc', 
          'Abuanan', 'Dulao', 'Lag-asan'
        ]
      }
    ]
  },
  {
    name: 'Negros Oriental',
    cities: [
      {
        name: 'Dumaguete City',
        lat: 9.3068,
        lng: 123.3054,
        barangays: [
          'Bantayan', 'Batinguel', 'Daro', 'Piapi', 'Looc', 'Calindagan', 
          'Cadawinonan', 'Junob', 'Taclobo', 'Bagacay', 'Pulantubig', 'Candau-ay', 
          'Poblacion 1', 'Poblacion 2', 'Poblacion 3', 'Poblacion 4'
        ]
      },
      {
        name: 'Sibulan',
        lat: 9.3597,
        lng: 123.2844,
        barangays: [
          'Poblacion', 'Tubtubon', 'Maslog', 'Agan-an', 'Boloc-boloc', 'Cangmating', 
          'Campaclan', 'Magatas'
        ]
      },
      {
        name: 'Valencia',
        lat: 9.2819,
        lng: 123.2458,
        barangays: [
          'Poblacion', 'Balili', 'Bongbong', 'Palinpinon', 'Apolong', 'Liptong', 'Malabo'
        ]
      }
    ]
  },
  {
    name: 'Leyte',
    cities: [
      {
        name: 'Tacloban City',
        lat: 11.2444,
        lng: 125.0039,
        barangays: [
          'Downtown', 'San Jose', 'Abucay', 'Marasbaras', 'Caibaan', 'Utap', 
          'Sagkahan', 'Bagacay', 'Naga-naga', 'Rawis', 'Diit', 'V&G Subdivision'
        ]
      },
      {
        name: 'Ormoc City',
        lat: 11.0050,
        lng: 124.6075,
        barangays: [
          'Cogon', 'Can-adieng', 'Tambulilid', 'Linao', 'Valencia', 'Ipil', 
          'Punta', 'Naungan', 'San Pablo', 'Alegria'
        ]
      },
      {
        name: 'Palo',
        lat: 11.1578,
        lng: 124.9911,
        barangays: [
          'Cavite East', 'Cavite West', 'Naga-Naga', 'Pawing', 'Campetic', 
          'San Joaquin', 'Guindapunan', 'Candiis'
        ]
      }
    ]
  },
  {
    name: 'Southern Leyte',
    cities: [
      {
        name: 'Maasin City',
        lat: 10.1333,
        lng: 124.8667,
        barangays: [
          'Tunga-tunga', 'Abgao', 'Mantahan', 'Combado', 'Asuncion', 'Canturing', 'Ibarra'
        ]
      },
      {
        name: 'Sogod',
        lat: 10.3833,
        lng: 124.9833,
        barangays: [
          'Zone I', 'Zone II', 'Zone III', 'Zone IV', 'Consolacion', 'Tampoong', 'Suba'
        ]
      }
    ]
  },
  {
    name: 'Aklan',
    cities: [
      {
        name: 'Kalibo',
        lat: 11.7083,
        lng: 122.3667,
        barangays: [
          'Poblacion', 'Andagao', 'New Buswang', 'Old Buswang', 'Tigayon', 'Estancia', 'Bakhaw Norte'
        ]
      },
      {
        name: 'Malay',
        lat: 11.9000,
        lng: 121.9167,
        barangays: [
          'Balabag', 'Manoc-Manoc', 'Yapak', 'Caticlan', 'Poblacion', 'Sambiray'
        ]
      }
    ]
  },
  {
    name: 'Capiz',
    cities: [
      {
        name: 'Roxas City',
        lat: 11.5833,
        lng: 122.7500,
        barangays: [
          'Baybay', 'Banica', 'Tanque', 'Inzo Arnaldo', 'Dinginan', 'Lawaan', 'Dayao'
        ]
      }
    ]
  },
  {
    name: 'Antique',
    cities: [
      {
        name: 'San Jose de Buenavista',
        lat: 10.7444,
        lng: 121.9444,
        barangays: [
          'Funda-Dalipe', 'Madrangca', 'Maybato Norte', 'Maybato Sur', 'San Angel', 'Atabay'
        ]
      }
    ]
  },
  {
    name: 'Siquijor',
    cities: [
      {
        name: 'Siquijor',
        lat: 9.2144,
        lng: 123.5156,
        barangays: [
          'Poblacion', 'Pangi', 'Caipilan', 'Candanay Sur', 'Candanay Norte', 'Ponong'
        ]
      },
      {
        name: 'San Juan',
        lat: 9.1633,
        lng: 123.4917,
        barangays: [
          'Poblacion', 'Solangon', 'Tubod', 'Paliton', 'Maite', 'Catamboan'
        ]
      }
    ]
  },
  {
    name: 'Eastern Samar',
    cities: [
      {
        name: 'Borongan City',
        lat: 11.6083,
        lng: 125.4333,
        barangays: [
          'Songco', 'Bato', 'Balero', 'Alang-alang', 'Bugas', 'Campesao', 'San Jose'
        ]
      }
    ]
  },
  {
    name: 'Samar (Western Samar)',
    cities: [
      {
        name: 'Catbalogan City',
        lat: 11.7833,
        lng: 124.8833,
        barangays: [
          'Bunuanan', 'Canlapwas', 'Guindapunan', 'Maulong', 'Poblacion 1', 'Poblacion 2'
        ]
      },
      {
        name: 'Calbayog City',
        lat: 12.0667,
        lng: 124.6000,
        barangays: [
          'Central', 'Obrero', 'Dagum', 'Hamorawon', 'Rawis', 'Nijaga', 'Capoocan'
        ]
      }
    ]
  },
  {
    name: 'Northern Samar',
    cities: [
      {
        name: 'Catarman',
        lat: 12.5000,
        lng: 124.6333,
        barangays: [
          'Narra', 'Acacia', 'Ipil-ipil', 'Molave', 'Mabolo', 'Dalakit', 'Macagtas'
        ]
      }
    ]
  },
  {
    name: 'Biliran',
    cities: [
      {
        name: 'Naval',
        lat: 11.5667,
        lng: 124.4000,
        barangays: [
          'P.I. Garcia', 'Smo. Rosario', 'Atipolo', 'Calumpang', 'Larrazabal', 'Caraycaray'
        ]
      }
    ]
  },
  {
    name: 'Guimaras',
    cities: [
      {
        name: 'Jordan',
        lat: 10.6583,
        lng: 122.5931,
        barangays: [
          'Poblacion', 'San Miguel', 'Hoskyn', 'Alaguisoc', 'Rizal', 'Espinosa'
        ]
      }
    ]
  }
];

export const getVisayasProvinces = (): string[] => {
  return VISAYAS_PROVINCES_DATA.map(p => p.name);
};

export const getCitiesForProvince = (provinceName: string): CityData[] => {
  const prov = VISAYAS_PROVINCES_DATA.find(p => p.name.toLowerCase() === provinceName.toLowerCase());
  return prov ? prov.cities : [];
};

export const getBarangaysForCity = (provinceName: string, cityName: string): string[] => {
  const cities = getCitiesForProvince(provinceName);
  const city = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase());
  return city ? city.barangays : [];
};

export const getCoordinatesForCity = (provinceName: string, cityName: string): { lat: number; lng: number } => {
  const cities = getCitiesForProvince(provinceName);
  const city = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase());
  if (city) return { lat: city.lat, lng: city.lng };
  // Default to Cebu City if not found
  return { lat: 10.3157, lng: 123.8854 };
};
