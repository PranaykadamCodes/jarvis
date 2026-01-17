"use client"
import { useState } from 'react'
import { Plus, Pin, PinOff, Check, Copy, Trash2, Mail, CalendarDays, ListChecks, AtSign, Sparkles, Edit } from 'lucide-react'

export default function DashboardPage() {
  const [summary, setSummary] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [digest, setDigest] = useState<any>(null)
  const [notes, setNotes] = useState<{ id: string; text: string; pinned?: boolean; done?: boolean }[]>([])

  async function handleSummarize() {
    setLoading(true)
    try {
      const digestResp = await fetch(process.env.NEXT_PUBLIC_API_BASE + "/digest/today")
      const djson = await digestResp.json()
      setDigest(djson)
      const text = JSON.stringify(djson)
      const resp = await fetch(process.env.NEXT_PUBLIC_API_BASE + "/llm/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      })
      const data = await resp.json()
      setSummary(data.summary || "")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold inline-flex items-center gap-2"><Sparkles size={20}/> Todays Digest</h1>
        <button
          className="px-4 py-2 rounded bg-black text-white dark:bg-white dark:text-black disabled:opacity-60"
          onClick={handleSummarize}
          disabled={loading}
        >
          {loading ? "Summarizing..." : "Summarize today"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StickyCard title="Emails" icon={<Mail size={14}/>} items={(digest?.emails || []).map((e: any) => e.subject || e.text || "Email")} color="bg-yellow-100"/>
        <StickyCard title="Meetings" icon={<CalendarDays size={14}/>} items={(digest?.meetings || []).map((m: any) => m.title || m.summary || "Meeting")} color="bg-pink-100"/>
        <StickyCard title="Tasks" icon={<ListChecks size={14}/>} items={(digest?.tasks || []).map((t: any) => t.title || t.subject || "Task")} color="bg-green-100"/>
        <StickyCard title="Mentions" icon={<AtSign size={14}/>} items={(digest?.mentions || []).map((s: any) => s.text || s.title || "Mention")} color="bg-blue-100"/>
      </div>

      <div className="rounded border bg-white p-6 dark:bg-gray-900 dark:text-white dark:border-gray-700">
        <h2 className="font-medium mb-2">AI Summary</h2>
        <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{summary || "No summary yet."}</p>
      </div>

      <NotesBoard notes={notes} setNotes={setNotes} />
    </main>
  )
}

function StickyCard({ title, items, color, icon }: { title: string; items: string[]; color: string; icon?: React.ReactNode }) {
  const colorCombos = {
    'bg-yellow-100': 'bg-gradient-to-br from-yellow-100 to-yellow-200 dark:from-yellow-900 dark:to-yellow-800 dark:text-yellow-100',
    'bg-pink-100': 'bg-gradient-to-br from-pink-100 to-pink-200 dark:from-pink-900 dark:to-pink-800 dark:text-pink-100',
    'bg-green-100': 'bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 dark:text-green-100',
    'bg-blue-100': 'bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 dark:text-blue-100'
  }
  
  return (
    <div className={`p-5 rounded shadow ${colorCombos[color as keyof typeof colorCombos] || color} min-h-[200px] transition-transform hover:scale-[1.01]`}>
      <div className="font-semibold mb-2 inline-flex items-center gap-2">{icon} {title}</div>
      <ul className="list-disc list-inside space-y-1 text-sm">
        {(items && items.length ? items : ["No items"]).slice(0, 8).map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  )
}

function NotesBoard({ notes, setNotes }: { notes: { id: string; title?: string; text: string; pinned?: boolean; done?: boolean }[]; setNotes: any }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editText, setEditText] = useState('')
  
  function addNote() { setOpen(true) }
  function editNote(id: string) { 
    const note = notes.find(n => n.id === id)
    if (note) {
      setEditing(id)
      setEditTitle(note.title || '')
      setEditText(note.text)
    }
  }
  function saveEdit() {
    if (editText.trim()) {
      setNotes((n: any) => n.map((x: any) => x.id === editing ? {...x, title: editTitle.trim(), text: editText.trim()} : x))
      setEditing(null)
      setEditTitle('')
      setEditText('')
    }
  }
  function togglePin(id: string) { setNotes((n: any) => n.map((x: any) => x.id===id?{...x, pinned:!x.pinned}:x)) }
  function toggleDone(id: string) { setNotes((n: any) => n.map((x: any) => x.id===id?{...x, done:!x.done}:x)) }
  function remove(id: string) { setNotes((n: any) => n.filter((x: any) => x.id !== id)) }
  function copy(text: string) { navigator.clipboard.writeText(text) }

  const sorted = [...notes].sort((a,b)=> (b.pinned?1:0)-(a.pinned?1:0))

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Sticky Notes</h2>
        <button className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black rounded inline-flex items-center gap-1" onClick={addNote}><Plus size={16}/> Add</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {sorted.map(n => (
          <div key={n.id} className={`p-4 rounded shadow bg-gradient-to-br from-yellow-100 to-yellow-200 dark:from-yellow-900 dark:to-yellow-800 dark:text-yellow-100 transition-transform hover:scale-[1.01] ${n.done?'opacity-60 line-through':''}`}>
            {n.title && <div className="font-semibold text-sm mb-2 border-b border-yellow-300 dark:border-yellow-700 pb-1">{n.title}</div>}
            <div className="text-sm whitespace-pre-wrap mb-3">{n.text}</div>
            <div className="flex flex-wrap gap-1 text-xs">
              <button className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 inline-flex items-center gap-1" onClick={()=>togglePin(n.id)}>{n.pinned?<><PinOff size={12}/> Unpin</>:<><Pin size={12}/> Pin</>}</button>
              <button className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 inline-flex items-center gap-1" onClick={()=>copy(n.text)}><Copy size={12}/> Copy</button>
              <button className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 inline-flex items-center gap-1" onClick={()=>editNote(n.id)}><Edit size={12}/> Edit</button>
              <button className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 inline-flex items-center gap-1" onClick={()=>toggleDone(n.id)}>{n.done?<><Check size={12}/> Undo</>:<><Check size={12}/> Done</>}</button>
              <button className="px-2 py-1 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 inline-flex items-center gap-1" onClick={()=>remove(n.id)}><Trash2 size={12}/> Delete</button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 dark:text-white dark:border-gray-700 rounded shadow w-full max-w-md p-5 space-y-4">
            <div className="text-lg font-medium">New note</div>
            <input className="w-full border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded p-2" value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} placeholder="Note title (optional)"/>
            <textarea className="w-full min-h-[140px] border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded p-3" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Type your note..."/>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-2 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200" onClick={()=>{setOpen(false); setDraft(''); setNoteTitle('')}}>Cancel</button>
              <button className="px-4 py-2 rounded bg-black text-white dark:bg-white dark:text-black" onClick={()=>{ if(draft.trim()){ setNotes((n:any)=>[{id:crypto.randomUUID(), title: noteTitle.trim(), text:draft.trim()}, ...n]); setDraft(''); setNoteTitle(''); setOpen(false);} }}>Save</button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 dark:text-white dark:border-gray-700 rounded shadow w-full max-w-md p-5 space-y-4">
            <div className="text-lg font-medium">Edit note</div>
            <input className="w-full border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded p-2" value={editTitle} onChange={e=>setEditTitle(e.target.value)} placeholder="Note title (optional)"/>
            <textarea className="w-full min-h-[140px] border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded p-3" value={editText} onChange={e=>setEditText(e.target.value)} placeholder="Type your note..."/>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-2 rounded border dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200" onClick={()=>{setEditing(null); setEditTitle(''); setEditText('')}}>Cancel</button>
              <button className="px-4 py-2 rounded bg-black text-white dark:bg-white dark:text-black" onClick={saveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

