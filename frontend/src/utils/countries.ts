export interface Country {
  name: string
  code: string        // ISO 3166-1 alpha-2
  phoneCode: string   // ex: +225
  cities: string[]
}

export const AFRICAN_COUNTRIES: Country[] = [
  {
    name: "Côte d'Ivoire", code: 'CI', phoneCode: '+225',
    cities: ["Abidjan", "Bouaké", "Daloa", "San Pédro", "Yamoussoukro", "Korhogo", "Man", "Gagnoa"],
  },
  {
    name: 'Sénégal', code: 'SN', phoneCode: '+221',
    cities: ["Dakar", "Touba", "Thiès", "Rufisque", "Kaolack", "M'bour", "Ziguinchor", "Saint-Louis"],
  },
  {
    name: 'Mali', code: 'ML', phoneCode: '+223',
    cities: ["Bamako", "Sikasso", "Mopti", "Koutiala", "Ségou", "Kayes", "Gao", "Tombouctou"],
  },
  {
    name: 'Burkina Faso', code: 'BF', phoneCode: '+226',
    cities: ["Ouagadougou", "Bobo-Dioulasso", "Koudougou", "Banfora", "Ouahigouya", "Pouytenga"],
  },
  {
    name: 'Niger', code: 'NE', phoneCode: '+227',
    cities: ["Niamey", "Zinder", "Maradi", "Agadez", "Tahoua", "Dosso", "Tillabéri"],
  },
  {
    name: 'Bénin', code: 'BJ', phoneCode: '+229',
    cities: ["Cotonou", "Abomey-Calavi", "Djougou", "Porto-Novo", "Parakou", "Bohicon"],
  },
  {
    name: 'Togo', code: 'TG', phoneCode: '+228',
    cities: ["Lomé", "Sokodé", "Kara", "Kpalimé", "Atakpamé", "Dapaong", "Tsévié"],
  },
  {
    name: 'Guinée', code: 'GN', phoneCode: '+224',
    cities: ["Conakry", "Nzérékoré", "Kindia", "Kankan", "Labé", "Gueckedou", "Mamou"],
  },
  {
    name: 'Cameroun', code: 'CM', phoneCode: '+237',
    cities: ["Douala", "Yaoundé", "Bafoussam", "Bamenda", "Garoua", "Maroua", "Ngaoundéré"],
  },
  {
    name: 'Congo', code: 'CG', phoneCode: '+242',
    cities: ["Brazzaville", "Pointe-Noire", "Dolisie", "Nkayi", "Impfondo", "Owando"],
  },
  {
    name: 'RD Congo', code: 'CD', phoneCode: '+243',
    cities: ["Kinshasa", "Lubumbashi", "Mbuji-Mayi", "Kisangani", "Bukavu", "Goma", "Kananga"],
  },
  {
    name: 'Gabon', code: 'GA', phoneCode: '+241',
    cities: ["Libreville", "Port-Gentil", "Franceville", "Oyem", "Moanda", "Mouila"],
  },
  {
    name: 'Madagascar', code: 'MG', phoneCode: '+261',
    cities: ["Antananarivo", "Toamasina", "Antsirabe", "Mahajanga", "Fianarantsoa", "Toliara"],
  },
  {
    name: 'Ghana', code: 'GH', phoneCode: '+233',
    cities: ["Accra", "Kumasi", "Tamale", "Sekondi-Takoradi", "Cape Coast", "Obuasi"],
  },
  {
    name: 'Nigeria', code: 'NG', phoneCode: '+234',
    cities: ["Lagos", "Kano", "Ibadan", "Abuja", "Port Harcourt", "Benin City", "Kaduna"],
  },
  {
    name: 'Kenya', code: 'KE', phoneCode: '+254',
    cities: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika", "Malindi"],
  },
  {
    name: 'Éthiopie', code: 'ET', phoneCode: '+251',
    cities: ["Addis-Abeba", "Dire Dawa", "Mekele", "Gondar", "Bahir Dar", "Hawassa"],
  },
  {
    name: 'Tunisie', code: 'TN', phoneCode: '+216',
    cities: ["Tunis", "Sfax", "Sousse", "Ettadhamen", "Kairouan", "Bizerte", "Gabès", "Monastir"],
  },
  {
    name: 'Maroc', code: 'MA', phoneCode: '+212',
    cities: ["Casablanca", "Fès", "Marrakech", "Rabat", "Tanger", "Agadir", "Meknès"],
  },
  {
    name: 'Algérie', code: 'DZ', phoneCode: '+213',
    cities: ["Alger", "Oran", "Constantine", "Annaba", "Blida", "Batna", "Sétif"],
  },
  {
    name: 'Égypte', code: 'EG', phoneCode: '+20',
    cities: ["Le Caire", "Alexandrie", "Gizeh", "Shubra El-Kheima", "Port Saïd", "Suez"],
  },
  {
    name: 'Mauritanie', code: 'MR', phoneCode: '+222',
    cities: ["Nouakchott", "Nouadhibou", "Kiffa", "Rosso", "Kaédi", "Zouerate"],
  },
  {
    name: 'Rwanda', code: 'RW', phoneCode: '+250',
    cities: ["Kigali", "Butare", "Gitarama", "Ruhengeri", "Gisenyi"],
  },
  {
    name: 'Ouganda', code: 'UG', phoneCode: '+256',
    cities: ["Kampala", "Gulu", "Lira", "Mbarara", "Kasese", "Jinja"],
  },
  {
    name: 'Tanzanie', code: 'TZ', phoneCode: '+255',
    cities: ["Dar es-Salam", "Mwanza", "Arusha", "Dodoma", "Zanzibar", "Mbeya"],
  },
  {
    name: 'Angola', code: 'AO', phoneCode: '+244',
    cities: ["Luanda", "Huambo", "Lobito", "Benguela", "Kuito", "Lubango"],
  },
]

export const COUNTRY_NAMES = AFRICAN_COUNTRIES.map((c) => c.name)

export function getCountryByName(name: string): Country | undefined {
  return AFRICAN_COUNTRIES.find((c) => c.name.toLowerCase() === name.toLowerCase())
}

export function getCitiesByCountry(countryName: string): string[] {
  return getCountryByName(countryName)?.cities ?? []
}

export function getPhoneCode(countryName: string): string {
  return getCountryByName(countryName)?.phoneCode ?? ''
}

export const CLASSES = [
  'Terminale', 'Première', 'Seconde', 'Troisième',
]

export const SPECIALITES_BAC = [
  'Scientifique', 'Mathématiques', 'Littéraire', 'Économique',
  'Technique', 'Technologique', 'Informatique', 'SVT',
  'Physique', 'Arts', 'Commerce', 'Gestion', 'Agricole',
]
