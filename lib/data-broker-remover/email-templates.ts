import { UserDetails } from "./types";

interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

interface RemovalEmailData extends UserDetails {
  email: string;
  companyName: string;
}

/** Escapes text for HTML, so details like "Smith & Sons" or "<Apt 4>" show as typed. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeFields(data: RemovalEmailData): RemovalEmailData {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? escapeHtml(v) : v]),
  ) as RemovalEmailData;
}

export function renderRemovalEmail(data: RemovalEmailData): EmailContent {
  const h = escapeFields(data);
  return {
    subject: "Data Removal Request",
    html: `<!DOCTYPE html>
<html>
<body>
    <p>Dear ${h.companyName},</p>

    <p>I am writing to request the removal of my personal information from your database in accordance with applicable data privacy laws.</p>

    <p><strong>My Information:</strong></p>
    <ul>
        <li>Name: ${h.name}</li>
        <li>Address: ${h.street}, ${h.city}, ${h.postcode}, ${h.country}</li>
        <li>Email: ${h.email}</li>
    </ul>

    <p>Please confirm receipt of this request and provide information about the removal process and timeline.</p>

    <p>Thank you for your prompt attention to this matter.</p>

    <p>Sincerely,<br>${h.name}</p>
</body>
</html>`,
    text: `Dear ${data.companyName},

I am writing to request the removal of my personal information from your database in accordance with applicable data privacy laws.

My Information:
- Name: ${data.name}
- Address: ${data.street}, ${data.city}, ${data.postcode}, ${data.country}
- Email: ${data.email}

Please confirm receipt of this request and provide information about the removal process and timeline.

Thank you for your prompt attention to this matter.

Sincerely,
${data.name}`,
  };
}

export function renderGdprRemovalEmail(data: RemovalEmailData): EmailContent {
  const h = escapeFields(data);
  return {
    subject: "Data Removal Request - GDPR Article 17 / CCPA Section 1798.105",
    html: `<!DOCTYPE html>
<html>
<body>
    <p>Dear ${h.companyName},</p>

    <p>I am writing to exercise my rights under the <strong>General Data Protection Regulation (GDPR) Article 17 (Right to Erasure)</strong> and the <strong>California Consumer Privacy Act (CCPA) Section 1798.105 (Right to Delete)</strong>.</p>

    <p>I hereby request the complete deletion and removal of all personal data you hold relating to me, including but not limited to any data obtained through third-party sources, data scraping, or data purchases.</p>

    <p><strong>My Information:</strong></p>
    <ul>
        <li>Name: ${h.name}</li>
        <li>Address: ${h.street}, ${h.city}, ${h.postcode}, ${h.country}</li>
        <li>Email: ${h.email}</li>
    </ul>

    <p><strong>I request the following:</strong></p>
    <ol>
        <li>Complete erasure of all personal data you hold about me</li>
        <li>Confirmation of deletion within 30 days as required by GDPR</li>
        <li>Details of any third parties to whom my data has been disclosed, so I may request deletion from them as well</li>
        <li>Cessation of any further collection of my personal data</li>
    </ol>

    <p>Under GDPR Article 12, you are required to respond to this request without undue delay and within one month. Failure to comply may result in a complaint to the relevant supervisory authority.</p>

    <p>Thank you for your prompt attention to this matter.</p>

    <p>Sincerely,<br>${h.name}</p>
</body>
</html>`,
    text: `Dear ${data.companyName},

I am writing to exercise my rights under the General Data Protection Regulation (GDPR) Article 17 (Right to Erasure) and the California Consumer Privacy Act (CCPA) Section 1798.105 (Right to Delete).

I hereby request the complete deletion and removal of all personal data you hold relating to me, including but not limited to any data obtained through third-party sources, data scraping, or data purchases.

My Information:
- Name: ${data.name}
- Address: ${data.street}, ${data.city}, ${data.postcode}, ${data.country}
- Email: ${data.email}

I request the following:
1. Complete erasure of all personal data you hold about me
2. Confirmation of deletion within 30 days as required by GDPR
3. Details of any third parties to whom my data has been disclosed, so I may request deletion from them as well
4. Cessation of any further collection of my personal data

Under GDPR Article 12, you are required to respond to this request without undue delay and within one month. Failure to comply may result in a complaint to the relevant supervisory authority.

Thank you for your prompt attention to this matter.

Sincerely,
${data.name}`,
  };
}
