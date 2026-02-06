import type { BoardElement, Member, Project } from './useConstants'

const STORAGE_KEY = 'zeppeli_data'

interface ProjectData {
  elements: BoardElement[]
  members: Member[]
  teams: string[]
}

interface StorageData {
  projects: Project[]
  projectsData: Record<string, ProjectData>
}

function getStorageData(): StorageData {
  if (typeof window === 'undefined') {
    return { projects: [], projectsData: {} }
  }

  const data = localStorage.getItem(STORAGE_KEY)
  if (!data) {
    return { projects: [], projectsData: {} }
  }

  try {
    return JSON.parse(data)
  } catch {
    return { projects: [], projectsData: {} }
  }
}

function saveStorageData(data: StorageData): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function useStorage() {
  // Fetch all projects
  const fetchProjects = (): Project[] => {
    const data = getStorageData()
    return data.projects
  }

  // Create a new project with default columns
  const createProject = (name: string, color?: string): Project => {
    const data = getStorageData()

    const newProject: Project = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      color: color || 'bg-purple-500'
    }

    // Create default columns for the project
    const defaultElements: BoardElement[] = [
      {
        id: Math.random().toString(36).substr(2, 9),
        type: 'column',
        title: 'A fazer',
        colorKey: 'yellow',
        x: 100,
        y: 150,
        width: 360,
        height: 750
      },
      {
        id: Math.random().toString(36).substr(2, 9),
        type: 'column',
        title: 'Em Progresso',
        colorKey: 'blue',
        x: 510,
        y: 150,
        width: 360,
        height: 750
      },
      {
        id: Math.random().toString(36).substr(2, 9),
        type: 'column',
        title: 'Concluído',
        colorKey: 'green',
        x: 920,
        y: 150,
        width: 360,
        height: 750
      }
    ]

    data.projects.push(newProject)
    data.projectsData[newProject.id] = {
      elements: defaultElements,
      members: [],
      teams: ['Todos']
    }

    saveStorageData(data)
    return newProject
  }

  // Delete a project
  const deleteProject = (id: string): boolean => {
    const data = getStorageData()

    data.projects = data.projects.filter(p => p.id !== id)
    delete data.projectsData[id]

    saveStorageData(data)
    return true
  }

  // Load board data for a project
  const loadBoard = (projectId: string): ProjectData | null => {
    const data = getStorageData()
    return data.projectsData[projectId] || null
  }

  // Save board data for a project
  const saveBoard = (projectId: string, projectData: ProjectData): boolean => {
    const data = getStorageData()
    data.projectsData[projectId] = projectData
    saveStorageData(data)
    return true
  }

  // Debounced save
  let saveTimeout: ReturnType<typeof setTimeout> | null = null
  const debouncedSaveBoard = (projectId: string, projectData: ProjectData, delay = 500) => {
    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }
    saveTimeout = setTimeout(() => {
      saveBoard(projectId, projectData)
    }, delay)
  }

  return {
    fetchProjects,
    createProject,
    deleteProject,
    loadBoard,
    saveBoard,
    debouncedSaveBoard
  }
}
