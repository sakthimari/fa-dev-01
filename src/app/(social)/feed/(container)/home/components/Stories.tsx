import { useEffect, useState } from 'react'
import { Alert, Button, Card, Modal, ModalBody, ModalFooter, ModalHeader } from 'react-bootstrap'
import { FaPlus, FaChevronLeft, FaChevronRight, FaTrash } from 'react-icons/fa6'
import { BsXLg } from 'react-icons/bs'
import DropzoneFormInput from '@/components/form/DropzoneFormInput'
import { StoryService, type AuthorStories } from '@/services/StoryService'

const formatTimeAgo = (dateString: string) => {
  const diffInMinutes = Math.floor((Date.now() - new Date(dateString).getTime()) / (1000 * 60))
  if (diffInMinutes < 1) return 'Just now'
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`
  return `${Math.floor(diffInMinutes / 60)}h ago`
}

const Stories = () => {
  const [groups, setGroups] = useState<AuthorStories[]>([])
  const [loading, setLoading] = useState(true)

  // Upload modal state
  const [showUpload, setShowUpload] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  // Viewer state
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null)
  const [viewerStoryIndex, setViewerStoryIndex] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const loadStories = async () => {
    try {
      setLoading(true)
      const result = await StoryService.listActiveStories()
      setGroups(result)
    } catch (err) {
      console.error('Error loading stories:', err)
      setGroups([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStories()
  }, [])

  const closeUpload = () => {
    setShowUpload(false)
    setSelectedFiles([])
    setCaption('')
    setError('')
  }

  const handlePostStory = async () => {
    if (selectedFiles.length === 0) {
      setError('Please choose a photo or video to post.')
      return
    }
    setUploading(true)
    setError('')
    try {
      await StoryService.createStory({ media: selectedFiles[0], caption: caption.trim() })
      closeUpload()
      await loadStories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post story. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const openViewer = (groupIndex: number) => {
    setViewerGroupIndex(groupIndex)
    setViewerStoryIndex(0)
  }

  const closeViewer = () => {
    setViewerGroupIndex(null)
    setViewerStoryIndex(0)
  }

  const currentGroup = viewerGroupIndex !== null ? groups[viewerGroupIndex] : null
  const currentStory = currentGroup ? currentGroup.stories[viewerStoryIndex] : null

  const goNext = () => {
    if (!currentGroup) return
    if (viewerStoryIndex < currentGroup.stories.length - 1) {
      setViewerStoryIndex(viewerStoryIndex + 1)
    } else if (viewerGroupIndex !== null && viewerGroupIndex < groups.length - 1) {
      setViewerGroupIndex(viewerGroupIndex + 1)
      setViewerStoryIndex(0)
    } else {
      closeViewer()
    }
  }

  const goPrev = () => {
    if (viewerStoryIndex > 0) {
      setViewerStoryIndex(viewerStoryIndex - 1)
    } else if (viewerGroupIndex !== null && viewerGroupIndex > 0) {
      setViewerGroupIndex(viewerGroupIndex - 1)
      setViewerStoryIndex(groups[viewerGroupIndex - 1].stories.length - 1)
    }
  }

  const handleDelete = async () => {
    if (!currentStory) return
    setDeleting(true)
    try {
      await StoryService.deleteStory(currentStory.id)
      closeViewer()
      await loadStories()
    } catch (err) {
      console.error('Error deleting story:', err)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="d-flex gap-2" style={{ overflowX: 'auto' }}>
        <Card
          role="button"
          onClick={() => setShowUpload(true)}
          className="border border-2 border-dashed h-150px px-4 px-sm-5 shadow-none d-flex align-items-center justify-content-center text-center flex-shrink-0"
        >
          <div>
            <span className="rounded-circle icon-md bg-light d-inline-flex align-items-center justify-content-center">
              <FaPlus />
            </span>
            <h6 className="mt-2 mb-0 small">Post a Story</h6>
          </div>
        </Card>

        {!loading && groups.map((group, idx) => {
          const cover = group.stories[group.stories.length - 1]
          return (
            <div
              key={group.authorId}
              role="button"
              onClick={() => openViewer(idx)}
              className="position-relative flex-shrink-0"
              style={{ width: '120px' }}
            >
              <Card className="h-150px shadow-none border-0 overflow-hidden rounded">
                <div className="h-100 position-relative">
                  {cover.mediaType === 'video' ? (
                    <video src={cover.mediaUrl} className="w-100 h-100 position-absolute top-0 start-0" style={{ objectFit: 'cover' }} muted />
                  ) : (
                    <img
                      src={cover.mediaUrl}
                      alt={group.authorName}
                      className="w-100 h-100 position-absolute top-0 start-0"
                      style={{ objectFit: 'cover' }}
                    />
                  )}
                  <div
                    className="position-absolute bottom-0 start-0 end-0 p-2 text-white"
                    style={{ background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.8))' }}
                  >
                    <small className="fw-bold">{group.isOwn ? 'You' : group.authorName}</small>
                  </div>
                </div>
              </Card>
            </div>
          )
        })}
      </div>

      {/* Upload modal */}
      <Modal show={showUpload} onHide={closeUpload} centered>
        <ModalHeader closeButton>
          <h5 className="modal-title">Post a story</h5>
        </ModalHeader>
        <ModalBody>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          <DropzoneFormInput showPreview text="Drag a photo or video here, or click to upload." onFileUpload={setSelectedFiles} />
          <textarea
            className="form-control mt-3"
            rows={2}
            placeholder="Add a caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="danger-soft" onClick={closeUpload} disabled={uploading}>
            Cancel
          </Button>
          <Button variant="success-soft" onClick={handlePostStory} disabled={uploading || selectedFiles.length === 0}>
            {uploading ? 'Posting...' : 'Post story'}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Story viewer */}
      {currentStory && currentGroup && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: 'rgba(0,0,0,0.9)', zIndex: 1060 }}
        >
          <button
            className="btn btn-light rounded-circle position-absolute"
            style={{ top: 20, right: 20, zIndex: 2 }}
            onClick={closeViewer}
          >
            <BsXLg />
          </button>

          {(viewerStoryIndex > 0 || (viewerGroupIndex || 0) > 0) && (
            <button
              className="btn btn-light rounded-circle position-absolute"
              style={{ left: 20, zIndex: 2 }}
              onClick={goPrev}
            >
              <FaChevronLeft />
            </button>
          )}
          <button
            className="btn btn-light rounded-circle position-absolute"
            style={{ right: 20, zIndex: 2 }}
            onClick={goNext}
          >
            <FaChevronRight />
          </button>

          <div style={{ width: '360px', maxWidth: '90vw', maxHeight: '85vh' }}>
            <div className="d-flex align-items-center text-white mb-2 gap-2">
              <div className="avatar avatar-xs">
                <img
                  className="avatar-img rounded-circle"
                  src={currentGroup.authorAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentGroup.authorName)}`}
                  alt={currentGroup.authorName}
                />
              </div>
              <strong>{currentGroup.isOwn ? 'You' : currentGroup.authorName}</strong>
              <small className="text-white-50">{formatTimeAgo(currentStory.createdAt)}</small>
              {currentStory.isOwn && (
                <Button
                  variant="link"
                  className="text-white-50 ms-auto p-0"
                  onClick={handleDelete}
                  disabled={deleting}
                  title="Delete story"
                >
                  <FaTrash />
                </Button>
              )}
            </div>
            {currentStory.mediaType === 'video' ? (
              <video src={currentStory.mediaUrl} className="w-100 rounded" style={{ maxHeight: '75vh' }} controls autoPlay />
            ) : (
              <img src={currentStory.mediaUrl} alt="" className="w-100 rounded" style={{ maxHeight: '75vh', objectFit: 'contain' }} />
            )}
            {currentStory.caption && <p className="text-white mt-2 mb-0">{currentStory.caption}</p>}
          </div>
        </div>
      )}
    </>
  )
}
export default Stories
