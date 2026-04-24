/**
 * Terms of Service View
 * Required by ft_transcendence subject - Terms of Service page
 */

import { Logger } from '../utils/logger.js';
import type { ViewLifecycle } from '../types/app-context.js';

const logger = new Logger('TermsView');

export class TermsView implements ViewLifecycle {
  private container: HTMLElement | null = null;

  render(): HTMLElement {
    logger.info('Rendering Terms of Service page');
    
    const container = document.createElement('div');
    container.innerHTML = this.getContent();
    this.container = container;
    return container;
  }

  mounted(): void {
    logger.info('Terms of Service view mounted');
  }

  unmounted(): void {
    logger.info('Terms of Service view unmounted');
    this.container = null;
  }

  private getContent(): string {

  const lastUpdated = 'December 9, 2025';

  return `
    <div class="terms-page">
      <div class="content-wrapper">
        <header class="page-header">
          <h1>Terms of Service</h1>
          <p class="last-updated">Last Updated: ${lastUpdated}</p>
        </header>

        <div class="terms-content">
          <section class="terms-section">
            <h2>1. Acceptance of Terms</h2>
            <p>
              Welcome to ft_transcendence. By accessing or using our online multiplayer Pong game platform 
              ("Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree 
              to these Terms, please do not use our Service.
            </p>
            <p>
              These Terms constitute a legally binding agreement between you and ft_transcendence. 
              We reserve the right to update these Terms at any time. Your continued use of the Service 
              after any changes indicates your acceptance of the new Terms.
            </p>
          </section>

          <section class="terms-section">
            <h2>2. Description of Service</h2>
            <p>
              ft_transcendence is a web-based multiplayer Pong game platform that provides:
            </p>
            <ul>
              <li>Single-player mode against AI opponents with adjustable difficulty</li>
              <li>Local multiplayer mode for two players on the same device</li>
              <li>Remote multiplayer mode for playing with other users over the internet</li>
              <li>Tournament system for competitive gameplay</li>
              <li>User profiles with statistics, avatars, and match history</li>
              <li>Social features including friends lists and online status</li>
              <li>Authentication via email/password or OAuth (GitHub, Google)</li>
            </ul>
            <p>
              This Service is provided as part of a 42 School educational project and is intended 
              for educational and entertainment purposes.
            </p>
          </section>

          <section class="terms-section">
            <h2>3. User Accounts and Registration</h2>
            
            <h3>3.1 Account Creation</h3>
            <p>
              To access certain features of the Service, you must create an account. You agree to:
            </p>
            <ul>
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and update your information to keep it accurate and current</li>
              <li>Maintain the security of your password and accept all risks of unauthorized access</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
              <li>Be responsible for all activities that occur under your account</li>
            </ul>

            <h3>3.2 Account Eligibility</h3>
            <p>
              You must be at least 13 years old to create an account. By creating an account, 
              you represent that you meet this age requirement.
            </p>

            <h3>3.3 Account Termination</h3>
            <p>
              We reserve the right to suspend or terminate your account at any time for any reason, 
              including but not limited to violation of these Terms. You may also delete your account 
              at any time through your account settings.
            </p>
          </section>

          <section class="terms-section">
            <h2>4. User Conduct and Acceptable Use</h2>
            <p>
              You agree to use the Service only for lawful purposes and in accordance with these Terms. 
              You agree NOT to:
            </p>
            <ul>
              <li>Use the Service in any way that violates any applicable law or regulation</li>
              <li>Impersonate or attempt to impersonate other users or individuals</li>
              <li>Engage in any conduct that restricts or inhibits anyone's use of the Service</li>
              <li>Use any automated system or software to extract data from the Service (scraping, bots)</li>
              <li>Attempt to gain unauthorized access to any portion of the Service or other systems</li>
              <li>Interfere with or disrupt the Service or servers or networks connected to the Service</li>
              <li>Use the Service to transmit any viruses, worms, malware, or other malicious code</li>
              <li>Harass, abuse, threaten, or intimidate other users</li>
              <li>Use offensive, inappropriate, or obscene usernames or avatars</li>
              <li>Cheat, hack, exploit bugs, or use unfair advantages in gameplay</li>
              <li>Share your account credentials with others</li>
              <li>Create multiple accounts to manipulate rankings or tournaments</li>
            </ul>
          </section>

          <section class="terms-section">
            <h2>5. Intellectual Property Rights</h2>
            
            <h3>5.1 Our Content</h3>
            <p>
              The Service and its entire contents, features, and functionality (including but not limited to 
              all information, software, text, displays, images, video, and audio, and the design, selection, 
              and arrangement thereof) are owned by ft_transcendence, its licensors, or other providers of 
              such material and are protected by copyright, trademark, patent, trade secret, and other 
              intellectual property laws.
            </p>

            <h3>5.2 Your Content</h3>
            <p>
              You retain all rights to any content you submit to the Service (such as your username, avatar, 
              or profile information). By submitting content, you grant us a worldwide, non-exclusive, 
              royalty-free license to use, display, and distribute that content in connection with operating 
              the Service.
            </p>

            <h3>5.3 Trademarks</h3>
            <p>
              The ft_transcendence name and logo are trademarks of 42 School. You may not use these 
              trademarks without our prior written permission.
            </p>
          </section>

          <section class="terms-section">
            <h2>6. Privacy and Data Protection</h2>
            <p>
              Your use of the Service is also governed by our Privacy Policy, which is incorporated into 
              these Terms by reference. Please review our 
              <a href="/privacy" data-route="/privacy">Privacy Policy</a> to understand our practices.
            </p>
            <p>
              We collect, use, and protect your personal data in accordance with applicable data protection 
              laws, including GDPR where applicable. By using the Service, you consent to such processing 
              and warrant that all data provided by you is accurate.
            </p>
          </section>

          <section class="terms-section">
            <h2>7. Game Rules and Fair Play</h2>
            
            <h3>7.1 Gameplay</h3>
            <p>
              All users are expected to play fairly and respect other players. The use of cheats, hacks, 
              exploits, or automated tools is strictly prohibited and will result in immediate account suspension.
            </p>

            <h3>7.2 Tournament Rules</h3>
            <ul>
              <li>Tournament participants must be available at the scheduled match times</li>
              <li>Failure to appear for a tournament match may result in disqualification</li>
              <li>Tournament results are final and cannot be disputed except in cases of technical errors</li>
              <li>We reserve the right to cancel or reschedule tournaments at our discretion</li>
            </ul>

            <h3>7.3 Rankings and Statistics</h3>
            <p>
              Game statistics, rankings, and leaderboards are provided for informational and entertainment 
              purposes only. We do not guarantee their accuracy and reserve the right to reset or adjust 
              them at any time.
            </p>
          </section>

          <section class="terms-section">
            <h2>8. Third-Party Services</h2>
            <p>
              The Service integrates with third-party authentication providers (GitHub, Google). 
              Your use of these services is subject to their respective terms of service and privacy policies:
            </p>
            <ul>
              <li>GitHub: <a href="https://docs.github.com/en/site-policy/github-terms/github-terms-of-service" target="_blank" rel="noopener noreferrer">GitHub Terms of Service</a></li>
              <li>Google: <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Google Terms of Service</a></li>
            </ul>
            <p>
              We are not responsible for the practices or content of these third-party services.
            </p>
          </section>

          <section class="terms-section">
            <h2>9. Disclaimer of Warranties</h2>
            <p>
              THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY KIND, 
              EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
            </p>
            <ul>
              <li>Warranties of merchantability, fitness for a particular purpose, or non-infringement</li>
              <li>Warranties that the Service will be uninterrupted, timely, secure, or error-free</li>
              <li>Warranties regarding the accuracy, reliability, or completeness of any content or data</li>
              <li>Warranties that defects will be corrected</li>
            </ul>
            <p>
              We do not warrant that the Service will meet your requirements or that any errors in the 
              Service will be corrected. You use the Service at your own risk.
            </p>
          </section>

          <section class="terms-section">
            <h2>10. Limitation of Liability</h2>
            <p>
              TO THE FULLEST EXTENT PERMITTED BY LAW, FT_TRANSCENDENCE AND ITS AFFILIATES, OFFICERS, 
              DIRECTORS, EMPLOYEES, AND AGENTS SHALL NOT BE LIABLE FOR:
            </p>
            <ul>
              <li>Any indirect, incidental, special, consequential, or punitive damages</li>
              <li>Any loss of profits, revenue, data, or use</li>
              <li>Any damages resulting from your use or inability to use the Service</li>
              <li>Any damages resulting from unauthorized access to or alteration of your transmissions or data</li>
              <li>Any damages resulting from the conduct of any third party on the Service</li>
            </ul>
            <p>
              This limitation applies whether the alleged liability is based on contract, tort, negligence, 
              strict liability, or any other basis, even if we have been advised of the possibility of such damage.
            </p>
          </section>

          <section class="terms-section">
            <h2>11. Indemnification</h2>
            <p>
              You agree to defend, indemnify, and hold harmless ft_transcendence and its affiliates, 
              licensors, and service providers, and their respective officers, directors, employees, 
              contractors, agents, licensors, suppliers, successors, and assigns from and against any 
              claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees 
              (including reasonable attorneys' fees) arising out of or relating to:
            </p>
            <ul>
              <li>Your violation of these Terms</li>
              <li>Your use of the Service</li>
              <li>Your violation of any rights of another user or third party</li>
              <li>Your violation of any applicable laws or regulations</li>
            </ul>
          </section>

          <section class="terms-section">
            <h2>12. Service Availability and Modifications</h2>
            
            <h3>12.1 Service Availability</h3>
            <p>
              We strive to maintain the Service's availability, but we do not guarantee that the Service 
              will be available at all times. The Service may be temporarily unavailable due to:
            </p>
            <ul>
              <li>Scheduled maintenance</li>
              <li>Technical difficulties</li>
              <li>Server issues</li>
              <li>Force majeure events</li>
            </ul>

            <h3>12.2 Service Modifications</h3>
            <p>
              We reserve the right to modify, suspend, or discontinue any aspect of the Service at any 
              time, with or without notice. We are not liable to you or any third party for any 
              modification, suspension, or discontinuance of the Service.
            </p>
          </section>

          <section class="terms-section">
            <h2>13. User-Generated Content</h2>
            <p>
              You are solely responsible for any content you submit through the Service, including 
              usernames, avatars, and any other information. We reserve the right to:
            </p>
            <ul>
              <li>Remove or modify any user-generated content that violates these Terms</li>
              <li>Remove content that we deem inappropriate, offensive, or harmful</li>
              <li>Suspend or terminate accounts that repeatedly violate content policies</li>
            </ul>
            <p>
              We do not pre-screen user content, but we reserve the right to review and remove it at our discretion.
            </p>
          </section>

          <section class="terms-section">
            <h2>14. Governing Law and Jurisdiction</h2>
            <p>
              These Terms shall be governed by and construed in accordance with the laws of the jurisdiction 
              where 42 School is located, without regard to its conflict of law provisions.
            </p>
            <p>
              Any disputes arising from these Terms or your use of the Service shall be resolved in the 
              courts of competent jurisdiction in that location.
            </p>
          </section>

          <section class="terms-section">
            <h2>15. Dispute Resolution</h2>
            <p>
              In the event of any dispute, claim, or controversy arising out of or relating to these Terms 
              or the Service, you agree to first attempt to resolve the dispute informally by contacting us. 
              If the dispute cannot be resolved informally within 30 days, you agree to resolve it through 
              binding arbitration or in small claims court.
            </p>
          </section>

          <section class="terms-section">
            <h2>16. Severability</h2>
            <p>
              If any provision of these Terms is found to be unenforceable or invalid, that provision will 
              be limited or eliminated to the minimum extent necessary so that these Terms will otherwise 
              remain in full force and effect and enforceable.
            </p>
          </section>

          <section class="terms-section">
            <h2>17. Entire Agreement</h2>
            <p>
              These Terms, together with our Privacy Policy, constitute the entire agreement between you 
              and ft_transcendence regarding the use of the Service and supersede all prior agreements 
              and understandings, whether written or oral.
            </p>
          </section>

          <section class="terms-section">
            <h2>18. Waiver</h2>
            <p>
              No waiver by ft_transcendence of any term or condition set forth in these Terms shall be 
              deemed a further or continuing waiver of such term or condition or a waiver of any other 
              term or condition, and any failure to assert a right or provision under these Terms shall 
              not constitute a waiver of such right or provision.
            </p>
          </section>

          <section class="terms-section">
            <h2>19. Educational Project Notice</h2>
            <p>
              <strong>Important:</strong> ft_transcendence is developed as part of the 42 School curriculum 
              and is primarily an educational project. While we strive to provide a functional and enjoyable 
              service, it is provided "as is" without commercial support or guarantees.
            </p>
            <p>
              The project may be discontinued at any time upon completion of the academic requirements. 
              We recommend that you do not rely on this Service for critical purposes.
            </p>
          </section>

          <section class="terms-section">
            <h2>20. Contact Information</h2>
            <p>
              If you have any questions about these Terms of Service, please contact us:
            </p>
            <ul>
              <li><strong>Project:</strong> ft_transcendence - 42 School Project</li>
              <li><strong>Method:</strong> Through your school's official communication channels</li>
              <li><strong>Response Time:</strong> We aim to respond to all inquiries within 30 days</li>
            </ul>
          </section>

          <div class="terms-acknowledgment">
            <p>
              <strong>Acknowledgment:</strong> By using ft_transcendence, you acknowledge that you have read, 
              understood, and agree to be bound by these Terms of Service. If you do not agree to these Terms, 
              you must not access or use the Service.
            </p>
          </div>
        </div>

        <div class="page-actions">
          <a href="/" class="btn btn-primary" data-route="/">Back to Home</a>
          <a href="/privacy" class="btn btn-outline" data-route="/privacy">Privacy Policy</a>
        </div>
      </div>
    </div>
  `;
  }
}
