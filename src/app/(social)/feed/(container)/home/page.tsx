import { Col, Row } from 'react-bootstrap'
import Stories from './components/Stories'
import RealFeeds from './components/RealFeeds'
// import FriendsList from '@/components/FriendsList'
// import PhotoUploadCard from './components/PhotoUploadCard'
import Followers from './components/Followers'
import CreatePostCard from '@/components/cards/CreatePostCard'
import FriendActivity from './components/FriendActivity'
import MotivationCard from '@/components/cards/MotivationCard'
// import PhotoUploadCard from './components/PhotoUploadCard'

const Home = () => {
  return (
    <>
      <Col md={8} lg={6} className="vstack gap-4">
        <Stories />
        <CreatePostCard />
        <RealFeeds />
      </Col>

      <Col lg={3}>
        <Row className="g-4">
          <Col sm={6} lg={12}>
             <Followers />
          </Col>

          {/* { <Col sm={6} lg={12}>
            <PhotoUploadCard />
          </Col> } */}

          <Col sm={6} lg={12}>
            <FriendActivity />
          </Col>

          <Col sm={6} lg={12}>
            <MotivationCard />
          </Col>
        </Row>
      </Col>
    </>
  )
}

export default Home
