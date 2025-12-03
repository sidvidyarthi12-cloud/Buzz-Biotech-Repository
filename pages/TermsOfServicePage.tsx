

import React from 'react';
import { NavLink } from 'react-router-dom';

const TermsOfServicePage: React.FC = () => {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
      <h1 className="text-3xl font-bold mb-4">Terms of Service for Buzz Biotech</h1>
      <p className="text-text-muted mb-6">Last Updated: 11/03/2025</p>
      
      <div className="prose dark:prose-invert max-w-none space-y-4">
        <p>
          By using the Buzz Biotech application ("Service"), you agree to be bound by the following terms and conditions ("Terms of Service").
        </p>

        <h2 className="text-2xl font-semibold">1. Acceptable Use</h2>
        <p>
          You agree to use Buzz Biotech as a personal tool for managing medication reminders. You are responsible for entering accurate information and for your own medical care, decisions, and treatment.
        </p>
        
        <h2 className="text-2xl font-semibold">2. Medical Disclaimer</h2>
        <p className="font-bold text-danger dark:text-red-400">
          Buzz Biotech is a reminder tool only; it is not a medical device. The Service is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of information from this Service.
        </p>

        <h2 className="text-2xl font-semibold">3. Account Security</h2>
        <p>
          You are responsible for maintaining the security of your account and password. Buzz Biotech cannot and will not be liable for any loss or damage resulting from your failure to comply with this security obligation.
        </p>

        <h2 className="text-2xl font-semibold">4. Limitation of Liability</h2>
        <p>
          You expressly understand and agree that Buzz Biotech shall not be liable for any direct, indirect, incidental, special, consequential, or exemplary damages — including, but not limited to, damages for loss of profits, goodwill, use, data, or other intangible losses — resulting from the use or inability to use the Service.
        </p>

        <h2 className="text-2xl font-semibold">5. Changes to Terms</h2>
        <p>
          We reserve the right to update and change these Terms of Service at any time without notice. Continued use of the Service after any such changes constitutes your consent to those changes.
        </p>

        <h2 className="text-2xl font-semibold">6. Contact Us</h2>
        <p>
          If you have any questions about these Terms, please contact us at <a href="mailto:BuzzBiotech@gmail.com" className="text-accent-blue">📧 BuzzBiotech@gmail.com</a>.
        </p>
      </div>
    </div>
  );
};

export default TermsOfServicePage;