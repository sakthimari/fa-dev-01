import { useState, useEffect, useCallback } from 'react'
import ProfileService, { type UserProfileData } from '@/services/ProfileService'
import { MockProfileService } from '@/services/MockProfileService'
import DEV_CONFIG from '@/config/dev'
import { useAuth } from '@/context/AuthProvider'

export interface UseProfileResult {
  profile: UserProfileData | null
  loading: boolean
  error: string | null
  saveProfile: (data: UserProfileData) => Promise<void>
  refreshProfile: () => Promise<void>
}

export const useProfile = (): UseProfileResult => {
  const [profile, setProfile] = useState<UserProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { isAuthenticated } = useAuth()

  // Choose service based on configuration
  const service = DEV_CONFIG.USE_MOCK_SERVICES ? MockProfileService : ProfileService

  const loadProfile = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const profileData = await service.getProfile()
      if (profileData) {
        setProfile({
          firstName: profileData.firstName || '',
          lastName: profileData.lastName || '',
          email: profileData.email || '',
          phone: profileData.phone || '',
          birthday: profileData.birthday || '',
          gender: profileData.gender || 'Male',
          bio: profileData.bio || '',
          location: profileData.location || '',
          website: profileData.website || '',
          profession: profileData.profession || '',
          company: profileData.company || '',
          coverPhotoUrl: profileData.coverPhotoUrl || '',
          profilePhotoUrl: profileData.profilePhotoUrl || '',
          coverPhotoKey: profileData.coverPhotoKey || '',
          profilePhotoKey: profileData.profilePhotoKey || '',
        })
      }
    } catch (err) {
      setError('Failed to load profile')
      console.error('Error loading profile:', err)
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, service])

  const saveProfile = useCallback(async (data: UserProfileData) => {
    setError(null)
    try {
      await service.saveProfile(data)
      setProfile(data)
    } catch (err) {
      setError('Failed to save profile')
      throw err
    }
  }, [service])

  const refreshProfile = useCallback(async () => {
    await loadProfile()
  }, [loadProfile])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  return {
    profile,
    loading,
    error,
    saveProfile,
    refreshProfile,
  }
}

export default useProfile
