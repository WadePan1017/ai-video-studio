import { useState } from 'react'
import {
  FolderOpen, Users, MapPin, LayoutTemplate,
  Plus, Trash2, Sparkles
} from 'lucide-react'
import { useStore } from '../store/useStore'
import type { Character, Scene } from '../types'

const tabs = [
  { id: 'projects' as const, label: '项目', icon: FolderOpen },
  { id: 'characters' as const, label: '角色', icon: Users },
  { id: 'scenes' as const, label: '场景', icon: MapPin },
  { id: 'templates' as const, label: '模板', icon: LayoutTemplate },
]

const templates = [
  { name: '都市悬疑', desc: '现代都市背景的悬疑故事', idea: '一个普通上班族发现自己被卷入了一场精心设计的阴谋' },
  { name: '校园青春', desc: '青春校园爱情故事', idea: '两个性格完全相反的学生因为一次意外被迫成为搭档' },
  { name: '科幻冒险', desc: '未来科幻冒险故事', idea: '在2077年的城市里，一个外卖员意外获得了穿越时空的能力' },
  { name: '古风武侠', desc: '古代江湖武侠故事', idea: '一个小镇铁匠偶然获得失传剑谱，卷入江湖纷争' },
]

export function LeftSidebar() {
  const {
    leftSidebarTab, setLeftSidebarTab,
    projects, currentProjectId, createProject, setCurrentProject, deleteProject,
    characters, scenes, generateStory,
  } = useStore()

  const [newProjectName, setNewProjectName] = useState('')
  const [showNewProject, setShowNewProject] = useState(false)

  const handleCreateProject = () => {
    if (newProjectName.trim()) {
      createProject(newProjectName.trim())
      setNewProjectName('')
      setShowNewProject(false)
    }
  }

  return (
    <div className="w-[260px] h-full bg-[var(--color-bg-secondary)] border-r border-[var(--color-border-default)] flex flex-col shrink-0">
      {/* Tabs */}
      <div className="flex border-b border-[var(--color-border-default)]">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setLeftSidebarTab(tab.id)}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors
              ${leftSidebarTab === tab.id
                ? 'text-[var(--color-accent)] bg-[var(--color-accent-dim)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]'
              }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {leftSidebarTab === 'projects' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">项目列表</h3>
              <button
                onClick={() => setShowNewProject(!showNewProject)}
                className="p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>
            {showNewProject && (
              <div className="mb-3 flex gap-1">
                <input
                  type="text"
                  value={newProjectName}
                  onChange={e => setNewProjectName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreateProject()}
                  placeholder="项目名称..."
                  className="flex-1 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-2 py-1.5 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)]"
                  autoFocus
                />
              </div>
            )}
            <div className="space-y-1">
              {projects.map(project => (
                <div
                  key={project.id}
                  onClick={() => setCurrentProject(project.id)}
                  className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors
                    ${currentProjectId === project.id
                      ? 'bg-[var(--color-accent-dim)] border border-[var(--color-border-active)]'
                      : 'hover:bg-[var(--color-bg-hover)] border border-transparent'
                    }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--color-text-primary)] truncate">{project.name}</p>
                    <p className="text-[10px] text-[var(--color-text-muted)]">
                      {new Date(project.updatedAt).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteProject(project.id) }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--color-danger)]/20 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {projects.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-xs text-[var(--color-text-muted)] mb-1">暂无项目</p>
                  <p className="text-[10px] text-[var(--color-text-muted)]">输入创意即可自动创建项目</p>
                </div>
              )}
            </div>
          </div>
        )}

        {leftSidebarTab === 'characters' && (
          <div>
            <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">角色库</h3>
            <div className="space-y-2">
              {characters.map((char: Character) => (
                <div key={char.id} className="p-2 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-full bg-[var(--color-node-character)] flex items-center justify-center text-white text-[10px] font-bold">
                      {char.name[0]}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[var(--color-text-primary)]">{char.name}</p>
                      <p className="text-[10px] text-[var(--color-text-muted)]">{char.age}岁</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-[var(--color-text-secondary)] line-clamp-2">{char.personality}</p>
                </div>
              ))}
              {characters.length === 0 && (
                <p className="text-xs text-[var(--color-text-muted)] text-center py-4">暂无角色，使用AI生成故事自动创建</p>
              )}
            </div>
          </div>
        )}

        {leftSidebarTab === 'scenes' && (
          <div>
            <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">场景库</h3>
            <div className="space-y-2">
              {scenes.map((scene: Scene) => (
                <div key={scene.id} className="p-2 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded bg-[var(--color-node-scene)] flex items-center justify-center text-white text-[10px]">
                      <MapPin size={12} />
                    </div>
                    <p className="text-xs font-medium text-[var(--color-text-primary)]">{scene.name}</p>
                  </div>
                  <p className="text-[10px] text-[var(--color-text-secondary)] line-clamp-2">{scene.description}</p>
                  <div className="flex gap-1 mt-1">
                    {scene.timeOfDay && (
                      <span className="text-[9px] bg-[var(--color-accent-dim)] text-[var(--color-accent)] px-1.5 py-0.5 rounded-full">
                        {scene.timeOfDay}
                      </span>
                    )}
                    {scene.mood && (
                      <span className="text-[9px] bg-[rgba(236,72,153,0.15)] text-[var(--color-node-prompt)] px-1.5 py-0.5 rounded-full">
                        {scene.mood}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {scenes.length === 0 && (
                <p className="text-xs text-[var(--color-text-muted)] text-center py-4">暂无场景，使用AI生成故事自动创建</p>
              )}
            </div>
          </div>
        )}

        {leftSidebarTab === 'templates' && (
          <div>
            <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">故事模板</h3>
            <div className="space-y-2">
              {templates.map((tpl, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (!currentProjectId) {
                      createProject(tpl.name)
                    }
                    generateStory(tpl.idea)
                  }}
                  className="w-full text-left p-3 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] hover:border-[var(--color-accent)] transition-colors group"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles size={14} className="text-[var(--color-accent)]" />
                    <p className="text-xs font-medium text-[var(--color-text-primary)]">{tpl.name}</p>
                  </div>
                  <p className="text-[10px] text-[var(--color-text-muted)] line-clamp-2">{tpl.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
