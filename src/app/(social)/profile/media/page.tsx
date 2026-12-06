import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Modal, ModalBody, ModalFooter, ModalHeader, Row } from 'react-bootstrap'
import { FaCameraRetro } from 'react-icons/fa'

import GlightBox from '@/components/GlightBox'
import DropzoneFormInput from '@/components/form/DropzoneFormInput'
import PageMetaData from '@/components/PageMetaData'
import { PostService } from '@/services/PostService'
import useToggle from '@/hooks/useToggle'

const Media = () => {
  const [photos, setPhotos] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const { isTrue: isOpen, toggle } = useToggle()
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const loadPhotos = async () => {
    try {
      setLoading(true)
      const userPhotos = await PostService.getUserPhotos()
      setPhotos(userPhotos)
    } catch (err) {
      console.error('Error loading photos:', err)
      setPhotos([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPhotos()
  }, [])

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return

    setUploading(true)
    setError('')
    try {
      await PostService.createPost({ content: '', images: selectedFiles })
      setSelectedFiles([])
      toggle()
      window.dispatchEvent(new CustomEvent('postCreated'))
      await loadPhotos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    setSelectedFiles([])
    setError('')
    toggle()
  }

  return (
    <>
      <PageMetaData title="Photos" />
      <Card>
        <CardHeader className="d-sm-flex align-items-center justify-content-between border-0 pb-0">
          <CardTitle>Photos</CardTitle>
          <Button variant="primary-soft" size="sm" onClick={toggle}>
            <FaCameraRetro className="pe-1" /> Add photo
          </Button>
        </CardHeader>
        <CardBody>
          {loading ? (
            <p className="text-muted">Loading photos...</p>
          ) : (
            <Row className="g-3">
              <Col sm={6} md={4} lg={3}>
                <div
                  role="button"
                  onClick={toggle}
                  className="border border-2 py-5 border-dashed h-100 rounded text-center d-flex flex-column align-items-center justify-content-center"
                >
                  <FaCameraRetro className="fs-1" />
                  <h6 className="mt-2 mb-0">Add photo</h6>
                </div>
              </Col>

              {photos.length === 0 ? (
                <Col xs={12} sm={6} md={8} lg={9} className="d-flex align-items-center">
                  <p className="text-muted mb-0">No photos uploaded yet. Add your first photo to get started.</p>
                </Col>
              ) : (
                photos.map((photoUrl, idx) => (
                  <Col sm={6} md={4} lg={3} key={idx}>
                    <GlightBox href={photoUrl} data-gallery="profile-media-photos">
                      <img
                        className="rounded img-fluid"
                        src={photoUrl}
                        alt={`Photo ${idx + 1}`}
                        style={{ width: '100%', height: '160px', objectFit: 'cover' }}
                      />
                    </GlightBox>
                  </Col>
                ))
              )}
            </Row>
          )}
        </CardBody>
      </Card>

      <Modal show={isOpen} onHide={handleClose} centered className="fade" id="modalAddPhoto" tabIndex={-1}>
        <ModalHeader closeButton>
          <h5 className="modal-title">Add photo</h5>
        </ModalHeader>
        <ModalBody>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          <DropzoneFormInput showPreview text="Drag here or click to upload photo." onFileUpload={setSelectedFiles} />
        </ModalBody>
        <ModalFooter>
          <Button type="button" variant="danger-soft" onClick={handleClose} disabled={uploading}>
            Cancel
          </Button>
          <Button type="button" variant="success-soft" onClick={handleUpload} disabled={uploading || selectedFiles.length === 0}>
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  )
}
export default Media
