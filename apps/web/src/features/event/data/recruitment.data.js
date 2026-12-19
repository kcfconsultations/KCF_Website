/**
 * Concise recruitment campaign content for KCF KIIT.
 * Domains match the active recruitment cycle; heist aliases sit as subtle secondary labels.
 */

export const RECRUITMENT_BRAND = {
  title: "KCF",
  subtitle: "Katalyst Consulting Forum",
  registrationFormUrl:
    import.meta.env.VITE_RECRUITMENT_FORM_URL ||
    "https://docs.google.com/forms/d/e/1FAIpQLSfQFJXhOLcwUgHFEX4qUtJZeeKxHgnxMF94MRB_RcNtzZGhTw/viewform",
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
  leadEmphasis: "Your next chapter at KCF starts here.",
  primaryCta: "I'm in. Let's do this.",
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
    id: "marketing-ops",
    number: "1",
    name: "Marketing & Ops",
    summary:
      "Drive strategic campaigns, strengthen brand positioning, and coordinate timelines and internal workflows so every initiative runs seamlessly.",
    skills: ["Campaigns", "Operations", "Growth"],
  },
  {
    id: "pr",
    number: "2",
    name: "Public & Corporate Relation",
    summary:
      "Build relationships with corporate sponsors, alumni, and guest judges while representing KCF in external outreach.",
    skills: ["Outreach", "Partnerships", "Communication"],
  },
  {
    id: "project-rnd",
    number: "3",
    name: "Project & R&D",
    summary:
      "Break down live startup and case challenges with structured research, sharp analysis, and clear recommendations.",
    skills: ["Case Solving", "Research", "Strategy"],
  },
  {
    id: "tech-creative",
    number: "4",
    name: "Tech & Creative",
    summary:
      "Design and ship KCF's web platforms, internal tools, visual identity, executive decks, and editorial storytelling.",
    skills: ["Web Engineering", "Visual Design", "Brand"],
  },
  {
    id: "event-management",
    number: "5",
    name: "Event Management",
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
    title: "GD & PI",
    body: "Check in for an open general discussion and a one-on-one personal interview. No rehearsed answers, just how you think on your feet.",
  },
  {
    number: "3",
    title: "Selection",
    body: "You've made your case. Sit tight and keep an eye on your inbox while the team wraps up and confirms your spot in the crew.",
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
      "Members work across five core domains: Marketing & Ops (campaigns, growth, and internal operations), Public & Corporate Relation (sponsors, alumni, and outreach), Project & R&D (live client cases and industry research), Tech & Creative (web platforms, visual identity, and design), and Event Management (flagship summits and competitions).",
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
  },
  {
    id: "kaustaubh-naphade",
    name: "Kaustaubh Naphade",
    phone: "7303310739",
  },
];
