'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { Navigation } from '@/components/navigation'
import { useTheme } from '@/components/theme-provider'
import {
  Bell, Volume2, Moon, Clock, Eye, Check,
  Shield, Zap, Palette, SlidersHorizontal,
  KeyRound, Trash2, Info, X, AlertCircle
} from 'lucide-react'

const ToggleSwitch = ({ checked, onChange, accentColor }: { checked: boolean; onChange: () => void; accentColor?: string }) => {
  const activeColor = accentColor || '#f26522'
  return (
    <button
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      className={`w-12 h-7 rounded-full transition-all duration-200 flex items-center cursor-pointer shrink-0 ${
        checked ? 'shadow-sm' : 'bg-gray-200 dark:bg-gray-700'
      }`}
      style={checked ? { background: `linear-gradient(135deg, ${activeColor} 0%, ${activeColor}dd 100%)` } : {}}
    >
      <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}

const SectionHeader = ({ icon: Icon, gradient, label }: { icon: any; gradient: string; label: string }) => (
  <div className="flex items-center gap-3 mb-4">
    <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: gradient }}>
      <Icon className="w-4 h-4 text-white" strokeWidth={2.5} />
    </div>
    <h2 className="text-sm font-black text-gray-900 dark:text-white">{label}</h2>
  </div>
)

const SettingRow = ({ label, description, control }: {
  label: string; description: string; control: React.ReactNode
}) => (
  <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">{label}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>
    </div>
    <div className="shrink-0">{control}</div>
  </div>
)

