import { useState } from 'react'
import { Button, Form, Alert } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { FaArrowLeft, FaEnvelope } from 'react-icons/fa'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { resetPassword, confirmResetPassword } from 'aws-amplify/auth'

interface ForgotPasswordFormData {
  email: string
}

interface ConfirmResetFormData {
  code: string
  newPassword: string
  confirmPassword: string
}

type Step = 'request' | 'confirm' | 'success'

const ModernForgotPasswordForm = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('request')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  const requestSchema = yup.object({
    email: yup.string().email('Please enter a valid email').required('Email is required')
  })

  const {
    register: registerRequest,
    handleSubmit: handleRequestSubmit,
    formState: { errors: requestErrors }
  } = useForm<ForgotPasswordFormData>({
    resolver: yupResolver(requestSchema),
    defaultValues: { email: '' }
  })

  const confirmSchema = yup.object({
    code: yup.string().required('Confirmation code is required'),
    newPassword: yup.string().min(8, 'Password must be at least 8 characters').required('New password is required'),
    confirmPassword: yup
      .string()
      .oneOf([yup.ref('newPassword')], 'Passwords must match')
      .required('Please confirm your password')
  })

  const {
    register: registerConfirm,
    handleSubmit: handleConfirmSubmit,
    formState: { errors: confirmErrors }
  } = useForm<ConfirmResetFormData>({
    resolver: yupResolver(confirmSchema),
    defaultValues: { code: '', newPassword: '', confirmPassword: '' }
  })

  const sendResetCode = async (targetEmail: string) => {
    setLoading(true)
    setError('')
    try {
      const output = await resetPassword({ username: targetEmail })
      if (output.nextStep.resetPasswordStep === 'CONFIRM_RESET_PASSWORD_WITH_CODE') {
        setEmail(targetEmail)
        setStep('confirm')
      } else {
        setStep('success')
      }
    } catch (err: any) {
      if (err.name === 'UserNotFoundException') {
        setError('No account found with this email address.')
      } else if (err.name === 'LimitExceededException') {
        setError('Too many attempts. Please try again later.')
      } else if (err.name === 'InvalidParameterException' && err.message?.includes('no registered/verified email')) {
        setError('This account has no verified email to send a reset code to. Please contact support.')
      } else {
        setError(err.message || 'Failed to send reset code. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const onRequestSubmit = async (data: ForgotPasswordFormData) => {
    await sendResetCode(data.email)
  }

  const onConfirmSubmit = async (data: ConfirmResetFormData) => {
    setLoading(true)
    setError('')
    try {
      await confirmResetPassword({
        username: email,
        confirmationCode: data.code,
        newPassword: data.newPassword
      })
      setStep('success')
    } catch (err: any) {
      if (err.name === 'CodeMismatchException') {
        setError('Invalid confirmation code. Please try again.')
      } else if (err.name === 'ExpiredCodeException') {
        setError('This code has expired. Please request a new one.')
      } else if (err.name === 'InvalidPasswordException') {
        setError(err.message || 'Password does not meet requirements.')
      } else if (err.name === 'LimitExceededException') {
        setError('Too many attempts. Please try again later.')
      } else {
        setError(err.message || 'Failed to reset password. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (email) {
      await sendResetCode(email)
    }
  }

  if (step === 'success') {
    return (
      <div className="w-100 text-center">
        <div className="d-inline-flex align-items-center justify-content-center bg-success rounded-circle p-3 mb-4"
             style={{ width: '80px', height: '80px' }}>
          <FaEnvelope className="text-white fs-2" />
        </div>

        <h1 className="h3 fw-bold text-dark mb-3">Password Reset</h1>
        <p className="text-muted mb-4">
          Your password has been reset successfully. You can now sign in with your new password.
        </p>

        <div className="mt-4">
          <Button
            className="px-4"
            onClick={() => navigate('/modern-auth/sign-in')}
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none'
            }}
          >
            Back to Sign In
          </Button>
        </div>
      </div>
    )
  }

  if (step === 'confirm') {
    return (
      <div className="w-100">
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center bg-warning rounded-circle p-3 mb-3"
               style={{ width: '80px', height: '80px' }}>
            <FaEnvelope className="text-white fs-2" />
          </div>
          <h1 className="h3 fw-bold text-dark mb-1">Check Your Email</h1>
          <p className="text-muted">
            We've sent a reset code to <strong>{email}</strong>
          </p>
        </div>

        {error && (
          <Alert variant="danger" className="border-0 shadow-sm">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        )}

        <Form onSubmit={handleConfirmSubmit(onConfirmSubmit)}>
          <div className="mb-3">
            <Form.Label className="fw-semibold text-dark small">Reset Code</Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter the code from your email"
              className={`border-2 py-3 px-4 ${confirmErrors.code ? 'border-danger' : 'border-light'}`}
              style={{ fontSize: '16px' }}
              {...registerConfirm('code')}
            />
            {confirmErrors.code && (
              <div className="text-danger small mt-1">{confirmErrors.code.message}</div>
            )}
          </div>

          <div className="mb-3">
            <Form.Label className="fw-semibold text-dark small">New Password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Enter a new password"
              className={`border-2 py-3 px-4 ${confirmErrors.newPassword ? 'border-danger' : 'border-light'}`}
              style={{ fontSize: '16px' }}
              {...registerConfirm('newPassword')}
            />
            {confirmErrors.newPassword && (
              <div className="text-danger small mt-1">{confirmErrors.newPassword.message}</div>
            )}
          </div>

          <div className="mb-4">
            <Form.Label className="fw-semibold text-dark small">Confirm Password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Re-enter the new password"
              className={`border-2 py-3 px-4 ${confirmErrors.confirmPassword ? 'border-danger' : 'border-light'}`}
              style={{ fontSize: '16px' }}
              {...registerConfirm('confirmPassword')}
            />
            {confirmErrors.confirmPassword && (
              <div className="text-danger small mt-1">{confirmErrors.confirmPassword.message}</div>
            )}
          </div>

          <Button
            type="submit"
            className="w-100 py-3 fw-semibold border-0 shadow-sm mb-3"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontSize: '16px'
            }}
            disabled={loading}
          >
            {loading ? (
              <div className="d-flex align-items-center justify-content-center">
                <div className="spinner-border spinner-border-sm me-2" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                Resetting...
              </div>
            ) : (
              'Reset Password'
            )}
          </Button>
        </Form>

        <div className="text-center mb-3">
          <p className="text-muted small mb-0">
            Didn't receive the code?{' '}
            <Button variant="link" className="p-0 align-baseline" onClick={handleResend} disabled={loading}>
              Resend
            </Button>
          </p>
        </div>

        <div className="text-center">
          <Link
            to="/modern-auth/sign-in"
            className="d-inline-flex align-items-center text-primary fw-semibold text-decoration-none"
          >
            <FaArrowLeft className="me-2" />
            Back to Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-100">
      {/* Logo */}
      <div className="text-center mb-4">
        <div className="d-inline-flex align-items-center justify-content-center bg-warning rounded-circle p-3 mb-3"
             style={{ width: '80px', height: '80px' }}>
          <i className="fas fa-lock text-white fs-2"></i>
        </div>
        <h1 className="h3 fw-bold text-dark mb-1">Forgot Password?</h1>
        <p className="text-muted">No worries, we'll send you reset instructions</p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" className="border-0 shadow-sm">
          <i className="fas fa-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {/* Forgot Password Form */}
      <Form onSubmit={handleRequestSubmit(onRequestSubmit)}>
        {/* Email Field */}
        <div className="mb-4">
          <Form.Label className="fw-semibold text-dark small">Email Address</Form.Label>
          <div className="position-relative">
            <Form.Control
              type="email"
              placeholder="Enter your email"
              className={`border-2 py-3 ps-4 pe-5 ${requestErrors.email ? 'border-danger' : 'border-light'}`}
              style={{ fontSize: '16px' }}
              {...registerRequest('email')}
            />
            <div className="position-absolute top-50 end-0 translate-middle-y pe-3">
              <i className="fas fa-envelope text-muted"></i>
            </div>
          </div>
          {requestErrors.email && (
            <div className="text-danger small mt-1">
              <i className="fas fa-exclamation-circle me-1"></i>
              {requestErrors.email.message}
            </div>
          )}
        </div>

        {/* Reset Password Button */}
        <Button
          type="submit"
          className="w-100 py-3 fw-semibold border-0 shadow-sm mb-4"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            fontSize: '16px'
          }}
          disabled={loading}
        >
          {loading ? (
            <div className="d-flex align-items-center justify-content-center">
              <div className="spinner-border spinner-border-sm me-2" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              Sending...
            </div>
          ) : (
            'Reset Password'
          )}
        </Button>
      </Form>

      {/* Back to Sign In */}
      <div className="text-center">
        <Link
          to="/modern-auth/sign-in"
          className="d-inline-flex align-items-center text-primary fw-semibold text-decoration-none"
        >
          <FaArrowLeft className="me-2" />
          Back to Sign In
        </Link>
      </div>

      {/* Additional Help */}
      <div className="text-center mt-5 pt-4 border-top">
        <p className="text-muted small mb-0">
          Still having trouble?{' '}
          <Link to="/contact" className="text-decoration-none">Contact Support</Link>
        </p>
      </div>
    </div>
  )
}

export default ModernForgotPasswordForm
