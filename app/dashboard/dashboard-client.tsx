'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ProgressCard } from '@/components/progress-card'
import { DailyCheckinDialog } from '@/components/daily-checkin-dialog'
import { LogOut, Dumbbell, RefreshCw } from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import type { Profile, Workout } from '@/lib/types'

interface DashboardClientProps {
  currentUser: User
  currentProfile: Profile | null
  profiles: Profile[]
  workouts: Workout[]
  weekDates: string[]
  needsCheckin: boolean
  yesterdayDate: string
}

export function DashboardClient({
  currentUser,
  currentProfile,
  profiles,
  workouts: initialWorkouts,
  weekDates,
  needsCheckin: initialNeedsCheckin,
  yesterdayDate,
}: DashboardClientProps) {
  const router = useRouter()
  const [showCheckin, setShowCheckin] = useState(false)
  const [workouts, setWorkouts] = useState(initialWorkouts)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    // Check if we need to show the check-in dialog
    if (initialNeedsCheckin) {
      const lastCheckinPrompt = localStorage.getItem('lastCheckinPrompt')
      const today = new Date().toISOString().split('T')[0]
      
      if (lastCheckinPrompt !== today) {
        setShowCheckin(true)
      }
    }
  }, [initialNeedsCheckin])

  const handleCheckinComplete = () => {
    const today = new Date().toISOString().split('T')[0]
    localStorage.setItem('lastCheckinPrompt', today)
    setShowCheckin(false)
    refreshData()
  }

  const refreshData = async () => {
    setIsRefreshing(true)
    const supabase = createClient()
    
    const { data: newWorkouts } = await supabase
      .from('workouts')
      .select('*')
      .gte('workout_date', weekDates[0])
      .lte('workout_date', weekDates[6])
    
    if (newWorkouts) {
      setWorkouts(newWorkouts)
    }
    setIsRefreshing(false)
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const getWeekRange = () => {
    const start = new Date(weekDates[0] + 'T00:00:00')
    const end = new Date(weekDates[6] + 'T00:00:00')
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-emerald-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground">Workout Tracker</h1>
              <p className="text-xs text-muted-foreground">{getWeekRange()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={refreshData}
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="text-muted-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Welcome message */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground">
            Welcome back, {currentProfile?.display_name?.split(' ')[0] || 'Buddy'}!
          </h2>
          <p className="text-muted-foreground">
            Track your progress and compare with your workout buddy
          </p>
        </div>

        {/* Progress Cards */}
        <div className="space-y-4">
          {profiles.map((profile) => (
            <ProgressCard
              key={profile.id}
              profile={profile}
              workouts={workouts.filter(w => w.user_id === profile.id)}
              weekDates={weekDates}
              isCurrentUser={profile.id === currentUser.id}
            />
          ))}
        </div>

        {/* Manual check-in button */}
        <div className="text-center">
          <Button
            onClick={() => setShowCheckin(true)}
            variant="outline"
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
          >
            Log Yesterday&apos;s Workout
          </Button>
        </div>
      </main>

      {/* Daily Check-in Dialog */}
      <DailyCheckinDialog
        open={showCheckin}
        onComplete={handleCheckinComplete}
        userId={currentUser.id}
        yesterdayDate={yesterdayDate}
      />
    </div>
  )
}
