import { ref, computed, watch } from 'vue'
import {
  generateId,
  COLORS,
  type BoardElement,
  type Task,
  type Column,
  type Project,
  type DashNode,
  type View,
  type DragState,
  type ColorKey,
  type Member
} from './useConstants'
import { useStorage } from './useStorage'
import { getTodayDateString } from './useDateUtils'

// Estado global reativo
const elements = ref<BoardElement[]>([])
const dashNodes = ref<DashNode[]>([])

const view = ref<View>({ x: 0, y: 0, scale: 0.85 })
const dashView = ref<View>({ x: 0, y: 0, scale: 1 })

const isDarkMode = ref(true)
const activeNav = ref<'dashboard' | 'projects'>('dashboard')
const viewMode = ref<'board' | 'list' | 'timeline' | 'calendar'>('board')
const selectedTeam = ref('Todos')
const showProfile = ref(false)

const projects = ref<Project[]>([])
const currentProject = ref<Project | null>(null)
const selectedTask = ref<Task | null>(null)

const showProjectMenu = ref(false)
const showNotifications = ref(false)
const showNewProjectModal = ref(false)
const newProjectName = ref('')
const newComment = ref('')

const dragState = ref<DragState>({
  isDragging: false,
  type: null,
  itemId: null,
  startX: 0,
  startY: 0,
  initialElPos: { x: 0, y: 0 },
  childSnapshot: [],
  ghost: null
})

// Lista de membros do projeto
const members = ref<Member[]>([])

// Lista de equipes
const teams = ref<string[]>(['Todos'])

// Flags de estado
const isInitialized = ref(false)
const isLoading = ref(false)
const isSaving = ref(false)
const THEME_STORAGE_KEY = 'zeppeli_theme_preference'
let themePrefInitialized = false

