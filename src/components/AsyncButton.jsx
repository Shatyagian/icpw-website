import { Loader2, CheckCircle2 } from 'lucide-react'

/**
 * Button with clear in-progress feedback:
 * idle -> original icon + label; busy -> spinner + loadingLabel (disabled);
 * success -> checkmark + successLabel (disabled, briefly shown before redirect).
 */
export default function AsyncButton({
  busy = false,
  success = false,
  loadingLabel = 'Memproses…',
  successLabel = 'Berhasil!',
  icon = null,
  className = '',
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      className={`btn ${className}`}
      disabled={disabled || busy || success}
      aria-busy={busy || undefined}
      {...props}
    >
      {success ? <CheckCircle2 size={18} /> : busy ? <Loader2 size={18} className="spin" /> : icon}
      <span>{success ? successLabel : busy ? loadingLabel : children}</span>
    </button>
  )
}
