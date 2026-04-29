interface Props {
  quality: number
  completeness: number
  size?: 'sm' | 'md'
}

export function QualityScore({ quality, completeness, size = 'md' }: Props) {
  const color = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400'
    if (score >= 50) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-red-500 dark:text-red-400'
  }

  const bar = (score: number) => {
    if (score >= 80) return 'bg-green-500'
    if (score >= 50) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  if (size === 'sm') {
    return (
      <div className="flex items-center gap-2">
        <div className="w-16 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${bar(completeness)}`} style={{ width: `${completeness}%` }} />
        </div>
        <span className={`text-xs font-medium ${color(completeness)}`}>{completeness}%</span>
      </div>
    )
  }

  return (
    <div className="flex gap-4">
      <div>
        <div className="flex justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">Complétude</span>
          <span className={`text-xs font-semibold ${color(completeness)}`}>{completeness}%</span>
        </div>
        <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${bar(completeness)}`} style={{ width: `${completeness}%` }} />
        </div>
      </div>
      <div>
        <div className="flex justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">Qualité</span>
          <span className={`text-xs font-semibold ${color(quality)}`}>{quality}%</span>
        </div>
        <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${bar(quality)}`} style={{ width: `${quality}%` }} />
        </div>
      </div>
    </div>
  )
}
