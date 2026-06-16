import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { MapPin } from 'lucide-react'
import type { SceneNodeData } from '../../types'

function SceneNodeComponent({ data, selected }: NodeProps & { data: SceneNodeData }) {
  return (
    <div
      className={`
        relative min-w-[200px] rounded-xl border-2 transition-all duration-200
        ${selected
          ? 'border-[var(--color-node-scene)] shadow-[0_0_20px_rgba(245,158,11,0.3)]'
          : 'border-[var(--color-border-default)] hover:border-[var(--color-node-scene)]'
        }
        bg-[var(--color-bg-elevated)] overflow-hidden
      `}
    >
      <div className="bg-[var(--color-node-scene)] px-3 py-2 flex items-center gap-2">
        <MapPin size={16} className="text-white" />
        <span className="text-white text-xs font-semibold tracking-wide uppercase">场景</span>
      </div>
      <div className="p-3">
        <h3 className="text-[var(--color-text-primary)] font-semibold text-sm mb-1">{data.label}</h3>
        <div className="flex gap-1 flex-wrap mb-1">
          {data.timeOfDay && (
            <span className="text-[10px] bg-[rgba(99,102,241,0.15)] text-[var(--color-accent)] px-2 py-0.5 rounded-full">
              {data.timeOfDay}
            </span>
          )}
          {data.mood && (
            <span className="text-[10px] bg-[rgba(236,72,153,0.15)] text-[var(--color-node-prompt)] px-2 py-0.5 rounded-full">
              {data.mood}
            </span>
          )}
        </div>
        <p className="text-[var(--color-text-secondary)] text-xs leading-relaxed line-clamp-2">
          {data.description}
        </p>
      </div>
      <Handle type="target" position={Position.Top} className="!bg-[var(--color-node-scene)]" />
      <Handle type="source" position={Position.Bottom} className="!bg-[var(--color-node-scene)]" />
    </div>
  )
}

export const SceneNode = memo(SceneNodeComponent)
