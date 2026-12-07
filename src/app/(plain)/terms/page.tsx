import { Card, CardBody, Col, Container, Row } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import PageMetaData from '@/components/PageMetaData'

const ACCENT = '#2F6690'

const TermsOfService = () => {
  return (
    <>
      <PageMetaData title="Terms of Service" />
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
                    Terms of Service
                  </h1>
                  <p className="mb-4" style={{ color: '#64748B', fontSize: '14px' }}>Last updated: December 6, 2026</p>

                  <p>
                    Welcome to Family Connect. These Terms of Service ("Terms") govern your access to and use of the Family
                    Connect website and application (the "Service"), operated to help families stay in touch by sharing
                    posts, photos, videos, stories, messages, and events with people they choose to connect with. By
                    creating an account or using the Service, you agree to these Terms.
                  </p>

                  <h5 className="mt-4">1. Eligibility and accounts</h5>
                  <p>
                    You must be at least 13 years old to create a Family Connect account. If you are under 18, you may
                    only use the Service with the involvement and consent of a parent or guardian. You are responsible
                    for the accuracy of your account information and for keeping your login credentials secure. You are
                    responsible for all activity that happens under your account.
                  </p>

                  <h5 className="mt-4">2. Content you share</h5>
                  <p>
                    Family Connect lets you post photos, videos, stories, status updates, comments, and messages
                    ("Your Content"). You retain ownership of Your Content. By posting it, you grant Family Connect a
                    limited, non-exclusive, royalty-free license to host, store, reproduce, and display Your Content
                    solely for the purpose of operating and providing the Service to you and the family members and
                    connections you choose to share it with. This license ends when you delete the content or your
                    account, except where copies have been shared with others who have not deleted it, or where we are
                    required to retain it to comply with the law.
                  </p>
                  <p>
                    You are solely responsible for Your Content. By uploading a photo or video, you confirm that you
                    have the right to share it and, where it depicts another person — including a child in your care —
                    that you have the appropriate consent or parental authority to share that image with the people you
                    are sharing it with.
                  </p>

                  <h5 className="mt-4">3. Acceptable use</h5>
                  <p>When using Family Connect, you agree not to:</p>
                  <ul>
                    <li>Upload or share content that is unlawful, harassing, abusive, or that violates another person's privacy or likeness rights, including photos or videos of someone who has not consented to being shared;</li>
                    <li>Upload content depicting a minor in an unsafe, exploitative, or inappropriate context;</li>
                    <li>Impersonate another person or misrepresent your affiliation with a family or group;</li>
                    <li>Use the Service to send unsolicited messages or invitations, or to harass other members;</li>
                    <li>Attempt to access another member's account or data without authorization;</li>
                    <li>Upload viruses, malware, or attempt to disrupt or reverse engineer the Service.</li>
                  </ul>
                  <p>
                    We may remove content that violates these Terms and may suspend or terminate accounts that
                    repeatedly or seriously violate them.
                  </p>

                  <h5 className="mt-4">4. Family circles, connections and invitations</h5>
                  <p>
                    Content you post is visible to the connections and family circles you choose to share it with.
                    Sending an email invitation to join your family circle requires that you have a legitimate
                    relationship with, or permission from, the person you are inviting. Do not use the invitation
                    feature to send messages to people who have not agreed to receive them.
                  </p>

                  <h5 className="mt-4">5. Third-party sign-in</h5>
                  <p>
                    You may sign in using a third-party account, such as Google. When you do, you authorize us to
                    receive basic profile information from that provider (such as your name and email address) to
                    create or access your Family Connect account. Your use of the third-party service remains subject
                    to that provider's own terms and privacy policy.
                  </p>

                  <h5 className="mt-4">6. Intellectual property</h5>
                  <p>
                    The Family Connect name, logo, and the Service's design, software, and features are owned by us or
                    our licensors and are protected by intellectual property laws. These Terms do not grant you any
                    rights to our trademarks or branding.
                  </p>

                  <h5 className="mt-4">7. Termination</h5>
                  <p>
                    You may stop using the Service and delete your account at any time from your account settings. We
                    may suspend or terminate your access if you violate these Terms, misuse the Service, or if we are
                    required to do so by law. Upon termination, your right to use the Service ends immediately; certain
                    provisions of these Terms, including ownership, disclaimers, and limitation of liability, survive
                    termination.
                  </p>

                  <h5 className="mt-4">8. Disclaimers and limitation of liability</h5>
                  <p>
                    The Service is provided "as is" without warranties of any kind, to the fullest extent permitted by
                    law. We are not liable for content posted by other members, or for indirect, incidental, or
                    consequential damages arising from your use of the Service. Nothing in these Terms limits liability
                    that cannot be limited under applicable law.
                  </p>

                  <h5 className="mt-4">9. Changes to these Terms</h5>
                  <p>
                    We may update these Terms from time to time. If we make material changes, we will notify you
                    through the Service or by email before the changes take effect. Continuing to use the Service after
                    changes take effect means you accept the updated Terms.
                  </p>

                  <h5 className="mt-4">10. Contact us</h5>
                  <p className="mb-0">
                    If you have questions about these Terms, please contact us through the Support link in the app, or
                    see our <Link to="/privacy" style={{ color: ACCENT }}>Privacy Policy</Link> for more on how we handle your
                    information.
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

export default TermsOfService
