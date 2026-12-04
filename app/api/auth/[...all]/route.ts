import { toNextJsHandler } from 'better-auth/next-js'
import { getAuth, isAuthConfigured } from '@/lib/auth'

function notConfigured() {
  return Response.json({ error: 'Sign-in is not set up on this site yet.' }, { status: 503 })
}

export async function GET(request: Request) {
  if (!isAuthConfigured()) return notConfigured()
  return toNextJsHandler(getAuth()).GET(request)
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) return notConfigured()
  return toNextJsHandler(getAuth()).POST(request)
}
