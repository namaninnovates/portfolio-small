import { db } from '@/lib/db'
import { works as worksSchema, enquiries as enquiriesSchema, orders as ordersSchema, storeViews as storeViewsSchema } from '@/db/schema'
import { asc, desc, count, countDistinct } from 'drizzle-orm'
import { PROMOS } from '@/lib/pricing'
import AdminClient from './AdminClient'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const works = await db
    .select()
    .from(worksSchema)
    .orderBy(asc(worksSchema.order), desc(worksSchema.createdAt))
  
  const enquiries = await db
    .select()
    .from(enquiriesSchema)
    .orderBy(desc(enquiriesSchema.createdAt))

  let orders = []
  try {
    orders = await db
      .select()
      .from(ordersSchema)
      .orderBy(desc(ordersSchema.createdAt))
  } catch (err) {
    console.error('AdminPage orders query failed:', err)
  }

  let viewAgg = null
  let recentStoreViews = []
  try {
    const [agg] = await db
      .select({
        totalViews: count(),
        uniqueVisitors: countDistinct(storeViewsSchema.visitorId),
      })
      .from(storeViewsSchema)
    viewAgg = agg

    recentStoreViews = await db
      .select()
      .from(storeViewsSchema)
      .orderBy(desc(storeViewsSchema.createdAt))
      .limit(100)
  } catch (err) {
    console.error('AdminPage storeViews query failed:', err)
  }

  return (
    <AdminClient
      initialWorks={works}
      initialEnquiries={enquiries}
      initialOrders={orders}
      promos={PROMOS}
      initialStoreViews={recentStoreViews}
      storeViewStats={{
        totalViews: Number(viewAgg?.totalViews || 0),
        uniqueVisitors: Number(viewAgg?.uniqueVisitors || 0),
      }}
    />
  )
}
