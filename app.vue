<script setup lang="ts">
import { Minus, Plus } from 'lucide-vue-next'
import { useBoard } from '~/composables/useBoard'
import { type Task, type Column, type DashNode, type BoardElement } from '~/composables/useConstants'

const {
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
  showNewProjectModal,
  newProjectName,
  newComment,
  dragState,
  columns,
  tasks,
  initializeBoard,
  initializeDashboard,
  getLastColumnRightX,
  handleAddTask,
  updateTask,
  updateColumn,
  deleteTask,
  addComment,
  handleCreateProject,
  addNewColumn,
  teams,
  addTeam,
  deleteTeam,
  updateTeam,
  members,
  isLoading,
  switchProject
} = useBoard()

const canvasRef = ref<HTMLElement | null>(null)
const projectMenuRef = ref<HTMLElement | null>(null)
const profileRef = ref<HTMLElement | null>(null)

const dragRef = ref({ startX: 0, startY: 0 })

// Resize state
const resizeState = ref<{
  isResizing: boolean
  columnId: string | null
  direction: 'right' | 'bottom' | 'corner' | null
  startX: number
  startY: number
  initialWidth: number
  initialHeight: number
}>({
  isResizing: false,
  columnId: null,
  direction: null,
  startX: 0,
  startY: 0,
  initialWidth: 0,
  initialHeight: 0
})

// Initialize on mount
const syncThemeClass = (dark: boolean) => {
  if (typeof document === 'undefined') return
  const rootEl = document.documentElement
  rootEl.classList.remove('theme-dark', 'theme-light')
  rootEl.classList.add(dark ? 'theme-dark' : 'theme-light')
}

if (typeof document !== 'undefined') {
  syncThemeClass(isDarkMode.value)
}

onMounted(async () => {
  syncThemeClass(isDarkMode.value)
  await initializeBoard()
  initializeDashboard()
})

watch(isDarkMode, (value) => {
  syncThemeClass(value)
})

// Watch for project changes - only update dashboard
watch(currentProject, () => {
  initializeDashboard()
})

// Watch for team changes - update dashboard to show new team nodes
watch(teams, () => {
  initializeDashboard()
}, { deep: true })

// Close task modal when opening members popup
watch(showProfile, (newVal) => {
  if (newVal) {
    selectedTask.value = null
  }
})

// Click outside handlers
onMounted(() => {
  const clickOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement
    if (projectMenuRef.value && !projectMenuRef.value.contains(target)) {
      showProjectMenu.value = false
    }
    if (profileRef.value && !profileRef.value.contains(target) && showProfile.value) {
      showProfile.value = false
    }
  }
  document.addEventListener('mousedown', clickOutside)
  onUnmounted(() => document.removeEventListener('mousedown', clickOutside))
})

// Canvas coordinate helpers
const getCanvasCoords = (e: MouseEvent, currentView: { x: number; y: number; scale: number }) => {
  if (!canvasRef.value) return { x: 0, y: 0 }
  const rect = canvasRef.value.getBoundingClientRect()
  return {
    x: (e.clientX - rect.left - currentView.x) / currentView.scale,
    y: (e.clientY - rect.top - currentView.y) / currentView.scale
  }
}

// Mouse handlers
const handleMouseDown = (e: MouseEvent, item: BoardElement | DashNode | null = null) => {
  const isDashboard = activeNav.value === 'dashboard'
  const currentView = isDashboard ? dashView.value : view.value

  // Pan: botão do meio, botão direito, ou clique no fundo (sem item)
  if (e.button === 1 || e.button === 2 || !item) {
    dragRef.value = { startX: e.clientX, startY: e.clientY }
    dragState.value = {
      isDragging: true,
      type: 'pan',
      itemId: null,
      startX: 0,
      startY: 0,
      initialElPos: { x: 0, y: 0 },
      childSnapshot: [],
      ghost: null
    }
    return
  }

  if (item) {
    e.preventDefault()
    const coords = getCanvasCoords(e, currentView)
    dragRef.value = { startX: coords.x, startY: coords.y }

    let childSnapshot: { id: string; startX: number; startY: number }[] = []
    if (!isDashboard && item.type === 'column') {
      const col = item as Column
      childSnapshot = elements.value
        .filter(el => el.type === 'note' && el.x > col.x && el.x < col.x + col.width)
        .map(el => ({ id: el.id, startX: el.x, startY: el.y }))
    }

    dragState.value = {
      isDragging: true,
      type: isDashboard ? 'dashNode' : item.type,
      itemId: item.id,
      startX: coords.x,
      startY: coords.y,
      initialElPos: { x: item.x, y: item.y },
      childSnapshot,
      ghost: null
    }
  }
}

