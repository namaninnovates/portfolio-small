import { db } from '@/lib/db'
import { works as worksSchema, enquiries as enquiriesSchema, orders as ordersSchema, storeViews as storeViewsSchema } from '@/db/schema'
import { asc, desc, count, countDistinct } from 'drizzle-orm'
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

  const orders = await db
    .select()
    .from(ordersSchema)
    .orderBy(desc(ordersSchema.createdAt))

  const [viewAgg] = await db
    .select({
      totalViews: count(),
      uniqueVisitors: countDistinct(storeViewsSchema.visitorId),
    })
    .from(storeViewsSchema)

  const recentStoreViews = await db
    .select()
    .from(storeViewsSchema)
    .orderBy(desc(storeViewsSchema.createdAt))
    .limit(100)

  return (
    <AdminClient
      initialWorks={works}
      initialEnquiries={enquiries}
      initialOrders={orders}
      initialStoreViews={recentStoreViews}
      storeViewStats={{
        totalViews: Number(viewAgg?.totalViews || 0),
        uniqueVisitors: Number(viewAgg?.uniqueVisitors || 0),
      }}
    />
  )
}
