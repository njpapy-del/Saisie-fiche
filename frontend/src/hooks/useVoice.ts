import { useEffect, useRef, useState, useCallback } from 'react'
import { parseText } from '../utils/nlp'
import type { NLPResult } from '../utils/types'
import api from '../api/client'

interface UseVoiceOptions {
  lang?: string
  onResult?: (text: string, parsed: NLPResult) => void
  continuous?: boolean
}

// ─── Mode A : Web Speech API (Chrome / Edge) ─────────────────────────────────
function hasSpeechRecognition(): boolean {
  return typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
}

// ─── Utilitaire : encode AudioBuffer → WAV PCM 16 bits ───────────────────────
function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numChannels = 1 // mono
  const sampleRate = buffer.sampleRate
  const pcm = buffer.getChannelData(0)
  const length = pcm.length

  const wavBuffer = new ArrayBuffer(44 + length * 2)
  const view = new DataView(wavBuffer)

  const write = (offset: number, str: string) =>
    [...str].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  const writeU16 = (o: number, v: number) => view.setUint16(o, v, true)
  const writeU32 = (o: number, v: number) => view.setUint32(o, v, true)

  write(0, 'RIFF')
  writeU32(4, 36 + length * 2)
  write(8, 'WAVE')
  write(12, 'fmt ')
  writeU32(16, 16)
  writeU16(20, 1)          // PCM
  writeU16(22, numChannels)
  writeU32(24, sampleRate)
  writeU32(28, sampleRate * 2)
  writeU16(32, 2)
  writeU16(34, 16)
  write(36, 'data')
  writeU32(40, length * 2)

  let offset = 44
  for (let i = 0; i < length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    offset += 2
  }
  return wavBuffer
}

export function useVoice({ lang = 'fr-FR', onResult, continuous = true }: UseVoiceOptions = {}) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [mode] = useState<'speech' | 'recorder'>(() =>
    hasSpeechRecognition() ? 'speech' : 'recorder'
  )

  // Refs pour éviter les closures périmées
  const onResultRef = useRef(onResult)
  useEffect(() => { onResultRef.current = onResult }, [onResult])

  const recognitionRef = useRef<any>(null)
  const isListeningRef = useRef(false)

  // MediaRecorder (Firefox)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const sliceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isSupported = mode === 'speech' || (
    typeof window !== 'undefined' && !!navigator.mediaDevices
  )

  // ── Mode A : Web Speech API ──────────────────────────────────────────────
  useEffect(() => {
    if (mode !== 'speech') return

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const recognition = new SR()
    recognition.lang = lang
    recognition.interimResults = true
    recognition.continuous = continuous
    recognition.maxAlternatives = 1

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i]
        if (r.isFinal) final += r[0].transcript
        else interim += r[0].transcript
      }
      if (interim) setInterimTranscript(interim)
      if (final) {
        setTranscript((p) => (p ? p + ' ' + final : final))
        setInterimTranscript('')
        const parsed = parseText(final)
        onResultRef.current?.(final, parsed)
      }
    }

    recognition.onerror = (event: any) => {
      if (event.error === 'no-speech') return
      setError(event.error)
      isListeningRef.current = false
      setIsListening(false)
    }

    recognition.onend = () => {
      setInterimTranscript('')
      if (isListeningRef.current) {
        try { recognition.start() } catch { /* ignoré */ }
      } else {
        setIsListening(false)
      }
    }

    recognitionRef.current = recognition
    return () => { isListeningRef.current = false; recognition.abort() }
  }, [lang, continuous, mode])

  // ── Mode B : MediaRecorder → backend STT ────────────────────────────────
  const sendChunk = useCallback(async (chunks: Blob[], mimeType: string) => {
    if (!chunks.length) return
    try {
      const blob = new Blob(chunks, { type: mimeType })
      const arrayBuffer = await blob.arrayBuffer()
      const audioCtx = new AudioContext()
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
      await audioCtx.close()

      const wavBuffer = audioBufferToWav(audioBuffer)
      const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' })

      const fd = new FormData()
      fd.append('audio', wavBlob, 'voice.wav')

      const { data } = await api.post('/nlp/transcribe', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      if (data.text?.trim()) {
        const text: string = data.text.trim()
        setTranscript((p) => (p ? p + ' ' + text : text))
        setInterimTranscript('')
        const parsed = parseText(text)
        onResultRef.current?.(text, parsed)
      }
    } catch (e: any) {
      console.error('transcribe error', e)
    }
  }, [])

  const startRecorder = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
          ? 'audio/ogg;codecs=opus'
          : 'audio/webm'

      const mr = new MediaRecorder(stream, { mimeType })
      chunksRef.current = []

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      // Envoie un chunk toutes les 4 secondes
      mr.start(4000)

      // Toutes les 4s, on flush les chunks courants
      sliceTimerRef.current = setInterval(async () => {
        if (!isListeningRef.current) return
        const toSend = [...chunksRef.current]
        chunksRef.current = []
        if (toSend.length) {
          setInterimTranscript('⏳ traitement…')
          await sendChunk(toSend, mimeType)
        }
      }, 4000)

      mediaRecorderRef.current = mr
      isListeningRef.current = true
      setIsListening(true)
      setError(null)
    } catch (e: any) {
      setError(e.message ?? 'Microphone inaccessible')
    }
  }, [sendChunk])

  const stopRecorder = useCallback(async () => {
    isListeningRef.current = false
    if (sliceTimerRef.current) { clearInterval(sliceTimerRef.current); sliceTimerRef.current = null }
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop())
      // Envoie les derniers chunks
      await new Promise<void>((res) => setTimeout(res, 300))
      const toSend = [...chunksRef.current]
      chunksRef.current = []
      if (toSend.length) {
        setInterimTranscript('⏳ traitement…')
        await sendChunk(toSend, mediaRecorderRef.current.mimeType)
      }
      mediaRecorderRef.current = null
    }
    setIsListening(false)
    setInterimTranscript('')
  }, [sendChunk])

  // ── API publique ─────────────────────────────────────────────────────────
  const start = useCallback(() => {
    setError(null)
    setTranscript('')
    setInterimTranscript('')
    if (mode === 'speech') {
      if (!recognitionRef.current || isListeningRef.current) return
      isListeningRef.current = true
      setIsListening(true)
      try { recognitionRef.current.start() } catch { /* ignoré */ }
    } else {
      startRecorder()
    }
  }, [mode, startRecorder])

  const stop = useCallback(() => {
    if (mode === 'speech') {
      isListeningRef.current = false
      setIsListening(false)
      recognitionRef.current?.stop()
    } else {
      stopRecorder()
    }
  }, [mode, stopRecorder])

  const toggle = useCallback(() => {
    if (isListeningRef.current) stop()
    else start()
  }, [start, stop])

  return { isListening, transcript, interimTranscript, error, isSupported, mode, start, stop, toggle }
}
