'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { logoutAction } from '@/app/actions/authActions'
import { setQrCodeActive } from '@/app/actions/qrActions'
import { QR_LINK_BASE } from '@/lib/qr'
import CodeForm, { LinkLengthWarning } from './CodeForm'
import DailyChart from './DailyChart'

const REFRESH_MS = 60 * 1000
const IDLE_LIMIT_MS = 5 * 60 * 1000
const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'visibilitychange']
const NO_FILTERS = { code: '', from: '', to: '' }

const cardClass = 'bg-background border-4 border-on-background neo-shadow p-4'
const smallLabelClass = 'font-label-mono text-[10px] uppercase text-on-surface-variant block mb-1'
const inputClass =
  'w-full bg-surface-variant border-4 border-on-background p-2 font-body-md text-base focus:outline-none focus:border-cobalt'
const buttonClass =
  'px-4 py-2 min-h-11 font-label-mono text-xs uppercase border-2 border-on-background transition-colors bg-surface-variant text-on-background hover:bg-cobalt hover:text-white disabled:opacity-50'
const tableClass = 'w-full text-left border-collapse font-label-mono text-xs'
const tableHeadClass = 'bg-surface-container-high border-b-4 border-on-background uppercase text-[10px]'
const tableRowClass = 'border-b border-on-background/15 hover:bg-surface-container-low'

const formatNumber = (number) => number.toLocaleString('en-IN')

const toQuery = (filters) =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString()

function StatCard({ label, value, note = '' }) {
  return (
    <div className={cardClass}>
      <span className={smallLabelClass}>{label}</span>
      <span className="font-display-xl text-4xl text-on-background leading-none block">{formatNumber(value)}</span>
      {note && <span className="font-label-mono text-[10px] text-on-surface-variant mt-1 block">{note}</span>}
    </div>
  )
}

