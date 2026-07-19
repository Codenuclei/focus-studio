'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { focusSessions, focusStreaks, dailyStats } from '@/lib/db/schema'
import { eq, count, sum } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function GET() {
  try {
    const userId = await getUserId()

    // Get total sessions
    const sessionCount = await db
      .select({ count: count() })
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))

    // Get total focus hours
    const focusHours = await db
      .select({ total: sum(focusSessions.duration) })
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))

    // Get streak data
    const streakData = await db
      .select()
      .from(focusStreaks)
      .where(eq(focusStreaks.userId, userId))
      .limit(1)

    const streak = streakData[0] || {
      currentStreak: 0,
      longestStreak: 0,
      totalFocusHours: 0,
    }

    return NextResponse.json({
      totalSessions: sessionCount[0]?.count || 0,
      totalFocusHours: (Number(focusHours[0]?.total) || 0) / 60,
      currentStreak: streak.currentStreak || 0,
      longestStreak: streak.longestStreak || 0,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getUserId()
    const { title, duration } = await req.json()

    const todayStr = new Date().toISOString().split('T')[0]

    // Insert completed session
    await db.insert(focusSessions).values({
      userId,
      title: title || 'Focus Session',
      duration: duration || 25,
      completed: true,
    })

    // Get current streak record
    const streakRecords = await db
      .select()
      .from(focusStreaks)
      .where(eq(focusStreaks.userId, userId))
      .limit(1)

    const existing = streakRecords[0]
    if (!existing) {
      await db.insert(focusStreaks).values({
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastFocusDate: todayStr,
        totalFocusHours: Math.round((duration || 25) / 60),
      })
    } else {
      const lastDate = existing.lastFocusDate
      let newCurrent = existing.currentStreak || 0

      if (lastDate !== todayStr) {
        newCurrent += 1
      }

      const newLongest = Math.max(newCurrent, existing.longestStreak || 0)

      await db
        .update(focusStreaks)
        .set({
          currentStreak: newCurrent,
          longestStreak: newLongest,
          lastFocusDate: todayStr,
          totalFocusHours: (existing.totalFocusHours || 0) + Math.round((duration || 25) / 60),
          updatedAt: new Date(),
        })
        .where(eq(focusStreaks.userId, userId))
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to log session:', error)
    return NextResponse.json({ error: 'Failed to record session' }, { status: 500 })
  }
}
