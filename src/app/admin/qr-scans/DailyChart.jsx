'use client'

import { useState } from 'react'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDay(day) {
  const [year, month, date] = day.split('-')
  return `${Number(date)} ${MONTHS[month - 1]} ${year}`
}

const formatScans = (total) => `${total.toLocaleString('en-IN')} ${total === 1 ? 'scan' : 'scans'}`

export default function DailyChart({ daily }) {
  const [activeDay, setActiveDay] = useState(null)
  if (daily.length === 0) return null

  const highest = Math.max(...daily.map(({ total }) => total))
  const active = daily.find(({ day }) => day === activeDay) ?? daily.at(-1)

  return (
    <section className="bg-background border-4 border-on-background neo-shadow p-4">
      <div className="flex flex-wrap justify-between items-baseline gap-x-6 gap-y-1 mb-4">
        <h2 className="font-headline-md text-lg uppercase">Scans per day</h2>
        <p className="font-label-mono text-xs" aria-live="off">
          {formatDay(active.day)}: {formatScans(active.total)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <div style={{ minWidth: `${daily.length * 8}px` }}>
          <div
            className="flex h-40 border-b-2 border-on-background"
            role="img"
            aria-label={`Scans per day from ${formatDay(daily[0].day)} to ${formatDay(daily.at(-1).day)}. Highest day: ${formatScans(highest)}.`}
            onPointerLeave={() => setActiveDay(null)}
          >
            {daily.map(({ day, total }) => (
              <div
                key={day}
                onPointerEnter={() => setActiveDay(day)}
                className={`flex-1 h-full px-px flex items-end justify-center ${day === activeDay ? 'bg-surface-variant' : ''}`}
              >
                {total > 0 && (
                  <div
                    className="w-full max-w-6 min-h-[3px] bg-cobalt rounded-t-[4px]"
                    style={{ height: `${(total / highest) * 100}%` }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between font-label-mono text-[10px] text-on-surface-variant mt-2">
            <span>{formatDay(daily[0].day)}</span>
            {daily.length > 1 && <span>{formatDay(daily.at(-1).day)}</span>}
          </div>
        </div>
      </div>

      <details className="mt-4 font-label-mono text-xs">
        <summary className="cursor-pointer uppercase">Show as a table</summary>
        <div className="max-h-60 overflow-y-auto mt-2" data-lenis-prevent>
          <table className="w-full text-left">
            <tbody>
              {daily.toReversed().map(({ day, total }) => (
                <tr key={day} className="border-b border-on-background/15">
                  <th className="p-2 font-normal">{formatDay(day)}</th>
                  <td className="p-2 text-right">{total.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
