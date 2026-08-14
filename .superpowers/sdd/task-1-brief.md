### Task 1: Project Scaffold

**Files:**
- Create: `~/bouncesim/` (full Next.js project)
- Create: `src/middleware.ts`
- Create: `src/app/login/page.tsx`
- Create: `src/app/api/auth/route.ts`
- Create: `.env.local`

**Interfaces:**
- Produces: Next.js dev server at `http://localhost:3001`, password gate protecting all routes

- [ ] **Step 1: Scaffold Next.js project**

```bash
cd ~
npx create-next-app@latest bouncesim \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*"
```

When prompted, say yes to App Router, no to Turbopack if asked.

Then move src to the right place and install dev deps:

```bash
cd ~/bouncesim
npm install vitest @vitejs/plugin-react jsdom --save-dev
```

- [ ] **Step 2: Add vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/tests/**/*.test.ts'],
  },
})
```

Add to `package.json` scripts:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Create `.env.local`**

```
SITE_PASSWORD=changeme
```

- [ ] **Step 4: Write the middleware**

Create `src/middleware.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow auth API and login page through
  if (pathname.startsWith('/api/auth') || pathname.startsWith('/login')) {
    return NextResponse.next()
  }

  const cookie = request.cookies.get('site-auth')
  if (cookie?.value === process.env.SITE_PASSWORD) {
    return NextResponse.next()
  }

  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 5: Create the auth API route**

Create `src/app/api/auth/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const { password } = await request.json()

  if (password !== process.env.SITE_PASSWORD) {
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set('site-auth', password, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  })
  return response
}
```

- [ ] **Step 6: Create the login page**

Create `src/app/login/page.tsx`:

```typescript
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      router.push('/create')
    } else {
      setError('Wrong password')
    }
  }

  return (
    <main className="min-h-screen bg-black flex items-center justify-center">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-72">
        <h1 className="text-white text-2xl font-bold text-center">BounceSync</h1>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Password"
          className="bg-zinc-900 text-white px-4 py-3 rounded-lg border border-zinc-700 focus:outline-none focus:border-purple-500"
        />
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <button
          type="submit"
          className="bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg font-medium transition-colors"
        >
          Enter
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 7: Stub out layout and globals**

Replace `src/app/layout.tsx`:

```typescript
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BounceSync',
  description: 'Generate satisfying physics simulation videos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-black text-white antialiased">{children}</body>
    </html>
  )
}
```

Replace `src/app/globals.css`:
```css
@import "tailwindcss";
```

- [ ] **Step 8: Verify it runs**

```bash
cd ~/bouncesim && npm run dev -- --port 3001
```

Open `http://localhost:3001` — should redirect to `/login`. Enter "changeme" — should redirect to `/create` (which shows a 404 for now). That's correct.

- [ ] **Step 9: Commit**

```bash
cd ~/bouncesim
git add -A
git commit -m "feat: scaffold Next.js project with password gate"
```

---