const handleMouseMove = (e: MouseEvent) => {
  // Handle resize
  if (resizeState.value.isResizing) {
    handleResizeMove(e)
    return
  }

  if (!dragState.value.isDragging) return
  const isDashboard = activeNav.value === 'dashboard'

  if (dragState.value.type === 'pan') {
    const dx = e.clientX - dragRef.value.startX
    const dy = e.clientY - dragRef.value.startY
    dragRef.value = { startX: e.clientX, startY: e.clientY }

    if (isDashboard) {
      dashView.value = { ...dashView.value, x: dashView.value.x + dx, y: dashView.value.y + dy }
    } else {
      view.value = { ...view.value, x: view.value.x + dx, y: view.value.y + dy }
    }
    return
  }

  const currentView = isDashboard ? dashView.value : view.value
  const coords = getCanvasCoords(e, currentView)
  const totalDx = coords.x - dragState.value.startX
  const totalDy = coords.y - dragState.value.startY

  if (isDashboard) {
    dashNodes.value = dashNodes.value.map(n => {
      if (n.id === dragState.value.itemId) {
        return { ...n, x: dragState.value.initialElPos.x + totalDx, y: dragState.value.initialElPos.y + totalDy }
      }
      return n
    })
  } else {
    elements.value = elements.value.map(el => {
      if (el.id === dragState.value.itemId) {
        if (dragState.value.type === 'column') {
          return { ...el, x: dragState.value.initialElPos.x + totalDx, y: dragState.value.initialElPos.y + totalDy }
        }
        return { ...el, x: dragState.value.initialElPos.x + totalDx, y: dragState.value.initialElPos.y + totalDy }
      }
      if (dragState.value.type === 'column') {
        const child = dragState.value.childSnapshot.find(c => c.id === el.id)
        if (child) {
          return { ...el, x: child.startX + totalDx, y: child.startY + totalDy }
        }
      }
      return el
    })

    if (dragState.value.type === 'note') {
      const draggedEl = elements.value.find(el => el.id === dragState.value.itemId) as Task
      if (draggedEl) {
        const cols = columns.value
        const itemCenter = { x: draggedEl.x + draggedEl.width / 2, y: draggedEl.y + draggedEl.height / 2 }
        const targetCol = cols.find(col => itemCenter.x > col.x && itemCenter.x < col.x + col.width)

        if (targetCol) {
          const tasksInCol = elements.value
            .filter(t => t.type === 'note' && t.id !== draggedEl.id && t.x > targetCol.x && t.x < targetCol.x + targetCol.width)
            .sort((a, b) => a.y - b.y)

          let insertY = targetCol.y + 100
          for (const t of tasksInCol) {
            if (itemCenter.y > t.y + t.height / 2) {
              insertY = t.y + 270
            } else {
              break
            }
          }
          dragState.value = { ...dragState.value, ghost: { x: targetCol.x + 30, y: insertY, width: draggedEl.width, height: draggedEl.height } }
        } else {
          dragState.value = { ...dragState.value, ghost: null }
        }
      }
    }
  }
}

