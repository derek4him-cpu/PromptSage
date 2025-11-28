export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 py-12 px-4">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-xl p-8 md:p-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Terms of Service</h1>
        <p className="text-sm text-gray-500 mb-8">Last Updated: November 28, 2025</p>

        <div className="prose prose-lg max-w-none space-y-6 text-gray-700">
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">1. Acceptance of Terms</h2>
            <p>
              By accessing and using PromptSage ("Service"), you accept and agree to be bound by the terms 
              and provision of this agreement. If you do not agree to abide by the above, please do not use 
              this service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">2. Description of Service</h2>
            <p>
              PromptSage provides AI prompt analysis and scoring services. The Service allows users to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Analyze and score AI prompts across multiple parameters</li>
              <li>Save and manage favorite prompts</li>
              <li>Export prompt analysis data</li>
              <li>Access premium features through paid subscription plans</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">3. User Accounts</h2>
            <p>
              To use certain features of the Service, you must register for an account. You agree to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain the security of your password and account</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
              <li>Accept responsibility for all activities that occur under your account</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">4. Subscription Plans and Billing</h2>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">4.1 Subscription Tiers</h3>
            <p>
              PromptSage offers multiple subscription tiers: Free, Pro, and Enterprise. Each tier has 
              different usage limits and features as described on our pricing page.
            </p>
            
            <h3 className="text-xl font-semibold text-gray-800 mb-2 mt-4">4.2 Payment</h3>
            <p>
              Paid subscriptions are billed monthly or annually in advance. Payment is processed through 
              Stripe. By subscribing, you authorize us to charge your payment method.
            </p>
            
            <h3 className="text-xl font-semibold text-gray-800 mb-2 mt-4">4.3 Cancellation and Refunds</h3>
            <p>
              You may cancel your subscription at any time. Cancellations take effect at the end of the 
              current billing period. We do not provide refunds for partial months or unused services.
            </p>
            
            <h3 className="text-xl font-semibold text-gray-800 mb-2 mt-4">4.4 Usage Limits</h3>
            <p>
              Each subscription tier has monthly usage limits. If you exceed your limit, you may be required 
              to upgrade to continue using the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">5. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Use the Service for any illegal purpose or in violation of any laws</li>
              <li>Attempt to gain unauthorized access to the Service or related systems</li>
              <li>Interfere with or disrupt the Service or servers</li>
              <li>Use automated systems to access the Service in a manner that sends more requests than a human could reasonably produce</li>
              <li>Reverse engineer, decompile, or disassemble any part of the Service</li>
              <li>Share your account credentials with others</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">6. Intellectual Property</h2>
            <p>
              The Service and its original content, features, and functionality are owned by PromptSage 
              and are protected by international copyright, trademark, patent, trade secret, and other 
              intellectual property laws.
            </p>
            <p className="mt-3">
              You retain all rights to the prompts you submit to the Service. By using the Service, you 
              grant us a license to process and analyze your prompts solely for the purpose of providing 
              the Service to you.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">7. Data and Privacy</h2>
            <p>
              Your use of the Service is also governed by our Privacy Policy. Please review our Privacy 
              Policy to understand how we collect, use, and protect your information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">8. Disclaimer of Warranties</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER 
              EXPRESS OR IMPLIED. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, SECURE, OR 
              ERROR-FREE.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">9. Limitation of Liability</h2>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, PROMPTSAGE SHALL NOT BE LIABLE FOR ANY INDIRECT, 
              INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, 
              WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER 
              INTANGIBLE LOSSES.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">10. Termination</h2>
            <p>
              We reserve the right to suspend or terminate your account and access to the Service at our 
              sole discretion, without notice, for conduct that we believe violates these Terms or is 
              harmful to other users, us, or third parties, or for any other reason.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">11. Changes to Terms</h2>
            <p>
              We reserve the right to modify these Terms at any time. We will provide notice of significant 
              changes by posting the new Terms on this page and updating the "Last Updated" date. Your 
              continued use of the Service after such changes constitutes acceptance of the new Terms.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">12. Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with the laws of the United States, 
              without regard to its conflict of law provisions.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-900 mb-3">13. Contact Information</h2>
            <p>
              If you have any questions about these Terms, please contact us at:
            </p>
            <p className="mt-2">
              Email: <a href="mailto:support@promptsage.com" className="text-purple-600 hover:underline">support@promptsage.com</a>
            </p>
          </section>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              By using PromptSage, you acknowledge that you have read, understood, and agree to be bound by 
              these Terms of Service.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

