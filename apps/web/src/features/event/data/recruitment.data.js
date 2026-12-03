/**
 * Concise recruitment campaign content for KCF KIIT.
 * Domains match the active recruitment cycle; heist aliases sit as subtle secondary labels.
 */

export const RECRUITMENT_BRAND = {
  title: "KCF",
  subtitle: "Katalyst Consulting Forum",
  whatsappGroupUrl:
    import.meta.env.VITE_RECRUITMENT_WHATSAPP_URL ||
    "https://chat.whatsapp.com/DA1mAGNOzwnDoOBTAsL4Ak?s=cl&p=a&iam=2",
  navLinks: [
    { href: "#crew", label: "The crew" },
    { href: "#plan", label: "The plan" },
    { href: "#faq", label: "FAQ" },
  ],
};

export const RECRUITMENT_HERO = {
  headlineLines: [
    { text: "Every heist", accent: false },
    { text: "needs a", accent: false },
    { text: "great", accent: true },
    { text: "crew.", accent: true },
  ],
  lead: "We're not looking for ordinary. We're looking for minds that question, hands that build, and people who dare.",
  leadEmphasis: "Your next chapter at KCF starts here.",
  primaryCta: "I'm in. Let's do this.",
  secondaryCta: "The masterplan",
  dossierTelemetry: {
    promptLabel: "THE NEXT MEMBER COULD BE",
    promptHighlight: "You.",
  },
};

export const MARQUEE_ITEMS = [
  "No spectators.",
  "Only game changers.",
  "Bella ciao, comfort zone.",
  "One crew. One mission.",
  "Every branch fits.",
];

export const CREW_ROLES = [
  {
    id: "marketing",
    number: "1",
    name: "Marketing",
    alias: "The Amplifiers",
    summary:
      "Drive strategic campaigns, strengthen brand positioning, and create meaningful engagement through impactful communication.",
    skills: ["Campaigns", "Positioning", "Growth"],
  },
  {
    id: "operations",
    number: "2",
    name: "Operations",
    alias: "The Operators",
    summary:
      "Coordinate cross-team timelines, logistics, and internal workflows so every bootcamp, sprint, and event runs seamlessly.",
    skills: ["Execution", "Coordination", "Systems"],
  },
  {
    id: "pr",
    number: "3",
    name: "Public & Corporate Relation",
    alias: "The Connectors",
    summary:
      "Build relationships with corporate sponsors, alumni, and guest judges while representing KCF in external outreach.",
    skills: ["Outreach", "Partnerships", "Communication"],
  },
  {
    id: "project-rnd",
    number: "4",
    name: "Project & R&D",
    alias: "The Strategists",
    summary:
      "Break down live startup and case challenges with structured research, sharp analysis, and clear recommendations.",
    skills: ["Case Solving", "Research", "Strategy"],
  },
  {
    id: "tech",
    number: "5",
    name: "Tech",
    alias: "The Architects",
    summary:
      "Design and ship KCF's web platforms, event microsites, data workflows, and internal member tools.",
    skills: ["Web Engineering", "Product", "Data"],
  },
  {
    id: "creative",
    number: "6",
    name: "Creative",
    alias: "The Creators",
    summary:
      "Craft KCF's visual identity across executive decks, campaign posters, motion graphics, and editorial storytelling.",
    skills: ["Visual Design", "Storytelling", "Brand"],
  },
  {
    id: "event-management",
    number: "7",
    name: "Event Management",
    alias: "The Showrunners",
    summary:
      "Run flagship case competitions, workshops, and speaker nights on the ground from blueprint to closing applause.",
    skills: ["Planning", "Stage Ops", "Leadership"],
  },
];

export const MASTERPLAN_STEPS = [
  {
    number: "1",
    title: "Register",
    body: "Choose your domain, fill out the application form, and get your personal QR pass emailed straight to you for fast venue check-in.",
  },
  {
    number: "2",
    title: "Interview",
    body: "Scan in at the attendance desk and sit down with KCF proctors for a candid round focused on how you think, solve, and build.",
  },
  {
    number: "3",
    title: "Nomination",
    body: "KCF leads review every evaluation, finalize the nominated cohort, and send out official selection emails to welcome you aboard.",
  },
];