const handleMouseUp = () => {
  // Handle resize end
  if (resizeState.value.isResizing) {
    handleResizeEnd()
    return
  }

  if (activeNav.value === 'projects' && dragState.value.isDragging && dragState.value.type === 'note') {
    // Layout constants (same as useBoard)
    const TASK_WIDTH = 300
    const TASK_HEIGHT = 260
    const TASK_PADDING = 30
    const TASK_GAP = 20
    const HEADER_HEIGHT = 100

    const draggedTask = elements.value.find(el => el.id === dragState.value.itemId) as Task | undefined
    if (draggedTask) {
      // Find which column the task is in
      const targetCol = columns.value.find(col =>
        draggedTask.x + draggedTask.width / 2 > col.x &&
        draggedTask.x + draggedTask.width / 2 < col.x + col.width
      )
      if (targetCol) {
        // Get all tasks in this column (excluding the dragged one)
        const otherTasksInCol = elements.value
          .filter(el => el.type === 'note' && el.id !== draggedTask.id && el.x >= targetCol.x && el.x < targetCol.x + targetCol.width)
          .sort((a, b) => a.y - b.y || a.x - b.x) as Task[]

        // Calculate grid parameters
        const usableWidth = targetCol.width - (TASK_PADDING * 2)
        const tasksPerRow = Math.max(1, Math.floor(usableWidth / (TASK_WIDTH + TASK_GAP)))

        // Find insert position based on drag position
        let insertIndex = otherTasksInCol.length
        const draggedRow = Math.floor((draggedTask.y - targetCol.y - HEADER_HEIGHT) / (TASK_HEIGHT + TASK_GAP))
        const draggedCol = Math.floor((draggedTask.x - targetCol.x - TASK_PADDING) / (TASK_WIDTH + TASK_GAP))
        const draggedGridIndex = (draggedRow * tasksPerRow) + Math.min(draggedCol, tasksPerRow - 1)

        for (let i = 0; i < otherTasksInCol.length; i++) {
          const t = otherTasksInCol[i]
          const tRow = Math.floor((t.y - targetCol.y - HEADER_HEIGHT) / (TASK_HEIGHT + TASK_GAP))
          const tCol = Math.floor((t.x - targetCol.x - TASK_PADDING) / (TASK_WIDTH + TASK_GAP))
          const tGridIndex = (tRow * tasksPerRow) + tCol
          if (draggedGridIndex <= tGridIndex) {
            insertIndex = i
            break
          }
        }

        // Build final task list with dragged task inserted
        const finalTasks = [...otherTasksInCol]
        finalTasks.splice(insertIndex, 0, draggedTask)

        // Update all positions in grid layout
        elements.value = elements.value.map(el => {
          const taskIndex = finalTasks.findIndex(t => t.id === el.id)
          if (taskIndex !== -1) {
            const row = Math.floor(taskIndex / tasksPerRow)
            const col = taskIndex % tasksPerRow
            const newX = targetCol.x + TASK_PADDING + (col * (TASK_WIDTH + TASK_GAP))
            const newY = targetCol.y + HEADER_HEIGHT + (row * (TASK_HEIGHT + TASK_GAP))
            return {
              ...el,
              x: newX,
              y: newY,
              color: el.id === draggedTask.id ? targetCol.colorKey : (el as Task).color
            }
          }
          return el
        })

        // Auto-expand column height if needed
        const totalRows = Math.ceil(finalTasks.length / tasksPerRow)
        const requiredHeight = HEADER_HEIGHT + (totalRows * (TASK_HEIGHT + TASK_GAP)) + TASK_PADDING
        if (targetCol.height < requiredHeight) {
          elements.value = elements.value.map(el => {
            if (el.id === targetCol.id) {
              return { ...el, height: requiredHeight }
            }
            return el
          })
        }
      }
    }
  }
  dragState.value = {
    isDragging: false,
    type: null,
    itemId: null,
    startX: 0,
    startY: 0,
    initialElPos: { x: 0, y: 0 },
    childSnapshot: [],
    ghost: null
  }
}

const handleWheel = (e: WheelEvent) => {
  e.preventDefault()
  const scaleAmount = -e.deltaY * 0.001
  if (activeNav.value === 'dashboard') {
    const newScale = Math.min(Math.max(0.2, dashView.value.scale + scaleAmount), 3)
    dashView.value = { ...dashView.value, scale: newScale }
  } else {
    const newScale = Math.min(Math.max(0.4, view.value.scale + scaleAmount), 3)
    view.value = { ...view.value, scale: newScale }
  }
}

// Dashboard node mouse down handler
const handleDashNodeMouseDown = (e: MouseEvent, node: DashNode) => {
  handleMouseDown(e, node)
}

// Task click handler
const handleTaskClick = (task: Task) => {
  showProfile.value = false // Close members popup when opening task
  selectedTask.value = task
}

// Column header mouse down
const handleColumnMouseDown = (e: MouseEvent, col: Column) => {
  handleMouseDown(e, col)
}

// Column resize start
const handleResizeStart = (e: MouseEvent, col: Column, direction: 'right' | 'bottom' | 'corner') => {
  e.stopPropagation()
  resizeState.value = {
    isResizing: true,
    columnId: col.id,
    direction,
    startX: e.clientX,
    startY: e.clientY,
    initialWidth: col.width,
    initialHeight: col.height
  }
}

