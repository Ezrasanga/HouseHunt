import { useState, useRef } from "react";
import Icon from "../common/Icon";
import { KES, bookingLocation } from "../../utils/helpers";

export default function TenancyAgreementModal({ booking, onClose }) {
  const [copied, setCopied] = useState(false);
  const agreementRef = useRef(null);

  if (!booking) return null;

  const property = booking.property || {};
  const landlordName = booking.landlord?.name || property.landlord?.name || property.landlordId || "Authorized Landlord / Property Manager";
  const tenantName = booking.tenant?.name || "Verified Tenant";
  const tenantPhone = booking.tenant?.phone || "Provided upon move-in";
  const propertyTitle = property.title || "Residential House / Apartment";
  const propertyLocation = bookingLocation(property.location) || "Nairobi, Kenya";
  const monthlyRent = booking.agreedRent || property.rent || 0;
  const deposit = booking.deposit || monthlyRent; // Standard 1 month deposit in Kenya
  const leaseTerm = booking.leaseTermMonths || booking.leaseMonths || 12;
  const moveInDate = booking.moveInDate ? new Date(booking.moveInDate).toLocaleDateString("en-KE", { dateStyle: "long" }) : "Upon Signing";
  const agreementDate = new Date().toLocaleDateString("en-KE", { dateStyle: "long" });

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = async () => {
    if (!agreementRef.current) return;
    try {
      await navigator.clipboard.writeText(agreementRef.current.innerText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="modal-backdrop tenancy-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="agreement-title">
      <div className="modal-window tenancy-agreement-window" onClick={e => e.stopPropagation()}>
        <div className="tenancy-modal-header">
          <div className="tmh-title">
            <Icon name="checkCircle" />
            <div>
              <h2 id="agreement-title">Standard Residential Tenancy Agreement</h2>
              <p>HABITATIONVIEW CONNECT 💫 · Legal Agreement Framework (Laws of Kenya)</p>
            </div>
          </div>
          <div className="tmh-actions">
            <button type="button" className="bghost tmh-btn" onClick={handlePrint} title="Print or save as PDF">
              <Icon name="upload" /> Print / Save PDF
            </button>
            <button type="button" className="bghost tmh-btn" onClick={handleCopyText} title="Copy text to clipboard">
              <Icon name="list" /> {copied ? "Copied!" : "Copy Text"}
            </button>
            <button type="button" className="mclose" onClick={onClose} aria-label="Close agreement">✕</button>
          </div>
        </div>

        <div className="tenancy-document-container" ref={agreementRef}>
          <div className="tenancy-doc-header">
            <div className="tdh-badge">REPUBLIC OF KENYA</div>
            <h1>RESIDENTIAL TENANCY AGREEMENT</h1>
            <p className="tdh-sub">Under the Landlord and Tenant Act &amp; Registered Land Act of Kenya</p>
            <div className="tdh-date">Dated this <strong>{agreementDate}</strong></div>
          </div>

          <div className="tenancy-section">
            <h3>1. THE PARTIES</h3>
            <p>This Tenancy Agreement is entered into between:</p>
            <div className="tenancy-parties-grid">
              <div className="party-card">
                <span className="party-role">THE LANDLORD / LESSOR</span>
                <strong>{landlordName}</strong>
                <span>Ref: ID #{booking.property?.landlordId || "Verified Partner"}</span>
                <span>Republic of Kenya</span>
              </div>
              <div className="party-card">
                <span className="party-role">THE TENANT / LESSEE</span>
                <strong>{tenantName}</strong>
                <span>Phone: {tenantPhone}</span>
                <span>Booking ID: #{booking.id}</span>
              </div>
            </div>
          </div>

          <div className="tenancy-section">
            <h3>2. THE DEMISED PREMISES</h3>
            <p>
              The Landlord agrees to let and the Tenant agrees to take the residential property situated at:
              <br />
              <strong>{propertyTitle}</strong>, located at <strong>{propertyLocation}</strong>, together with all fixtures, fittings, and appurtenances therein.
            </p>
          </div>

          <div className="tenancy-section">
            <h3>3. TENANCY TERM &amp; COMMENCEMENT</h3>
            <p>
              The tenancy shall be for a fixed term of <strong>{leaseTerm} months</strong>, commencing on <strong>{moveInDate}</strong> and continuing month-to-month thereafter unless terminated by either party giving not less than <strong>one (1) calendar month&apos;s written notice</strong> to the other.
            </p>
          </div>

          <div className="tenancy-section">
            <h3>4. RENT &amp; SECURITY DEPOSIT</h3>
            <ul>
              <li>
                <strong>Monthly Rent:</strong> The monthly rent shall be <strong>{KES(monthlyRent)}</strong>, payable in advance on or before the <strong>5th day of each calendar month</strong> via M-PESA or authorized Bank transfer.
              </li>
              <li>
                <strong>Security Deposit:</strong> Upon execution, the Tenant shall pay a refundable security deposit of <strong>{KES(deposit)}</strong>. This deposit shall be refunded within <strong>fourteen (14) days</strong> following vacancy, minus lawful deductions for outstanding utilities or repairs beyond fair wear and tear.
              </li>
            </ul>
          </div>

          <div className="tenancy-section">
            <h3>5. UTILITIES &amp; OUTGOINGS</h3>
            <ul>
              <li><strong>Electricity:</strong> The Tenant shall purchase and settle their own electricity via the individual KPLC Token Meter.</li>
              <li><strong>Water:</strong> The Tenant shall pay for water consumption according to the sub-meter or agreed borehole utility fee.</li>
              <li><strong>Garbage &amp; Security:</strong> The Landlord shall ensure standard compound security and garbage collection services are maintained.</li>
            </ul>
          </div>

          <div className="tenancy-section">
            <h3>6. COVENANTS &amp; UNDERTAKINGS</h3>
            <ul>
              <li><strong>Quiet Enjoyment:</strong> The Landlord guarantees the Tenant peaceful and quiet enjoyment of the premises throughout the term.</li>
              <li><strong>Repairs &amp; Maintenance:</strong> The Landlord is responsible for all major structural, roof, and exterior plumbing repairs. The Tenant shall keep the interior in clean and tenantable condition.</li>
              <li><strong>No Unauthorized Subletting:</strong> The Tenant shall not assign, sublet, or part with possession of the premises without prior written consent from the Landlord.</li>
              <li><strong>House Rules:</strong> The Tenant agrees to comply with standard compound house rules: <em>{property.rules || "Respect neighbors' quiet hours. No illegal substances or activities."}</em></li>
            </ul>
          </div>

          <div className="tenancy-section">
            <h3>7. EXECUTION &amp; SIGNATURES</h3>
            <div className="tenancy-signatures-grid">
              <div className="sig-block">
                <div className="sig-line">{landlordName}</div>
                <div className="sig-title">SIGNED by the LANDLORD</div>
                <div className="sig-date">Date: {agreementDate}</div>
              </div>
              <div className="sig-block">
                <div className="sig-line">{tenantName}</div>
                <div className="sig-title">SIGNED by the TENANT</div>
                <div className="sig-date">Date: {agreementDate}</div>
              </div>
            </div>
            <div className="tenancy-stamp">
              Verified through HABITATIONVIEW CONNECT 💫 Digital Tenancy System · Timestamp: {new Date().toISOString()}
            </div>
          </div>
        </div>

        <div className="tenancy-modal-footer">
          <button type="button" className="bghost" onClick={onClose}>Close</button>
          <button type="button" className="bp" onClick={handlePrint}><Icon name="upload" /> Print Agreement</button>
        </div>
      </div>
    </div>
  );
}

