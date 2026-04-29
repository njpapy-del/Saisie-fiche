/**
 * Moteur NLP client-side — extraction de champs depuis saisie vocale/texte.
 * Miroir du backend Python, optimisé pour les erreurs de transcription STT.
 */

import { AFRICAN_COUNTRIES, CLASSES, SPECIALITES_BAC } from './countries'
import type { NLPResult } from './types'

// ─── Normalisation : supprime accents, minuscules ─────────────────────────────
function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

// ─── Alias STT pour les mots-clés de champs ──────────────────────────────────
const FIELD_KEYWORDS: Record<string, string[]> = {
  nom: [
    'nom de famille', 'nom famille', 'non de famille', 'non famille',
    'nom:', 'nom ', 'non:', 'non ',  // "nom"/"non" confusion phonétique
    'name ', 'last name ',
  ],
  prenom: [
    'prénom ', 'prenom ', 'prenon ', // "prénom"→"prenon" STT
    'first name ', "s'appelle ", 'appelle ',
  ],
  classe: [
    'en classe de ', 'classe de ', 'classe:', 'classe ',
    'niveau ', 'class ',
  ],
  specialite_bac: [
    'spécialité ', 'specialite ', 'spécialite ', 'specialité ',
    'filière ', 'filiere ', 'option ', 'série ', 'serie ',
    'bac ', 'section ',
  ],
  etablissement: [
    'au lycée ', 'au lycee ', 'au college ', 'au collège ',
    'lycée ', 'lycee ', 'école ', 'ecole ',
    'établissement ', 'etablissement ',
    'collège ', 'college ', 'institution ', 'vient de ',
  ],
  pays: [
    'pays:', 'pays ', 'de nationalité ', 'de nationalite ',
    'vient du ', 'country ',
  ],
  ville: [
    'habite à ', 'habite a ', 'habite ', 'ville:', 'ville ',
    'city ', 'commune ',
  ],
  telephone: [
    'téléphone élève ', 'telephone eleve ',
    'téléphone ', 'telephone ', 'numéro ', 'numero ',
    'tel:', 'tel ', 'tél ', 'portable ', 'mobile ', 'gsm ', 'whatsapp ',
  ],
  telephone_parent: [
    'téléphone parent ', 'telephone parent ',
    'téléphone tuteur ', 'telephone tuteur ',
    'téléphone père ', 'telephone pere ',
    'parent ', 'tuteur ', 'père ', 'pere ',
    'mère ', 'mere ', 'maman ', 'papa ',
  ],
  annee_academique: [
    'année académique ', 'annee academique ',
    'année scolaire ', 'annee scolaire ',
    'promotion ', 'promo ', 'année ', 'annee ',
  ],
  commentaires: [
    'commentaire ', 'note:', 'note ', 'remarque ',
    'observation ', 'info ', 'précision ', 'precision ',
  ],
}

// ─── Alias pays pour STT (clé normalisée → nom officiel) ─────────────────────
const PAYS_ALIASES: Record<string, string> = {
  "cote d'ivoire": "Côte d'Ivoire",
  "cote divoire": "Côte d'Ivoire",
  "coted ivoire": "Côte d'Ivoire",
  "ivory coast": "Côte d'Ivoire",
  "abidjan": "Côte d'Ivoire",
  "senegal": "Sénégal",
  "dakar": "Sénégal",
  "mali": "Mali",
  "bamako": "Mali",
  "burkina": "Burkina Faso",
  "burkina faso": "Burkina Faso",
  "ouagadougou": "Burkina Faso",
  "niger": "Niger",
  "niamey": "Niger",
  "benin": "Bénin",
  "cotonou": "Bénin",
  "togo": "Togo",
  "lome": "Togo",
  "guinee": "Guinée",
  "guinea": "Guinée",
  "conakry": "Guinée",
  "cameroun": "Cameroun",
  "cameroon": "Cameroun",
  "yaounde": "Cameroun",
  "douala": "Cameroun",
  "congo": "Congo",
  "brazzaville": "Congo",
  "rdc": "RD Congo",
  "kinshasa": "RD Congo",
  "gabon": "Gabon",
  "libreville": "Gabon",
  "madagascar": "Madagascar",
  "ghana": "Ghana",
  "accra": "Ghana",
  "nigeria": "Nigeria",
  "lagos": "Nigeria",
  "kenya": "Kenya",
  "nairobi": "Kenya",
  "ethiopie": "Éthiopie",
  "ethiopia": "Éthiopie",
  "tunisie": "Tunisie",
  "tunis": "Tunisie",
  "maroc": "Maroc",
  "morocco": "Maroc",
  "algerie": "Algérie",
  "algeria": "Algérie",
  "egypte": "Égypte",
  "egypt": "Égypte",
  "mauritanie": "Mauritanie",
  "rwanda": "Rwanda",
  "ouganda": "Ouganda",
  "tanzanie": "Tanzanie",
  "angola": "Angola",
}