// Handle resize move
const handleResizeMove = (e: MouseEvent) => {
  if (!resizeState.value.isResizing || !resizeState.value.columnId) return

  const dx = (e.clientX - resizeState.value.startX) / view.value.scale
  const dy = (e.clientY - resizeState.value.startY) / view.value.scale

  // Minimum width = post-it width (300) + padding (30 each side)
  const minWidth = 360
  const minHeight = 400

  elements.value = elements.value.map(el => {
    if (el.id === resizeState.value.columnId && el.type === 'column') {
      const col = el as Column
      let newWidth = col.width
      let newHeight = col.height

      if (resizeState.value.direction === 'right' || resizeState.value.direction === 'corner') {
        newWidth = Math.max(minWidth, resizeState.value.initialWidth + dx)
      }
      if (resizeState.value.direction === 'bottom' || resizeState.value.direction === 'corner') {
        newHeight = Math.max(minHeight, resizeState.value.initialHeight + dy)
      }

      return { ...col, width: newWidth, height: newHeight }
    }
    return el
  })
}

// Handle resize end
const handleResizeEnd = () => {
  resizeState.value = {
    isResizing: false,
    columnId: null,
    direction: null,
    startX: 0,
    startY: 0,
    initialWidth: 0,
    initialHeight: 0
  }
}

// Task mouse down
const handleTaskMouseDown = (e: MouseEvent, task: Task) => {
  handleMouseDown(e, task)
}

// Get task count for column
const getTaskCount = (col: Column) => {
  return elements.value.filter(t =>
    t.type === 'note' &&
    (selectedTeam.value === 'Todos' || (t as Task).tags.includes(selectedTeam.value)) &&
    t.x > col.x &&
    t.x < col.x + col.width
  ).length
}

// Check if task should be visible
const isTaskVisible = (task: Task) => {
  return selectedTeam.value === 'Todos' || task.tags.includes(selectedTeam.value)
}

// Check if task is child of dragging column
const isChildOfDragging = (taskId: string) => {
  return dragState.value.type === 'column' && dragState.value.childSnapshot.some(c => c.id === taskId)
}

// Handle delete task
const handleDeleteTask = (id: string) => {
  deleteTask(id)
}

// Handle open new project modal
const handleOpenNewProjectModal = () => {
  showNewProjectModal.value = true
}

// Handle add task from calendar view
const handleAddTaskFromCalendar = (dateStr: string) => {
  // Add task to the first column with the selected due date
  const firstCol = columns.value[0]
  if (!firstCol) return

  handleAddTask(firstCol.id, dateStr)
}
</script>

