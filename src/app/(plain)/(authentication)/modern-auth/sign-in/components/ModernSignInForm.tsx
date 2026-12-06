import { useState, useEffect } from 'react'
import { Button, Form, Alert } from 'react-bootstrap'
import { Link, useSearchParams } from 'react-router-dom'
import { FaEye, FaEyeSlash } from 'react-icons/fa'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { signIn, getCurrentUser } from 'aws-amplify/auth'
import { useAuth } from '@/context/AuthProvider'
import { ConnectionService } from '@/services/ConnectionService'
import { EmailInvitationService } from '@/services/EmailInvitationService'

const ACCENT = '#2F6690'

interface SignInFormData {
  email: string
  password: string
  rememberMe?: boolean
}

const ModernSignInForm = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { refreshAuth } = useAuth()
  const [searchParams] = useSearchParams()

  // Extract invitation token from URL parameters
  const invitationToken = searchParams.get('token')
  const [invitationData, setInvitationData] = useState<{inviterName: string; recipientName: string; recipientEmail: string; inviterAvatar?: string} | null>(null)

  useEffect(() => {
    // If user came from an invitation email, get invitation data from token
    if (invitationToken) {
      console.log('User signing in with invitation token:', invitationToken)
      const data = EmailInvitationService.getInvitationFromToken(invitationToken)

      if (data) {
        setInvitationData(data)
        console.log('Retrieved invitation data for sign-in:', data)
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
    email: yup.string().email('Please enter a valid email').required('Email is required'),
    password: yup.string().required('Password is required'),
    rememberMe: yup.boolean().optional()
  })

  const { register, handleSubmit, formState: { errors } } = useForm<SignInFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false
    }
  })

  const onSubmit = async (data: SignInFormData) => {
    setLoading(true)
    setError('')
    try {
      const { isSignedIn } = await signIn({
        username: data.email,
        password: data.password,
      })
      if (isSignedIn) {
        // Check if user came from an invitation link
        const pendingInvitationContext = localStorage.getItem('pendingInvitationContext')
        if (pendingInvitationContext) {
          try {
            const context = JSON.parse(pendingInvitationContext)
            console.log('Processing invitation context for existing user:', context)

            // Get current user to process invitation
            const currentUser = await getCurrentUser()
            await ConnectionService.handleRegistration(data.email, currentUser.userId)

            // IMPORTANT: Also create the notification directly for existing users
            // This ensures they see the friend request immediately after login
            if (context.inviterName) {
              console.log('Creating friend request notification for existing user...')
              const { NotificationService } = await import('@/services/NotificationService')
              const notificationResult = await NotificationService.createFriendRequestNotification(
                currentUser.userId,
                context.inviterName,
                context.inviterAvatar // Include avatar in notification
              )
              console.log('Friend request notification created for existing user:', notificationResult)
            }

            // Clear the pending invitation context
            localStorage.removeItem('pendingInvitationContext')
            localStorage.setItem('justSignedInFromInvitation', 'true')
            console.log('Processed invitation for existing user')
          } catch (error) {
            console.warn('Could not process invitation context:', error)
          }
        }

        await refreshAuth()
      } else {
        setError('Additional verification required. Please check your email or phone.')
      }
    } catch (err: any) {
      console.error('Sign in error:', err)
      if (err.name === 'NotAuthorizedException') {
        setError('Incorrect email or password. Please try again.')
      } else if (err.name === 'UserNotConfirmedException') {
        setError('Please confirm your email address before signing in.')
      } else if (err.name === 'UserNotFoundException') {
        setError('No account found with this email address.')
      } else if (err.name === 'InvalidParameterException') {
        setError('Please enter a valid email and password.')
      } else if (err.name === 'TooManyRequestsException') {
        setError('Too many failed attempts. Please try again later.')
      } else {
        setError(err.message || 'An error occurred during sign in. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = () => {
    console.log('Login with google')
    // Implement social login logic here
  }

  return (
    <div className="w-100">
      {/* Logo */}
      <div className="d-flex flex-column align-items-center text-center mb-4" style={{ gap: '14px' }}>
        <div
          className="d-flex align-items-center justify-content-center"
          style={{ width: '52px', height: '52px', borderRadius: '16px', background: ACCENT }}
        >
          <svg width="26" height="26" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <circle cx="13" cy="17" r="9" stroke="#FFFFFF" strokeWidth="1.8" />
            <circle cx="21" cy="17" r="9" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.8" />
          </svg>
        </div>
        <div>
          <p className="fw-bold mb-1" style={{ fontSize: '15px', color: ACCENT, letterSpacing: '0.01em' }}>Family Connect</p>
          <h1 className="fw-bold mb-1" style={{ fontSize: '22px', color: '#122C3B', lineHeight: 1.25 }}>Stay close, wherever everyone is.</h1>
          <p className="mb-0" style={{ fontSize: '14.5px', color: '#64748B' }}>Share updates, photos and plans.</p>
        </div>
      </div>

      {/* Invitation Banner */}
      {invitationData?.inviterName && (
        <Alert variant="info" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
          <div className="d-flex align-items-center">
            <i className="fas fa-envelope-open text-info me-3 fs-5"></i>
            <div>
              <strong>🎉 You're invited by {invitationData.inviterName}!</strong>
              <div className="small text-muted mt-1">
                Sign in to accept {invitationData.inviterName}'s friend request.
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

      {/* Sign In Form */}
      <Form onSubmit={handleSubmit(onSubmit)}>
        {/* Email Field */}
        <div className="mb-3">
          <Form.Label className="fw-semibold small" style={{ color: '#122C3B' }}>Email address</Form.Label>
          <Form.Control
            type="email"
            placeholder="you@family.com"
            className={errors.email ? 'border-danger' : ''}
            style={{
              fontSize: '16px',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1.5px solid #DCE3E9',
              background: '#F8FAFB',
              color: '#122C3B'
            }}
            {...register('email')}
          />
          {errors.email && (
            <div className="text-danger small mt-1">{errors.email.message}</div>
          )}
        </div>

        {/* Password Field */}
        <div className="mb-3">
          <Form.Label className="fw-semibold small" style={{ color: '#122C3B' }}>Password</Form.Label>
          <div className="position-relative">
            <Form.Control
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              className={errors.password ? 'border-danger' : ''}
              style={{
                fontSize: '16px',
                padding: '12px 44px 12px 14px',
                borderRadius: '10px',
                border: '1.5px solid #DCE3E9',
                background: '#F8FAFB',
                color: '#122C3B'
              }}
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
          {errors.password && (
            <div className="text-danger small mt-1">{errors.password.message}</div>
          )}
        </div>

        {/* Remember Me & Forgot Password */}
        <div className="d-flex justify-content-between align-items-center flex-wrap mb-4" style={{ gap: '8px' }}>
          <Form.Check
            type="checkbox"
            id="rememberMe"
            label="Remember me"
            style={{ fontSize: '13.5px', color: '#475569' }}
            {...register('rememberMe')}
          />
          <Link
            to="/modern-auth/forgot-password"
            className="text-decoration-none fw-bold"
            style={{ fontSize: '13.5px', color: ACCENT }}
          >
            Forgot password?
          </Link>
        </div>

        {/* Sign In Button */}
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
              Signing in...
            </div>
          ) : (
            'Sign In'
          )}
        </Button>
      </Form>

      {/* Divider */}
      <div className="d-flex align-items-center my-3" style={{ gap: '12px', color: '#B6C0C9', fontSize: '12.5px' }}>
        <div style={{ flex: 1, height: '1px', background: '#E2E8EF' }} />
        or continue with
        <div style={{ flex: 1, height: '1px', background: '#E2E8EF' }} />
      </div>

      {/* Google Sign In */}
      <Button
        variant="outline-secondary"
        className="w-100 d-flex align-items-center justify-content-center fw-semibold"
        style={{ padding: '11px', borderRadius: '10px', border: '1.5px solid #DCE3E9', color: '#122C3B', gap: '10px', fontSize: '14.5px' }}
        onClick={handleGoogleLogin}
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.1 8 3l5.7-5.7C34.6 6 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5Z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 13 24 13c3.1 0 5.9 1.1 8 3l5.7-5.7C34.6 6 29.6 4 24 4c-7.6 0-14.1 4.3-17.7 10.7Z" />
          <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4C29.6 35.3 26.9 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.6 5.1C9.8 39.6 16.3 44 24 44Z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.9 2.6-2.5 4.8-4.7 6.3l6.6 5.4C40.2 36.9 44 31 44 24c0-1.3-.1-2.7-.4-3.5Z" />
        </svg>
        Continue with Google
      </Button>

      {/* Sign Up Link */}
      <p className="text-center mt-4 mb-0" style={{ fontSize: '13.5px', color: '#64748B' }}>
        New here?{' '}
        <Link to="/modern-auth/sign-up" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>
          Create account
        </Link>
      </p>
    </div>
  )
}

export default ModernSignInForm
