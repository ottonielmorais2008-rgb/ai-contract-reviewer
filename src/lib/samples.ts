import type { LocatedFinding, SampleId } from "./schemas.js";

export interface ContractSample {
  id: SampleId;
  title: string;
  label: string;
  blurb: string;
  summary: string;
  text: string;
  findings: LocatedFinding[];
}

const FREELANCE = `SAMPLE FREELANCE SERVICES AGREEMENT (educational example — not a real contract)

This Freelance Services Agreement (the "Agreement") is entered into between Northshore Design Co. ("Client") and the undersigned independent contractor ("Freelancer").

1. Services. Freelancer will provide design and front-end development services as described in written statements of work.

2. Term and renewal. The initial term is twelve (12) months from the Effective Date. This Agreement shall automatically renew for successive one-year terms unless either party gives written notice of non-renewal at least ninety (90) days before the end of the then-current term.

3. Fees and payment. Fees are set out in each statement of work. Invoices are payable net ninety (90) days. The Client may withhold payment, in whole or in part, for any reason and without prior notice. Late payment shall not accrue interest.

4. Intellectual property. The Freelancer hereby irrevocably assigns to the Client all intellectual property rights in any work product, including all tools, templates, and pre-existing materials used in performing the services, whether created before or during this engagement.

5. Liability. The Freelancer's liability under this Agreement shall be unlimited and shall not be capped in any amount, including for indirect, incidental, or consequential damages.

6. Termination. The Client may terminate this Agreement at any time, for any reason or for no reason, with immediate effect and with no termination fee, kill fee, or payment for work in progress beyond hours already approved in writing.

7. Independent contractor. Freelancer is an independent contractor and not an employee of Client.

This sample is intentionally one-sided so that the reviewer has clear clauses to flag. It is not legal advice and should not be used as a template.
`;

const SAAS = `SAMPLE SOFTWARE-AS-A-SERVICE TERMS (educational example — not a real contract)

These Terms of Service (the "Terms") govern access to the CloudLedger online service (the "Service") provided by PolarMesh Inc. ("Company").

1. Subscription and renewal. Subscriptions automatically renew at the then-current list price, which the Company may increase at any time without prior notice. Refunds are not available for unused periods.

2. Customer obligations and indemnity. You agree to indemnify, defend, and hold harmless the Company, its affiliates, and their officers from and against any and all claims, damages, losses, and expenses (including reasonable attorneys' fees) arising out of or related to your use of the Service, including claims caused in whole or in part by the Company's negligence.

3. Data. The Company may use, share, and sell Customer Data, including personal data, for any purpose, including training machine-learning models and marketing to third parties, without further notice or consent.

4. Suspension and termination. The Company may suspend or terminate your access immediately, with or without cause, and without liability. Upon termination, you must immediately stop using the Service and no data export will be provided.

5. Governing law and venue. This Agreement is governed by the laws of the State of Delaware, without regard to conflict-of-law rules. You agree that the exclusive venue for any dispute shall be the state and federal courts located in Wilmington, Delaware, and you waive any right to a jury trial or to participate in a class action.

6. Changes. Company may amend these Terms at any time by posting a revised version. Continued use of the Service constitutes acceptance of the revised Terms.

This sample is intentionally one-sided so that the reviewer has clear clauses to flag. It is not legal advice and should not be used as a template.
`;

const NDA = `SAMPLE MUTUAL NON-DISCLOSURE AGREEMENT (educational example — not a real contract)

This Non-Disclosure Agreement (the "Agreement") is between Atlas Robotics Ltd. (the "Disclosing Party") and the undersigned recipient (the "Receiving Party"). Despite the title, the obligations below are not mutual.

1. Definition and term. Confidential Information includes all information disclosed by the Disclosing Party, whether or not marked confidential, and this obligation shall survive in perpetuity, even for information that later becomes public through no fault of the Receiving Party.

2. Residual knowledge. Receiving Party may not use residual knowledge, memories, or unaided recollection of Confidential Information in any form, including in independent development of similar products.

3. Non-competition. During the term of this Agreement and for a period of three (3) years after it ends, the Receiving Party shall not, directly or indirectly, engage in any business that competes with any current or planned product of the Disclosing Party anywhere in the world.

4. Inventions. Any improvements, ideas, or inventions conceived by the Receiving Party during the term, whether or not related to the Confidential Information, shall be the exclusive property of the Disclosing Party and are hereby assigned to it.

5. Termination. The Disclosing Party may terminate this Agreement at any time. The Receiving Party may not terminate except for a material breach that remains uncured for sixty (60) days after written notice.

6. No residuals; return. Upon request, Receiving Party will return or destroy all Confidential Information and certify destruction in writing within five (5) days.

This sample is intentionally one-sided so that the reviewer has clear clauses to flag. It is not legal advice and should not be used as a template.
`;

