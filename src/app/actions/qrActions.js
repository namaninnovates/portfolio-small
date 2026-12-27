'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { qrCodes } from '@/db/schema'
import { verifyAdmin } from '@/lib/auth'
import { NO_CODE, normalizeCode, parseDestination } from '@/lib/qr'

const MAX_LABEL_LENGTH = 80

function parseDetails(input) {
  const label = String(input?.label ?? '').trim()
  const destination = parseDestination(input?.destination)

  if (!label || label.length > MAX_LABEL_LENGTH) {
    return { error: `Enter a label of up to ${MAX_LABEL_LENGTH} characters.` }
  }
  if (!destination) {
    return { error: 'The destination must be a page on this site, like /store. It cannot be a full link or a /qr link.' }
  }
  return { details: { label, destination } }
}

async function asAdmin(run) {
  try {
    await verifyAdmin()
  } catch {
    return { error: 'Please log in again.' }
  }
  try {
    return await run()
  } catch (err) {
    console.error('[qrActions] Error:', err)
    return { error: 'Could not save to the database.' }
  }
}

async function updateCode(code, values) {
  const updated = await db
    .update(qrCodes)
    .set(values)
    .where(eq(qrCodes.code, String(code)))
    .returning({ code: qrCodes.code })
  return updated.length ? { success: true } : { error: 'Code not found.' }
}

export async function createQrCode(input) {
  return asAdmin(async () => {
    const code = normalizeCode(String(input?.code ?? '').trim())
    if (code === NO_CODE) {
      return { error: 'Use 1 to 20 letters, numbers or dashes for the code. "none" is reserved.' }
    }
    const { details, error } = parseDetails(input)
    if (error) return { error }

    const created = await db
      .insert(qrCodes)
      .values({ code, ...details })
      .onConflictDoNothing()
      .returning({ code: qrCodes.code })
    return created.length ? { success: true } : { error: `The code "${code}" already exists.` }
  })
}

// There is no delete or rename: a code may already be printed in a video.
export async function updateQrCode(code, input) {
  return asAdmin(async () => {
    const { details, error } = parseDetails(input)
    return error ? { error } : updateCode(code, details)
  })
}

export async function setQrCodeActive(code, active) {
  return asAdmin(() => updateCode(code, { active: active === true }))
}
