'use client'

import { useState } from 'react'
import { createQrCode, updateQrCode } from '@/app/actions/qrActions'
import { QR_LINK_BASE, QR_LINK_MAX_LENGTH } from '@/lib/qr'

const labelClass = 'block font-label-mono text-label-mono uppercase mb-1'
const inputClass =
  'w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-base focus:outline-none focus:border-cobalt disabled:opacity-60'

export function LinkLengthWarning({ code }) {
  const { length } = QR_LINK_BASE + code
  if (length <= QR_LINK_MAX_LENGTH) return null
  return (
    <span className="block mt-1 font-label-mono text-xs text-error whitespace-normal">
      Link is {length} characters. Over {QR_LINK_MAX_LENGTH} makes a denser QR code that is harder to scan.
    </span>
  )
}

export default function CodeForm({ existing, onSaved, onCancel }) {
  const [code, setCode] = useState(existing?.code ?? '')
  const [label, setLabel] = useState(existing?.label ?? '')
  const [destination, setDestination] = useState(existing?.destination ?? '/store')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSaving(true)
    const details = { label, destination }
    const result = await (existing ? updateQrCode(existing.code, details) : createQrCode({ code, ...details })).catch(
      () => ({ error: 'Could not save. Try again.' })
    )
    setIsSaving(false)
    if (result.error) setError(result.error)
    else onSaved()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-background border-4 border-on-background neo-shadow p-4 mb-6 space-y-4">
      <h3 className="font-headline-md text-lg uppercase">{existing ? `Edit ${existing.code}` : 'Add code'}</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label>
          <span className={labelClass}>Code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toLowerCase())}
            disabled={Boolean(existing)}
            required
            maxLength={20}
            pattern="[a-z0-9\-]+"
            title="Letters, numbers and dashes only"
            autoCapitalize="none"
            className={inputClass}
          />
          <span className="block mt-1 font-label-mono text-xs text-on-surface-variant break-all">
            {QR_LINK_BASE + code}
          </span>
          <LinkLengthWarning code={code} />
        </label>
        <label>
          <span className={labelClass}>Label</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} required maxLength={80} className={inputClass} />
        </label>
        <label>
          <span className={labelClass}>Destination</span>
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            required
            maxLength={300}
            placeholder="/store"
            autoCapitalize="none"
            className={inputClass}
          />
        </label>
      </div>
      {!existing && (
        <p className="font-body-md text-sm text-on-surface-variant">A code can&apos;t be renamed or deleted once it is added.</p>
      )}
      {error && <p role="alert" className="text-error font-body-md">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="bg-on-background text-background font-label-mono text-xs uppercase px-4 py-2 min-h-11 hover:bg-cobalt transition-colors disabled:opacity-50"
        >
          {isSaving ? 'Saving' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border-2 border-on-background font-label-mono text-xs uppercase px-4 py-2 min-h-11 hover:bg-surface-variant transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
