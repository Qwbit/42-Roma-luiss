/**
 * Privacy Policy View
 * Required by ft_transcendence subject - Privacy Policy page
 */

import { Logger } from '../utils/logger.js';
import type { ViewLifecycle } from '../types/app-context.js';

const logger = new Logger('PrivacyView');

export class PrivacyView implements ViewLifecycle {
  private container: HTMLElement | null = null;

  render(): HTMLElement {
    logger.info('Rendering Privacy Policy page');
    
    const container = document.createElement('div');
    container.innerHTML = this.getContent();
    this.container = container;
    return container;
  }

  mounted(): void {
    logger.info('Privacy Policy view mounted');
  }

  unmounted(): void {
    logger.info('Privacy Policy view unmounted');
    this.container = null;
  }

  private getContent(): string {

  const lastUpdated = 'December 9, 2025';

  return `
    <div class="privacy-page">
      <div class="content-wrapper">
        <header class="page-header">
          <h1>Privacy Policy</h1>
          <p class="last-updated">Last Updated: ${lastUpdated}</p>
        </header>

        <div class="privacy-content">
          <section class="privacy-section">
            <h2>1. Introduction</h2>
            <p>
              Welcome to ft_transcendence ("we", "our", or "us"). We are committed to protecting your privacy 
              and personal data. This Privacy Policy explains how we collect, use, disclose, and safeguard 
              your information when you use our online multiplayer Pong game platform.
            </p>
            <p>
              By using ft_transcendence, you agree to the collection and use of information in accordance 
              with this policy. If you do not agree with our policies and practices, please do not use our service.
            </p>
          </section>

          <section class="privacy-section">
            <h2>2. Information We Collect</h2>
            
            <h3>2.1 Personal Information</h3>
            <p>We collect the following personal information when you register and use our service:</p>
            <ul>
              <li><strong>Account Information:</strong> Email address, username/display name, password (encrypted)</li>
              <li><strong>Profile Information:</strong> Avatar/profile picture (optional), user preferences</li>
              <li><strong>OAuth Data:</strong> If you login via GitHub or Google, we receive your profile information from these providers</li>
            </ul>

            <h3>2.2 Game and Usage Data</h3>
            <ul>
              <li><strong>Game Statistics:</strong> Match history, wins/losses, tournament participation, game scores</li>
              <li><strong>Social Interactions:</strong> Friends list, friend requests, online status</li>
              <li><strong>Technical Data:</strong> IP address, browser type, device information, session data</li>
            </ul>

            <h3>2.3 Automatically Collected Information</h3>
            <ul>
              <li>Log data (access times, pages viewed, errors encountered)</li>
              <li>WebSocket connection data for real-time gameplay</li>
              <li>Performance metrics and analytics</li>
            </ul>
          </section>

          <section class="privacy-section">
            <h2>3. How We Use Your Information</h2>
            <p>We use the collected information for the following purposes:</p>
            <ul>
              <li><strong>Service Delivery:</strong> To provide, maintain, and improve our game platform</li>
              <li><strong>Account Management:</strong> To create and manage your account, authenticate users</li>
              <li><strong>Game Features:</strong> To enable multiplayer gameplay, tournaments, leaderboards, and statistics</li>
              <li><strong>Social Features:</strong> To facilitate friend connections and online status visibility</li>
              <li><strong>Security:</strong> To detect and prevent fraud, abuse, and security incidents</li>
              <li><strong>Communication:</strong> To send you service-related notifications and updates</li>
              <li><strong>Analytics:</strong> To understand usage patterns and improve user experience</li>
              <li><strong>Legal Compliance:</strong> To comply with applicable laws and regulations</li>
            </ul>
          </section>

          <section class="privacy-section">
            <h2>4. Data Storage and Security</h2>
            <p>
              We implement appropriate technical and organizational security measures to protect your personal data:
            </p>
            <ul>
              <li><strong>Encryption:</strong> All passwords are encrypted using bcrypt hashing</li>
              <li><strong>HTTPS:</strong> All data transmission is encrypted using TLS/SSL</li>
              <li><strong>Access Control:</strong> Strict access controls and authentication mechanisms</li>
              <li><strong>WAF Protection:</strong> Web Application Firewall with ModSecurity and OWASP rules</li>
              <li><strong>Secrets Management:</strong> Sensitive credentials stored in HashiCorp Vault</li>
              <li><strong>Database Security:</strong> PostgreSQL with secure connection pooling and access controls</li>
            </ul>
            <p>
              However, no method of transmission over the Internet or electronic storage is 100% secure. 
              While we strive to use commercially acceptable means to protect your data, we cannot guarantee absolute security.
            </p>
          </section>

          <section class="privacy-section">
            <h2>5. Data Sharing and Disclosure</h2>
            <p>We do not sell your personal information. We may share your data in the following circumstances:</p>
            <ul>
              <li><strong>With Other Users:</strong> Your username, avatar, game statistics, and online status are visible to other users as part of the game's social features</li>
              <li><strong>Service Providers:</strong> With third-party service providers who assist in operating our platform (OAuth providers, hosting services)</li>
              <li><strong>Legal Requirements:</strong> When required by law or to protect our rights and the safety of our users</li>
              <li><strong>Business Transfers:</strong> In connection with any merger, sale of company assets, or acquisition</li>
            </ul>
          </section>

          <section class="privacy-section">
            <h2>6. Third-Party Services</h2>
            <p>Our service integrates with third-party authentication providers:</p>
            <ul>
              <li><strong>GitHub OAuth:</strong> Subject to GitHub's Privacy Policy</li>
              <li><strong>Google OAuth:</strong> Subject to Google's Privacy Policy</li>
            </ul>
            <p>
              We are not responsible for the privacy practices of these third-party services. 
              We encourage you to review their privacy policies.
            </p>
          </section>

          <section class="privacy-section">
            <h2>7. Your Rights and Choices</h2>
            <p>You have the following rights regarding your personal data:</p>
            <ul>
              <li><strong>Access:</strong> You can view and access your profile information and game statistics at any time</li>
              <li><strong>Correction:</strong> You can update your profile information through your account settings</li>
              <li><strong>Deletion:</strong> You can request deletion of your account and personal data (note: some data may be retained for legal compliance)</li>
              <li><strong>Data Export:</strong> You can request a copy of your personal data</li>
              <li><strong>Withdrawal of Consent:</strong> You can revoke permissions granted to OAuth providers</li>
              <li><strong>Object to Processing:</strong> You can object to certain types of data processing</li>
            </ul>
            <p>
              To exercise these rights, please contact us through the methods provided in the Contact section below.
            </p>
          </section>

          <section class="privacy-section">
            <h2>8. Data Retention</h2>
            <p>
              We retain your personal data for as long as your account is active or as needed to provide you services. 
              We will retain and use your information as necessary to comply with our legal obligations, resolve disputes, 
              and enforce our agreements.
            </p>
            <p>
              When you delete your account, we will delete or anonymize your personal data, except where we are required 
              to retain it for legal, regulatory, or security purposes.
            </p>
          </section>

          <section class="privacy-section">
            <h2>9. Children's Privacy</h2>
            <p>
              Our service is not intended for children under the age of 13. We do not knowingly collect personal 
              information from children under 13. If you are a parent or guardian and believe that your child has 
              provided us with personal information, please contact us so we can delete such information.
            </p>
          </section>

          <section class="privacy-section">
            <h2>10. Cookies and Tracking Technologies</h2>
            <p>
              We use cookies and similar tracking technologies to track activity on our service and store certain information:
            </p>
            <ul>
              <li><strong>Session Cookies:</strong> To maintain your login session</li>
              <li><strong>Authentication Tokens:</strong> JWT tokens stored in localStorage for authentication</li>
              <li><strong>Local Storage:</strong> To store user preferences and game settings</li>
            </ul>
            <p>
              You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. 
              However, if you do not accept cookies, you may not be able to use some portions of our service.
            </p>
          </section>

          <section class="privacy-section">
            <h2>11. International Data Transfers</h2>
            <p>
              Your information may be transferred to and maintained on computers located outside of your state, 
              province, country, or other governmental jurisdiction where data protection laws may differ from 
              those in your jurisdiction.
            </p>
            <p>
              By using our service, you consent to the transfer of your information to facilities located in 
              different jurisdictions and the processing of such information in accordance with this Privacy Policy.
            </p>
          </section>

          <section class="privacy-section">
            <h2>12. Changes to This Privacy Policy</h2>
            <p>
              We may update our Privacy Policy from time to time. We will notify you of any changes by posting 
              the new Privacy Policy on this page and updating the "Last Updated" date at the top.
            </p>
            <p>
              You are advised to review this Privacy Policy periodically for any changes. Changes to this Privacy 
              Policy are effective when they are posted on this page.
            </p>
          </section>

          <section class="privacy-section">
            <h2>13. GDPR Compliance (European Users)</h2>
            <p>
              If you are located in the European Economic Area (EEA), you have certain data protection rights under GDPR:
            </p>
            <ul>
              <li>The right to access, update, or delete your personal information</li>
              <li>The right to rectification of inaccurate data</li>
              <li>The right to object to processing of your personal data</li>
              <li>The right to data portability</li>
              <li>The right to withdraw consent at any time</li>
              <li>The right to lodge a complaint with a supervisory authority</li>
            </ul>
          </section>

          <section class="privacy-section">
            <h2>14. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy, your rights, or our data practices, 
              please contact us:
            </p>
            <ul>
              <li><strong>Project:</strong> ft_transcendence - 42 School Project</li>
              <li><strong>Method:</strong> Through your school's official communication channels</li>
              <li><strong>Response Time:</strong> We aim to respond to all inquiries within 30 days</li>
            </ul>
          </section>

          <div class="privacy-acknowledgment">
            <p>
              <strong>Acknowledgment:</strong> By using ft_transcendence, you acknowledge that you have read 
              and understood this Privacy Policy and agree to its terms.
            </p>
          </div>
        </div>

        <div class="page-actions">
          <a href="/" class="btn btn-primary" data-route="/">Back to Home</a>
          <a href="/terms" class="btn btn-outline" data-route="/terms">Terms of Service</a>
        </div>
      </div>
    </div>
  `;
  }
}
