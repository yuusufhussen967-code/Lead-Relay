/**
 * Single place for brand copy, plan details and store links.
 * Change values here instead of editing components.
 */

export const site = {
  name: "LeadRelay",
  domain: "leadrelay.app",
  tagline: "Every lead. Every follow-up. In one place.",
  supportEmail: "support@leadrelay.app",
  appUrl: "https://app.leadrelay.app",
};

/**
 * Store links stay null until the mobile apps are published.
 * The download buttons then show a "Coming Soon" state.
 * Replace with the real listing URLs when they exist.
 */
export const storeLinks = {
  appStore: null as string | null,
  googlePlay: null as string | null,
};

export const nav = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export const problems = [
  {
    title: "Enquiries go quiet",
    body: "A new enquiry lands by phone, email or web form. Then it waits in an inbox, on a notepad, or in someone's head. The customer calls another business first.",
    stat: "Lead lost",
  },
  {
    title: "Follow-ups slip",
    body: "The quote is sent. The reminder is not set. Two weeks pass before anyone checks back, and the job is already gone.",
    stat: "Follow-up missed",
  },
  {
    title: "Notes are scattered",
    body: "The address is in a text. The quote is in an email. The call notes are on paper. Nobody can see the full history of a customer.",
    stat: "No clear record",
  },
];

export const features = [
  {
    title: "One lead inbox",
    body: "Every enquiry lands in the same list. No lost texts, no lost sticky notes, no lost web forms.",
    icon: "inbox",
  },
  {
    title: "Clear lead status",
    body: "Move each lead through your stages, from new enquiry to quoted to booked. Everyone sees the same picture.",
    icon: "pipeline",
  },
  {
    title: "Follow-up reminders",
    body: "Set the next contact date on a lead. LeadRelay shows you what is due today, so the callback does not wait.",
    icon: "bell",
  },
  {
    title: "Customer history",
    body: "Calls, notes, quotes and messages sit on one timeline. Read the whole story before you pick up the phone.",
    icon: "timeline",
  },
  {
    title: "Team ownership",
    body: "Assign each lead to the person who owns it. Stop two people calling the same customer.",
    icon: "team",
  },
  {
    title: "Fast search",
    body: "Find a lead by name, address or job type in seconds, from the office or the van.",
    icon: "search",
  },
];

export const steps = [
  {
    step: "01",
    title: "Add your leads",
    body: "Create a lead by hand or add the details from a phone call or web form. The record stays in one place.",
  },
  {
    step: "02",
    title: "Set the follow-up",
    body: "Give each lead a status and a next contact date. The work moves forward without anyone chasing it.",
  },
  {
    step: "03",
    title: "Close more jobs",
    body: "Open your day, see what is due, make the call, and update the lead. Nothing is forgotten.",
  },
];

export const plans = [
  {
    name: "Starter",
    price: "$29",
    period: "/month",
    summary: "For the owner who runs every lead alone.",
    features: [
      "1 user",
      "Up to 500 leads",
      "Lead statuses and notes",
      "Follow-up reminders",
      "Mobile and web access",
    ],
    cta: "Start free",
    highlight: false,
  },
  {
    name: "Team",
    price: "$79",
    period: "/month",
    summary: "For a small crew that shares the phone.",
    features: [
      "Up to 5 users",
      "Unlimited leads",
      "Lead assignment",
      "Customer timeline",
      "Search and filters",
      "Mobile and web access",
    ],
    cta: "Start free",
    highlight: true,
  },
  {
    name: "Business",
    price: "$149",
    period: "/month",
    summary: "For a growing service business with office staff.",
    features: [
      "Up to 15 users",
      "Everything in Team",
      "Priority support",
      "Onboarding call",
      "Early access to new tools",
    ],
    cta: "Talk to us",
    highlight: false,
  },
];

export const faqs = [
  {
    q: "What is LeadRelay?",
    a: "LeadRelay is a lead management and follow-up platform for home service businesses. It keeps enquiries, customer details, lead status and follow-up dates in one place, on mobile and on the web.",
  },
  {
    q: "Which trades is LeadRelay built for?",
    a: "It is built for home service teams such as plumbers, electricians, HVAC engineers, roofers, landscapers, cleaners and general contractors. If your work starts with a phone call or an enquiry, LeadRelay fits.",
  },
  {
    q: "Do I need the mobile app to use the web app?",
    a: "No. The web app works in any modern browser on desktop, tablet and phone. The mobile apps for iOS and Android give you the same account and the same data on the move.",
  },
  {
    q: "Is my customer data private?",
    a: "Yes. You sign in with your own account, and each business only sees its own leads and customer records. Records are not shared between accounts.",
  },
  {
    q: "Can my team use one account?",
    a: "Each person gets their own login inside your business account. Plans include a set number of users, so you can give the office and the field team separate access.",
  },
  {
    q: "When can I get the mobile app?",
    a: "The iOS and Android apps are in development. The download buttons on this site will link to the real store listings when they are published. Until then, you can use LeadRelay in your browser.",
  },
];

export const trades = [
  "Plumbing",
  "Electrical",
  "HVAC",
  "Roofing",
  "Landscaping",
  "Cleaning",
  "Remodelling",
  "Pest control",
];
