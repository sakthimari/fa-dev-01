import { yupResolver } from '@hookform/resolvers/yup'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col } from 'react-bootstrap'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { updatePassword } from 'aws-amplify/auth'
import PasswordFormInput from '@/components/form/PasswordFormInput'
import PasswordStrengthMeter from '@/components/PasswordStrengthMeter'
import { useProfile } from '@/hooks/useProfile'

interface ChangePasswordFormData {
  currentPass: string
  newPassword: string
  confirmPassword: string
}

const ChangePassword = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const resetPasswordSchema = yup.object({
    currentPass: yup.string().required('Please enter your current password'),
    newPassword: yup.string().min(8, 'Password must be at least 8 characters').required('Please enter a new password'),
    confirmPassword: yup
      .string()
      .oneOf([yup.ref('newPassword')], 'Passwords must match')
      .required('Please confirm your new password'),
  })

  const { control, handleSubmit, watch, reset } = useForm<ChangePasswordFormData>({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: { currentPass: '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = async (data: ChangePasswordFormData) => {
    setLoading(true)
    setError('')
    setSuccess(false)
    try {
      await updatePassword({ oldPassword: data.currentPass, newPassword: data.newPassword })
      setSuccess(true)
      reset()
    } catch (err: any) {
      if (err.name === 'NotAuthorizedException') {
        setError('Current password is incorrect.')
      } else if (err.name === 'InvalidPasswordException' || err.name === 'LimitExceededException') {
        setError(err.message || 'Password does not meet requirements.')
      } else {
        setError(err.message || 'Failed to update password. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader className="border-0 pb-0">
        <CardTitle>Change your password</CardTitle>
        <p className="mb-0">Update the password you use to sign in.</p>
      </CardHeader>
      <CardBody>
        {success && (
          <Alert variant="success" dismissible onClose={() => setSuccess(false)}>
            Password updated successfully.
          </Alert>
        )}
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        <form className="row g-3" onSubmit={handleSubmit(onSubmit)}>
          <PasswordFormInput name="currentPass" label="Current password" control={control} containerClassName="col-12" />
          <Col xs={12}>
            <PasswordFormInput name="newPassword" label="New password" control={control} />
            <div className="mt-2">
              <PasswordStrengthMeter password={watch('newPassword') || ''} />
            </div>
          </Col>
          <PasswordFormInput name="confirmPassword" label="Confirm password" control={control} containerClassName="col-12" />
          <Col xs={12} className="text-end">
            <Button variant="primary" type="submit" className="mb-0" disabled={loading}>
              {loading ? 'Updating...' : 'Update password'}
            </Button>
          </Col>
        </form>
      </CardBody>
    </Card>
  )
}

const AccountSettings = () => {
  const { profile } = useProfile()

  return (
    <>
      <Card className="mb-4">
        <CardHeader className="border-0 pb-0">
          <h1 className="h5 card-title">Account Settings</h1>
          <p className="mb-0">Your profile details are managed from your profile page.</p>
        </CardHeader>
        <CardBody>
          <dl className="row mb-0">
            <dt className="col-sm-3">Name</dt>
            <dd className="col-sm-9">
              {(profile?.firstName || profile?.lastName) ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() : '—'}
            </dd>
            <dt className="col-sm-3">Email</dt>
            <dd className="col-sm-9">{profile?.email || '—'}</dd>
            <dt className="col-sm-3">Phone</dt>
            <dd className="col-sm-9">{profile?.phone || '—'}</dd>
            <dt className="col-sm-3">Bio</dt>
            <dd className="col-sm-9 mb-0">{profile?.bio || '—'}</dd>
          </dl>
          <Link to="/profile/edit" className="btn btn-primary-soft btn-sm mt-3">
            Edit profile
          </Link>
        </CardBody>
      </Card>
      <ChangePassword />
    </>
  )
}
export default AccountSettings
