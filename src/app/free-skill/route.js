export const dynamic = 'force-dynamic';

const FALLBACK_PATH = '/store';

function readFreeSkillUrl() {
  try {
    const url = new URL(process.env.FREE_SKILL_URL);
    return url.origin === 'https://drive.google.com' ? url.href : null;
  } catch {
    return null;
  }
}

// Stays off the database, so the free file opens even when the database is down.
// Next.js answers HEAD with this handler too.
export function GET() {
  const freeSkillUrl = readFreeSkillUrl();
  if (!freeSkillUrl) console.error('FREE_SKILL_URL is missing or is not a https://drive.google.com link');

  return new Response(null, {
    status: 302,
    headers: {
      Location: freeSkillUrl ?? FALLBACK_PATH,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
