import type { Component } from 'vue'
import { Folder, FileText, Table2, Terminal, Globe, Settings, Wallet } from 'lucide-vue-next'
import type { AppId } from '@/stores/windows'
import FileManager from './FileManager.vue'
import DocumentEditor from './DocumentEditor.vue'
import SpreadsheetApp from './SpreadsheetApp.vue'
import TerminalApp from './TerminalApp.vue'
import BrowserApp from './BrowserApp.vue'
import SettingsApp from './SettingsApp.vue'
import WalletApp from './WalletApp.vue'

export interface AppDef {
  id: AppId
  name: string
  icon: Component
  tint: string
  component: Component
  description: string
}

export const APPS: AppDef[] = [
  { id: 'files', name: 'Files', icon: Folder, tint: 'from-sky-400 to-brand-500', component: FileManager, description: 'Browse, create and manage your files' },
  { id: 'editor', name: 'Documents', icon: FileText, tint: 'from-brand-400 to-indigo-600', component: DocumentEditor, description: 'Write and format documents' },
  { id: 'sheet', name: 'Spreadsheet', icon: Table2, tint: 'from-emerald-400 to-emerald-600', component: SpreadsheetApp, description: 'Tables with formulas' },
  { id: 'terminal', name: 'Terminal', icon: Terminal, tint: 'from-slate-600 to-slate-900', component: TerminalApp, description: 'Simulated Linux shell' },
  { id: 'browser', name: 'Browser', icon: Globe, tint: 'from-cyan-400 to-sky-600', component: BrowserApp, description: 'Offline browser simulation' },
  { id: 'wallet', name: 'Wallet', icon: Wallet, tint: 'from-amber-400 to-orange-500', component: WalletApp, description: 'Live usage and demo credits' },
  { id: 'settings', name: 'Settings', icon: Settings, tint: 'from-slate-400 to-slate-600', component: SettingsApp, description: 'Wallpaper, clock, system info' },
]

export const appById = (id: AppId) => APPS.find((a) => a.id === id)!