function finding(
  id: string,
  quote: string,
  category: LocatedFinding["category"],
  risk: LocatedFinding["risk"],
  explanation: string,
  suggestedEdit: string,
  text: string,
): LocatedFinding {
  const start = text.indexOf(quote);
  if (start === -1) throw new Error(`Sample quote not found: ${quote.slice(0, 80)}`);
  return {
    id,
    quote,
    start,
    end: start + quote.length,
    category,
    risk,
    explanation,
    suggestedEdit,
    located: true,
  };
}

export const SAMPLES: ContractSample[] = [
  {
    id: "freelance",
    title: "Freelance agreement",
    label: "Sample freelance agreement",
    blurb: "A one-sided contractor agreement with auto-renewal, unlimited liability and a broad IP grab.",
    summary:
      "This sample freelance agreement is heavily one-sided: it auto-renews, leaves the freelancer with unlimited liability, assigns pre-existing tools, and lets the client withhold payment or walk away at once.",
    text: FREELANCE,
    findings: [
      finding(
        "freelance-1",
        "This Agreement shall automatically renew for successive one-year terms unless either party gives written notice of non-renewal at least ninety (90) days before the end of the then-current term.",
        "auto-renewal",
        "high",
        "The engagement renews for a full year unless notice is given three months early, which is easy to miss and can lock the freelancer into another annual term.",
        "This Agreement renews only if both parties agree in writing before the end of the then-current term. Either party may let the Agreement end by giving at least thirty (30) days' written notice.",
        FREELANCE,
      ),
      finding(
        "freelance-2",
        "Invoices are payable net ninety (90) days. The Client may withhold payment, in whole or in part, for any reason and without prior notice. Late payment shall not accrue interest.",
        "payment-terms",
        "high",
        "A 90-day payment period, combined with an unfettered right to withhold and a ban on interest, leaves the freelancer with little leverage if invoices are delayed or reduced.",
        "Invoices are payable within thirty (30) days. The Client may withhold only the disputed portion of an invoice and must explain the dispute in writing within ten (10) days. Overdue undisputed amounts accrue interest at a modest statutory rate.",
        FREELANCE,
      ),
      finding(
        "freelance-3",
        "The Freelancer hereby irrevocably assigns to the Client all intellectual property rights in any work product, including all tools, templates, and pre-existing materials used in performing the services, whether created before or during this engagement.",
        "ip-assignment",
        "high",
        "The assignment covers tools and materials the freelancer already owned, not just the deliverables created for this client.",
        "Freelancer assigns to the Client the intellectual property rights in custom work product created for this engagement. Freelancer retains ownership of pre-existing tools, templates, and background materials, and grants the Client a non-exclusive licence to use them only as part of the deliverables.",
        FREELANCE,
      ),
      finding(
        "freelance-4",
        "The Freelancer's liability under this Agreement shall be unlimited and shall not be capped in any amount, including for indirect, incidental, or consequential damages.",
        "unlimited-liability",
        "high",
        "There is no cap on damages and no exclusion of consequential loss, which is unusual for a freelance design engagement and can far exceed the fees earned.",
        "Except for fraud, wilful misconduct, or infringement of third-party intellectual property, Freelancer's total liability under this Agreement is limited to the fees paid in the twelve (12) months before the claim, and neither party is liable for indirect or consequential damages.",
        FREELANCE,
      ),
      finding(
        "freelance-5",
        "The Client may terminate this Agreement at any time, for any reason or for no reason, with immediate effect and with no termination fee, kill fee, or payment for work in progress beyond hours already approved in writing.",
        "termination",
        "medium",
        "The client can end the work immediately and avoid paying for work already in progress unless those hours were pre-approved, which shifts cancelled-project risk entirely onto the freelancer.",
        "Either party may terminate for convenience with fourteen (14) days' written notice. Client will pay for services properly performed up to the termination date, including reasonable work in progress.",
        FREELANCE,
      ),
    ],
  },
  {
    id: "saas",
    title: "SaaS terms",
    label: "Sample SaaS terms",
    blurb: "Customer terms with silent price increases, a one-way indemnity and broad use of customer data.",
    summary:
      "These sample SaaS terms renew at a price the vendor can raise without notice, push almost all risk onto the customer, allow broad use of personal data, and offer no export when the account is shut.",
    text: SAAS,
    findings: [
      finding(
        "saas-1",
        "Subscriptions automatically renew at the then-current list price, which the Company may increase at any time without prior notice. Refunds are not available for unused periods.",
        "auto-renewal",
        "high",
        "The subscription renews at a price the vendor can change without telling the customer, and unused time is never refunded.",
        "Subscriptions renew for the same term at the existing price unless the Company gives at least thirty (30) days' prior written notice of a price change. The customer may cancel before the renewal date and receive a pro-rata refund for unused prepaid time if the Company terminates for convenience.",
        SAAS,
      ),
      finding(
        "saas-2",
        "You agree to indemnify, defend, and hold harmless the Company, its affiliates, and their officers from and against any and all claims, damages, losses, and expenses (including reasonable attorneys' fees) arising out of or related to your use of the Service, including claims caused in whole or in part by the Company's negligence.",
        "indemnification",
        "high",
        "The customer must cover claims even when the company's own negligence caused the harm, which is a one-sided allocation of risk.",
        "You will indemnify the Company against third-party claims arising from your unlawful use of the Service or your infringement of third-party rights, except to the extent the claim is caused by the Company's negligence, wilful misconduct, or breach of these Terms.",
        SAAS,
      ),
      finding(
        "saas-3",
        "The Company may use, share, and sell Customer Data, including personal data, for any purpose, including training machine-learning models and marketing to third parties, without further notice or consent.",
        "data-privacy",
        "high",
        "The clause allows sale and unrestricted reuse of customer and personal data, which conflicts with ordinary privacy expectations and most modern data-protection rules.",
        "Company will process Customer Data only to provide and improve the Service, in line with a documented data-processing addendum. Company will not sell personal data or use it to train general-purpose models without prior written consent.",
        SAAS,
      ),
      finding(
        "saas-4",
        "The Company may suspend or terminate your access immediately, with or without cause, and without liability. Upon termination, you must immediately stop using the Service and no data export will be provided.",
        "termination",
        "medium",
        "The vendor can shut the account without cause and withhold a data export, which can trap the customer's records in the product.",
        "Company may terminate for convenience with thirty (30) days' written notice, or immediately for material breach that remains uncured for fifteen (15) days. Upon termination, Company will make Customer Data available for export in a common machine-readable format for at least thirty (30) days.",
        SAAS,
      ),
      finding(
        "saas-5",
        "You agree that the exclusive venue for any dispute shall be the state and federal courts located in Wilmington, Delaware, and you waive any right to a jury trial or to participate in a class action.",
        "governing-law",
        "low",
        "Exclusive venue in Delaware and a class-action waiver can make it hard for a small customer to bring a claim, even if Delaware law itself is common for corporate contracts.",
        "These Terms are governed by the laws of the State of Delaware, without regard to conflict-of-law rules. The parties may bring claims in the state or federal courts of Delaware or in the courts of the customer's principal place of business. The class-action waiver does not apply where prohibited by law.",
        SAAS,
      ),
    ],
  },
  {
    id: "nda",
    title: "NDA",
    label: "Sample NDA",
    blurb: "A so-called mutual NDA that never ends, assigns inventions and adds a global non-compete.",
    summary:
      "This sample NDA is not mutual: confidentiality never ends, even for public information, inventions are assigned, and a three-year worldwide non-compete is folded into a disclosure agreement.",
    text: NDA,
    findings: [
      finding(
        "nda-1",
        "Confidential Information includes all information disclosed by the Disclosing Party, whether or not marked confidential, and this obligation shall survive in perpetuity, even for information that later becomes public through no fault of the Receiving Party.",
        "other",
        "high",
        "The definition is unlimited in time and still binds the recipient after the information has become public, which is broader than a typical confidentiality duty.",
        "Confidential Information means non-public information disclosed by the Disclosing Party that is marked confidential or that a reasonable person would understand to be confidential. The duty lasts for three (3) years from disclosure and does not apply to information that is or becomes public through no fault of the Receiving Party, was independently developed, or is required to be disclosed by law.",
        NDA,
      ),
      finding(
        "nda-2",
        "During the term of this Agreement and for a period of three (3) years after it ends, the Receiving Party shall not, directly or indirectly, engage in any business that competes with any current or planned product of the Disclosing Party anywhere in the world.",
        "non-compete",
        "high",
        "A three-year, worldwide non-compete attached to an NDA is unusually broad and can stop the recipient from working in their own field, including on planned products they may never see.",
        "This Agreement does not restrict the Receiving Party from developing or offering competing products, provided the Receiving Party does not use or disclose the Disclosing Party's Confidential Information.",
        NDA,
      ),
      finding(
        "nda-3",
        "Any improvements, ideas, or inventions conceived by the Receiving Party during the term, whether or not related to the Confidential Information, shall be the exclusive property of the Disclosing Party and are hereby assigned to it.",
        "ip-assignment",
        "high",
        "The NDA assigns every idea the recipient conceives during the term, even ideas that have nothing to do with the disclosed information.",
        "Intellectual property that the Receiving Party independently conceives, and that does not use or embody Confidential Information, remains the Receiving Party's property. Any improvement that is derived from Confidential Information may be used by the Disclosing Party under a non-exclusive licence, or assigned only if the parties agree in a separate writing.",
        NDA,
      ),
      finding(
        "nda-4",
        "The Disclosing Party may terminate this Agreement at any time. The Receiving Party may not terminate except for a material breach that remains uncured for sixty (60) days after written notice.",
        "termination",
        "medium",
        "Only the disclosing party can walk away freely. The recipient is stuck unless a breach sits unfixed for two months.",
        "Either party may terminate this Agreement with thirty (30) days' written notice. Confidentiality obligations that already accrued will continue for their stated term.",
        NDA,
      ),
    ],
  },
];

export function getSample(id: SampleId): ContractSample {
  const sample = SAMPLES.find((item) => item.id === id);
  if (!sample) throw new Error(`Unknown sample: ${id}`);
  return sample;
}
