

import React from 'react';
import { NavLink } from 'react-router-dom';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
      <h1 className="text-3xl font-bold mb-4">Privacy Policy for Buzz Biotech</h1>
      <p className="text-text-muted mb-6">Last Updated: 11/03/2025</p>

      <div className="prose dark:prose-invert max-w-none space-y-4">
        <p>
          Welcome to Buzz Biotech. We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use our app.
        </p>

        <h2 className="text-2xl font-semibold">1. Information We Collect</h2>
        <p>
          We only store data that is essential for the functionality of the Buzz Biotech app. All data is stored securely in a Firebase project under your control.
        </p>
        <ul>
          <li><strong>Account Data:</strong> If you create an account, we store your authentication UID and email address. For guest users, only a temporary UID is stored on-device.</li>
          <li><strong>Medication Data:</strong> All information you enter about your medicines, including names, dosages, schedules, and intake history, is stored under your user UID.</li>
          <li><strong>Device Tokens:</strong> If you enable push notifications, we store a unique token for your device to send you reminders. This token is not linked to your personal identity.</li>
        </ul>

        <h2 className="text-2xl font-semibold">2. How We Use Your Information</h2>
        <p>
          Your data is used exclusively to provide and improve the Service. Specifically:
        </p>
        <ul>
          <li>To securely store and display your medication schedule.</li>
          <li>To send you reminders via push notifications if you have enabled them.</li>
          <li>To sync your data across devices if you have created a permanent account.</li>
        </ul>

        <h2 className="text-2xl font-semibold">3. Data Sharing</h2>
        <p>
          <strong>We do not sell, trade, or share your personal or health data with any third parties.</strong> Your data is stored in a Firebase project controlled by Buzz Biotech, and its privacy is governed by Google's Firebase privacy policies.
        </p>
        
        <h2 className="text-2xl font-semibold">4. Data Deletion</h2>
        <p>
          You have full control over your data. You can delete your account and all associated information at any time from the Profile screen in the app. This action is permanent and irreversible. If you need assistance, you can contact us directly.
        </p>

        <h2 className="text-2xl font-semibold">5. Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy, please contact us at <a href="mailto:BuzzBiotech@gmail.com" className="text-accent-blue">📧 BuzzBiotech@gmail.com</a>.
        </p>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;