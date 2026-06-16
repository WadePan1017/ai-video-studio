import { useCallback, useMemo, useRef } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  type Connection,
  type NodeTypes,
  type OnConnect,
  type OnNodesChange,
  type OnEdgesChange,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { nanoid } from 'nanoid'
import { useStore } from './store/useStore'
import { LeftSidebar } from './components/LeftSidebar'
import { RightPanel } from './components/RightPanel'
import { TopBar } from './components/TopBar'
import { BottomPanel } from './components/BottomPanel'
import { StoryNode, CharacterNode, SceneNode, ShotNode } from './components/nodes'
import type { AppNode, AppEdge } from './types'

const nodeTypes: NodeTypes = {
  story: StoryNode,
  character: CharacterNode,
  scene: SceneNode,
  shot: ShotNode,
}

export default function App() {
  const {
    nodes: storeNodes,
    edges: storeEdges,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    setSelectedNode,
  } = useStore()

  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(storeNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<AppEdge>(storeEdges)
  const draggedType = useRef<string | null>(null)

  const handleNodesChange: OnNodesChange<AppNode> = useCallback(
    (changes) => {
      onNodesChange(changes)
      setTimeout(() => {
        setStoreNodes(prev => {
          const updated = [...prev]
          changes.forEach(change => {
            if (change.type === 'position' && change.position) {
              const idx = updated.findIndex(n => n.id === change.id)
              if (idx !== -1) {
                updated[idx] = { ...updated[idx], position: change.position }
              }
            }
          })
          return updated
        })
      }, 0)
    },
    [onNodesChange, setStoreNodes]
  )

  const handleEdgesChange: OnEdgesChange<AppEdge> = useCallback(
    (changes) => {
      onEdgesChange(changes)
    },
    [onEdgesChange]
  )

  useMemo(() => {
    setNodes(storeNodes)
  }, [storeNodes, setNodes])

  useMemo(() => {
    setEdges(storeEdges)
  }, [storeEdges, setEdges])

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const newEdge: AppEdge = {
        id: `e-${nanoid(6)}`,
        source: connection.source || '',
        target: connection.target || '',
        sourceHandle: connection.sourceHandle || null,
        targetHandle: connection.targetHandle || null,
        animated: true,
      }
      setEdges((eds) => [...eds, newEdge])
      setStoreEdges((eds) => [...eds, newEdge])
    },
    [setEdges, setStoreEdges]
  )

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: AppNode) => {
      setSelectedNode(node.id)
    },
    [setSelectedNode]
  )

  const onPaneClick = useCallback(() => {
    setSelectedNode(null)
  }, [setSelectedNode])

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const type = draggedType.current
      if (!type) return

      const position = {
        x: event.clientX - 300,
        y: event.clientY - 100,
      }

      const newNode: AppNode = {
        id: nanoid(),
        type,
        position,
        data: getDefaultData(type) as AppNode['data'],
      }

      setNodes((nds) => [...nds, newNode])
      setStoreNodes((nds) => [...nds, newNode])
      draggedType.current = null
    },
    [setNodes, setStoreNodes]
  )

  return (
    <div className="h-screen flex flex-col bg-[var(--color-bg-primary)]">
      <TopBar />
      <div className="flex flex-1 min-h-0">
        <LeftSidebar />

        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 relative">
            {/* Node palette */}
            <div className="absolute top-3 left-3 z-10 flex gap-1.5 bg-[var(--color-bg-secondary)]/90 backdrop-blur-sm rounded-xl p-1.5 border border-[var(--color-border-default)]">
              {[
                { type: 'story', label: '故事', color: 'var(--color-node-story)' },
                { type: 'character', label: '角色', color: 'var(--color-node-character)' },
                { type: 'scene', label: '场景', color: 'var(--color-node-scene)' },
                { type: 'shot', label: '分镜', color: 'var(--color-node-shot)' },
              ].map(item => (
                <button
                  key={item.type}
                  draggable
                  onDragStart={(e) => {
                    draggedType.current = item.type
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] transition-colors cursor-grab active:cursor-grabbing"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.label}
                </button>
              ))}
            </div>

            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              onDragOver={onDragOver}
              onDrop={onDrop}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              defaultEdgeOptions={{ animated: true }}
              className="bg-[var(--color-bg-primary)]"
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1}
                color="var(--color-border-default)"
              />
              <Controls position="bottom-right" />
              <MiniMap
                position="bottom-right"
                nodeColor={(node) => {
                  switch (node.type) {
                    case 'story': return '#8b5cf6'
                    case 'character': return '#06b6d4'
                    case 'scene': return '#f59e0b'
                    case 'shot': return '#22c55e'
                    default: return '#6b7280'
                  }
                }}
                maskColor="rgba(0,0,0,0.7)"
              />
            </ReactFlow>
          </div>

          <BottomPanel />
        </div>

        <RightPanel />
      </div>
    </div>
  )
}

function getDefaultData(type: string): Record<string, unknown> {
  switch (type) {
    case 'story':
      return { label: '新故事', description: '', genre: '', tone: '' }
    case 'character':
      return { label: '新角色', age: '', personality: '', appearance: '', clothing: '', speakingStyle: '', referenceImage: '', prompt: '' }
    case 'scene':
      return { label: '新场景', location: '', timeOfDay: '', weather: '', mood: '', description: '', imagePrompt: '', videoPrompt: '' }
    case 'shot':
      return { label: '新分镜', shotNumber: 0, description: '', dialogue: '', cameraMovement: '', duration: '', characterId: '', sceneId: '', imagePrompt: '', videoPrompt: '' }
    default:
      return { label: '新节点' }
  }
}
