import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { BookOpen } from 'lucide-react'
import type { StoryNodeData } from '../../types'

function StoryNodeComponent({ data, selected }: NodeProps & { data: StoryNodeData }) {
  return (
    <div
      className={`
        relative min-w-[220px] rounded-xl border-2 transition-all duration-200
        ${selected
          ? 'border-[var(--color-node-story)] shadow-[0_0_20px_rgba(139,92,246,0.3)]'
          : 'border-[var(--color-border-default)] hover:border-[var(--color-node-story)]'
        }
        bg-[var(--color-bg-elevated)] overflow-hidden
      `}
    >
      <div className="bg-[var(--color-node-story)] px-3 py-2 flex items-center gap-2">
        <BookOpen size={16} className="text-white" />
        <span className="text-white text-xs font-semibold tracking-wide uppercase">故事</span>
      </div>
      <div className="p-3">
        <h3 className="text-[var(--color-text-primary)] font-semibold text-sm mb-1">{data.label}</h3>
        <p className="text-[var(--color-text-secondary)] text-xs leading-relaxed line-clamp-2">
          {data.description}
        </p>
        {data.genre && (
          <div className="mt-2 flex gap-1">
            <span className="text-[10px] bg-[var(--color-accent-dim)] text-[var(--color-accent)] px-2 py-0.5 rounded-full">
              {data.genre}
            </span>
            {data.tone && (
              <span className="text-[10px] bg-[rgba(245,158,11,0.15)] text-[var(--color-warning)] px-2 py-0.5 rounded-full">
                {data.tone}
              </span>
            )}
          </div>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-[var(--color-node-story)]" />
    </div>
  )
}

export const StoryNode = memo(StoryNodeComponent)
