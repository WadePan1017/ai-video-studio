import { useState } from 'react'
import { X, Eye, EyeOff, Key, Plug, Check, AlertCircle, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { testMiMoConnection } from '../services/mimo'
import { testDeepSeekConnection } from '../services/deepseek'

type TestStatus = 'idle' | 'testing' | 'success' | 'failed'

interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { mimoApiKey, setMimoApiKey, deepSeekApiKey, setDeepSeekApiKey } = useStore()
  const [mimoKey, setMimoKey] = useState(mimoApiKey)
  const [deepseekKey, setDeepseekKey] = useState(deepSeekApiKey)
  const [showMimoKey, setShowMimoKey] = useState(false)
  const [showDeepseekKey, setShowDeepseekKey] = useState(false)
  const [saved, setSaved] = useState(false)

  const [mimoTestStatus, setMimoTestStatus] = useState<TestStatus>('idle')
  const [mimoTestError, setMimoTestError] = useState('')
  const [deepseekTestStatus, setDeepseekTestStatus] = useState<TestStatus>('idle')
  const [deepseekTestError, setDeepseekTestError] = useState('')

  if (!open) return null

  const handleSave = () => {
    setMimoApiKey(mimoKey.trim())
    setDeepSeekApiKey(deepseekKey.trim())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleTestMimo = async () => {
    if (!mimoKey.trim()) return
    setMimoTestStatus('testing')
    setMimoTestError('')
    const result = await testMiMoConnection(mimoKey.trim())
    setMimoTestStatus(result.success ? 'success' : 'failed')
    if (!result.success) setMimoTestError(result.error || '连接失败')
  }

  const handleTestDeepseek = async () => {
    if (!deepseekKey.trim()) return
    setDeepseekTestStatus('testing')
    setDeepseekTestError('')
    const result = await testDeepSeekConnection(deepseekKey.trim())
    setDeepseekTestStatus(result.success ? 'success' : 'failed')
    if (!result.success) setDeepseekTestError(result.error || '连接失败')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-[520px] max-h-[80vh] overflow-y-auto bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-2xl shadow-2xl p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-accent-dim)] flex items-center justify-center">
              <Key size={20} className="text-[var(--color-accent)]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">设置</h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">配置 AI 模型和 API Key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* MiMo API Key */}
        <div className="mb-5">
          <label className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 block">
            MiMo API Key
          </label>
          <div className="relative">
            <input
              type={showMimoKey ? 'text' : 'password'}
              value={mimoKey}
              onChange={e => { setMimoKey(e.target.value); setMimoTestStatus('idle') }}
              placeholder="tp-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-xl px-3 py-2.5 pr-10 text-xs text-[var(--color-text-primary)] font-mono outline-none focus:border-[var(--color-accent)] transition-colors"
            />
            <button
              onClick={() => setShowMimoKey(!showMimoKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)]"
            >
              {showMimoKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">
              从 <span className="text-[var(--color-accent)]">xiaomimimo.com</span> 获取
            </p>
            <button
              onClick={handleTestMimo}
              disabled={!mimoKey.trim() || mimoTestStatus === 'testing'}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--color-text-muted)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-colors disabled:opacity-50"
            >
              {mimoTestStatus === 'testing' ? (
                <Loader2 size={10} className="animate-spin" />
              ) : mimoTestStatus === 'success' ? (
                <Check size={10} className="text-[var(--color-success)]" />
              ) : mimoTestStatus === 'failed' ? (
                <AlertCircle size={10} className="text-[var(--color-danger)]" />
              ) : (
                <Plug size={10} />
              )}
              {mimoTestStatus === 'testing' ? '测试中...' : mimoTestStatus === 'success' ? '连接成功' : mimoTestStatus === 'failed' ? '连接失败' : '测试连接'}
            </button>
          </div>
          {mimoTestStatus === 'failed' && mimoTestError && (
            <p className="text-[10px] text-[var(--color-danger)] mt-1">{mimoTestError}</p>
          )}
        </div>

        {/* DeepSeek API Key */}
        <div className="mb-5">
          <label className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 block">
            DeepSeek API Key
          </label>
          <div className="relative">
            <input
              type={showDeepseekKey ? 'text' : 'password'}
              value={deepseekKey}
              onChange={e => { setDeepseekKey(e.target.value); setDeepseekTestStatus('idle') }}
              placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-xl px-3 py-2.5 pr-10 text-xs text-[var(--color-text-primary)] font-mono outline-none focus:border-[var(--color-accent)] transition-colors"
            />
            <button
              onClick={() => setShowDeepseekKey(!showDeepseekKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)]"
            >
              {showDeepseekKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">
              从 <span className="text-[var(--color-accent)]">platform.deepseek.com</span> 获取
            </p>
            <button
              onClick={handleTestDeepseek}
              disabled={!deepseekKey.trim() || deepseekTestStatus === 'testing'}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] text-[var(--color-text-muted)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-colors disabled:opacity-50"
            >
              {deepseekTestStatus === 'testing' ? (
                <Loader2 size={10} className="animate-spin" />
              ) : deepseekTestStatus === 'success' ? (
                <Check size={10} className="text-[var(--color-success)]" />
              ) : deepseekTestStatus === 'failed' ? (
                <AlertCircle size={10} className="text-[var(--color-danger)]" />
              ) : (
                <Plug size={10} />
              )}
              {deepseekTestStatus === 'testing' ? '测试中...' : deepseekTestStatus === 'success' ? '连接成功' : deepseekTestStatus === 'failed' ? '连接失败' : '测试连接'}
            </button>
          </div>
          {deepseekTestStatus === 'failed' && deepseekTestError && (
            <p className="text-[10px] text-[var(--color-danger)] mt-1">{deepseekTestError}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-[var(--color-border-default)]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-xs text-white font-medium transition-colors"
          >
            {saved ? '已保存 ✓' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}
