export interface FicheCreate {
  nom: string
  prenom: string
  classe?: string
  specialite_bac?: string
  etablissement?: string
  pays?: string
  ville?: string
  telephone?: string
  telephone_parent?: string
  commentaires?: string
  annee_academique?: string
  campaign_id?: string
  local_id?: string
}

export interface FicheOut extends FicheCreate {
  id: string
  user_id: string
  quality_score: number
  completeness_score: number
  synced: boolean
  created_at: string
  updated_at: string
  conseiller_name?: string
  campaign_name?: string
}

export interface FicheFilter {
  page?: number
  page_size?: number
  search?: string
  pays?: string
  user_id?: string
  campaign_id?: string
  annee_academique?: string
}

export interface Campaign {
  id: string
  name: string
  academic_year: string
  is_active: boolean
  total_fiches: number
}

export interface NLPResult {
  nom?: string
  prenom?: string
  classe?: string
  specialite_bac?: string
  etablissement?: string
  pays?: string
  ville?: string
  telephone?: string
  telephone_parent?: string
  annee_academique?: string
  commentaires?: string
  confidence: number
  detected_fields: string[]
  warnings: string[]
}