// ─── Alias classes ────────────────────────────────────────────────────────────
const CLASSES_ALIASES: Record<string, string> = {
  'terminale': 'Terminale',
  'terminal': 'Terminale',
  'term': 'Terminale',
  'tle': 'Terminale',
  'premiere': 'Première',
  'première': 'Première',
  '1ere': 'Première',
  '1ère': 'Première',
  'seconde': 'Seconde',
  '2eme': 'Seconde',
  '2ème': 'Seconde',
  'troisieme': 'Troisième',
  'troisième': 'Troisième',
  '3eme': 'Troisième',
  '3ème': 'Troisième',
}

// ─── Alias spécialités ────────────────────────────────────────────────────────
const SPECIALITES_ALIASES: Record<string, string> = {
  'scientifique': 'Scientifique',
  'sciences': 'Scientifique',
  'science': 'Scientifique',
  's': 'Scientifique',
  'maths': 'Mathématiques',
  'math': 'Mathématiques',
  'mathematique': 'Mathématiques',
  'mathematiques': 'Mathématiques',
  'litteraire': 'Littéraire',
  'littéraire': 'Littéraire',
  'lettres': 'Littéraire',
  'l': 'Littéraire',
  'economique': 'Économique',
  'économique': 'Économique',
  'eco': 'Économique',
  'es': 'Économique',
  'technique': 'Technique',
  'technologique': 'Technologique',
  'informatique': 'Informatique',
  'info': 'Informatique',
  'svt': 'SVT',
  'physique': 'Physique',
  'phys': 'Physique',
  'arts': 'Arts',
  'commerce': 'Commerce',
  'gestion': 'Gestion',
  'agricole': 'Agricole',
}

// ─── Extraction téléphone ─────────────────────────────────────────────────────
function extractPhone(text: string): string | null {
  const patterns = [
    /\+\d{1,3}[\s\-]?\d{2,3}[\s\-]?\d{2,3}[\s\-]?\d{2,3}/,
    /\b0[1-9](?:[\s\-]?\d{2}){4}\b/,
    /\b\d{2}(?:[\s\-]\d{2}){3}\b/,
    /\b\d{8,10}\b/,
  ]
  for (const p of patterns) {
    const m = text.match(p)
    if (m) return m[0].replace(/[\s\-]/g, '')
  }
  return null
}

// ─── Extraction année académique ──────────────────────────────────────────────
function extractAnneeAcademique(text: string): string | null {
  // "2024-2025", "2024/2025", "2024 2025", "2024 25"
  const m = text.match(/\b(20\d{2})\s*[-\/\s]\s*(20\d{2}|\d{2})\b/)
  if (m) {
    const y1 = m[1]
    const y2 = m[2].length === 2 ? '20' + m[2] : m[2]
    return `${y1}-${y2}`
  }
  // Année seule (ex: "2025")
  const m2 = text.match(/\b(20\d{2})\b/)
  if (m2) return m2[1]
  return null
}

