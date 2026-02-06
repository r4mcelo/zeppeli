export const COLORS = {
  yellow: { bg: '#fef08a', dot: 'bg-yellow-400', text: 'text-yellow-400', name: 'Amarelo' },
  blue: { bg: '#bfdbfe', dot: 'bg-blue-400', text: 'text-blue-400', name: 'Azul' },
  green: { bg: '#bbf7d0', dot: 'bg-green-400', text: 'text-green-400', name: 'Verde' },
  pink: { bg: '#fbcfe8', dot: 'bg-pink-400', text: 'text-pink-400', name: 'Rosa' },
  red: { bg: '#fecaca', dot: 'bg-red-400', text: 'text-red-400', name: 'Vermelho' },
  purple: { bg: '#e9d5ff', dot: 'bg-purple-400', text: 'text-purple-400', name: 'Roxo' },
  gray: { bg: '#e5e7eb', dot: 'bg-gray-400', text: 'text-gray-400', name: 'Cinza' },
  orange: { bg: '#fed7aa', dot: 'bg-orange-300', text: 'text-orange-300', name: 'Laranja' },
  amber: { bg: '#fde68a', dot: 'bg-amber-300', text: 'text-amber-300', name: 'Âmbar' },
  lime: { bg: '#d9f99d', dot: 'bg-lime-300', text: 'text-lime-300', name: 'Lima' },
  emerald: { bg: '#a7f3d0', dot: 'bg-emerald-300', text: 'text-emerald-300', name: 'Esmeralda' },
  teal: { bg: '#99f6e4', dot: 'bg-teal-300', text: 'text-teal-300', name: 'Petróleo' },
  cyan: { bg: '#a5f3fc', dot: 'bg-cyan-300', text: 'text-cyan-300', name: 'Ciano' },
  sky: { bg: '#bae6fd', dot: 'bg-sky-300', text: 'text-sky-300', name: 'Céu' },
  indigo: { bg: '#c7d2fe', dot: 'bg-indigo-300', text: 'text-indigo-300', name: 'Índigo' },
  violet: { bg: '#ddd6fe', dot: 'bg-violet-300', text: 'text-violet-300', name: 'Violeta' },
  fuchsia: { bg: '#f5d0fe', dot: 'bg-fuchsia-300', text: 'text-fuchsia-300', name: 'Fúcsia' },
  rose: { bg: '#fecdd3', dot: 'bg-rose-300', text: 'text-rose-300', name: 'Rosé' }
}

export interface Member {
  id: string
  name: string
  role: string
  avatar: string
  teams: string[]
}

export const generateId = () => Math.random().toString(36).substr(2, 9)

export type ColorKey = keyof typeof COLORS

export interface ChecklistItem {
  text: string
  done: boolean
}

export interface Comment {
  id: string
  text: string
  date: string
}

export interface Task {
  id: string
  type: 'note'
  content: string
  color: ColorKey
  x: number
  y: number
  width: number
  height: number
  tags: string[]
  checklist: ChecklistItem[]
  comments: Comment[]
  dueDate: string | null
  assigneeId: string | null
}

export interface Column {
  id: string
  type: 'column'
  title: string
  colorKey: ColorKey
  x: number
  y: number
  width: number
  height: number
}

export type BoardElement = Task | Column

export interface Project {
  id: string
  name: string
  color: string
}

export interface DashNode {
  id: string
  type: 'project' | 'team' | 'teamBoard' | 'userStats'
  title: string
  x: number
  y: number
  team?: string
}

export interface View {
  x: number
  y: number
  scale: number
}

export interface DragState {
  isDragging: boolean
  type: string | null
  itemId: string | null
  startX: number
  startY: number
  initialElPos: { x: number; y: number }
  childSnapshot: { id: string; startX: number; startY: number }[]
  ghost: { x: number; y: number; width: number; height: number } | null
}
