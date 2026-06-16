import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Film } from 'lucide-react'
import type { ShotNodeData } from '../../types'

function ShotNodeComponent({ data, selected }: NodeProps & { data: ShotNodeData }) {
  return (
    <div
      className={`
        relative min-w-[200px] max-w-[240px] rounded-xl border-2 transition-all duration-200
        ${selected
          ? 'border-[var(--color-node-shot)] shadow-[0_0_20px_rgba(34,197,94,0.3)]'
          : 'border-[var(--color-border-default)] hover:border-[var(--color-node-shot)]'
        }
        bg-[var(--color-bg-elevated)] overflow-hidden
      `}
    >
      <div className="bg-[var(--color-node-shot)] px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Film size={16} className="text-white" />
          <span className="text-white text-xs font-semibold tracking-wide uppercase">分镜</span>
        </div>
        <span className="text-white/80 text-[10px] font-mono">#{data.shotNumber}</span>
      </div>
      <div className="p-3">
        <h3 className="text-[var(--color-text-primary)] font-semibold text-sm mb-1">{data.label}</h3>
        <p className="text-[var(--color-text-secondary)] text-xs leading-relaxed line-clamp-3 mb-2">
          {data.description}
        </p>
        {data.dialogue && (
          <div className="bg-[var(--color-bg-tertiary)] rounded-lg p-2 mb-2">
            <p className="text-[var(--color-text-muted)] text-[10px] uppercase tracking-wider mb-0.5">台词</p>
            <p className="text-[var(--color-accent-hover)] text-xs italic line-clamp-2">{data.dialogue}</p>
          </div>
        )}
        <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-muted)]">
          {data.cameraMovement && (
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[var(--color-node-shot)]" />
              {data.cameraMovement}
            </span>
          )}
          {data.duration && (
            <span className="ml-auto font-mono">{data.duration}</span>
          )}
        </div>
      </div>
      <Handle type="target" position={Position.Top} className="!bg-[var(--color-node-shot)]" />
      <Handle type="source" position={Position.Bottom} className="!bg-[var(--color-node-shot)]" />
    </div>
  )
}

export const ShotNode = memo(ShotNodeComponent)
