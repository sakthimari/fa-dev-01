import { useState } from 'react'
import { Button, Form, Alert } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { FaArrowLeft, FaEnvelope } from 'react-icons/fa'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { resetPassword, confirmResetPassword } from 'aws-amplify/auth'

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
             style={{ width: '64px', height: '64px' }}>
          <FaEnvelope className="text-white fs-4" />
        </div>

        <h1 className="fw-bold mb-3" style={{ fontSize: '22px', color: '#122C3B' }}>Password Reset</h1>
        <p className="mb-4" style={{ fontSize: '14.5px', color: '#64748B' }}>
          Your password has been reset successfully. You can now sign in with your new password.
        </p>

        <Button
          className="w-100 fw-bold text-white border-0"
          onClick={() => navigate('/modern-auth/sign-in')}
          style={{ padding: '13px', borderRadius: '10px', fontSize: '16px', background: ACCENT }}
        >
          Back to Sign In
        </Button>
      </div>
    )
  }

  if (step === 'confirm') {
    return (
      <div className="w-100">
        <div className="d-flex flex-column align-items-center text-center mb-4" style={{ gap: '14px' }}>
          <div
            className="d-flex align-items-center justify-content-center"
            style={{ width: '52px', height: '52px', borderRadius: '16px', background: ACCENT }}
          >
            <FaEnvelope className="text-white" size={22} />
          </div>
          <div>
            <h1 className="fw-bold mb-1" style={{ fontSize: '22px', color: '#122C3B' }}>Check your email</h1>
            <p className="mb-0" style={{ fontSize: '14.5px', color: '#64748B' }}>
              We've sent a reset code to <strong>{email}</strong>
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="danger" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        )}

        <Form onSubmit={handleConfirmSubmit(onConfirmSubmit)}>
          <div className="mb-3">
            <Form.Label className="fw-semibold small" style={labelStyle}>Reset code</Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter the code from your email"
              className={confirmErrors.code ? 'border-danger' : ''}
              style={inputStyle}
              {...registerConfirm('code')}
            />
            {confirmErrors.code && (
              <div className="text-danger small mt-1">{confirmErrors.code.message}</div>
            )}
          </div>

          <div className="mb-3">
            <Form.Label className="fw-semibold small" style={labelStyle}>New password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Enter a new password"
              className={confirmErrors.newPassword ? 'border-danger' : ''}
              style={inputStyle}
              {...registerConfirm('newPassword')}
            />
            {confirmErrors.newPassword && (
              <div className="text-danger small mt-1">{confirmErrors.newPassword.message}</div>
            )}
          </div>

          <div className="mb-4">
            <Form.Label className="fw-semibold small" style={labelStyle}>Confirm password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Re-enter the new password"
              className={confirmErrors.confirmPassword ? 'border-danger' : ''}
              style={inputStyle}
              {...registerConfirm('confirmPassword')}
            />
            {confirmErrors.confirmPassword && (
              <div className="text-danger small mt-1">{confirmErrors.confirmPassword.message}</div>
            )}
          </div>

          <Button
            type="submit"
            className="w-100 fw-bold text-white border-0 mb-3"
            style={{ padding: '13px', borderRadius: '10px', fontSize: '16px', background: ACCENT }}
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
              'Reset password'
            )}
          </Button>
        </Form>

        <p className="text-center mb-3" style={{ fontSize: '13.5px', color: '#64748B' }}>
          Didn't receive the code?{' '}
          <Button variant="link" className="p-0 align-baseline fw-bold" style={{ color: ACCENT }} onClick={handleResend} disabled={loading}>
            Resend
          </Button>
        </p>

        <div className="text-center">
          <Link
            to="/modern-auth/sign-in"
            className="d-inline-flex align-items-center fw-bold text-decoration-none"
            style={{ fontSize: '13.5px', color: ACCENT }}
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
          <h1 className="fw-bold mb-1" style={{ fontSize: '22px', color: '#122C3B' }}>Forgot password?</h1>
          <p className="mb-0" style={{ fontSize: '14.5px', color: '#64748B' }}>No worries, we'll send you reset instructions</p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" className="border-0 shadow-sm mb-3" style={{ borderRadius: '12px' }}>
          <i className="fas fa-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {/* Forgot Password Form */}
      <Form onSubmit={handleRequestSubmit(onRequestSubmit)}>
        <div className="mb-4">
          <Form.Label className="fw-semibold small" style={labelStyle}>Email address</Form.Label>
          <Form.Control
            type="email"
            placeholder="you@family.com"
            className={requestErrors.email ? 'border-danger' : ''}
            style={inputStyle}
            {...registerRequest('email')}
          />
          {requestErrors.email && (
            <div className="text-danger small mt-1">{requestErrors.email.message}</div>
          )}
        </div>

        <Button
          type="submit"
          className="w-100 fw-bold text-white border-0 mb-4"
          style={{ padding: '13px', borderRadius: '10px', fontSize: '16px', background: ACCENT }}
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
            'Reset password'
          )}
        </Button>
      </Form>

      {/* Back to Sign In */}
      <div className="text-center">
        <Link
          to="/modern-auth/sign-in"
          className="d-inline-flex align-items-center fw-bold text-decoration-none"
          style={{ fontSize: '13.5px', color: ACCENT }}
        >
          <FaArrowLeft className="me-2" />
          Back to Sign In
        </Link>
      </div>

      {/* Additional Help */}
      <div className="text-center mt-4 pt-4" style={{ borderTop: '1px solid #EEF2F5' }}>
        <p className="mb-0" style={{ fontSize: '13.5px', color: '#64748B' }}>
          Still having trouble?{' '}
          <Link to="/contact" className="fw-bold text-decoration-none" style={{ color: ACCENT }}>Contact Support</Link>
        </p>
      </div>
    </div>
  )
}

export default ModernForgotPasswordForm
