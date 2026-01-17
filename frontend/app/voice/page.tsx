"use client"
import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Volume2 } from 'lucide-react'

export default function VoicePage() {
  const [text, setText] = useState("")
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [paused, setPaused] = useState(false)
  const [sending, setSending] = useState(false)
  const [assistantReply, setAssistantReply] = useState("")
  const [showModal, setShowModal] = useState<null | { title: string; progress: number; mode: 'recording' | 'transcribing' | 'speaking' }>(null)
  const progressTimerRef = useRef<number | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioRef = useRef<HTMLAudioElement | null>(null)

  async function handleSTT(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fileInput = form.querySelector<HTMLInputElement>('input[type="file"]')!
    if (!fileInput.files?.[0]) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', fileInput.files[0])
      const resp = await fetch(process.env.NEXT_PUBLIC_API_BASE + '/voice/stt', { method: 'POST', body: fd })
      const data = await resp.json()
      setText(data.text || '')
    } finally {
      setUploading(false)
    }
  }

  async function handleTTS(customText?: string) {
    setShowModal({ title: 'Speaking…', progress: 5, mode: 'speaking' })
    const resp = await fetch(process.env.NEXT_PUBLIC_API_BASE + '/voice/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: (customText ?? text) || 'Hello from Jarviss' }),
    })
    const blob = await resp.blob()
    const url = URL.createObjectURL(blob)
    setAudioUrl(url)

    const audio = new Audio(url)
    audioRef.current = audio
    audio.addEventListener('loadedmetadata', () => {
      const duration = Math.max(1000, Math.min(8000, (audio.duration || 3) * 1000))
      startProgress(duration)
    })
    audio.addEventListener('ended', () => {
      stopProgress()
      setShowModal(null)
      audioRef.current = null
    })
    audio.play().catch(() => {
      stopProgress()
      setShowModal(null)
      audioRef.current = null
    })
  }

  async function startRecording() {
    const rec = await getRecorder()
    audioChunksRef.current = []
    rec.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data)
    }
    rec.onstop = async () => {
      const wavBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
      const fd = new FormData()
      fd.append('file', new File([wavBlob], 'recording.webm', { type: 'audio/webm' }))
      setUploading(true)
      setShowModal({ title: 'Transcribing…', progress: 10, mode: 'transcribing' })
      try {
        const resp = await fetch(process.env.NEXT_PUBLIC_API_BASE + '/voice/stt', { method: 'POST', body: fd })
        const data = await resp.json()
        setText(data.text || '')
      } finally {
        setUploading(false)
        stopProgress()
        setShowModal(null)
      }
    }
    mediaRecorderRef.current = rec
    rec.start()
    setRecording(true)
    setPaused(false)
    setShowModal({ title: 'Recording…', progress: 15, mode: 'recording' })
    startProgress()
  }

  function stopRecording() {
    const rec = mediaRecorderRef.current
    if (!rec) return
    rec.stop()
    setRecording(false)
    setPaused(false)
  }

  function togglePause() {
    const rec = mediaRecorderRef.current
    if (!rec) return
    if (!paused) {
      if (rec.state === 'recording' && typeof rec.pause === 'function') {
        rec.pause()
        setPaused(true)
        setShowModal((m) => (m ? { ...m, title: 'Paused' } : m))
      }
    } else {
      if (rec.state === 'paused' && typeof rec.resume === 'function') {
        rec.resume()
        setPaused(false)
        setShowModal((m) => (m ? { ...m, title: 'Recording…' } : m))
      }
    }
  }

  async function handleSendToAssistant() {
    if (!text.trim()) return
    setSending(true)
    try {
      const resp = await fetch(process.env.NEXT_PUBLIC_API_BASE + '/llm/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await resp.json()
      const reply = data.summary || ''
      setAssistantReply(reply)
      // Optionally speak the assistant reply
      if (reply) {
        await handleTTS(reply)
      }
    } finally {
      setSending(false)
    }
  }

  function stopSpeaking() {
    const a = audioRef.current
    if (a) {
      try { a.pause(); a.currentTime = 0 } catch {}
    }
    audioRef.current = null
    stopProgress()
    setShowModal(null)
  }

  function startProgress(durationMs?: number) {
    stopProgress()
    const start = Date.now()
    const total = durationMs ?? 6000
    progressTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start
      const pct = Math.min(95, Math.round((elapsed / total) * 100))
      setShowModal((prev) => (prev ? { ...prev, progress: pct } : prev))
      if (elapsed >= total) {
        stopProgress()
      }
    }, 150)
  }

  function stopProgress() {
    if (progressTimerRef.current) {
      window.clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
  }

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-6">
      <h1 className="text-3xl font-semibold">Voice</h1>
      <div className="flex items-center gap-2">
        {!recording ? (
          <button className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black rounded inline-flex items-center gap-2" onClick={startRecording}><Mic size={16}/> Record</button>
        ) : (
          <div className="flex items-center gap-2">
            <button className="px-4 py-2 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-white" onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
            <button className="px-4 py-2 bg-red-600 text-white rounded inline-flex items-center gap-2" onClick={stopRecording}><Square size={16}/> Stop</button>
          </div>
        )}
        <button className="px-4 py-2 bg-gray-100 dark:bg-gray-800 dark:text-white rounded inline-flex items-center gap-2" onClick={() => handleTTS()}><Volume2 size={16}/> Speak</button>
        <button className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60" disabled={!text.trim() || sending} onClick={handleSendToAssistant}>{sending ? 'Sending…' : 'Send'}</button>
      </div>
      <form className="space-y-3" onSubmit={handleSTT}>
        <input type="file" accept="audio/*" />
        <button className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black rounded disabled:opacity-60" disabled={uploading}>
          {uploading ? 'Transcribing...' : 'Transcribe'}
        </button>
      </form>
      <textarea
        className="w-full min-h-[160px] border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded p-3"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Transcription or text for TTS"
      />
      <div className="space-x-3"></div>
      {audioUrl && (
        <audio controls src={audioUrl} className="w-full" />
      )}

      {assistantReply && (
        <div className="rounded border dark:border-gray-700 dark:bg-gray-900 p-4">
          <div className="font-medium mb-2">Assistant</div>
          <div className="whitespace-pre-wrap text-sm dark:text-gray-300">{assistantReply}</div>
        </div>
      )}

      {showModal && (
        <div className="fixed bottom-4 right-4 z-50">
          <div className="w-80 rounded border bg-white p-4 shadow-lg dark:bg-gray-900 dark:text-white dark:border-gray-700">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-medium">{showModal.title}</div>
            </div>
            <div className="w-full h-2 rounded bg-gray-200 overflow-hidden dark:bg-gray-800 mb-3">
              <div
                className="h-2 bg-black transition-all dark:bg-gray-100"
                style={{ width: `${Math.max(5, Math.min(100, showModal.progress))}%` }}
              />
            </div>
            <div className="flex items-center gap-2 text-sm">
              {showModal.mode === 'recording' && (
                <>
                  <button className="px-3 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-white" onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
                  <button className="px-3 py-1 rounded bg-red-600 text-white" onClick={stopRecording}>Stop</button>
                </>
              )}
              {showModal.mode === 'transcribing' && (
                <>
                  <button className="px-3 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-white" onClick={() => setShowModal(null)}>Hide</button>
                  <button className="px-3 py-1 rounded bg-blue-600 text-white disabled:opacity-60" disabled={!text.trim() || sending} onClick={handleSendToAssistant}>{sending ? 'Sending…' : 'Send'}</button>
                </>
              )}
              {showModal.mode === 'speaking' && (
                <>
                  <button className="px-3 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-white" onClick={() => setShowModal(null)}>Hide</button>
                  <button className="px-3 py-1 rounded bg-red-600 text-white" onClick={stopSpeaking}>Stop Speaking</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

async function getRecorder() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const rec = new MediaRecorder(stream)
  return rec
}