// ─── Correspondance pays ──────────────────────────────────────────────────────
function matchPays(text: string): string | null {
  const n = norm(text)
  // Cherche dans les alias d'abord (plus précis)
  for (const [alias, country] of Object.entries(PAYS_ALIASES)) {
    if (n.includes(alias)) return country
  }
  // Fallback : liste officielle
  for (const c of AFRICAN_COUNTRIES) {
    if (n.includes(norm(c.name))) return c.name
  }
  return null
}

// ─── Correspondance classe ────────────────────────────────────────────────────
function matchClasse(text: string): string | null {
  const n = norm(text)
  // Cherche alias exact (mot entier)
  for (const [alias, mapped] of Object.entries(CLASSES_ALIASES)) {
    const re = new RegExp('\\b' + alias + '\\b')
    if (re.test(n)) return mapped
  }
  // Fallback : liste officielle
  for (const c of CLASSES) {
    if (n.includes(norm(c))) return c
  }
  return null
}

// ─── Correspondance spécialité ────────────────────────────────────────────────
function matchSpecialite(text: string): string | null {
  const n = norm(text)
  for (const [alias, mapped] of Object.entries(SPECIALITES_ALIASES)) {
    const re = new RegExp('\\b' + alias + '\\b')
    if (re.test(n)) return mapped
  }
  for (const s of SPECIALITES_BAC) {
    if (n.includes(norm(s))) return s
  }
  return null
}

// ─── Segmentation par mots-clés ───────────────────────────────────────────────
function segmentByKeywords(text: string): Record<string, string> {
  const lower = text.toLowerCase()
  // hits = [kwStart, valStart, field]
  const hits: Array<[number, number, string]> = []

  for (const [field, kws] of Object.entries(FIELD_KEYWORDS)) {
    for (const kw of [...kws].sort((a, b) => b.length - a.length)) {
      const kwLower = kw.toLowerCase()
      let idx = 0
      while ((idx = lower.indexOf(kwLower, idx)) !== -1) {
        hits.push([idx, idx + kw.length, field])
        idx += kw.length
      }
    }
  }

  hits.sort((a, b) => a[0] - b[0])

  // Supprime les hits dont le mot-clé chevauche un hit précédent
  // Ex : "nom " trouvé à l'intérieur de "prénom " → faux positif
  const clean: typeof hits = []
  for (const h of hits) {
    if (!clean.some(([ks, vs]) => ks <= h[0] && h[0] < vs)) clean.push(h)
  }
  const filtered = clean

  const segments: Record<string, string> = {}

  for (let i = 0; i < filtered.length; i++) {
    const [, valStart, field] = filtered[i]
    const end = i + 1 < filtered.length ? filtered[i + 1][0] : text.length
    const value = text.slice(valStart, Math.max(valStart, end)).trim().replace(/^[:,\s]+/, '').trim()
    if (value && !(field in segments)) segments[field] = value
  }

  return segments
}

