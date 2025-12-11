import { NextResponse } from 'next/server'

// Seeding route disabled for safety. To re-enable, restore original implementation.
export async function POST() {
  return NextResponse.json({ error: 'seed-devices disabled' }, { status: 404 })
}