function SplitList({ title, rows }) {
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  return (
    <section className={cardClass}>
      <h2 className="font-headline-md text-lg uppercase mb-4">{title}</h2>
      {rows.length === 0 && <p className="font-body-md text-on-surface-variant">No scans yet.</p>}
      <ul className="space-y-3 max-h-80 overflow-y-auto" data-lenis-prevent>
        {rows.map((row) => (
          <li key={row.name}>
            <div className="flex justify-between gap-4 font-label-mono text-xs mb-1">
              <span>{row.name}</span>
              <span>
                {formatNumber(row.total)} · {((row.total / total) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-3 bg-surface-variant">
              <div className="h-full bg-cobalt rounded-r-[4px]" style={{ width: `${(row.total / total) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CopyButton({ text }) {
  const [label, setLabel] = useState('Copy')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setLabel('Copied')
    } catch {
      setLabel('Copy failed')
    }
    setTimeout(() => setLabel('Copy'), 1500)
  }

  return (
    <button type="button" onClick={copy} className={buttonClass}>
      {label}
    </button>
  )
}

export default function QrScansClient({ initialStats }) {
  const [stats, setStats] = useState(initialStats)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [error, setError] = useState(initialStats ? '' : 'Could not read the scan database.')
  const [isLoading, setIsLoading] = useState(false)
  const [formCode, setFormCode] = useState(null) // null: closed, {}: new code, otherwise the code being edited
  const latestRequest = useRef(0)

  const load = useCallback(async (nextFilters) => {
    const request = ++latestRequest.current
    setIsLoading(true)
    let nextStats = null
    let nextError = ''
    try {
      const res = await fetch(`/api/admin/qr-scans?${toQuery(nextFilters)}`, { cache: 'no-store' })
      const data = await res.json()
      if (res.ok) nextStats = data
      else nextError = data.error
    } catch {
      nextError = 'Could not refresh. Check your connection.'
    }
    // A slower, older answer must not replace a newer one.
    if (request !== latestRequest.current) return
    if (nextStats) setStats(nextStats)
    setError(nextError)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let lastActivityAt = Date.now()
    let hasMissedRefresh = false

    const refresh = () => {
      hasMissedRefresh = document.hidden || Date.now() - lastActivityAt >= IDLE_LIMIT_MS
      if (!hasMissedRefresh) load(filters)
    }
    const onActivity = () => {
      if (document.hidden) return
      lastActivityAt = Date.now()
      if (hasMissedRefresh) refresh()
    }

    const timer = setInterval(refresh, REFRESH_MS)
    // Capture on document also catches scrolling inside the tables.
    ACTIVITY_EVENTS.forEach((name) => document.addEventListener(name, onActivity, { capture: true, passive: true }))
    return () => {
      clearInterval(timer)
      ACTIVITY_EVENTS.forEach((name) => document.removeEventListener(name, onActivity, { capture: true }))
    }
  }, [filters, load])

  const changeFilters = (changes) => {
    const nextFilters = { ...filters, ...changes }
    setFilters(nextFilters)
    load(nextFilters)
  }

  const toggleActive = async ({ code, active }) => {
    if (active && !confirm(`Pause "${code}"? Its scans still count, but they will open /store.`)) return
    const result = await setQrCodeActive(code, !active).catch(() => ({ error: 'Could not save. Try again.' }))
    if (result.error) alert(result.error)
    else load(filters)
  }

  const closeFormAndReload = () => {
    setFormCode(null)
    load(filters)
  }

  const hasFilters = Boolean(filters.code || filters.from || filters.to)
  const hasDates = Boolean(filters.from || filters.to)

  return (
    <div className="min-h-screen bg-surface-container-low p-4 md:p-8">
      <header className="flex flex-wrap justify-between items-center gap-4 mb-8 border-b-4 border-on-background pb-4">
        <h1 className="font-headline-lg text-headline-lg uppercase">QR Scans</h1>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/admin"
            className="px-4 py-2 font-label-mono text-label-mono uppercase border-4 border-on-background transition-all bg-surface-variant text-on-background hover:bg-primary hover:text-on-primary"
          >
            Dashboard
          </Link>
          <button
            type="button"
            onClick={() => logoutAction()}
            className="bg-error text-on-error border-4 border-on-background px-4 py-2 font-label-mono text-label-mono uppercase hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000] transition-all"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="space-y-6">
        <section className={`${cardClass} grid grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end`}>
          <label className="col-span-2 lg:col-span-1">
            <span className={smallLabelClass}>Code</span>
            <select
              value={filters.code}
              onChange={(e) => changeFilters({ code: e.target.value })}
              className={inputClass}
            >
              <option value="">All codes</option>
              {stats?.codes.map(({ code, label }) => (
                <option key={code} value={code}>
                  {code} ({label})
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className={smallLabelClass}>From</span>
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(e) => changeFilters({ from: e.target.value })}
              className={inputClass}
            />
          </label>
          <label className="min-w-0">
            <span className={smallLabelClass}>To</span>
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(e) => changeFilters({ to: e.target.value })}
              className={inputClass}
            />
          </label>
          <div className="col-span-2 lg:col-span-1 flex flex-wrap gap-2">
            <button type="button" onClick={() => load(filters)} disabled={isLoading} className={buttonClass}>
              {isLoading ? 'Refreshing' : 'Refresh'}
            </button>
            <a href={`/api/admin/qr-scans/export?${toQuery(filters)}`} download className={`${buttonClass} flex items-center`}>
              Export CSV
            </a>
            {hasFilters && (
              <button type="button" onClick={() => changeFilters(NO_FILTERS)} className={buttonClass}>
                Clear
              </button>
            )}
          </div>
        </section>

        {error && (
          <p role="alert" className="bg-error-container text-on-error-container border-4 border-on-background p-4 font-body-md">
            {error} {stats && 'The numbers below may be out of date.'}
          </p>
        )}

        {stats && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-primary-container border-4 border-on-background neo-shadow p-6">
                <span className="font-label-mono text-xs uppercase text-on-background block mb-2">
                  Total scans{hasFilters && ' (filtered)'}
                </span>
                <span data-testid="total-scans" className="font-display-xl text-7xl md:text-8xl text-on-background leading-none block">
                  {formatNumber(stats.totals.total)}
                </span>
                <span className="font-label-mono text-[10px] text-on-background mt-3 block">
                  Excluded: {formatNumber(stats.totals.bots)} bots, {formatNumber(stats.totals.prefetches)} prefetches
                </span>
              </div>
              <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-4">
                <StatCard label="Today" value={stats.periods.today} />
                <StatCard label="Yesterday" value={stats.periods.yesterday} />
                <StatCard label="Last 7 days" value={stats.periods.last7Days} note="Including today" />
                <StatCard label="Last 30 days" value={stats.periods.last30Days} note="Including today" />
                <StatCard label="Unique devices" value={stats.totals.uniqueDevices} note="Approximate, based on cookies" />
              </div>
            </div>
            <p className="font-label-mono text-[10px] uppercase text-on-surface-variant">
              Updated {stats.updatedAt}. India time. Refreshes every minute while you use this page.
              {hasDates && ' Today, yesterday, 7 and 30 days ignore the date filter.'}
            </p>

            <DailyChart daily={stats.daily} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SplitList title="Devices" rows={stats.devices} />
              <SplitList title="Countries" rows={stats.countries} />
            </div>

            <section>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
                <h2 className="font-headline-md uppercase">QR codes</h2>
                <button type="button" onClick={() => setFormCode({})} className={buttonClass}>
                  Add code
                </button>
              </div>
              {formCode && (
                <CodeForm
                  key={formCode.code ?? 'new'}
                  existing={formCode.code ? formCode : null}
                  onSaved={closeFormAndReload}
                  onCancel={() => setFormCode(null)}
                />
              )}
              <div className="bg-background border-4 border-on-background neo-shadow overflow-x-auto">
                <table className={tableClass}>
                  <thead>
                    <tr className={tableHeadClass}>
                      <th className="p-3">Label</th>
                      <th className="p-3">Total{hasDates && ' (dates)'}</th>
                      <th className="p-3">Today</th>
                      <th className="p-3">Last scan</th>
                      <th className="p-3">Link</th>
                      <th className="p-3">Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.codes.map((row) => (
                      <tr key={row.code} className={tableRowClass}>
                        <td className="p-3 min-w-36">
                          <span className="block">{row.label}</span>
                          {row.isKnown && (
                            <span className="block text-on-surface-variant mt-1 break-words">
                              {row.active ? `Opens ${row.destination}` : 'Paused, opens /store'}
                            </span>
                          )}
                        </td>
                        <td className="p-3">{formatNumber(row.total)}</td>
                        <td className="p-3">{formatNumber(row.today)}</td>
                        <td className="p-3 whitespace-nowrap">{row.lastScan ?? 'Never'}</td>
                        <td className="p-3 whitespace-nowrap">
                          {row.isKnown ? (
                            <>
                              {/* Plain text on purpose: a clickable link would create false scans. */}
                              <span className="select-all mr-3">{QR_LINK_BASE + row.code}</span>
                              <CopyButton text={QR_LINK_BASE + row.code} />
                              <LinkLengthWarning code={row.code} />
                            </>
                          ) : (
                            <span className="text-on-surface-variant">{row.code}</span>
                          )}
                        </td>
                        <td className="p-3">
                          {row.isKnown && (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setFormCode(row)} className={buttonClass}>
                                Edit
                              </button>
                              <button type="button" onClick={() => toggleActive(row)} className={buttonClass}>
                                {row.active ? 'Pause' : 'Resume'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="font-headline-md uppercase mb-4">Latest 50 scans</h2>
              <div className="bg-background border-4 border-on-background neo-shadow overflow-x-auto">
                <table className={tableClass}>
                  <thead>
                    <tr className={tableHeadClass}>
                      <th className="p-3">Date and time</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Device</th>
                      <th className="p-3">Browser</th>
                      <th className="p-3">Country</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.latest.map((scan) => (
                      <tr key={scan.id} className={tableRowClass}>
                        <td className="p-3 whitespace-nowrap">{scan.scannedAt}</td>
                        <td className="p-3">{scan.code}</td>
                        <td className="p-3">{scan.device}</td>
                        <td className="p-3">{scan.browser}</td>
                        <td className="p-3">{scan.country}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {stats.latest.length === 0 && (
                  <p className="p-4 font-body-md text-on-surface-variant">No scans yet.</p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
