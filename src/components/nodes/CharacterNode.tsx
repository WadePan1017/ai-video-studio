import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { User } from 'lucide-react'
import type { CharacterNodeData } from '../../types'

function CharacterNodeComponent({ data, selected }: NodeProps & { data: CharacterNodeData }) {
  return (
    <div
      className={`
        relative min-w-[200px] rounded-xl border-2 transition-all duration-200
        ${selected
          ? 'border-[var(--color-node-character)] shadow-[0_0_20px_rgba(6,182,212,0.3)]'
          : 'border-[var(--color-border-default)] hover:border-[var(--color-node-character)]'
        }
        bg-[var(--color-bg-elevated)] overflow-hidden
      `}
    >
      <div className="bg-[var(--color-node-character)] px-3 py-2 flex items-center gap-2">
        <User size={16} className="text-white" />
        <span className="text-white text-xs font-semibold tracking-wide uppercase">角色</span>
      </div>
      <div className="p-3">
        <h3 className="text-[var(--color-text-primary)] font-semibold text-sm mb-1">{data.label}</h3>
        {data.age && (
          <p className="text-[var(--color-text-muted)] text-[11px] mb-1">年龄: {data.age}</p>
        )}
        <p className="text-[var(--color-text-secondary)] text-xs leading-relaxed line-clamp-2">
          {data.personality}
        </p>
        {data.appearance && (
          <p className="text-[var(--color-text-muted)] text-[10px] mt-1 line-clamp-1">
            {data.appearance}
          </p>
        )}
      </div>
      <Handle type="target" position={Position.Top} className="!bg-[var(--color-node-character)]" />
      <Handle type="source" position={Position.Bottom} className="!bg-[var(--color-node-character)]" />
    </div>
  )
}

export const CharacterNode = memo(CharacterNodeComponent)
