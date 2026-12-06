import { useState, useEffect } from 'react';
import { CommentData, CommentService } from '../../../../../../services/CommentService';
import { useAuth } from '../../../../../../context/AuthProvider';
import { useProfile } from '../../../../../../hooks/useProfile';
import CommentCard from './CommentCard';
import { commentEvents } from '../../../../../../utils/commentEvents';

interface CommentSectionProps {
  postId: string;
  initialCommentCount?: number;
  onCommentCountChange?: (newCount: number) => void;
}

const CommentSection = ({ postId, initialCommentCount = 0, onCommentCountChange }: CommentSectionProps) => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [comments, setComments] = useState<CommentData[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(initialCommentCount);
  const [lastSubmissionTime, setLastSubmissionTime] = useState(0);

  console.log('CommentSection rendering for postId:', postId);
  console.log('User:', user);
  console.log('Profile:', profile);
  console.log('Initial commentCount:', commentCount);
  console.log('Current comments length:', comments.length);
  console.log('Show comments:', showComments);

  // Auto-load comments on mount if user is authenticated
  useEffect(() => {
    console.log('Mount effect: user =', !!user, 'commentCount =', commentCount, 'comments.length =', comments.length);
    if (user && comments.length === 0) {
      console.log('🔄 Auto-loading comments on mount...');
      // Always load comments to get the actual count from database
      loadComments().then(() => {
        // After loading, if there are comments, show them automatically
        console.log('✅ Comments loaded, checking if we should auto-show...');
      });
    }
  }, [user]); // Run when user becomes available

  // AUTO-SHOW COMMENTS: Always show comments section if comments exist
  useEffect(() => {
    if (comments.length > 0) {
      console.log('📂 AUTO-SHOWING comments section because we have', comments.length, 'comments');
      setShowComments(true);
    }
  }, [comments.length]); // Run when comments are loaded

  // Load comments if initialCommentCount suggests there should be some
  useEffect(() => {
    if (user && initialCommentCount > 0 && comments.length === 0) {
      console.log('🔄 Auto-loading comments because initialCommentCount is', initialCommentCount);
      loadComments();
    }
  }, [user, initialCommentCount]); // Run when user or initial count changes

  // IMMEDIATE AUTO-SHOW: Show comments immediately if initialCommentCount > 0
  useEffect(() => {
    if (initialCommentCount > 0) {
      console.log('📂 IMMEDIATE: Auto-showing comments because initialCommentCount is', initialCommentCount);
      setShowComments(true);
    }
  }, [initialCommentCount]); // Run when initial count changes

  // AGGRESSIVE AUTO-LOADING: Load comments for all posts on mount
  useEffect(() => {
    if (user) {
      console.log('🔄 AGGRESSIVE: Auto-loading comments on mount for post:', postId);
      loadComments();
    }
  }, [user, postId]); // Run when user becomes available or postId changes

  // Load comments when section is expanded manually
  useEffect(() => {
    if (showComments && comments.length === 0) {
      console.log('🔄 Loading comments because section was expanded...');
      loadComments();
    }
  }, [showComments]);

  // Auto-refresh comments every 30 seconds when visible
  useEffect(() => {
    if (!showComments) return;

    const interval = setInterval(() => {
      console.log('Auto-refreshing comments for post:', postId);
      loadComments();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [showComments, postId]);

  // Listen for real-time comment events
  useEffect(() => {
    const handleCommentAdded = (data: { postId: string; comment: CommentData }) => {
      // Only update if this is for our post
      if (data.postId === postId) {
        console.log('📡 Received real-time comment for post:', postId, data.comment);
        setComments(prevComments => {
          // Check if comment already exists to avoid duplicates
          const exists = prevComments.some(c => c.id === data.comment.id);
          if (!exists) {
            console.log('✅ Adding new comment to UI via real-time event');
            const updatedComments = [data.comment, ...prevComments];
            
            // Update comment count
            setCommentCount(updatedComments.length);
            onCommentCountChange?.(updatedComments.length);
            
            return updatedComments;
          } else {
            console.log('⚠️ Comment already exists, skipping duplicate');
            return prevComments;
          }
        });
      }
    };

    console.log('🎧 Setting up real-time comment listener for post:', postId);
    commentEvents.on('commentAdded', handleCommentAdded);

    return () => {
      console.log('🔇 Removing real-time comment listener for post:', postId);
      commentEvents.off('commentAdded', handleCommentAdded);
    };
  }, [postId, onCommentCountChange]);

  const loadComments = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Loading comments for post:', postId);
      const fetchedComments = await CommentService.getCommentsByPostId(postId);
      console.log('📋 Comments loaded for post', postId, ':', {
        count: fetchedComments.length,
        comments: fetchedComments.map(c => ({
          id: c.id,
          author: c.authorName,
          content: c.content.substring(0, 30) + '...'
        }))
      });
      setComments(fetchedComments);
      setCommentCount(fetchedComments.length);
      onCommentCountChange?.(fetchedComments.length);
    } catch (error) {
      console.error('❌ Error loading comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const forceRefresh = async () => {
    console.log('🔧 Force refreshing comments for post:', postId);
    setShowComments(true); // Ensure comments are visible
    await loadComments();
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent rapid double submissions (debounce)
    const now = Date.now();
    if (now - lastSubmissionTime < 2000) { // 2 second debounce
      console.log('⚠️ Submission blocked - too soon after last submission');
      return;
    }
    
    console.log('Form submitted!');
    console.log('Comment text:', newComment);
    
    if (!newComment.trim()) {
      console.log('No comment text provided');
      return;
    }

    setIsSubmitting(true);
    setLastSubmissionTime(now);
    
    try {
      const commentData = {
        content: newComment.trim(),
        postId,
      };

      console.log('Final comment data to send:', commentData);

      const createdComment = await CommentService.createComment(commentData);
      
      console.log('Comment creation result:', createdComment);

      if (createdComment) {
        console.log('Comment created successfully!');
        
        // Clear the input field immediately
        setNewComment('');
        
        // Don't add to local state here - let the real-time event system handle it
        // This prevents duplicates from both local update and event system
        console.log('Waiting for real-time event to update UI...');
        
        // Show comments if they weren't visible
        if (!showComments) {
          setShowComments(true);
        }
        
        // As a fallback, if we don't receive the event within 2 seconds, refresh
        setTimeout(() => {
          console.log('Fallback: Refreshing comments after 2 seconds');
          loadComments();
        }, 2000);
        
      } else {
        console.error('Comment creation returned null');
        // alert('Failed to create comment. Please try again.');
      }
    } catch (error) {
      console.error('Error in handleSubmitComment:', error);
      // alert('Error creating comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentDeleted = () => {
    // Reload comments to get fresh count
    loadComments();
  };

  const getProfilePhotoUrl = () => {
    if (profile?.profilePhotoUrl) {
      return profile.profilePhotoUrl;
    }
    // Fallback to generated avatar
    if (profile?.firstName && profile?.lastName) {
      const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=6366f1&color=fff&size=32`;
    }
    return `https://ui-avatars.com/api/?name=U&background=6366f1&color=fff&size=32`;
  };

  return (
    <div className="border-top pt-3">
      {/* Comment Count and Toggle */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <button
          type="button"
          className="btn btn-link text-decoration-none p-0"
          onClick={() => setShowComments(!showComments)}
        >
          <i className={`bi bi-chat me-2 ${showComments ? 'text-primary' : 'text-muted'}`}></i>
          <span className={showComments ? 'text-primary' : 'text-muted'}>
            {commentCount === 0 ? 'No comments' : `${commentCount} comment${commentCount !== 1 ? 's' : ''}`}
          </span>
        </button>
        
        <div className="d-flex align-items-center">
          {showComments && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary me-2"
              onClick={forceRefresh}
              disabled={isLoading}
              title="Refresh comments"
            >
              <i className={`bi bi-arrow-clockwise ${isLoading ? 'spin' : ''}`}></i>
            </button>
          )}
          
          {commentCount > 0 && (
            <small className="text-muted">
              {showComments ? 'Hide comments' : 'Show comments'}
            </small>
          )}
        </div>
      </div>

      {/* Comment Creation Form */}
      <form onSubmit={handleSubmitComment} className="mb-3">
        <div className="d-flex">
          <div className="flex-shrink-0 me-2">
            <img
              src={getProfilePhotoUrl()}
              alt="Your profile"
              className="rounded-circle"
              style={{ width: '32px', height: '32px', objectFit: 'cover' }}
            />
          </div>
          <div className="flex-grow-1">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Write a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                disabled={isSubmitting}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!newComment.trim() || isSubmitting}
              >
                {isSubmitting ? (
                  <div className="spinner-border spinner-border-sm" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                ) : (
                  <i className="bi bi-send"></i>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Comments List */}
      {showComments && (
        <div className="comments-list">
          {isLoading ? (
            <div className="text-center py-3">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading comments...</span>
              </div>
            </div>
          ) : comments.length > 0 ? (
            <div className="border-top pt-3">
              {comments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  onCommentDeleted={handleCommentDeleted}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-3 text-muted">
              <i className="bi bi-chat-square-text fs-3 d-block mb-2"></i>
              <p>No comments yet. Be the first to comment!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommentSection;