export const RECRUITMENT_FAQS = [
  {
    id: "what-is-kcf",
    number: "01",
    question: "What is KCF, and what do we actually do?",
    answer:
      "KCF (Katalyst Consulting Forum) is KIIT's first student-run management consulting and strategy society. We bridge the gap between academic theory and real-world business problem-solving through live industry projects, pro-bono consulting for startups and NGOs, case study workshops, and flagship events like Katadigm.",
  },
  {
    id: "eligibility",
    number: "02",
    question: "Who is eligible to apply for recruitment?",
    answer:
      "Recruitment is open to undergraduate students across all branches at KIIT University. Check the specific recruitment drive banner on the site to see which academic years (typically 1st, 2nd, or 3rd years) are eligible for the current cycle.",
  },
  {
    id: "background",
    number: "03",
    question: "Do I need a business, finance, or economics background to join?",
    answer:
      "No. Consulting thrives on diverse perspectives. Whether you are from Computer Science, Mechanical, Biotech, Law, or Management, if you enjoy structured problem-solving, analytical thinking, and working in teams, you fit right in.",
  },
  {
    id: "zero-experience",
    number: "04",
    question: "Can I apply if I have zero prior experience in case competitions or societies?",
    answer:
      "Yes. We recruit for potential, curiosity, and structured thinking rather than a stacked resume. First-year students and first-time applicants are strongly encouraged to apply.",
  },
  {
    id: "domains",
    number: "05",
    question: "Which domains or verticals can members work in?",
    answer:
      "Depending on your interests and project allocations, you can work across Strategy & Operations (live consulting projects and case prep), Tech & Analytics (data-driven insights, web/product development for society initiatives), Corporate Relations & Sponsorships, and Design & Outreach.",
  },
  {
    id: "skills",
    number: "06",
    question: "What skills will I gain by being part of KCF?",
    answer:
      "You will build practical skills in structured problem-solving (MECE frameworks, root-cause analysis), market sizing, financial modeling, slide deck storytelling, client communication, and project management, all directly transferable to corporate consulting, product management, and analyst roles.",
  },
  {
    id: "workload",
    number: "07",
    question: "What does a typical member's workload look like?",
    answer:
      "Expect a commitment of roughly 4-6 hours per week. This includes weekly case-solving sessions, project sprints, internal skill workshops, and event execution. Workload scales slightly during live client projects or flagship competitions, though we always prioritize academic exam schedules.",
  },
  {
    id: "interview-prep",
    number: "08",
    question: "How should I prepare for the guesstimate and case interview rounds?",
    answer:
      'You do not need to memorize complex business jargon. Focus on breaking broad questions into logical, bite-sized steps, stating your assumptions clearly, and doing clean mental math. Practicing basic market-sizing prompts (e.g., "Estimate the number of coffee cups sold at KIIT campus daily") is the best starting point.',
  },
  {
    id: "notifications",
    number: "09",
    question: "How and when will shortlisted candidates be notified?",
    answer:
      "Updates for each round are sent via your registered KIIT email ID and announced on our official Instagram and LinkedIn handles. Make sure to check your spam/promotions folder regularly during recruitment week.",
  },
  {
    id: "reapply",
    number: "10",
    question: "What happens if I don't make it through this cycle?",
    answer:
      "You can still participate in our open workshops, speaker sessions, and flagship competitions like Katadigm to sharpen your skills, and reapply in the next recruitment drive.",
  },
];

export const RECRUITMENT_POCS = [
  {
    id: "taruvar-srivastava",
    name: "Taruvar Srivastava",
    phone: "8840239944",
    role: "KCF Vice President",
  },
  {
    id: "kaustaubh-naphade",
    name: "Kaustaubh Naphade",
    phone: "7303310739",
    role: "Operations Team",
  },
];
