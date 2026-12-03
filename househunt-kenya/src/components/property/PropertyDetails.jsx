import Badge from "../common/Badge";
import Icon from "../common/Icon";
import { formatAvailabilityConfirmation } from "../../utils/availability";
import { useState } from "react";
import { reportPropertyAvailability } from "../../services/availabilityReportService";

export default function PropertyDetails({
  liveProp,
  landlord,
  user,
  isUnlocked,
  settings,
  onRequestPayment,
  setAuthModal,
  closeModal,
  canBook,
  onBookRequest,
  onShare,
}) {
  const [reportReason, setReportReason] = useState("already-rented");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");
  const KES = n => `KSh ${Number(n).toLocaleString()}`;
  const statusKey = liveProp.status === "available" ? "av" : "tk";
  const isAvailable = liveProp.status === "available";
  const hasContact = liveProp.contact && Object.values(liveProp.contact).some(Boolean);

  const shareOnWhatsApp = () => {
    const url = window.location.href;
    const text = `Check out this home on HABITATIONVIEW CONNECT 💫:\n*${liveProp.title}*\n📍 Location: ${liveProp.location}\n💰 Rent: ${KES(liveProp.rent)}/mo\n\nView here: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const scheduleViewingWhatsApp = () => {
    const phone = liveProp.contact?.whatsapp || liveProp.contact?.phone;
    if (!phone) return;
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    const text = `Hello! I saw your listing for "${liveProp.title}" on HABITATIONVIEW CONNECT 💫 and would like to schedule a physical viewing. What days and times work best for you?`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, "_blank");
  };
  const submitAvailabilityReport = async event => {
    event.preventDefault();
    setReportSubmitting(true);
    setReportError("");
    setReportSuccess("");
    try {
      await reportPropertyAvailability(liveProp.id, { reason: reportReason, details: reportDetails });
      setReportDetails("");
      setReportSuccess("Thanks. Your report has been sent to our admin team for review.");
    } catch (error) {
      setReportError(error.response?.data?.message || error.message || "Could not submit your report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <div className="mbody">
      <div className="mdetail-head">
        <div>
          <div className="mdetail-badges">
            <Badge className={`sbadge sb-${statusKey}`}>{isAvailable ? "✓ Available" : "⊘ Taken"}</Badge>
            {liveProp.boosted && <Badge className="sbadge sb-bo"><Icon name="star" /> Boosted</Badge>}
            {liveProp.flagged && <Badge className="sbadge sb-fl"><Icon name="flag" /> Flagged</Badge>}
          </div>
          <h2 id="property-details-title" className="mdetail-title">{liveProp.title}</h2>
          <p className="mdetail-location"><Icon name="mapPin" /> {user?.role !== "tenant" || isUnlocked(liveProp.id) ? liveProp.location : "Location hidden — unlock to view"}</p>
          <div className="mdetail-meta-row">
            <span>{liveProp.type}</span>
            {liveProp.rooms && <span>{liveProp.rooms}</span>}
            <span>{liveProp.media?.length || 0} media</span>
          </div>
        </div>

        <div className="mdetail-rent-panel">
          <div className="mdetail-rent-label">Monthly rent</div>
          <div className="mdetail-rent-value">{KES(liveProp.rent)}</div>
          <div className="mdetail-rent-sub">per month</div>
        </div>
      </div>

      <div className="scam-shield-banner" role="note" aria-label="Security warning">
        <div className="ssb-icon"><Icon name="shield" /></div>
        <div className="ssb-text">
          <strong>HABITATIONVIEW CONNECT 💫 Safety Guarantee:</strong> Never send viewing fees, reservations, or security deposits via M-PESA before physically visiting the property and verifying the landlord or caretaker.
        </div>
      </div>

      <div className="pd-grid">
        <div className="pd-left">
          <div className="pd-section">
            <h3>Property overview</h3>
            <div className="mdets">
              <div className="mdet"><div className="mdet-l">Type</div><div className="mdet-v">{liveProp.type}</div></div>
              <div className="mdet"><div className="mdet-l">Rent</div><div className="mdet-v mdet-rent">{KES(liveProp.rent)}</div></div>
              <div className="mdet"><div className="mdet-l">Rooms</div><div className="mdet-v">{liveProp.rooms || "N/A"}</div></div>
            </div>
            <div className="tags">{liveProp.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
          </div>

          <div className="pd-section">
            <h3>Living &amp; Utility Highlights</h3>
            <div className="kenya-utility-grid">
              <div className="kug-item">
                <span className="kug-icon"><Icon name="checkCircle" /></span>
                <div>
                  <strong>Water Supply</strong>
                  <span>{liveProp.tags?.some(t => /borehole/i.test(t)) ? "Borehole on-site + Storage" : "County Water + Storage Tanks"}</span>
                </div>
              </div>
              <div className="kug-item">
                <span className="kug-icon"><Icon name="zap" /></span>
                <div>
                  <strong>Electricity</strong>
                  <span>{liveProp.tags?.some(t => /token|kplc/i.test(t)) ? "Individual KPLC Token Meter" : "Standard KPLC Meter"}</span>
                </div>
              </div>
              <div className="kug-item">
                <span className="kug-icon"><Icon name="wifi" /></span>
                <div>
                  <strong>Internet Connectivity</strong>
                  <span>{liveProp.tags?.some(t => /wifi|fibre/i.test(t)) ? "Safaricom / Zuku Fibre Ready" : "4G/5G Wireless Coverage"}</span>
                </div>
              </div>
              <div className="kug-item">
                <span className="kug-icon"><Icon name="shield" /></span>
                <div>
                  <strong>Premises Security</strong>
                  <span>{liveProp.tags?.some(t => /security|cctv|guard/i.test(t)) ? "24/7 Guard & Perimeter Wall" : "Secure Gated Compound"}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pd-section">
            <h3>Description</h3>
            <div className="mrules"><strong>House Rules</strong>{liveProp.rules}</div>
          </div>

          <div className="pd-section">
            <h3>Listing details</h3>
            <div className="linfo-grid">
              <div><span>Listing ID</span><strong>{liveProp.id}</strong></div>
              <div><span>Landlord</span><strong>{landlord ? landlord.name : liveProp.landlordId}</strong></div>
              <div><span>Status</span><strong>{isAvailable ? "Available" : "Taken"}</strong></div>
              {isAvailable && <div><span>Availability last confirmed</span><strong>{formatAvailabilityConfirmation(liveProp.availabilityConfirmedAt)}</strong></div>}
              <div><span>Media files</span><strong>{liveProp.media?.length || 0}</strong></div>
            </div>
          </div>
        </div>

        <aside className="pd-right">
          <div className="pd-action-panel">
            <button className="bp detail-back" type="button" onClick={closeModal}>← Back to listings</button>
            <button className="bghost" type="button" onClick={() => onShare(liveProp)}><Icon name="share" /> Share link</button>
            <button className="bghost whatsapp-share-btn" type="button" onClick={shareOnWhatsApp}><Icon name="whatsapp" /> Share via WhatsApp</button>
            {!user && <button className="bghost" type="button" onClick={() => { closeModal(); setAuthModal("tenant"); }}>Login to unlock</button>}
          </div>

          {landlord && (
            <div className="pd-section">
              <h3>Landlord profile</h3>
              <div className="linfo-grid">
                <div><span>Name</span><strong>{landlord.name}</strong></div>
                <div><span>Email</span><strong>{landlord.email}</strong></div>
                <div><span>Phone</span><strong>{landlord.phone || "N/A"}</strong></div>
                <div><span>Joined</span><strong>{landlord.joined}</strong></div>
              </div>
            </div>
          )}

          {user?.role === "tenant" && !isUnlocked(liveProp.id) && (
            <div className="locked detail-locked">
              <div className="li"><Icon name="lock" /></div>
              <h4>Contact & location locked</h4>
              <p>Unlock to reveal the exact address and landlord contact info.</p>
              <button className="bunlock" type="button" onClick={() => onRequestPayment({ type: "unlock", propId: liveProp.id })}><Icon name="unlock" /> Unlock for KSh {settings.unlockFee}</button>
            </div>
          )}

          {user?.role === "tenant" && canBook && (
            <div className="pd-action-panel booking-action-panel">
              <button className="bp" type="button" onClick={onBookRequest}><Icon name="calendar" /> Request booking</button>
            </div>
          )}

          {user?.role === "tenant" && isAvailable && liveProp.approved && (
            <details className="availability-report-form">
              <summary>Report that this listing may be unavailable</summary>
              <form onSubmit={submitAvailabilityReport}>
                <label htmlFor="availability-report-reason">What happened?</label>
                <select id="availability-report-reason" value={reportReason} onChange={event => setReportReason(event.target.value)}>
                  <option value="already-rented">It appears to be rented or occupied</option>
                  <option value="landlord-unresponsive">The landlord says it is unavailable</option>
                  <option value="incorrect-details">The listing details appear incorrect</option>
                  <option value="other">Other availability concern</option>
                </select>
                <label htmlFor="availability-report-details">Additional details (optional)</label>
                <textarea
                  id="availability-report-details"
                  maxLength={500}
                  rows={3}
                  value={reportDetails}
                  onChange={event => setReportDetails(event.target.value)}
                  placeholder="Share helpful context (up to 500 characters)"
                />
                {reportError && <p className="availability-report-error" role="alert">{reportError}</p>}
                {reportSuccess && <p className="availability-report-success" role="status">{reportSuccess}</p>}
                <button className="bghost" type="submit" disabled={reportSubmitting || Boolean(reportSuccess)}>
                  {reportSubmitting ? "Sending…" : reportSuccess ? "Report submitted" : "Send report"}
                </button>
                <p className="availability-report-disclaimer">Your report helps our team review the listing. It will not mark the property as taken automatically.</p>
              </form>
            </details>
          )}
          {!user && isAvailable && liveProp.approved && (
            <p className="availability-report-signin">
              Think this listing is unavailable? <button type="button" onClick={() => setAuthModal("tenant")}>Sign in to report it</button>
            </p>
          )}

          {((user?.role === "tenant" && isUnlocked(liveProp.id)) || user?.role !== "tenant") && hasContact && (
            <div className="mcbox">
              <div className="viewing-schedule-cta">
                <button
                  type="button"
                  className="bp whatsapp-schedule-button"
                  onClick={scheduleViewingWhatsApp}
                >
                  <Icon name="whatsapp" /> Schedule Viewing via WhatsApp
                </button>
              </div>
              <h4>Contact the landlord</h4>
              <div className="cgrid">
                {liveProp.contact.phone && <a className="citem" href={`tel:${liveProp.contact.phone}`}><Icon name="phone" /> {liveProp.contact.phone}</a>}
                {liveProp.contact.email && <a className="citem" href={`mailto:${liveProp.contact.email}`}><Icon name="mail" /> {liveProp.contact.email}</a>}
                {liveProp.contact.whatsapp && <a className="citem" href={`https://wa.me/${liveProp.contact.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="message" /> WhatsApp</a>}
              </div>
              <div className="srow">
                {liveProp.contact.whatsapp && <a className="sbtn sb-wa" href={`https://wa.me/${liveProp.contact.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="whatsapp" /> WhatsApp</a>}
                {liveProp.contact.ig && <a className="sbtn sb-ig" href={`https://instagram.com/${liveProp.contact.ig}`} target="_blank" rel="noreferrer"><Icon name="instagram" /> Instagram</a>}
                {liveProp.contact.fb && <a className="sbtn sb-fb" href={`https://facebook.com/${liveProp.contact.fb}`} target="_blank" rel="noreferrer"><Icon name="facebook" /> Facebook</a>}
                {liveProp.contact.tt && <a className="sbtn sb-tt" href={`https://tiktok.com/@${liveProp.contact.tt}`} target="_blank" rel="noreferrer"><Icon name="tiktok" /> TikTok</a>}
                {liveProp.contact.tw && <a className="sbtn sb-tw" href={`https://twitter.com/${liveProp.contact.tw}`} target="_blank" rel="noreferrer"><Icon name="twitter" /> Twitter</a>}
              </div>
            </div>
          )}

          {user?.role === "tenant" && !hasContact && (
            <div className="locked detail-locked">
              <div className="li"><Icon name="info" /></div>
              <h4>No landlord contact available</h4>
              <p>This listing does not include phone or WhatsApp details yet.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
