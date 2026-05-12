import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Get current user's profile
  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Get all profiles
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .order('display_name')

  // Calculate week dates (Monday to Sunday of current week)
  const today = new Date()
  const dayOfWeek = today.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(today)
  monday.setDate(today.getDate() + mondayOffset)
  
  const weekDates: string[] = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday)
    date.setDate(monday.getDate() + i)
    weekDates.push(date.toISOString().split('T')[0])
  }

  // Get all workouts for this week
  const { data: workouts } = await supabase
    .from('workouts')
    .select('*')
    .gte('workout_date', weekDates[0])
    .lte('workout_date', weekDates[6])

  // Check if user needs to check in for yesterday
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const yesterdayDate = yesterday.toISOString().split('T')[0]
  
  const hasCheckedInYesterday = workouts?.some(
    w => w.user_id === user.id && w.workout_date === yesterdayDate
  )

  // Get last check-in time from localStorage will be handled client-side
  const needsCheckin = !hasCheckedInYesterday && yesterdayDate >= weekDates[0]

  return (
    <DashboardClient
      currentUser={user}
      currentProfile={currentProfile}
      profiles={profiles || []}
      workouts={workouts || []}
      weekDates={weekDates}
      needsCheckin={needsCheckin}
      yesterdayDate={yesterdayDate}
    />
  )
}