export default function Settings() {
  const router = useRouter()
  const { setTheme } = useTheme()
  const [session, setSession] = useState<any>(null)
  const [settings, setSettings] = useState({
    notificationMode: 'all',
    soundEnabled: true,
    darkMode: false,
    defaultDuration: 25,
    dndMode: false,
    focusMode: false,
    autoBreak: true,
    compactView: false,
    weeklyDigest: true,
    sessionReminders: true,
    accentColor: '#f26522',
  })
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)

  // Password Modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [submittingPassword, setSubmittingPassword] = useState(false)

  // Delete Account Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [submittingDelete, setSubmittingDelete] = useState(false)

  useEffect(() => {
    if (!loading) {
      setTheme({ darkMode: settings.darkMode, accentColor: settings.accentColor, compactView: settings.compactView })
    }
  }, [settings.darkMode, settings.accentColor, settings.compactView, loading, setTheme])

  useEffect(() => {
    const checkSession = async () => {
      const sessionRes = await authClient.getSession()
      if (!sessionRes.data?.session) {
        router.push('/sign-in')
      } else {
        setSession(sessionRes.data)
        // Load persisted settings from localStorage
        const savedSettings = localStorage.getItem('focus_studio_settings')
        if (savedSettings) {
          try {
            const parsed = JSON.parse(savedSettings)
            setSettings(prev => ({ ...prev, ...parsed }))
          } catch (e) {
            console.error('Failed to parse settings:', e)
          }
        }
        setLoading(false)
      }
    }
    checkSession()
  }, [router])

  const set = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const toggle = (key: string) => set(key, !settings[key as keyof typeof settings])

  const saveSettings = async () => {
    try {
      localStorage.setItem('focus_studio_settings', JSON.stringify(settings))
      setTheme({ darkMode: settings.darkMode, accentColor: settings.accentColor })
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      }).catch(() => {}) // non-blocking fallback if API endpoint is absent

      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      console.error(e)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (!currentPassword) {
      setPasswordError('Current password is required')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    setSubmittingPassword(true)
    try {
      const res: any = await (authClient as any).changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      }).catch(async () => {
        return fetch('/api/auth/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword }),
        })
      })

      if (res?.error) {
        setPasswordError(res.error.message || 'Failed to update password')
      } else {
        setPasswordSuccess('Password updated successfully!')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setTimeout(() => setShowPasswordModal(false), 1500)
      }
    } catch (err: any) {
      setPasswordError(err.message || 'An error occurred while changing password')
    } finally {
      setSubmittingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    setDeleteError('')
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm')
      return
    }

    setSubmittingDelete(true)
    try {
      await (authClient as any).deleteUser().catch(async () => {
        return fetch('/api/auth/delete-account', { method: 'DELETE' })
      })
      localStorage.clear()
      await authClient.signOut()
      router.push('/sign-in')
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete account')
      setSubmittingDelete(false)
    }
  }

  if (loading) return null

  const userName = session?.user?.name || 'User'
  const userEmail = session?.user?.email || ''

  return (
    <div className="min-h-screen bg-transparent text-gray-900 dark:text-white" style={{ display: 'block' }}>
      <Navigation />

      <main className="md:pl-64 md:pr-6 pt-6 pb-28 md:pb-8 w-full px-4 md:px-0">

        {/* Header */}
        <div className="liquid-glass rounded-3xl px-8 py-6 mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Settings</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Customize your Focus Studio experience</p>
          </div>
          <button
            onClick={saveSettings}
            className="inline-flex items-center gap-2 text-white rounded-2xl px-6 py-3 text-sm font-bold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shadow-sm shadow-orange-200/50 min-h-[44px]"
            style={{ background: `linear-gradient(135deg, ${settings.accentColor} 0%, ${settings.accentColor}dd 100%)` }}
          >
            {saved ? (
              <><Check className="w-4 h-4" aria-hidden="true" /> Saved!</>
            ) : (
              <><Zap className="w-4 h-4" fill="white" aria-hidden="true" /> Save Changes</>
            )}
          </button>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Session Settings */}
          <div className="liquid-glass rounded-3xl p-6">
            <SectionHeader icon={Clock} gradient="linear-gradient(135deg, #fed7aa 0%, #fb923c 100%)" label="Session" />
            <div className="divide-y divide-gray-100/80 dark:divide-gray-800">
              <SettingRow
                label="Default Duration"
                description="Preferred focus session length"
                control={
                  <select
                    value={settings.defaultDuration}
                    onChange={e => set('defaultDuration', Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm font-semibold focus:outline-none focus:border-orange-400 transition-colors cursor-pointer"
                  >
                    <option value={15}>15 min</option>
                    <option value={25}>25 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                }
              />
              <SettingRow
                label="Focus Mode"
                description="Hide distracting UI during sessions"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.focusMode} onChange={() => toggle('focusMode')} />}
              />
              <SettingRow
                label="Auto Break"
                description="Suggest breaks after each session"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.autoBreak} onChange={() => toggle('autoBreak')} />}
              />
            </div>
          </div>

          {/* Notifications */}
          <div className="liquid-glass rounded-3xl p-6">
            <SectionHeader icon={Bell} gradient="linear-gradient(135deg, #fde68a 0%, #f59e0b 100%)" label="Notifications" />
            <div className="divide-y divide-gray-100/80 dark:divide-gray-800">
              <div className="pb-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2.5 font-semibold">Alert mode</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'all',    label: 'All alerts'   },
                    { value: 'urgent', label: 'Urgent only'  },
                    { value: 'silent', label: 'Silent'       },
                    { value: 'none',   label: 'Disabled'     },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => set('notificationMode', value)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-200 ${
                        settings.notificationMode === value
                          ? 'text-white shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                      style={settings.notificationMode === value
                        ? { background: `linear-gradient(135deg, ${settings.accentColor} 0%, ${settings.accentColor}dd 100%)` }
                        : {}
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <SettingRow
                label="Sound Effects"
                description="Play sound when session ends"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.soundEnabled} onChange={() => toggle('soundEnabled')} />}
              />
              <SettingRow
                label="Session Reminders"
                description="Get nudged to start sessions"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.sessionReminders} onChange={() => toggle('sessionReminders')} />}
              />
              <SettingRow
                label="Weekly Digest"
                description="Email summary of your progress"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.weeklyDigest} onChange={() => toggle('weeklyDigest')} />}
              />
            </div>
          </div>

          {/* Appearance */}
          <div className="liquid-glass rounded-3xl p-6">
            <SectionHeader icon={Palette} gradient="linear-gradient(135deg, #e9d5ff 0%, #a855f7 100%)" label="Appearance" />
            <div className="divide-y divide-gray-100/80 dark:divide-gray-800">
              <SettingRow
                label="Dark Mode"
                description="Reduce eye strain with dark theme"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.darkMode} onChange={() => toggle('darkMode')} />}
              />
              <SettingRow
                label="Compact View"
                description="Show more content with less padding"
                control={<ToggleSwitch accentColor={settings.accentColor} checked={settings.compactView} onChange={() => toggle('compactView')} />}
              />
              <div className="pt-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2.5 font-semibold">Accent colour</p>
                <div className="flex gap-2">
                  {[
                    { color: '#f26522', label: 'Orange' },
                    { color: '#8b5cf6', label: 'Purple' },
                    { color: '#10b981', label: 'Green'  },
                    { color: '#3b82f6', label: 'Blue'   },
                    { color: '#f43f5e', label: 'Red'    },
                  ].map(({ color, label }) => (
                    <button
                      key={color}
                      aria-label={label}
                      onClick={() => set('accentColor', color)}
                      className="w-8 h-8 rounded-full transition-all duration-200 hover:scale-110 cursor-pointer"
                      style={{
                        background: color,
                        boxShadow: settings.accentColor === color ? `0 0 0 2px white, 0 0 0 4px ${color}` : 'none',
                        transform: settings.accentColor === color ? 'scale(1.15)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Advanced & Privacy */}
          <div className="liquid-glass rounded-3xl p-6">
            <SectionHeader icon={Shield} gradient="linear-gradient(135deg, #bfdbfe 0%, #3b82f6 100%)" label="Privacy & Advanced" />
            <div className="divide-y divide-gray-100/80 dark:divide-gray-800">
              <SettingRow
                label="Do Not Disturb"
                description="Silence system notifications during focus"
                control={<ToggleSwitch checked={settings.dndMode} onChange={() => toggle('dndMode')} />}
              />
              <div className="py-3">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Change Password</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-2">Update your account password</p>
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-bold transition-all duration-200 min-h-[36px] cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  Change password
                </button>
              </div>
              <div className="pt-3">
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">Danger Zone</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-2">Permanently delete all your data</p>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 text-xs font-bold transition-all duration-200 min-h-[36px] border border-red-100 dark:border-red-900/40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete account
                </button>
              </div>
            </div>
          </div>

          {/* Account Info */}
          <div className="liquid-glass rounded-3xl p-6 lg:col-span-2">
            <SectionHeader icon={Info} gradient="linear-gradient(135deg, #a7f3d0 0%, #10b981 100%)" label="Account" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-sm shrink-0"
                  style={{ background: 'linear-gradient(135deg, #f26522 0%, #ff8c52 100%)' }}
                >
                  {userName.trim().split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <div>
                  <p className="text-base font-black text-gray-900 dark:text-white">{userName}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{userEmail}</p>
                  <span className="inline-block text-xs font-bold text-orange-600 bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full mt-1">Pro plan</span>
                </div>
              </div>

              <div className="flex items-center gap-6 md:col-span-2 flex-wrap">
                {[
                  { label: 'Member since', value: 'Jul 2026' },
                  { label: 'Plan', value: 'Pro Workspace' },
                  { label: 'Data region', value: 'EU West' },
                  { label: 'Version', value: '1.0.0' },
                ].map(({ label, value }) => (
                  <div key={label} className="min-w-[100px]">
                    <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest">{label}</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Change Password Modal */}
        {showPasswordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="liquid-glass bg-white dark:bg-gray-900 rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
              <button
                onClick={() => setShowPasswordModal(false)}
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-black text-gray-900 dark:text-white mb-1">Change Password</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Enter your current password and choose a new one.</p>

              {passwordError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-600 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="mb-4 p-3 rounded-xl bg-green-50 text-green-600 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:border-orange-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:border-orange-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:border-orange-400"
                    required
                  />
                </div>
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPassword}
                    className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm"
                    style={{ background: 'linear-gradient(135deg, #f26522 0%, #ff8c52 100%)' }}
                  >
                    {submittingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Account Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="liquid-glass bg-white dark:bg-gray-900 rounded-3xl p-6 w-full max-w-md shadow-2xl relative border border-red-100">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-black text-red-600 dark:text-red-400 mb-1">Delete Account</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                This action is irreversible. All your sessions, tasks, and data will be permanently deleted.
              </p>

              {deleteError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-600 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-xs text-gray-700 dark:text-gray-300 font-medium">
                  Type <strong className="text-red-600">DELETE</strong> to confirm:
                </p>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:border-red-400"
                />
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={submittingDelete || deleteConfirmText !== 'DELETE'}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-700"
                  >
                    {submittingDelete ? 'Deleting...' : 'Delete Permanently'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}
