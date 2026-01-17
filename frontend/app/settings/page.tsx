"use client"
import { useState } from 'react'
import { Mail, CalendarDays, Slack, Cog, Link as LinkIcon, Github, Twitter, Youtube, MessageSquare, FileText, Database, Zap } from 'lucide-react'

export default function SettingsPage() {
  const base = process.env.NEXT_PUBLIC_API_BASE
  const [google, setGoogle] = useState({ clientId: '', clientSecret: '', connected: false })
  const [slack, setSlack] = useState({ clientId: '', clientSecret: '', connected: false })
  const [taiga, setTaiga] = useState({ clientId: '', clientSecret: '', connected: false })
  const [github, setGithub] = useState({ clientId: '', clientSecret: '', connected: false })
  const [discord, setDiscord] = useState({ clientId: '', clientSecret: '', connected: false })
  const [notion, setNotion] = useState({ clientId: '', clientSecret: '', connected: false })
  const [trello, setTrello] = useState({ clientId: '', clientSecret: '', connected: false })

  const [loading, setLoading] = useState<string | null>(null)
  async function connect(path: string, provider: string) {
    setLoading(provider)
    window.location.href = `${base}${path}`
  }

  return (
    <main className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold inline-flex items-center gap-3">
          <Zap className="text-blue-500" size={32}/> 
          Integrations
        </h1>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Connect your favorite tools and services to JARVIS for a unified productivity experience. 
          Manage emails, tasks, messages, and more from one place.
        </p>
      </div>

      {/* Communication & Collaboration */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <MessageSquare className="text-green-500" size={24}/> 
          Communication & Collaboration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProviderCard
            title="Google Workspace"
            subtitle="Gmail + Calendar + Drive"
            icon={<span className="inline-flex items-center gap-1 text-blue-500"><Mail size={16}/> <CalendarDays size={16}/></span>}
            clientId={google.clientId}
            clientSecret={google.clientSecret}
            connected={google.connected}
            onClientId={(v)=>setGoogle({...google, clientId:v})}
            onClientSecret={(v)=>setGoogle({...google, clientSecret:v})}
            onConnect={()=>connect('/auth/google/login','google')}
            loading={loading==='google'}
            color="blue"
          />
          <ProviderCard
            title="Slack"
            subtitle="Team Messages + Notifications"
            icon={<Slack className="text-purple-500" size={16}/>} 
            clientId={slack.clientId}
            clientSecret={slack.clientSecret}
            connected={slack.connected}
            onClientId={(v)=>setSlack({...slack, clientId:v})}
            onClientSecret={(v)=>setSlack({...slack, clientSecret:v})}
            onConnect={()=>connect('/auth/slack/login','slack')}
            loading={loading==='slack'}
            color="purple"
          />
          <ProviderCard
            title="Discord"
            subtitle="Community & Voice Chat"
            icon={<MessageSquare className="text-indigo-500" size={16}/>} 
            clientId={discord.clientId}
            clientSecret={discord.clientSecret}
            connected={discord.connected}
            onClientId={(v)=>setDiscord({...discord, clientId:v})}
            onClientSecret={(v)=>setDiscord({...discord, clientSecret:v})}
            onConnect={()=>connect('/auth/discord/login','discord')}
            loading={loading==='discord'}
            color="indigo"
          />
        </div>
      </div>

      {/* Project Management */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <FileText className="text-orange-500" size={24}/> 
          Project Management
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProviderCard
            title="Taiga"
            subtitle="Agile Project Management"
            icon={<LinkIcon className="text-green-500" size={16}/>} 
            clientId={taiga.clientId}
            clientSecret={taiga.clientSecret}
            connected={taiga.connected}
            onClientId={(v)=>setTaiga({...taiga, clientId:v})}
            onClientSecret={(v)=>setTaiga({...taiga, clientSecret:v})}
            onConnect={()=>connect('/auth/taiga/login','taiga')}
            loading={loading==='taiga'}
            color="green"
          />
          <ProviderCard
            title="Trello"
            subtitle="Kanban Boards & Cards"
            icon={<Database className="text-blue-500" size={16}/>} 
            clientId={trello.clientId}
            clientSecret={trello.clientSecret}
            connected={trello.connected}
            onClientId={(v)=>setTrello({...trello, clientId:v})}
            onClientSecret={(v)=>setTrello({...trello, clientSecret:v})}
            onConnect={()=>connect('/auth/trello/login','trello')}
            loading={loading==='trello'}
            color="blue"
          />
          <ProviderCard
            title="Notion"
            subtitle="All-in-One Workspace"
            icon={<FileText className="text-gray-500" size={16}/>} 
            clientId={notion.clientId}
            clientSecret={notion.clientSecret}
            connected={notion.connected}
            onClientId={(v)=>setNotion({...notion, clientId:v})}
            onClientSecret={(v)=>setNotion({...notion, clientSecret:v})}
            onConnect={()=>connect('/auth/notion/login','notion')}
            loading={loading==='notion'}
            color="gray"
          />
        </div>
      </div>

      {/* Development */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Github className="text-gray-700" size={24}/> 
          Development
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProviderCard
            title="GitHub"
            subtitle="Code Repositories & Issues"
            icon={<Github className="text-gray-700" size={16}/>} 
            clientId={github.clientId}
            clientSecret={github.clientSecret}
            connected={github.connected}
            onClientId={(v)=>setGithub({...github, clientId:v})}
            onClientSecret={(v)=>setGithub({...github, clientSecret:v})}
            onConnect={()=>connect('/auth/github/login','github')}
            loading={loading==='github'}
            color="gray"
          />
        </div>
      </div>
    </main>
  )
}

function ProviderCard({ title, subtitle, icon, clientId, clientSecret, connected, onClientId, onClientSecret, onConnect, loading, color = "blue" }:{
  title:string; subtitle:string; icon: React.ReactNode; clientId:string; clientSecret:string; connected:boolean; onClientId:(v:string)=>void; onClientSecret:(v:string)=>void; onConnect:()=>void; loading:boolean; color?:string
}){
  const colorClasses = {
    blue: "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20",
    purple: "border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-900/20",
    green: "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20",
    indigo: "border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-900/20",
    orange: "border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-900/20",
    gray: "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/20"
  }

  return (
    <div className={`rounded-lg border-2 p-6 space-y-4 shadow-sm transition-all hover:shadow-md ${connected ? colorClasses[color as keyof typeof colorClasses] : "bg-white dark:bg-gray-900 dark:text-white dark:border-gray-700"}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${connected ? "bg-white/80 dark:bg-gray-800/80" : "bg-gray-100 dark:bg-gray-800"}`}>
            {icon}
          </div>
          <div>
            <div className="font-semibold text-lg">{title}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</div>
          </div>
        </div>
        {connected && (
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium">Connected</span>
          </div>
        )}
      </div>
      
      {!connected && (
        <>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Client ID</label>
              <input 
                className="border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg p-3 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                placeholder="Enter your Client ID" 
                value={clientId} 
                onChange={e=>onClientId(e.target.value)} 
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Client Secret</label>
              <input 
                className="border dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg p-3 w-full focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                placeholder="Enter your Client Secret" 
                type="password" 
                value={clientSecret} 
                onChange={e=>onClientSecret(e.target.value)} 
              />
            </div>
          </div>
          
          <button 
            className="w-full px-4 py-3 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg font-medium transition-all disabled:opacity-60 disabled:cursor-not-allowed" 
            onClick={onConnect} 
            disabled={loading}
          >
            {loading && (
              <span className="inline-block h-4 w-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
            )}
            {loading ? 'Connecting…' : 'Connect Integration'}
          </button>
        </>
      )}
      
      {connected && (
        <div className="space-y-3">
          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-sm text-green-700 dark:text-green-300">
              ✅ Successfully connected! JARVIS can now access your {title} data.
            </p>
          </div>
          <button 
            className="w-full px-4 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
            onClick={() => {/* Add disconnect functionality */}}
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  )
}

