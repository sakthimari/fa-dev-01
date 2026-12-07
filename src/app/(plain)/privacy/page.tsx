import { Card, CardBody, Col, Container, Row } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import PageMetaData from '@/components/PageMetaData'

const ACCENT = '#2F6690'

const PrivacyPolicy = () => {
  return (
    <>
      <PageMetaData title="Privacy Policy" />
      <main style={{ background: '#F8FAFB', minHeight: '100vh', padding: '48px 16px' }}>
        <Container>
          <Row className="g-4">
            <Col lg={9} className="mx-auto">
              <Card style={{ border: '1px solid #DCE3E9', borderRadius: '16px' }}>
                <CardBody style={{ padding: '40px' }}>
                  <p className="fw-bold mb-1" style={{ color: ACCENT, fontSize: '14px', letterSpacing: '0.02em' }}>
                    FAMILY CONNECT
                  </p>
                  <h1 className="fw-bold mb-2" style={{ color: '#122C3B', fontSize: '28px' }}>
                    Privacy Policy
                  </h1>
                  <p className="mb-4" style={{ color: '#64748B', fontSize: '14px' }}>Last updated: December 6, 2026</p>

                  <p>
                    This Privacy Policy explains how Family Connect collects, uses, and protects your information when
                    you use our app to share posts, photos, videos, stories, messages, and events with your family and
                    connections.
                  </p>

                  <h5 className="mt-4">1. Information we collect</h5>
                  <ul>
                    <li><strong>Account information:</strong> your name, email address, and password (stored securely via AWS Cognito, never in plain text).</li>
                    <li><strong>Profile information:</strong> profile photo, bio, and other details you choose to add.</li>
                    <li><strong>Content you share:</strong> posts, photos, videos, stories, comments, reactions, and direct messages.</li>
                    <li><strong>Connections:</strong> who you are connected with, and invitations you send or receive.</li>
                    <li><strong>Usage information:</strong> how you interact with the Service, such as pages visited and features used, to help us keep the app working reliably.</li>
                  </ul>

                  <h5 className="mt-4">2. Photos, videos, and other media</h5>
                  <p>
                    When you upload a photo, video, or story, the file is stored in our cloud storage (Amazon S3) and is
                    only shown to the family members and connections you choose to share it with — we do not make your
                    media public by default. We do not run facial recognition on your photos or use them to train
                    third-party advertising models. If you delete a photo, video, or story, we remove it from active
                    storage; a short-lived story is also automatically removed after it expires.
                  </p>

                  <h5 className="mt-4">3. How we use your information</h5>
                  <p>We use the information we collect to:</p>
                  <ul>
                    <li>Operate the Service, including showing your posts and media to your connections;</li>
                    <li>Deliver features such as messaging, stories, events, and family invitations;</li>
                    <li>Send service emails, such as family invitation letters and account notifications;</li>
                    <li>Keep the Service secure and prevent abuse;</li>
                    <li>Improve reliability and fix problems.</li>
                  </ul>

                  <h5 className="mt-4">4. How we share your information</h5>
                  <p>
                    We do not sell your personal information or your photos and videos. We share information only:
                  </p>
                  <ul>
                    <li>With the family members and connections you choose to share content with;</li>
                    <li>With service providers who help us operate the Service, such as our cloud hosting and email
                      delivery providers (Amazon Web Services), under confidentiality obligations;</li>
                    <li>When required by law, or to protect the rights, safety, and security of our members or the public.</li>
                  </ul>

                  <h5 className="mt-4">5. Children's privacy</h5>
                  <p>
                    Family Connect accounts are intended for people aged 13 and older. We know that family members
                    often want to share photos and updates about younger children; a parent or guardian may post such
                    content using their own account, at their own discretion, and remains responsible for deciding who
                    can see it. We do not knowingly allow children under 13 to create their own accounts.
                  </p>

                  <h5 className="mt-4">6. Data security</h5>
                  <p>
                    We use industry-standard safeguards to protect your information, including encrypted storage and
                    access-controlled cloud infrastructure (AWS Cognito for authentication and AWS S3 for media
                    storage). No system is completely secure, so we encourage you to use a strong, unique password and
                    to keep it confidential.
                  </p>

                  <h5 className="mt-4">7. Your rights and choices</h5>
                  <p>
                    You can access, update, or delete your profile information, photos, videos, and posts at any time
                    from within the app. You can remove a connection, cancel a pending invitation, or delete your
                    account entirely from account settings. If you need help exporting or deleting your data, contact
                    us through the Support link in the app.
                  </p>

                  <h5 className="mt-4">8. Cookies and similar technologies</h5>
                  <p>
                    We use essential cookies and local storage to keep you signed in and to remember your preferences.
                    We do not use these technologies to serve third-party advertising.
                  </p>

                  <h5 className="mt-4">9. Changes to this policy</h5>
                  <p>
                    We may update this Privacy Policy from time to time. If we make material changes, we will notify
                    you through the Service or by email before the changes take effect.
                  </p>

                  <h5 className="mt-4">10. Contact us</h5>
                  <p className="mb-0">
                    If you have questions about this Privacy Policy or how your information is handled, please contact
                    us through the Support link in the app, or see our{' '}
                    <Link to="/terms" style={{ color: ACCENT }}>Terms of Service</Link>.
                  </p>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </Container>
      </main>
    </>
  )
}

export default PrivacyPolicy