export function useBoard() {
  const storage = useStorage()

  if (!themePrefInitialized) {
    if (typeof window !== 'undefined') {
      const storedTheme = localStorage.getItem(THEME_STORAGE_KEY)
      if (storedTheme === 'dark' || storedTheme === 'light') {
        isDarkMode.value = storedTheme === 'dark'
      }
    }

    watch(isDarkMode, (value) => {
      if (typeof window === 'undefined') return
      localStorage.setItem(THEME_STORAGE_KEY, value ? 'dark' : 'light')
    })

    themePrefInitialized = true
  }

  // Computed
  const columns = computed(() =>
    elements.value.filter(e => e.type === 'column').sort((a, b) => a.x - b.x) as Column[]
  )

  const tasks = computed(() =>
    elements.value.filter(e => e.type === 'note') as Task[]
  )

  const filteredTasks = computed(() =>
    tasks.value.filter(t => selectedTeam.value === 'Todos' || t.tags.includes(selectedTeam.value))
  )

  // Persist data to localStorage (debounced)
  const persistData = () => {
    if (!isInitialized.value || !currentProject.value) return
    storage.debouncedSaveBoard(currentProject.value.id, {
      elements: elements.value,
      members: members.value,
      teams: teams.value
    })
  }

  // Watch for changes and persist
  watch([elements, members, teams], () => {
    persistData()
  }, { deep: true })

  // Load projects from localStorage
  const loadProjects = () => {
    isLoading.value = true
    try {
      const loadedProjects = storage.fetchProjects()
      if (loadedProjects.length > 0) {
        projects.value = loadedProjects
        if (!currentProject.value) {
          currentProject.value = loadedProjects[0]
        }
        return true
      }
      return false
    } catch (e) {
      console.error('Failed to load projects:', e)
      return false
    } finally {
      isLoading.value = false
    }
  }

  // Load board data for current project
  const loadBoardData = () => {
    if (!currentProject.value) return false

    isLoading.value = true
    try {
      const data = storage.loadBoard(currentProject.value.id)
      if (data) {
        elements.value = data.elements
        members.value = data.members
        teams.value = data.teams.length > 0 ? data.teams : ['Todos']
        return true
      }
      return false
    } catch (e) {
      console.error('Failed to load board data:', e)
      return false
    } finally {
      isLoading.value = false
    }
  }

  // Initialize board - load from localStorage
  const initializeBoard = (forceReset = false) => {
    if (!forceReset && isInitialized.value) return

    const hasProjects = loadProjects()

    if (hasProjects && currentProject.value) {
      loadBoardData()
    } else {
      projects.value = []
      currentProject.value = null
      elements.value = []
      members.value = []
      teams.value = ['Todos']
    }

    isInitialized.value = true
  }

  // Generate dashboard graph
  const initializeDashboard = () => {
    if (!currentProject.value) return

    const projectNode: DashNode = {
      id: 'proj_node',
      type: 'project',
      title: currentProject.value.name,
      x: 600,
      y: 50
    }

    // User stats node - connected to project on the right side
    const userStatsNode: DashNode = {
      id: 'user_stats_node',
      type: 'userStats',
      title: 'Tasks por Membro',
      x: 900,
      y: 20
    }

    // Include "Todos" board first, then other teams
    const allTeams = teams.value
    const teamNodes: DashNode[] = allTeams.map((team, i) => ({
      id: `team_${team}`,
      type: 'team',
      title: team,
      x: 250 + (i * 180),
      y: 250
    }))

    const boardNodes: DashNode[] = allTeams.map((team, i) => ({
      id: `board_${team}`,
      type: 'teamBoard',
      title: team,
      team: team,
      x: 200 + (i * 200),
      y: 450
    }))

    dashNodes.value = [projectNode, userStatsNode, ...teamNodes, ...boardNodes]
  }

  // Layout helpers
  const reorganizeLayout = (currentElements: BoardElement[]): BoardElement[] => {
    const cols = currentElements.filter(e => e.type === 'column').sort((a, b) => a.x - b.x) as Column[]
    const tasksList = currentElements.filter(e => e.type === 'note') as Task[]
    const startX = 100
    const colWidth = 360
    const gap = 50
    const padLeft = 30
    const startY = 150

    const updatedElements: BoardElement[] = []

    cols.forEach((col, index) => {
      const newX = startX + (index * (colWidth + gap))
      updatedElements.push({ ...col, x: newX })

      const colTasks = tasksList.filter(t => {
        const taskCenter = t.x + t.width / 2
        const colCenter = col.x + col.width / 2
        return Math.abs(taskCenter - colCenter) < (colWidth / 2)
      })

      colTasks.sort((a, b) => a.y - b.y)

      colTasks.forEach((t, tIndex) => {
        updatedElements.push({
          ...t,
          x: newX + padLeft,
          y: startY + 100 + (tIndex * 270)
        })
      })
    })
    return updatedElements
  }

  const getLastColumnRightX = () => {
    const cols = columns.value
    if (cols.length === 0) return 100
    const last = cols[cols.length - 1]
    return last.x + last.width + 50
  }

  // Layout constants
  const TASK_WIDTH = 300
  const TASK_HEIGHT = 260
  const TASK_PADDING = 30
  const TASK_GAP = 20 // Gap between tasks
  const HEADER_HEIGHT = 100

  const taskBelongsToColumn = (task: Task, column: Column) => {
    const taskCenterX = task.x + (task.width / 2)
    const columnStartX = column.x
    const columnEndX = column.x + column.width

    return taskCenterX >= columnStartX && taskCenterX <= columnEndX
  }

  // Actions
  const handleAddTask = (colId: string, dueDateOverride?: string) => {
    const col = elements.value.find(e => e.id === colId) as Column | undefined
    if (!col) return

    const tasksInCol = elements.value.filter(e =>
      e.type === 'note' && taskBelongsToColumn(e as Task, col)
    ) as Task[]

    // Calculate how many tasks can fit per row
    const usableWidth = col.width - (TASK_PADDING * 2)
    const tasksPerRow = Math.max(1, Math.floor(usableWidth / (TASK_WIDTH + TASK_GAP)))

    // Find next position (grid layout)
    const row = Math.floor(tasksInCol.length / tasksPerRow)
    const colIndex = tasksInCol.length % tasksPerRow

    const newX = col.x + TASK_PADDING + (colIndex * (TASK_WIDTH + TASK_GAP))
    const newY = col.y + HEADER_HEIGHT + (row * (TASK_HEIGHT + TASK_GAP))

    const newTask: Task = {
      id: generateId(),
      type: 'note',
      content: '',
      color: col.colorKey,
      tags: [],
      checklist: [],
      x: newX,
      y: newY,
      width: TASK_WIDTH,
      height: TASK_HEIGHT,
      comments: [],
      dueDate: dueDateOverride || getTodayDateString(),
      assigneeId: null
    }

    // Auto-expand column height if needed
    const requiredHeight = HEADER_HEIGHT + ((row + 1) * (TASK_HEIGHT + TASK_GAP)) + TASK_PADDING
    if (col.height < requiredHeight) {
      elements.value = elements.value.map(el => {
        if (el.id === colId) {
          return { ...el, height: requiredHeight }
        }
        return el
      })
    }

    elements.value = [...elements.value, newTask]
    selectedTask.value = newTask
  }

  const updateTask = (id: string, updates: Partial<Task>) => {
    elements.value = elements.value.map(el => {
      if (el.id === id && el.type === 'note') {
        return { ...el, ...updates } as Task
      }
      return el
    })
    if (selectedTask.value?.id === id) {
      selectedTask.value = { ...selectedTask.value, ...updates } as Task
    }
  }

  const updateColumn = (id: string, updates: Partial<Column>) => {
    const currentColumn = elements.value.find(el => el.id === id && el.type === 'column') as Column | undefined
    if (!currentColumn) return

    const mergedColumn = { ...currentColumn, ...updates } as Column

    elements.value = elements.value.map(el => {
      if (el.id === id && el.type === 'column') {
        return mergedColumn
      }

      if (updates.colorKey && el.type === 'note' && taskBelongsToColumn(el as Task, mergedColumn)) {
        const updatedTask = { ...(el as Task), color: updates.colorKey }
        if (selectedTask.value?.id === updatedTask.id) {
          selectedTask.value = { ...selectedTask.value, color: updates.colorKey }
        }
        return updatedTask
      }

      return el
    })
  }

  const deleteTask = (id: string) => {
    elements.value = elements.value.filter(e => e.id !== id)
    selectedTask.value = null
  }

  const addComment = () => {
    if (!newComment.value.trim() || !selectedTask.value) return
    const comment = {
      text: newComment.value,
      id: generateId(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    const updatedComments = [...(selectedTask.value.comments || []), comment]
    updateTask(selectedTask.value.id, { comments: updatedComments })
    newComment.value = ''
  }

  const handleCreateProject = () => {
    if (!newProjectName.value.trim()) return

    const newProject = storage.createProject(newProjectName.value, 'bg-purple-500')
    projects.value = [...projects.value, newProject]
    currentProject.value = newProject
    loadBoardData()

    newProjectName.value = ''
    showNewProjectModal.value = false
    showProjectMenu.value = false
  }

  const addNewColumn = () => {
    const cols = columns.value
    const lastCol = cols[cols.length - 1]
    const newX = lastCol ? lastCol.x + lastCol.width + 50 : 100
    const colorsKeys = Object.keys(COLORS) as ColorKey[]
    const randomColor = colorsKeys[Math.floor(Math.random() * colorsKeys.length)]

    elements.value = [...elements.value, {
      id: generateId(),
      type: 'column',
      title: 'Novo Quadro',
      colorKey: randomColor,
      x: newX,
      y: 150,
      width: 360,
      height: 750
    }]
  }

  const addMember = (name: string, role: string, memberTeams: string[]) => {
    const newMember: Member = {
      id: generateId(),
      name,
      role,
      avatar: name.toLowerCase().replace(/\s/g, ''),
      teams: memberTeams
    }
    members.value = [...members.value, newMember]
  }

  const deleteMember = (id: string) => {
    members.value = members.value.filter(m => m.id !== id)
    elements.value = elements.value.map(el => {
      if (el.type === 'note' && (el as Task).assigneeId === id) {
        return { ...el, assigneeId: null }
      }
      return el
    })
  }

  const updateMember = (id: string, updates: Partial<Member>) => {
    members.value = members.value.map(member => {
      if (member.id !== id) return member
      return {
        ...member,
        ...updates
      }
    })
  }

  const addTeam = (name: string) => {
    if (!name.trim() || teams.value.includes(name)) return
    teams.value = [...teams.value, name]
  }

  const deleteTeam = (name: string) => {
    if (teams.value.length <= 1) return // Cannot delete last team
    teams.value = teams.value.filter(t => t !== name)
    if (selectedTeam.value === name) {
      selectedTeam.value = teams.value[0] // Select first available team
    }
    elements.value = elements.value.map(el => {
      if (el.type === 'note') {
        const task = el as Task
        return { ...task, tags: task.tags.filter(t => t !== name) }
      }
      return el
    })
    members.value = members.value.map(m => ({
      ...m,
      teams: m.teams.filter(t => t !== name)
    }))
  }

  const updateTeam = (oldName: string, newName: string) => {
    if (!newName.trim() || (oldName !== newName && teams.value.includes(newName))) return
    teams.value = teams.value.map(t => t === oldName ? newName : t)
    if (selectedTeam.value === oldName) {
      selectedTeam.value = newName
    }
    elements.value = elements.value.map(el => {
      if (el.type === 'note') {
        const task = el as Task
        return { ...task, tags: task.tags.map(t => t === oldName ? newName : t) }
      }
      return el
    })
    members.value = members.value.map(m => ({
      ...m,
      teams: m.teams.map(t => t === oldName ? newName : t)
    }))
  }

  // Switch to another project
  const switchProject = (project: Project) => {
    currentProject.value = project
    loadBoardData()
    initializeDashboard()
  }

  return {
    // State
    elements,
    dashNodes,
    view,
    dashView,
    isDarkMode,
    activeNav,
    viewMode,
    selectedTeam,
    showProfile,
    projects,
    currentProject,
    selectedTask,
    showProjectMenu,
    showNotifications,
    showNewProjectModal,
    newProjectName,
    newComment,
    dragState,
    isLoading,
    isSaving,

    // Computed
    columns,
    tasks,
    filteredTasks,

    // Methods
    initializeBoard,
    initializeDashboard,
    reorganizeLayout,
    getLastColumnRightX,
    handleAddTask,
    updateTask,
    updateColumn,
    deleteTask,
    addComment,
    handleCreateProject,
    addNewColumn,
    addMember,
    updateMember,
    deleteMember,
    members,
    teams,
    addTeam,
    deleteTeam,
    updateTeam,
    switchProject,
    loadBoardData
  }
}
