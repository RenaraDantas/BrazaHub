const privacyEmail = "rehh.dev@gmail.com";

export const privacyNotice = {
  "title": "BrazaHub Privacy Notice",
  "intro": [
    "This notice explains how BrazaHub uses personal data when you browse the public catalogue, create a professional account, publish a profile or report content.",
    "Last updated 8 December 2026"
  ],
  "sections": [
    {
      "heading": "1 Who is responsible for your data",
      "paragraphs": [
        `Renara Dantas is the data controller for BrazaHub. For privacy questions or requests concerning your personal data, email ${privacyEmail}.`
      ]
    },
    {
      "heading": "2 What we collect and why",
      "paragraphs": [
        "Professional accounts. We process your email address, account identifier and authentication data to set up your account, let you sign in and help you recover access. We record the version of the privacy notice presented during account creation and the registration date.",
        "Professional profiles. Registration asks for your name, email address, phone number, password, address and service category. You can also add a business name, description, website, social media links, logo and photos. We use these details to provide your profile and publish the information described below.",
        "Optional location. If you ask the app to fill in your address, it uses your device location to look up that address. You can enter the address manually or withdraw location permission in your device settings. The signup request sends the address fields to Supabase without the device coordinates.",
        "Catalogue visits. You can browse the catalogue without an account. When you open a public profile, the app uses a random identifier stored on your installation to count one visit per profile. The database stores a hash of the identifier associated with that profile."
      ]
    },
    {
      "heading": "3 Reports, blocking and service security",
      "paragraphs": [
        "If you report a professional or a photo, we record the listing, the photo where applicable, the reason and the date so we can review the report. We use a temporary key derived from network connection information to limit repeated submissions and abuse. Your list of blocked professionals is stored on your device.",
        "We use session data and technical logs to operate the service, protect accounts and investigate faults or abuse. Under the UK GDPR, we use data needed for the account and profile to provide the requested service (Article 6(1)(b)). We rely on our legitimate interests in operating and protecting the catalogue to count visits, review reports and investigate issues (Article 6(1)(f)). Optional location access relies on consent (Article 6(1)(a)). We may process data to meet a legal obligation (Article 6(1)(c))."
      ]
    },
    {
      "heading": "4 Who can receive your data",
      "paragraphs": [
        "Catalogue visitors can see the professional or business name, category, town or city, description, logo and public photos. The postcode prefix helps visitors search by area. Phone numbers and email addresses are visible by default and can be hidden in Edit profile. The full address is private by default and can be published by the professional. Website and social media details entered in the form are kept in the private profile.",
        "Supabase provides authentication, database and file storage. Google Gmail is used to deliver recovery emails to the registered address. If you tap the location on a listing, BrazaHub opens Google Maps with the town, city or public address shown on that listing.",
        "We use HTTPS for communication with Supabase and access rules to protect private account data. The person responsible for BrazaHub can access the information needed to run the service and handle requests. We may disclose data to authorities when required by law."
      ]
    },
    {
      "heading": "5 Transfers outside the UK",
      "paragraphs": [
        "The primary region for the BrazaHub Supabase project is in Ireland. Service providers and their subprocessors may process data in other countries, including the United States. Where applicable, Supabase's data processing addendum provides contractual safeguards for restricted transfers.",
        `Email ${privacyEmail} to ask about the safeguards that apply to your data.`
      ]
    },
    {
      "heading": "6 Retention and account deletion",
      "paragraphs": [
        "We keep account and profile data while it is needed to provide your account and listing. After closure, limited data may be kept to handle pending requests, investigate incidents, resolve disputes or comply with legal obligations. Backups follow the hosting service's retention cycle.",
        "We keep reports for as long as needed to review them, take action and resolve disputes. We keep visit and technical records as needed to count visits and protect the service.",
        `To request deletion of your BrazaHub account and associated data, email ${privacyEmail} from your registered address or identify the address linked to the account. Never include your password. We may ask you to verify ownership before processing the request.`
      ]
    },
    {
      "heading": "7 Your rights",
      "paragraphs": [
        "You may request access, correction, erasure, restriction or portability of your personal data where the relevant conditions apply. You may object to processing based on legitimate interests and withdraw consent for optional location access. Withdrawal does not affect processing that took place before then.",
        `To exercise these rights, email ${privacyEmail}. BrazaHub does not make solely automated decisions with legal or similarly significant effects.`
      ]
    },
    {
      "heading": "8 Complaints",
      "paragraphs": [
        `If you have a concern about how BrazaHub uses your personal data, email ${privacyEmail}. You can also complain to the Information Commissioner's Office (ICO).`
      ]
    }
  ],
  "complaintUrl": "https://ico.org.uk/make-a-complaint/",
  "sourcesHeading": "Official sources",
  "sources": [
    {
      "label": "ICO • Privacy information and transparency",
      "url": "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/individual-rights/right-to-be-informed/"
    },
    {
      "label": "ICO • Lawful bases for processing",
      "url": "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/"
    },
    {
      "label": "ICO • Standard clauses for international transfers",
      "url": "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/appropriate-safeguards/what-are-standard-data-protection-clauses-the-uk-idta-and-the-addendum/"
    },
    {
      "label": "Supabase • Hosting regions",
      "url": "https://supabase.com/docs/guides/platform/regions"
    },
    {
      "label": "Supabase • Data processing addendum",
      "url": "https://supabase.com/legal/customer-resources/data-processing-addendum"
    }
  ]
};
