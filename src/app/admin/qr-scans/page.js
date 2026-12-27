import { redirect } from 'next/navigation'
import { verifyAdmin } from '@/lib/auth'
import { getScanStats } from '@/lib/qrScans'
import QrScansClient from './QrScansClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'QR Scans | Admin',
  robots: { index: false, follow: false },
}

export default async function QrScansPage() {
  try {
    await verifyAdmin()
  } catch {
    redirect('/admin/login')
  }

  let stats = null
  try {
    stats = await getScanStats()
  } catch (err) {
    console.error('QrScansPage query failed:', err)
  }

  return <QrScansClient initialStats={stats} />
}