// ─── Parseur principal ────────────────────────────────────────────────────────
export function parseText(text: string): NLPResult {
  const result: NLPResult = { confidence: 0, detected_fields: [], warnings: [] }
  const segments = segmentByKeywords(text)

  // Nom
  if (segments.nom) {
    const val = segments.nom.split(/\s+/)[0].replace(/[^a-zA-ZÀ-ÿ\-']/g, '')
    if (val) { result.nom = val.replace(/\b\w/g, (c) => c.toUpperCase()); result.detected_fields.push('nom') }
  }

  // Prénom
  if (segments.prenom) {
    const val = segments.prenom.split(/\s+/)[0].replace(/[^a-zA-ZÀ-ÿ\-']/g, '')
    if (val) { result.prenom = val.replace(/\b\w/g, (c) => c.toUpperCase()); result.detected_fields.push('prenom') }
  }

  // Classe
  const classeRaw = segments.classe ?? ''
  const classeMatch = matchClasse(classeRaw) ?? matchClasse(text)
  if (classeMatch) { result.classe = classeMatch; result.detected_fields.push('classe') }

  // Spécialité
  const specRaw = segments.specialite_bac ?? classeRaw  // souvent après la classe
  const specMatch = matchSpecialite(specRaw) ?? matchSpecialite(text)
  if (specMatch) { result.specialite_bac = specMatch; result.detected_fields.push('specialite_bac') }

  // Établissement
  if (segments.etablissement) {
    result.etablissement = segments.etablissement.replace(/\b\w/g, (c) => c.toUpperCase()).trim()
    result.detected_fields.push('etablissement')
  }

  // Pays
  const paysMatch = matchPays(segments.pays ?? '') ?? matchPays(text)
  if (paysMatch) { result.pays = paysMatch; result.detected_fields.push('pays') }

  // Ville
  if (segments.ville) {
    result.ville = segments.ville.split(/\s+/)[0].replace(/\b\w/g, (c) => c.toUpperCase())
    result.detected_fields.push('ville')
    // Déduit pays depuis ville
    if (!result.pays) {
      const fromCity = matchPays(segments.ville)
      if (fromCity) { result.pays = fromCity; result.detected_fields.push('pays') }
    }
  }

  // Téléphone élève
  const telRaw = segments.telephone ?? ''
  const phone = extractPhone(telRaw) ?? (segments.telephone ? null : extractPhone(text))
  if (phone) { result.telephone = phone; result.detected_fields.push('telephone') }

  // Téléphone parent
  if (segments.telephone_parent) {
    const pphone = extractPhone(segments.telephone_parent)
    if (pphone) { result.telephone_parent = pphone; result.detected_fields.push('telephone_parent') }
  }

  // Année académique
  const anneeRaw = segments.annee_academique ?? ''
  const annee = extractAnneeAcademique(anneeRaw) ?? extractAnneeAcademique(text)
  if (annee) { result.annee_academique = annee; result.detected_fields.push('annee_academique') }

  // Commentaires
  if (segments.commentaires) {
    result.commentaires = segments.commentaires.slice(0, 500)
    result.detected_fields.push('commentaires')
  }

  // Cohérence indicatif/pays
  if (result.telephone && result.pays) {
    const fromPhone = detectPaysFromPhone(result.telephone)
    if (fromPhone && fromPhone !== result.pays) {
      result.warnings.push(`Indicatif → ${fromPhone} mais pays = ${result.pays}`)
    }
  }

  result.confidence = Math.round((result.detected_fields.length / 9) * 100)
  return result
}

const PHONE_CODES: Record<string, string> = {
  '+225': "Côte d'Ivoire", '+221': 'Sénégal', '+223': 'Mali',
  '+226': 'Burkina Faso', '+227': 'Niger', '+229': 'Bénin',
  '+228': 'Togo', '+224': 'Guinée', '+237': 'Cameroun',
  '+242': 'Congo', '+243': 'RD Congo', '+241': 'Gabon',
  '+261': 'Madagascar', '+233': 'Ghana', '+234': 'Nigeria',
  '+254': 'Kenya', '+251': 'Éthiopie', '+216': 'Tunisie',
  '+212': 'Maroc', '+213': 'Algérie', '+20': 'Égypte', '+222': 'Mauritanie',
}

function detectPaysFromPhone(phone: string): string | null {
  for (const [code, country] of Object.entries(PHONE_CODES)) {
    if (phone.startsWith(code)) return country
  }
  return null
}

export function normalizePhone(phone: string, country?: string): string {
  if (!phone) return phone
  const clean = phone.replace(/[\s\-\.]/g, '')
  if (clean.startsWith('+') || clean.startsWith('00')) return clean
  if (country) {
    for (const [code, c] of Object.entries(PHONE_CODES)) {
      if (c === country) {
        const stripped = clean.startsWith('0') ? clean.slice(1) : clean
        return code + stripped
      }
    }
  }
  return clean
}
