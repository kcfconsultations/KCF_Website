export const PRIVACY_POLICY_UPDATED = "November 28, 2026";

export const PRIVACY_POLICY_INTRO =
  "This Privacy Policy describes how Katalyst Consulting Forum (KCF KIIT), a student-run consulting organization at KIIT University, collects, uses, and protects personal information through https://kcfkiit.in and the invitation-only KCF Workspace.";

export const PRIVACY_POLICY_SECTIONS = [
  {
    id: "information-we-collect",
    title: "1. Information We Collect",
    paragraphs: [
      "We collect only the information necessary to respond to inquiries, operate our website, and authenticate invited organization members.",
    ],
    bullets: [
      {
        label: "Contact and Inquiry Information",
        text: "When you submit our contact form, we collect your name, email address, optional organization name, inquiry category, message, and consent confirmation.",
      },
      {
        label: "Google Account Information",
        text: "When invited KCF members, editors, or administrators sign in to KCF Workspace using Google Sign-In, we receive your verified email address, display name, and profile photo URL from Google.",
      },
      {
        label: "Workspace Activity",
        text: "For authenticated workspace members, we store content drafts, published revisions, task submissions, contribution records, and administrative audit logs.",
      },
      {
        label: "Technical Data",
        text: "Our hosting and security infrastructure processes standard request metadata (such as IP address and request headers) for security, anti-spam verification, and rate limiting.",
      },
    ],
  },
  {
    id: "how-we-use-information",
    title: "2. How We Use Information",
    bullets: [
      {
        label: "Respond to Inquiries",
        text: "To review messages submitted through our website, send an acknowledgement email, and reply to your request.",
      },
      {
        label: "Authenticate Workspace Access",
        text: "To verify active member invitations, maintain signed-in sessions, and enforce role-based permissions within KCF Workspace.",
      },
      {
        label: "Operate and Secure the Service",
        text: "To host website content and media, prevent automated spam and abuse, and maintain reliable operation.",
      },
    ],
  },
  {
    id: "google-user-data",
    title: "3. Google User Data",
    paragraphs: [
      "Public visitors do not need to sign in to use https://kcfkiit.in. Google Sign-In is restricted to invited KCF members accessing KCF Workspace.",
      "We request only basic Google profile scopes (email and profile). We do not request access to Gmail messages, Google Drive, Calendar, Contacts, or other Google services. Google account data is used exclusively for authentication, role assignment, and identifying member actions inside KCF Workspace.",
      "We do not sell, rent, or share Google user data with third parties for advertising, marketing, or analytics. You may revoke KCF Workspace's access at any time through your Google Account permissions settings (https://myaccount.google.com/permissions).",
    ],
  },
  {
    id: "cookies-and-storage",
    title: "4. Cookies and Local Storage",
    paragraphs: [
      "We do not use third-party advertising or cross-site tracking cookies. Authenticated workspace users receive a strictly necessary session cookie to remain signed in, and the workspace stores your light or dark theme preference in browser local storage.",
    ],
  },
  {
    id: "sharing-and-providers",
    title: "5. Service Providers and Data Sharing",
    paragraphs: [
      "We do not sell personal information. We share data only with the service providers required to operate the website and workspace, or where required by law:",
    ],
    bullets: [
      {
        label: "Google",
        text: "Authentication via Google Sign-In and email delivery for inquiry responses and workspace notifications.",
      },
      {
        label: "Cloudflare",
        text: "Website hosting, DNS, security, and Turnstile anti-bot verification on public forms.",
      },
      {
        label: "Database and Media Hosting",
        text: "Managed PostgreSQL storage for site and workspace records, and Cloudinary for published website images.",
      },
    ],
  },
  {
    id: "retention-and-security",
    title: "6. Data Retention and Security",
    paragraphs: [
      "We retain inquiry submissions only as long as needed to respond and maintain organizational records. Workspace accounts and operational records are retained while required for active organization governance.",
      "We protect data using HTTPS encryption in transit, encrypted OAuth token storage, invitation-only workspace onboarding, and role-based access controls.",
    ],
  },
  {
    id: "your-rights",
    title: "7. Your Rights",
    paragraphs: [
      "You may request access to, correction of, or deletion of personal information you have submitted to us, or request deactivation of your workspace account, by emailing kcf.consultations@gmail.com.",
    ],
  },
  {
    id: "changes",
    title: "8. Changes to This Policy",
    paragraphs: [
      "We may update this Privacy Policy periodically. Any changes will be posted on this page with an updated effective date.",
    ],
  },
  {
    id: "contact",
    title: "9. Contact Us",
    paragraphs: [
      "Katalyst Consulting Forum (KCF KIIT), KIIT University, Bhubaneswar, Odisha, India.",
      "Email: kcf.consultations@gmail.com",
    ],
  },
];