<template>
  <div
    :class="[
      'flex h-screen w-full overflow-hidden font-sans select-none relative app-shell',
      isDarkMode ? 'theme-dark' : 'theme-light'
    ]"
  >
    <!-- Loading State -->
    <div v-if="isLoading" class="absolute inset-0 z-[100] bg-[#0F0F11] flex items-center justify-center">
      <div class="flex flex-col items-center gap-4">
        <div class="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span class="text-gray-400 text-sm">Carregando...</span>
      </div>
    </div>

    <!-- Header -->
    <UiAppHeader
      :current-project="currentProject"
      :projects="projects"
      :show-project-menu="showProjectMenu"
      :active-nav="activeNav"
      :view-mode="viewMode"
      @update:show-project-menu="showProjectMenu = $event"
      @update:current-project="switchProject($event)"
      @update:view-mode="viewMode = $event"
      @open-new-project-modal="handleOpenNewProjectModal"
      ref="projectMenuRef"
    >
      <template #right>
        <UiStatsWidget v-if="activeNav === 'dashboard'" :elements="elements" />
        <UiViewTabs v-else-if="activeNav === 'projects'" :view-mode="viewMode" @update:view-mode="viewMode = $event" />
      </template>
    </UiAppHeader>

    <!-- Sidebar -->
    <UiAppSidebar
      :active-nav="activeNav"
      :show-profile="showProfile"
      :is-dark-mode="isDarkMode"
      @update:active-nav="activeNav = $event"
      @update:show-profile="showProfile = $event"
      @update:is-dark-mode="isDarkMode = $event"
    />

    <!-- No Project State -->
    <div
      v-if="!currentProject && !isLoading"
      class="w-full h-full flex items-center justify-center"
    >
      <div class="text-center">
        <div class="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center shadow-2xl">
          <span class="text-white font-black text-5xl">Z</span>
        </div>
        <h1 class="text-3xl font-bold text-white mb-2">Bem-vindo ao Zeppeli</h1>
        <p class="text-gray-400 mb-8">Crie seu primeiro projeto para começar</p>
        <button
          @click="handleOpenNewProjectModal"
          class="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl transition-colors flex items-center gap-2 mx-auto"
        >
          <Plus :size="20" />
          Criar primeiro projeto
        </button>
      </div>
    </div>

    <!-- Dashboard Canvas -->
    <div
      v-if="currentProject && activeNav === 'dashboard'"
      ref="canvasRef"
      class="w-full h-full overflow-hidden"
      @mousedown="(e) => handleMouseDown(e, null)"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
      @wheel="handleWheel"
      :style="{ cursor: dragState.isDragging ? 'grabbing' : 'default' }"
    >
      <div
        :style="{
          transform: `translate(${dashView.x}px, ${dashView.y}px) scale(${dashView.scale})`,
          transformOrigin: '0 0',
          width: '100%',
          height: '100%',
          transition: dragState.isDragging ? 'none' : 'transform 0.1s ease-out'
        }"
        class="relative"
      >
        <div
          class="absolute top-[-5000px] left-[-5000px] w-[10000px] h-[10000px] pointer-events-none opacity-5"
          :style="{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '24px 24px' }"
        />

        <!-- SVG Connections -->
        <DashboardConnection
          v-for="teamNode in dashNodes.filter(n => n.type === 'team')"
          :key="`conn_p_${teamNode.id}`"
          :from="dashNodes.find(n => n.type === 'project')"
          :to="teamNode"
        />
        <DashboardConnection
          v-for="boardNode in dashNodes.filter(n => n.type === 'teamBoard')"
          :key="`conn_t_${boardNode.id}`"
          :from="dashNodes.find(n => n.type === 'team' && n.title === boardNode.team)"
          :to="boardNode"
        />
        <!-- Connection to User Stats -->
        <DashboardConnection
          :from="dashNodes.find(n => n.type === 'project')"
          :to="dashNodes.find(n => n.type === 'userStats')"
        />

        <!-- Nodes -->
        <template v-for="node in dashNodes" :key="node.id">
          <DashboardProjectNode
            v-if="node.type === 'project'"
            :node="node"
            @mousedown="handleDashNodeMouseDown"
          />
          <DashboardTeamNode
            v-else-if="node.type === 'team'"
            :node="node"
            @mousedown="handleDashNodeMouseDown"
          />
          <DashboardTeamBoardNode
            v-else-if="node.type === 'teamBoard'"
            :node="node"
            :columns="columns"
            :tasks="tasks"
            @mousedown="handleDashNodeMouseDown"
            @task-click="handleTaskClick"
          />
          <DashboardUserStatsNode
            v-else-if="node.type === 'userStats'"
            :node="node"
            :tasks="tasks"
            :members="members"
            @mousedown="handleDashNodeMouseDown"
          />
        </template>
      </div>

      <!-- Zoom Controls -->
      <div class="absolute bottom-8 right-8 shadow-2xl rounded-full px-4 py-2 z-50 flex items-center gap-4 border bg-[#18181B] border-[#27272A]">
        <button @click="dashView.scale = Math.max(0.2, dashView.scale - 0.2)" class="text-gray-400 hover:text-white">
          <Minus :size="18" />
        </button>
        <span class="text-xs font-mono w-8 text-center font-bold text-gray-300">{{ Math.round(dashView.scale * 100) }}%</span>
        <button @click="dashView.scale = Math.min(3, dashView.scale + 0.2)" class="text-gray-400 hover:text-white">
          <Plus :size="18" />
        </button>
      </div>
    </div>

    <!-- Projects Canvas -->
    <div
      v-if="currentProject && activeNav === 'projects'"
      ref="canvasRef"
      class="w-full h-full overflow-hidden relative"
      @mousedown="(e) => viewMode === 'board' && handleMouseDown(e, null)"
      @mousemove="(e) => viewMode === 'board' && handleMouseMove(e)"
      @mouseup="() => viewMode === 'board' && handleMouseUp()"
      @mouseleave="() => viewMode === 'board' && handleMouseUp()"
      @wheel="(e) => viewMode === 'board' && handleWheel(e)"
      :style="{
        cursor: resizeState.isResizing
          ? (resizeState.direction === 'right' ? 'ew-resize' : resizeState.direction === 'bottom' ? 'ns-resize' : 'nwse-resize')
          : (viewMode === 'board' && dragState.isDragging ? 'grabbing' : 'default')
      }"
    >
      <!-- Board View -->
      <div
        v-if="viewMode === 'board'"
        :style="{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: '0 0',
          width: '100%',
          height: '100%',
          transition: dragState.isDragging ? 'none' : 'transform 0.1s ease-out'
        }"
        class="relative"
      >
        <div
          class="absolute top-[-5000px] left-[-5000px] w-[10000px] h-[10000px] pointer-events-none opacity-5"
          :style="{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '32px 32px' }"
        />

        <!-- Ghost placeholder -->
        <div
          v-if="dragState.ghost"
          class="absolute dashed-placeholder border-2 border-gray-500 border-dashed rounded-2xl z-0"
          :style="{
            left: `${dragState.ghost.x}px`,
            top: `${dragState.ghost.y}px`,
            width: `${dragState.ghost.width}px`,
            height: `${dragState.ghost.height}px`
          }"
        />

        <!-- Columns -->
        <KanbanColumnItem
          v-for="col in columns"
          :key="col.id"
          :element="col"
          :task-count="getTaskCount(col)"
          :is-dragging="dragState.itemId === col.id"
          :is-resizing="resizeState.columnId === col.id"
          @add-click="handleAddTask"
          @mousedown-header="handleColumnMouseDown"
          @update-column="updateColumn"
          @resize-start="handleResizeStart"
        />

        <!-- Tasks -->
        <template v-for="task in tasks" :key="task.id">
          <KanbanTaskItem
            v-if="isTaskVisible(task)"
            :element="task"
            :is-child-of-dragging="isChildOfDragging(task.id)"
            @click="handleTaskClick"
            @mousedown="handleTaskMouseDown"
          />
        </template>

        <!-- Add Column Button -->
        <button
          @click="addNewColumn"
          :style="{ transform: `translate(${getLastColumnRightX()}px, 150px)` }"
          class="absolute w-16 h-16 rounded-full bg-[#18181B] border border-[#333] shadow-xl flex items-center justify-center text-gray-500 hover:text-white hover:border-blue-500 hover:bg-[#202023] transition-all group z-0"
          title="Adicionar novo quadro"
        >
          <Plus :size="32" class="group-hover:scale-110 transition-transform" />
        </button>
      </div>

      <!-- Other Views -->
      <div v-else class="w-full h-full relative">
        <ViewsListView
          v-if="viewMode === 'list'"
          :elements="elements"
          :filter-team="selectedTeam"
          @task-click="handleTaskClick"
        />
        <ViewsTimelineView
          v-if="viewMode === 'timeline'"
          :elements="elements"
          :filter-team="selectedTeam"
          @task-click="handleTaskClick"
        />
        <ViewsCalendarView
          v-if="viewMode === 'calendar'"
          :elements="elements"
          :filter-team="selectedTeam"
          @task-click="handleTaskClick"
          @add-task="handleAddTaskFromCalendar"
        />
      </div>

      <!-- Zoom Controls (Board only) -->
      <div
        v-if="viewMode === 'board'"
        class="absolute bottom-8 right-8 shadow-2xl rounded-full px-4 py-2 z-50 flex items-center gap-4 border bg-[#18181B] border-[#27272A]"
      >
        <button @click="view.scale = Math.max(0.4, view.scale - 0.2)" class="text-gray-400 hover:text-white">
          <Minus :size="18" />
        </button>
        <span class="text-xs font-mono w-8 text-center font-bold text-gray-300">{{ Math.round(view.scale * 100) }}%</span>
        <button @click="view.scale = Math.min(3, view.scale + 0.2)" class="text-gray-400 hover:text-white">
          <Plus :size="18" />
        </button>
      </div>

      <!-- Team Filter Bar -->
      <UiTeamFilterBar
        v-if="activeNav === 'projects'"
        :selected-team="selectedTeam"
        :teams="teams"
        @update:selected-team="selectedTeam = $event"
        @add-team="addTeam"
        @delete-team="deleteTeam"
        @update-team="updateTeam"
      />
    </div>

    <!-- Members Popup -->
    <div v-if="showProfile" ref="profileRef">
      <UiMembersPopup @close="showProfile = false" />
    </div>

    <!-- Task Modal -->
    <UiTaskModal
      v-if="selectedTask"
      :task="selectedTask"
      :new-comment="newComment"
      :columns="columns"
      @close="selectedTask = null"
      @update-task="updateTask"
      @delete-task="handleDeleteTask"
      @update:new-comment="newComment = $event"
      @add-comment="addComment"
    />

    <!-- New Project Modal -->
    <UiNewProjectModal
      v-if="showNewProjectModal"
      v-model="newProjectName"
      @close="showNewProjectModal = false"
      @create="handleCreateProject"
    />
  </div>
</template>
