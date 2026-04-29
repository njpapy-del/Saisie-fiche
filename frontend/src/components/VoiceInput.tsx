import { Mic, MicOff, AlertCircle, Radio } from 'lucide-react'
import { useVoice } from '../hooks/useVoice'
import type { NLPResult } from '../utils/types'

interface Props {
  onParsed: (result: NLPResult) => void
  disabled?: boolean
}

export function VoiceInput({ onParsed, disabled }: Props) {
  const { isListening, transcript, interimTranscript, error, isSupported, mode, toggle } = useVoice({
    onResult: (_, parsed) => onParsed(parsed),
  })

  if (!isSupported) return null

  const isProcessing = interimTranscript === '⏳ traitement…'

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={disabled || isProcessing}
          className={`relative flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all
            ${isListening
              ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/40'
              : 'bg-brand-600 hover:bg-brand-700 text-white'
            } disabled:opacity-40`}
          title={isListening ? 'Arrêter la dictée' : 'Démarrer la dictée'}
          style={isListening ? {
            boxShadow: '0 0 0 0 rgba(239,68,68,0.7)',
            animation: 'pulse-ring 1.5s ease-out infinite',
          } : {}}
        >
          {isListening
            ? <MicOff className="w-5 h-5 text-white" />
            : <Mic className="w-5 h-5 text-white" />
          }
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {isProcessing
                ? '⏳ Transcription en cours…'
                : isListening
                  ? '🔴 Dictée en cours…'
                  : 'Saisie vocale — cliquez pour dicter'}
            </p>
            {mode === 'recorder' && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 flex items-center gap-1">
                <Radio className="w-3 h-3" /> Firefox
              </span>
            )}
          </div>

          {(transcript || interimTranscript) ? (
            <p className="text-sm text-gray-800 dark:text-gray-200 break-words">
              {transcript}
              {interimTranscript && (
                <span className="text-gray-400 italic ml-1">
                  {isProcessing ? '' : interimTranscript}
                </span>
              )}
            </p>
          ) : (
            <p className="text-xs text-gray-400 italic">
              {mode === 'recorder'
                ? 'Parlez 3-4 secondes puis arrêtez — ex : "nom Diallo prénom Moussa"'
                : 'Ex : "nom Diallo prénom Moussa terminale scientifique tel 07 12 34 56"'
              }
            </p>
          )}

          {error && (
            <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {error}
            </p>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse-ring {
          0%   { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); }
          70%  { box-shadow: 0 0 0 12px rgba(239,68,68,0); }
          100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
        }
      `}</style>
    </div>
  )
}
