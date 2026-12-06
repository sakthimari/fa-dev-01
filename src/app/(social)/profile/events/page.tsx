import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, Modal, ModalBody, ModalFooter, ModalHeader, Row } from 'react-bootstrap'
import { FaCalendarAlt, FaMapMarkerAlt, FaPlus, FaUsers } from 'react-icons/fa'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

import PageMetaData from '@/components/PageMetaData'
import DropzoneFormInput from '@/components/form/DropzoneFormInput'
import { useAuth } from '@/context/AuthProvider'
import { EventService, type EventData } from '@/services/EventService'

interface EventFormData {
  title: string
  description?: string
  location?: string
  startDateTime: string
  endDateTime?: string
}

const formatEventDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

const Events = () => {
  const { user } = useAuth()
  const [events, setEvents] = useState<EventData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File[]>([])
  const [rsvpLoadingId, setRsvpLoadingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const schema = yup.object({
    title: yup.string().required('Event title is required'),
    description: yup.string().optional(),
    location: yup.string().optional(),
    startDateTime: yup.string().required('Start date and time is required'),
    endDateTime: yup.string().optional(),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EventFormData>({
    resolver: yupResolver(schema),
    defaultValues: { title: '', description: '', location: '', startDateTime: '', endDateTime: '' },
  })

  const loadEvents = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await EventService.listEvents()
      setEvents(data)
    } catch (err) {
      console.error('Error loading events:', err)
      setError('Failed to load events. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [])

  const closeCreateModal = () => {
    setShowCreateModal(false)
    setSelectedImage([])
    reset()
  }

  const onCreateEvent = async (data: EventFormData) => {
    setCreating(true)
    setError('')
    try {
      await EventService.createEvent({
        title: data.title,
        description: data.description,
        location: data.location,
        startDateTime: new Date(data.startDateTime).toISOString(),
        endDateTime: data.endDateTime ? new Date(data.endDateTime).toISOString() : undefined,
        image: selectedImage[0],
      })
      closeCreateModal()
      await loadEvents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleRsvp = async (event: EventData) => {
    setError('')
    setRsvpLoadingId(event.id)
    try {
      if (event.isAttending) {
        await EventService.cancelRsvp(event.id)
      } else {
        await EventService.rsvpToEvent(event.id)
      }
      await loadEvents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update RSVP. Please try again.')
    } finally {
      setRsvpLoadingId(null)
    }
  }

  const handleDeleteEvent = async (event: EventData) => {
    setError('')
    setDeletingId(event.id)
    try {
      await EventService.deleteEvent(event.id)
      setEvents(prev => prev.filter(e => e.id !== event.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <PageMetaData title="Events" />
      <Card>
        <CardHeader className="d-sm-flex align-items-center justify-content-between border-0 pb-0">
          <CardTitle className="mb-sm-0">Events</CardTitle>
          <Button variant="primary-soft" size="sm" onClick={() => setShowCreateModal(true)}>
            <FaPlus className="pe-1" /> Create event
          </Button>
        </CardHeader>
        <CardBody>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {loading ? (
            <p className="text-muted">Loading events...</p>
          ) : events.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted">No events yet. Create the first one for your family!</p>
            </div>
          ) : (
            events.map((event) => (
              <div className="d-sm-flex align-items-center mb-4 pb-4 border-bottom" key={event.id}>
                <div className="avatar avatar-xl mb-3 mb-sm-0">
                  {event.imageUrl ? (
                    <img className="avatar-img rounded border border-white border-3" src={event.imageUrl} alt={event.title} />
                  ) : (
                    <div
                      className="avatar-img rounded border border-white border-3 bg-primary d-flex align-items-center justify-content-center"
                      style={{ color: '#fff' }}
                    >
                      <FaCalendarAlt size={22} />
                    </div>
                  )}
                </div>
                <div className="ms-sm-4 w-100">
                  <h5 className="mb-1">{event.title}</h5>
                  {event.description && <p className="small mb-2">{event.description}</p>}
                  <ul className="nav nav-stack small">
                    <li className="nav-item icons-center gap-1">
                      <FaCalendarAlt size={14} className="pe-1" /> {formatEventDate(event.startDateTime)}
                    </li>
                    {event.location && (
                      <li className="nav-item icons-center gap-1">
                        <FaMapMarkerAlt size={14} className="pe-1" /> {event.location}
                      </li>
                    )}
                    <li className="nav-item icons-center gap-1">
                      <FaUsers size={14} className="pe-1" /> {event.attendeeCount} going
                    </li>
                  </ul>
                  <p className="small text-muted mb-0">Organized by {event.organizerName}</p>
                </div>
                <div className="d-flex mt-3 mt-sm-0 ms-sm-auto gap-2">
                  <Button
                    variant={event.isAttending ? 'success' : 'primary-soft'}
                    size="sm"
                    disabled={rsvpLoadingId === event.id}
                    onClick={() => handleToggleRsvp(event)}
                  >
                    {rsvpLoadingId === event.id ? '...' : event.isAttending ? "You're going" : "I'm going"}
                  </Button>
                  {event.organizerId === user?.userId && (
                    <Button
                      variant="danger-soft"
                      size="sm"
                      disabled={deletingId === event.id}
                      onClick={() => handleDeleteEvent(event)}
                    >
                      {deletingId === event.id ? '...' : 'Delete'}
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>

      <Modal show={showCreateModal} onHide={closeCreateModal} centered className="fade">
        <ModalHeader closeButton>
          <h5 className="modal-title">Create event</h5>
        </ModalHeader>
        <form onSubmit={handleSubmit(onCreateEvent)}>
          <ModalBody>
            <Row className="g-3">
              <Col xs={12}>
                <Form.Label className="fw-semibold small">Title</Form.Label>
                <Form.Control type="text" placeholder="Event name" isInvalid={!!errors.title} {...register('title')} />
                {errors.title && <div className="text-danger small mt-1">{errors.title.message}</div>}
              </Col>
              <Col xs={12}>
                <Form.Label className="fw-semibold small">Description</Form.Label>
                <Form.Control as="textarea" rows={2} placeholder="What's this event about?" {...register('description')} />
              </Col>
              <Col sm={6}>
                <Form.Label className="fw-semibold small">Starts</Form.Label>
                <Form.Control type="datetime-local" isInvalid={!!errors.startDateTime} {...register('startDateTime')} />
                {errors.startDateTime && <div className="text-danger small mt-1">{errors.startDateTime.message}</div>}
              </Col>
              <Col sm={6}>
                <Form.Label className="fw-semibold small">Ends (optional)</Form.Label>
                <Form.Control type="datetime-local" {...register('endDateTime')} />
              </Col>
              <Col xs={12}>
                <Form.Label className="fw-semibold small">Location</Form.Label>
                <Form.Control type="text" placeholder="Where is it happening?" {...register('location')} />
              </Col>
              <Col xs={12}>
                <Form.Label className="fw-semibold small">Cover photo (optional)</Form.Label>
                <DropzoneFormInput showPreview text="Drop a photo here or click to upload." onFileUpload={setSelectedImage} />
              </Col>
            </Row>
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="danger-soft" onClick={closeCreateModal} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" variant="success-soft" disabled={creating}>
              {creating ? 'Creating...' : 'Create event'}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  )
}
export default Events
