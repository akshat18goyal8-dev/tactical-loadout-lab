import { Copy, Check, Share2, X } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../../context/ToastContext'

interface ShareModalProps {
  open: boolean
  onClose: () => void
  title: string
  shareText: string
}

export function ShareModal({ open, onClose, title, shareText }: ShareModalProps) {
  const [copied, setCopied] = useState(false)
  const { pushToast } = useToast()

  if (!open) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      pushToast('Copied tactical summary to clipboard', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      pushToast('Clipboard blocked by browser; copy text manually below.', 'warning')
    }
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: shareText })
      } catch {
        // User dismissed native share sheet
      }
    } else {
      await handleCopy()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl bg-[#10131a] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#141923]">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-4 h-4 text-[#ff4655]" />
            <h3 className="font-display text-lg font-bold tracking-wider uppercase text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close share dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-400">
            Share this tactical brief with your squad on Discord, WhatsApp, or in-game chat.
          </p>
          <textarea
            readOnly
            value={shareText}
            rows={7}
            className="w-full rounded-lg bg-[#080a0f] border border-white/10 p-3 text-xs font-mono-tactical text-slate-200 focus:outline-none focus:border-[#ff4655]"
          />
          <div className="flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy Brief'}
            </button>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share Sheet
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
