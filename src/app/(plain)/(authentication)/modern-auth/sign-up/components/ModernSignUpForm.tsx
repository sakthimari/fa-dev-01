import { useState, useEffect } from 'react'
import { Button, Form, Alert, ProgressBar } from 'react-bootstrap'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FaEye, FaEyeSlash, FaCheck } from 'react-icons/fa'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { signUp, confirmSignUp, getCurrentUser } from 'aws-amplify/auth'
import { uploadData } from 'aws-amplify/storage'
import { FaUser } from 'react-icons/fa'
import { ConnectionService } from '@/services/ConnectionService'
import { EmailInvitationService } from '@/services/EmailInvitationService'
import { ProfileService } from '@/services/ProfileService'

const ACCENT = '#2F6690'

const inputStyle = {
  fontSize: '16px',
  padding: '12px 14px',
  borderRadius: '10px',
  border: '1.5px solid #DCE3E9',
  background: '#F8FAFB',
  color: '#122C3B'
}

const labelStyle = { color: '#122C3B' }

interface SignUpFormData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  agreeTerms?: boolean
}

const ModernSignUpForm = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [showConfirmForm, setShowConfirmForm] = useState(false)
  const [confirmationCode, setConfirmationCode] = useState('')
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null)
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState('')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Extract invitation token from URL parameters
  const invitationToken = searchParams.get('token')
  const [invitationData, setInvitationData] = useState<{inviterName: string; recipientName: string; recipientEmail: string; inviterAvatar?: string} | null>(null)

  useEffect(() => {
    // If user came from an invitation email, get invitation data from token
    if (invitationToken) {
      console.log('User registering with invitation token:', invitationToken)
      const data = EmailInvitationService.getInvitationFromToken(invitationToken)

      if (data) {
        setInvitationData(data)
        console.log('Retrieved invitation data:', data)
        localStorage.setItem('pendingInvitationContext', JSON.stringify({
          inviterName: data.inviterName,
          recipientName: data.recipientName,
          inviterAvatar: data.inviterAvatar,
          timestamp: Date.now()
        }))
      } else {
        console.warn('Invalid or expired invitation token:', invitationToken)
      }
    }
  }, [invitationToken])

  const schema = yup.object({
    firstName: yup.string().required('First name is required').min(2, 'First name must be at least 2 characters'),
    lastName: yup.string().required('Last name is required').min(2, 'Last name must be at least 2 characters'),
    email: yup.string().email('Please enter a valid email').required('Email is required'),
    password: yup.string()
      .required('Password is required')
      .min(8, 'Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase and number'),
    confirmPassword: yup.string()
      .required('Please confirm your password')
      .oneOf([yup.ref('password')], 'Passwords must match'),
    agreeTerms: yup.boolean().oneOf([true], 'You must agree to the terms and conditions')
  })

  const { register, handleSubmit, watch, formState: { errors }, getValues } = useForm<SignUpFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeTerms: false
    }
  })

  const password = watch('password')

  const getPasswordStrength = (password: string) => {
    let strength = 0
    if (password.length >= 8) strength += 25
    if (/[a-z]/.test(password)) strength += 25
    if (/[A-Z]/.test(password)) strength += 25
    if (/\d/.test(password)) strength += 25
    return strength
  }

  const getPasswordStrengthLabel = (strength: number) => {
    if (strength < 25) return { label: 'Weak', variant: 'danger' }
    if (strength < 50) return { label: 'Fair', variant: 'warning' }
    if (strength < 75) return { label: 'Good', variant: 'info' }
    return { label: 'Strong', variant: 'success' }
  }

  const passwordStrength = getPasswordStrength(password || '')
  const strengthInfo = getPasswordStrengthLabel(passwordStrength)

  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoError('')

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image must be under 5MB.')
      return
    }

    setProfilePhoto(file)
    setProfilePhotoPreview(URL.createObjectURL(file))
  }

  const onSubmit = async (data: SignUpFormData) => {
    setLoading(true)
    setError('')
    try {
      const { isSignUpComplete, userId, nextStep } = await signUp({
        username: data.email,
        password: data.password,
        options: {
          userAttributes: {
            email: data.email,
            name: `${data.firstName} ${data.lastName}`,
            given_name: data.firstName,
            family_name: data.lastName,
          },
        },
      })

      console.log('Sign up result:', { isSignUpComplete, userId, nextStep })

      if (nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
        setShowConfirmForm(true)
      } else if (isSignUpComplete) {
        navigate('/modern-auth/sign-in')
      }
    } catch (err: any) {
      console.error('Sign up error:', err)
      if (err.name === 'UsernameExistsException') {
        setError('An account with this email address already exists.')
      } else if (err.name === 'InvalidPasswordException') {
        setError('Password does not meet requirements.')
      } else {
        setError(err.message || 'An error occurred during sign up. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmSignUp = async () => {
    setLoading(true)
    setError('')
    try {
      await confirmSignUp({ username: getValues('email'), confirmationCode })

      // After successful confirmation, handle any pending invitations
      try {
        const currentUser = await getCurrentUser()
        console.log('Current user after registration:', currentUser)

        // Create the UserProfile record immediately so this user is
        // resolvable (name, avatar) to anyone who connects with them,
        // instead of only existing in Cognito until they visit Settings.
        try {
          let profilePhotoKey: string | undefined
          if (profilePhoto) {
            try {
              const fileExtension = profilePhoto.name.split('.').pop() || 'jpg'
              const photoPath = `public/profile-photos/${currentUser.userId}/avatar-${Date.now()}.${fileExtension}`
              await uploadData({
                path: photoPath,
                data: profilePhoto,
                options: { contentType: profilePhoto.type },
              }).result
              profilePhotoKey = photoPath
            } catch (photoUploadError) {
              console.warn('Could not upload profile photo at sign-up:', photoUploadError)
            }
          }

          await ProfileService.saveProfile({
            firstName: getValues('firstName'),
            lastName: getValues('lastName'),
            email: getValues('email'),
            ...(profilePhotoKey ? { profilePhotoKey } : {}),
          } as any)
        } catch (profileCreateError) {
          console.warn('Could not auto-create profile after sign-up:', profileCreateError)
        }

        await ConnectionService.handleRegistration(getValues('email'), currentUser.userId)
        console.log('Processed invitations for newly registered user')

        // Check if user came from a specific invitation link
        const pendingInvitationContext = localStorage.getItem('pendingInvitationContext')
        if (pendingInvitationContext) {
          try {
            const context = JSON.parse(pendingInvitationContext)
            console.log('Processing invitation context from registration:', context)

            // TEMPORARY FIX: Force create notification for testing
            // This ensures the user sees the friend request even if database invitation is missing
            if (context.inviterName) {
              console.log('Force creating notification for testing purposes...')
              const { NotificationService } = await import('@/services/NotificationService')
              const notificationResult = await NotificationService.createFriendRequestNotification(
                currentUser.userId,
                context.inviterName,
                context.inviterAvatar // Include avatar in notification
              )
              console.log('Force-created notification result:', notificationResult)
            }

            // Clear the pending invitation context
            localStorage.removeItem('pendingInvitationContext')
            // Set flag to redirect to notifications after auth
            localStorage.setItem('justRegisteredFromInvitation', 'true')
            // The invitation is already processed by handleRegistration above
          } catch (parseError) {
            console.warn('Could not parse invitation context:', parseError)
          }
        }
      } catch (inviteError) {
        console.warn('Could not process invitations:', inviteError)
        // Don't fail the signup process if invitation processing fails
      }

      setSuccess(true)
      setShowConfirmForm(false)
    } catch (err: any) {
      setError(err.message || 'Failed to confirm sign-up. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Show confirmation form after registration if needed
  if (showConfirmForm) {
    return (
      <div className="w-100 text-center">
        <div className="d-inline-flex align-items-center justify-content-center bg-success rounded-circle p-3 mb-4"
             style={{ width: '64px', height: '64px' }}>
          <FaCheck className="text-white fs-4" />
        </div>
        <h1 className="fw-bold mb-3" style={{ fontSize: '22px', color: '#122C3B' }}>Check Your Email</h1>
        <p className="mb-4" style={{ fontSize: '14.5px', color: '#64748B' }}>
          We've sent a confirmation code to <strong>{getValues('email')}</strong>
        </p>
        {error && (
          <Alert variant="danger" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        )}
        <div className="mb-3">
          <input
            type="text"
            placeholder="Confirmation code"
            value={confirmationCode}
            onChange={(e) => setConfirmationCode(e.target.value)}
            className="form-control"
            style={inputStyle}
          />
        </div>
        <Button
          onClick={handleConfirmSignUp}
          disabled={loading}
          className="w-100 fw-bold text-white border-0"
          style={{ padding: '13px', borderRadius: '10px', fontSize: '16px', background: ACCENT }}
        >
          {loading ? 'Confirming...' : 'Confirm'}
        </Button>
        <div className="mt-4">
          <Link to="/modern-auth/sign-in" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
            Back to Sign In
          </Link>
        </div>
      </div>
    )
  }

  // Show success message only after confirmation
  if (success) {
    return (
      <div className="w-100 text-center">
        <div className="d-inline-flex align-items-center justify-content-center bg-success rounded-circle p-3 mb-4"
             style={{ width: '64px', height: '64px' }}>
          <FaCheck className="text-white fs-4" />
        </div>
        <h1 className="fw-bold mb-3" style={{ fontSize: '22px', color: '#122C3B' }}>Registration Successful</h1>
        <p className="mb-4" style={{ fontSize: '14.5px', color: '#64748B' }}>
          Your account has been confirmed. You can now sign in.
          {invitationData?.inviterName && (
            <><br /><strong>🎉 Great news!</strong> You'll see {invitationData.inviterName}'s family request after signing in.</>
          )}
        </p>
        <div className="mt-4">
          <Link to="/modern-auth/sign-in" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
            Back to Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-100">
      {/* Logo */}
      <div className="d-flex flex-column align-items-center text-center mb-4" style={{ gap: '14px' }}>
        <div
          className="d-flex align-items-center justify-content-center"
          style={{ width: '52px', height: '52px', borderRadius: '8px', background: ACCENT }}
        >
          <svg width="26" height="26" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <text x="17" y="24.5" textAnchor="middle" fontFamily="'Segoe UI', Arial, sans-serif" fontSize="21" fontWeight="900" fill="#FFFFFF">fc</text>
          </svg>
        </div>
        <div>
          <p className="fw-bold mb-1" style={{ fontSize: '15px', color: ACCENT, letterSpacing: '0.01em' }}>Family Connect</p>
          <h1 className="fw-bold mb-1" style={{ fontSize: '22px', color: '#122C3B' }}>Create your account</h1>
          <p className="mb-0" style={{ fontSize: '14.5px', color: '#64748B' }}>Join your family's private space</p>
        </div>
      </div>

      {/* Invitation Banner */}
      {invitationData?.inviterName && (
        <Alert variant="info" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
          <div className="d-flex align-items-center">
            <i className="fas fa-envelope-open text-info me-3 fs-4"></i>
            <div>
              <strong>🎉 You're invited by {invitationData.inviterName}!</strong>
              <div className="small text-muted mt-1">
                After creating your account, you'll automatically see {invitationData.inviterName}'s family request.
              </div>
            </div>
          </div>
        </Alert>
      )}

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
          <i className="fas fa-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {/* Sign Up Form */}
      <Form onSubmit={handleSubmit(onSubmit)}>
        {/* Profile Picture (optional) */}
        <div className="d-flex flex-column align-items-center mb-4">
          <label
            htmlFor="signup-profile-photo"
            className="d-flex align-items-center justify-content-center"
            style={{
              width: '84px',
              height: '84px',
              borderRadius: '50%',
              background: '#F8FAFB',
              border: '1.5px dashed #DCE3E9',
              cursor: 'pointer',
              overflow: 'hidden',
            }}
          >
            {profilePhotoPreview ? (
              <img src={profilePhotoPreview} alt="Profile preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <FaUser size={28} color="#94A3B8" />
            )}
          </label>
          <input
            id="signup-profile-photo"
            type="file"
            accept="image/*"
            onChange={handleProfilePhotoChange}
            style={{ display: 'none' }}
          />
          <span className="small mt-2" style={{ color: '#64748B' }}>Profile picture (optional)</span>
          {photoError && <div className="text-danger small mt-1">{photoError}</div>}
        </div>

        {/* Name Fields */}
        <div className="row g-3 mb-3">
          <div className="col-6">
            <Form.Label className="fw-semibold small" style={labelStyle}>First name</Form.Label>
            <Form.Control
              type="text"
              placeholder="First name"
              className={errors.firstName ? 'border-danger' : ''}
              style={inputStyle}
              {...register('firstName')}
            />
            {errors.firstName && (
              <div className="text-danger small mt-1">{errors.firstName.message}</div>
            )}
          </div>
          <div className="col-6">
            <Form.Label className="fw-semibold small" style={labelStyle}>Last name</Form.Label>
            <Form.Control
              type="text"
              placeholder="Last name"
              className={errors.lastName ? 'border-danger' : ''}
              style={inputStyle}
              {...register('lastName')}
            />
            {errors.lastName && (
              <div className="text-danger small mt-1">{errors.lastName.message}</div>
            )}
          </div>
        </div>

        {/* Email Field */}
        <div className="mb-3">
          <Form.Label className="fw-semibold small" style={labelStyle}>Email address</Form.Label>
          <Form.Control
            type="email"
            placeholder="you@family.com"
            className={errors.email ? 'border-danger' : ''}
            style={inputStyle}
            {...register('email')}
          />
          {errors.email && (
            <div className="text-danger small mt-1">{errors.email.message}</div>
          )}
        </div>

        {/* Password Field */}
        <div className="mb-3">
          <Form.Label className="fw-semibold small" style={labelStyle}>Password</Form.Label>
          <div className="position-relative">
            <Form.Control
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a password"
              className={errors.password ? 'border-danger' : ''}
              style={{ ...inputStyle, paddingRight: '44px' }}
              {...register('password')}
            />
            <Button
              variant="link"
              className="position-absolute top-50 end-0 translate-middle-y border-0 p-0 pe-3"
              style={{ color: '#64748B' }}
              onClick={() => setShowPassword(!showPassword)}
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </Button>
          </div>
          {password && (
            <div className="mt-2">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small style={{ color: '#64748B' }}>Password strength</small>
                <small className={`text-${strengthInfo.variant} fw-semibold`}>
                  {strengthInfo.label}
                </small>
              </div>
              <ProgressBar
                now={passwordStrength}
                variant={strengthInfo.variant}
                style={{ height: '4px' }}
              />
            </div>
          )}
          {errors.password && (
            <div className="text-danger small mt-1">{errors.password.message}</div>
          )}
        </div>

        {/* Confirm Password Field */}
        <div className="mb-3">
          <Form.Label className="fw-semibold small" style={labelStyle}>Confirm password</Form.Label>
          <div className="position-relative">
            <Form.Control
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              className={errors.confirmPassword ? 'border-danger' : ''}
              style={{ ...inputStyle, paddingRight: '44px' }}
              {...register('confirmPassword')}
            />
            <Button
              variant="link"
              className="position-absolute top-50 end-0 translate-middle-y border-0 p-0 pe-3"
              style={{ color: '#64748B' }}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              type="button"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </Button>
          </div>
          {errors.confirmPassword && (
            <div className="text-danger small mt-1">{errors.confirmPassword.message}</div>
          )}
        </div>

        {/* Terms Agreement */}
        <div className="mb-4">
          <Form.Check
            type="checkbox"
            id="agreeTerms"
            className={errors.agreeTerms ? 'text-danger' : ''}
            style={{ fontSize: '13.5px', color: '#475569' }}
            label={
              <span>
                I agree to the{' '}
                <Link to="/terms" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
                  Terms of Service
                </Link>
                {' '}and{' '}
                <Link to="/privacy" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
                  Privacy Policy
                </Link>
              </span>
            }
            {...register('agreeTerms')}
          />
          {errors.agreeTerms && (
            <div className="text-danger small mt-1">{errors.agreeTerms.message}</div>
          )}
        </div>

        {/* Sign Up Button */}
        <Button
          type="submit"
          className="w-100 fw-bold text-white border-0"
          style={{ padding: '13px', borderRadius: '10px', fontSize: '16px', background: ACCENT }}
          disabled={loading}
        >
          {loading ? (
            <div className="d-flex align-items-center justify-content-center">
              <div className="spinner-border spinner-border-sm me-2" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              Creating account...
            </div>
          ) : (
            'Create account'
          )}
        </Button>
      </Form>

      {/* Sign In Link */}
      <p className="text-center mt-4 mb-0" style={{ fontSize: '13.5px', color: '#64748B' }}>
        Already have an account?{' '}
        <Link to="/modern-auth/sign-in" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default ModernSignUpForm
