import { useState } from "react";
import EmptyState from "../components/common/EmptyState";
import Pagination from "../components/common/Pagination";
import Icon from "../components/common/Icon";
import TenancyAgreementModal from "../components/tenancy/TenancyAgreementModal";
import { formatAvailabilityConfirmation } from "../utils/availability";
import { KES, bookingLocation, bookingStatusLabel, bookingStatusTone } from "../utils/helpers";

export default function Landlord({
  user,
  landFirstName,
  setLdTab,
  ldTab,
  myProps = [],
  myAvailable = [],
  myTaken = [],
  myBoosted = [],
  myPending = [],
  myAvailabilityDue = [],
  myListingsNeedingDetails = [],
  myBoostsExpiring = [],
  confirmAvailability,
  availabilityConfirmingId,
  beginEditProperty,
  openPropertyPayment,
  activeTenancyLoading,
  activeTenancyError,
  loadActiveLandlordBookings,
  activeLandlordBookings = [],
  renderCompletionControls,
  renderTerminationControls,
  bookingConflictId,
  landlordLoading,
  landlordError,
  landlordBookings = [],
  handleApproveBooking,
  handleRejectBooking,
  landlordBookingsPagination,
  loadLandlordBookings,
  profileForm,
  setProfileForm,
  profileSaving,
  saveProfile,
  fileRef,
  dragOv,
  setDragOv,
  handleFiles,
  pendMedia = [],
  setPendMedia,
  releaseMediaPreviews,
  editingProperty,
  setEditingProperty,
  form,
  setForm,
  formInvalid,
  setFormInvalid,
  formError,
  setFormError,
  cwarn,
  setCwarn,
  propLoading,
  addProp,
  emptyPropertyForm,
  amenityOptions = [],
  externalTenancyFor,
  externalLeaseTermEndsAt,
  externalLeaseEndLabel,
  externalDateLabel,
  currentTime,
  markTaken,
  markAvailable,
  propertyStatusUpdatingId,
  settings = {},
  deleteProp,
}) {
  const [selectedAgreementBooking, setSelectedAgreementBooking] = useState(null);

  return (
    <div className="page">
      <div className="sh">
        <div className="shey">Property Owner</div>
        <div className="shtt">Landlord Dashboard</div>
      </div>

      <div className="ldashboard-top">
        <div className="lhero-card">
          <div>
            <div className="lhero-title">Welcome back, {landFirstName}</div>
            <p>Manage your portfolio, monitor listing performance, and keep tenant leads moving.</p>
          </div>
          <div className="lhero-actions">
            <button
              type="button"
              className="bghost"
              onClick={() => {
                setLdTab("listing");
                document.getElementById("landlord-dashboard-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Icon name="plus" /> Add a listing
            </button>
            <button
              type="button"
              className="bghost"
              onClick={() => document.getElementById("landlord-active-tenancies")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <Icon name="list" /> Review active tenancies
            </button>
          </div>
        </div>

        <div className="lkpis">
          <div className="lkpi">
            <span>{myProps.length}</span>
            <strong>Listings</strong>
          </div>
          <div className="lkpi">
            <span className="lkpi-stat grn">{myAvailable.length}</span>
            <strong>Available</strong>
          </div>
          <div className="lkpi">
            <span className="lkpi-stat red">{myTaken.length}</span>
            <strong>Taken</strong>
          </div>
          <div className="lkpi">
            <span className="lkpi-stat amber">{myBoosted.length}</span>
            <strong>Boosted</strong>
          </div>
          <div className="lkpi">
            <span className="lkpi-stat pd">{myPending.length}</span>
            <strong>Pending Review</strong>
          </div>
        </div>
      </div>

      <section className="landlord-priority" aria-labelledby="landlord-priority-heading">
        <div className="landlord-priority-heading">
          <div>
            <h3 id="landlord-priority-heading">Priority actions</h3>
            <p>Stay current and make each listing easier for tenants to assess.</p>
          </div>
          <span>Availability check due every 30 days · Boost reminder within 7 days of expiry</span>
        </div>
        <div className="landlord-priority-grid">
          <article className="landlord-priority-card">
            <div className="landlord-priority-card-head">
              <div>
                <h4>Availability checks</h4>
                <strong>{myAvailabilityDue.length}</strong>
              </div>
              <Icon name="refresh" />
            </div>
            <p>Confirm available listings that have never been checked or are due for an update.</p>
            {myAvailabilityDue.length > 0 ? (
              <ul>
                {myAvailabilityDue.slice(0, 3).map(property => (
                  <li key={property.id}>
                    <span>{property.title}</span>
                    <button
                      type="button"
                      className="landlord-priority-link"
                      onClick={() => void confirmAvailability(property.id)}
                      disabled={availabilityConfirmingId === property.id}
                      aria-busy={availabilityConfirmingId === property.id}
                    >
                      {availabilityConfirmingId === property.id ? "Confirming…" : "Confirm"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="landlord-priority-empty">All approved available listings are up to date.</p>
            )}
            {myAvailabilityDue.length > 3 && (
              <p className="landlord-priority-more">And {myAvailabilityDue.length - 3} more in My Listings.</p>
            )}
          </article>

          <article className="landlord-priority-card">
            <div className="landlord-priority-card-head">
              <div>
                <h4>Complete listing details</h4>
                <strong>{myListingsNeedingDetails.length}</strong>
              </div>
              <Icon name="checkCircle" />
            </div>
            <p>Listings with short descriptions, no photos, or no estate/neighbourhood details.</p>
            {myListingsNeedingDetails.length > 0 ? (
              <ul>
                {myListingsNeedingDetails.slice(0, 3).map(({ property, missingDetails }) => (
                  <li key={property.id}>
                    <span>
                      {property.title}
                      <small>{missingDetails.join(" · ")}</small>
                    </span>
                    <button
                      type="button"
                      className="landlord-priority-link"
                      onClick={() => {
                        beginEditProperty(property);
                        document.getElementById("landlord-dashboard-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      Edit
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="landlord-priority-empty">Your listings have the key details tenants need.</p>
            )}
            {myListingsNeedingDetails.length > 3 && (
              <p className="landlord-priority-more">And {myListingsNeedingDetails.length - 3} more in My Listings.</p>
            )}
          </article>

          <article className="landlord-priority-card">
            <div className="landlord-priority-card-head">
              <div>
                <h4>Boosts ending soon</h4>
                <strong>{myBoostsExpiring.length}</strong>
              </div>
              <Icon name="star" />
            </div>
            <p>Review boosted listings with seven days or less remaining.</p>
            {myBoostsExpiring.length > 0 ? (
              <ul>
                {myBoostsExpiring.slice(0, 3).map(property => (
                  <li key={property.id}>
                    <span>
                      {property.title}
                      <small>Ends {new Date(property.featuredUntil).toLocaleDateString("en-KE")}</small>
                    </span>
                    <button
                      type="button"
                      className="landlord-priority-link"
                      onClick={() => void openPropertyPayment({ type: "boost", propId: property.id })}
                    >
                      Renew
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="landlord-priority-empty">No boosts are ending in the next seven days.</p>
            )}
            {myBoostsExpiring.length > 3 && (
              <p className="landlord-priority-more">And {myBoostsExpiring.length - 3} more in My Listings.</p>
            )}
          </article>
        </div>
      </section>

      <div id="landlord-active-tenancies" className="fcard landlord-active-tenancies landlord-section-card">
        <h3>Active Tenancies</h3>
        <p className="sub">
          Manage confirmed tenancies here. Request early termination only when needed; the tenant can agree or ask an admin to review.
        </p>
        {activeTenancyLoading && <EmptyState role="status">Loading active tenancies…</EmptyState>}
        {!activeTenancyLoading && activeTenancyError && (
          <div className="form-error" role="alert">
            Unable to load active tenancies: {activeTenancyError}
            <button type="button" className="bghost landlord-retry-button" onClick={() => void loadActiveLandlordBookings()}>
              Retry
            </button>
          </div>
        )}
        {!activeTenancyLoading && !activeTenancyError && activeLandlordBookings.length === 0 && (
          <EmptyState>No active confirmed tenancies.</EmptyState>
        )}
        {!activeTenancyLoading && !activeTenancyError && activeLandlordBookings.length > 0 && (
          <div className="landlord-bookings-list">
            {activeLandlordBookings.map(booking => (
              <div key={booking.id} className="arow landlord-active-tenancy">
                <div className="arow-icon landlord-row-icon">
                  {(booking.tenant?.firstName || "T").slice(0, 1).toUpperCase()}
                </div>
                <div className="arow-info">
                  <div className="arow-title">
                    {booking.tenant?.firstName && booking.tenant?.lastName ? `${booking.tenant.firstName} ${booking.tenant.lastName}` : "Tenant"} · {booking.property?.title || "Property"}
                  </div>
                  <div className="arow-meta">
                    Move-in {booking.moveInDate ? new Date(booking.moveInDate).toLocaleDateString("en-KE") : "N/A"} · {booking.leaseMonths || 0} month{(booking.leaseMonths || 0) === 1 ? "" : "s"}
                  </div>
                  {booking.terminationRequestStatus === "PENDING" && (
                    <div className="arow-meta" role="status">
                      Early termination request sent. Reason: {booking.terminationReason}
                    </div>
                  )}
                  {booking.terminationRequestStatus === "DISPUTED" && (
                    <div className="arow-meta" role="status">
                      The tenant disputed this request. An admin must review it; the tenancy remains active.
                    </div>
                  )}
                </div>
                <div className="arow-acts">
                  <button
                    type="button"
                    className="bghost landlord-agreement-button"
                    onClick={() => setSelectedAgreementBooking(booking)}
                    title="View Tenancy Agreement"
                  >
                    <Icon name="list" /> Agreement
                  </button>
                  {renderCompletionControls?.(booking)}
                  {renderTerminationControls?.(booking)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div id="landlord-booking-requests" className="fcard landlord-booking-requests landlord-section-card">
        <h3>Booking Requests</h3>
        <p className="sub">Manage tenant requests for properties you own.</p>
        {bookingConflictId && (
          <div className="form-error booking-conflict" role="alert">
            This property already has an approved booking. The existing booking is still active.
            <button
              type="button"
              className="bghost"
              onClick={() => document.getElementById(`booking-${bookingConflictId}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}
            >
              View its status
            </button>
          </div>
        )}
        {landlordLoading && <EmptyState role="status">Loading booking requests…</EmptyState>}
        {!landlordLoading && landlordError && <div className="form-error" role="alert">{landlordError}</div>}
        {!landlordLoading && !landlordError && landlordBookings.length === 0 && (
          <EmptyState>No booking requests yet.</EmptyState>
        )}
        {!landlordLoading && !landlordError && landlordBookings.length > 0 && (
          <div className="landlord-bookings-list">
            {landlordBookings.map(booking => (
              <div id={`booking-${booking.id}`} key={booking.id} className="arow landlord-booking-request-row">
                <div className="arow-icon landlord-row-icon">
                  {(booking.tenant?.firstName || booking.tenant?.name || "T").slice(0, 1).toUpperCase()}
                </div>
                <div className="arow-info">
                  <div className="arow-title">
                    {booking.tenant?.firstName && booking.tenant?.lastName ? `${booking.tenant.firstName} ${booking.tenant.lastName}` : booking.tenant?.name || "Tenant"} · {booking.property?.title || "Property"}
                  </div>
                  <div className="arow-meta">
                    <Icon name="mapPin" /> {bookingLocation(booking.property?.location) || "Location not available"} · Move-in {booking.moveInDate ? new Date(booking.moveInDate).toLocaleDateString("en-KE") : "N/A"} · {booking.leaseMonths || 0} month{(booking.leaseMonths || 0) === 1 ? "" : "s"}
                  </div>
                  {booking.notes && (
                    <div className="arow-meta">
                      <Icon name="briefcase" /> {booking.notes}
                    </div>
                  )}
                  {booking.terminationRequestStatus === "PENDING" && (
                    <div className="arow-meta" role="status">
                      Early termination request sent. Reason: {booking.terminationReason}
                    </div>
                  )}
                  {booking.terminationRequestStatus === "DISPUTED" && (
                    <div className="arow-meta" role="status">
                      The tenant disputed this request. An admin must review it; the tenancy remains active.
                    </div>
                  )}
                </div>
                <div className="arow-acts">
                  <span className={`sbadge ${bookingStatusTone(booking.status)}`}>
                    {bookingStatusLabel(booking.status)}
                  </span>
                  {booking.status === "PENDING" && (
                    <>
                      <button type="button" className="bapp" onClick={() => handleApproveBooking(booking.id)}>
                        Confirm arrangement · mark taken
                      </button>
                      <button type="button" className="bdel" onClick={() => handleRejectBooking(booking.id)}>
                        Reject
                      </button>
                    </>
                  )}
                  {booking.status === "APPROVED" && (
                    <span className="arow-meta">Manage this tenancy in Active Tenancies above.</span>
                  )}
                  {booking.status === "COMPLETED" && (
                    <span className="arow-meta">Booking closed. Mark the listing available when it is vacant.</span>
                  )}
                </div>
              </div>
            ))}
            <Pagination
              pagination={landlordBookingsPagination}
              loading={landlordLoading}
              onPageChange={page => void loadLandlordBookings({ page })}
              ariaLabel="Booking request pages"
              totalLabel="bookings"
              className="arow-acts landlord-pagination"
              summaryClassName="arow-meta"
            />
          </div>
        )}
      </div>

      <div id="landlord-dashboard-workspace" className="dlayout">
        <div className="dside">
          <div className="dshead">
            <div className="dav">{user.data.name[0]}</div>
            <div className="duname">{user.data.name}</div>
            <div className="durole">Property Owner</div>
          </div>
          <nav className="dsnav" aria-label="Landlord dashboard">
            {[
              ["profile", "user", "My Profile"],
              ["social", "phone", "Contact & Socials"],
              ["media", "image", "Upload Media"],
              ["listing", "plus", "Add Listing"],
              ["mylistings", "list", "My Listings"],
            ].map(([k, iconName, lb]) => (
              <button
                key={k}
                type="button"
                className={`snb${ldTab === k ? " on" : ""}`}
                aria-current={ldTab === k ? "page" : undefined}
                onClick={() => setLdTab(k)}
              >
                <Icon name={iconName} className="snbi" />
                <span>{lb}</span>
                {k === "mylistings" && myProps.length > 0 && <span className="snbc">{myProps.length}</span>}
              </button>
            ))}
          </nav>
        </div>

        <div>
          {ldTab === "profile" && (
            <form className="fcard" onSubmit={event => { event.preventDefault(); void saveProfile(); }}>
              <h3>My Profile</h3>
              <p className="sub">Your public display name on all listings.</p>
              <div className="frow">
                <div className="fg">
                  <label htmlFor="profile-first-name">First Name</label>
                  <input
                    id="profile-first-name"
                    value={profileForm.firstName}
                    onChange={e => setProfileForm({ ...profileForm, firstName: e.target.value })}
                    disabled={profileSaving}
                  />
                </div>
                <div className="fg">
                  <label htmlFor="profile-last-name">Last Name</label>
                  <input
                    id="profile-last-name"
                    value={profileForm.lastName}
                    onChange={e => setProfileForm({ ...profileForm, lastName: e.target.value })}
                    disabled={profileSaving}
                  />
                </div>
              </div>
              <div className="fg">
                <label htmlFor="profile-phone">Phone</label>
                <input
                  id="profile-phone"
                  value={profileForm.phone}
                  onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                  disabled={profileSaving}
                />
              </div>
              <button type="submit" className="bp" disabled={profileSaving} aria-busy={profileSaving}>
                {profileSaving ? "Saving profile…" : "Save Profile →"}
              </button>
            </form>
          )}

          {ldTab === "social" && (
            <form className="fcard" onSubmit={event => { event.preventDefault(); void saveProfile(); }}>
              <h3>Contact & Social Media</h3>
              <p className="sub">Shown on listings so tenants can reach you directly.</p>
              <div className="divlbl">
                <span>Phone Numbers</span>
              </div>
              <div className="frow">
                <div className="fg">
                  <label htmlFor="social-phone">Primary Phone</label>
                  <div className="inpw">
                    <span className="inpx">🇰🇪</span>
                    <input
                      id="social-phone"
                      placeholder="e.g. +254 700 000 000"
                      value={profileForm.phone}
                      onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
                <div className="fg">
                  <label htmlFor="social-whatsapp">WhatsApp</label>
                  <div className="inpw">
                    <span className="inpx"><Icon name="whatsapp" /></span>
                    <input
                      id="social-whatsapp"
                      placeholder="e.g. +254 700 000 000"
                      value={profileForm.whatsapp}
                      onChange={e => setProfileForm({ ...profileForm, whatsapp: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
              </div>
              <div className="fg">
                <label htmlFor="social-email">Email <small>(account email)</small></label>
                <div className="inpw">
                  <span className="inpx"><Icon name="mail" /></span>
                  <input id="social-email" type="email" value={user.data.email || ""} readOnly />
                </div>
              </div>
              <div className="divlbl">
                <span>Social Media</span>
              </div>
              <div className="frow">
                <div className="fg">
                  <label htmlFor="social-instagram">Instagram</label>
                  <div className="inpw">
                    <span className="inpx"><Icon name="instagram" /> @</span>
                    <input
                      id="social-instagram"
                      placeholder="username"
                      value={profileForm.ig}
                      onChange={e => setProfileForm({ ...profileForm, ig: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
                <div className="fg">
                  <label htmlFor="social-facebook">Facebook</label>
                  <div className="inpw">
                    <span className="inpx"><Icon name="facebook" /></span>
                    <input
                      id="social-facebook"
                      placeholder="username"
                      value={profileForm.fb}
                      onChange={e => setProfileForm({ ...profileForm, fb: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
              </div>
              <div className="frow">
                <div className="fg">
                  <label htmlFor="social-tiktok">TikTok</label>
                  <div className="inpw">
                    <span className="inpx"><Icon name="tiktok" /> @</span>
                    <input
                      id="social-tiktok"
                      placeholder="username"
                      value={profileForm.tt}
                      onChange={e => setProfileForm({ ...profileForm, tt: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
                <div className="fg">
                  <label htmlFor="social-twitter">X / Twitter</label>
                  <div className="inpw">
                    <span className="inpx"><Icon name="twitter" /> @</span>
                    <input
                      id="social-twitter"
                      placeholder="username"
                      value={profileForm.tw}
                      onChange={e => setProfileForm({ ...profileForm, tw: e.target.value })}
                      disabled={profileSaving}
                    />
                  </div>
                </div>
              </div>
              {(profileForm.phone || profileForm.whatsapp || profileForm.ig || profileForm.fb || profileForm.tt || profileForm.tw || user.data.email) && (
                <div className="pprev">
                  <h4>Live Preview</h4>
                  <div className="cchips">
                    {profileForm.phone && <div className="cchip"><Icon name="phone" /> {profileForm.phone}</div>}
                    {profileForm.whatsapp && <div className="cchip"><Icon name="whatsapp" /> WhatsApp</div>}
                    {user.data.email && <div className="cchip"><Icon name="mail" /> {user.data.email}</div>}
                  </div>
                  <div className="schips">
                    {profileForm.ig && <span className="sc sc-ig"><Icon name="instagram" /> @{profileForm.ig.replace(/^@/, "")}</span>}
                    {profileForm.fb && <span className="sc sc-fb"><Icon name="facebook" /> {profileForm.fb.replace(/^@/, "")}</span>}
                    {profileForm.tt && <span className="sc sc-tt"><Icon name="tiktok" /> @{profileForm.tt.replace(/^@/, "")}</span>}
                    {profileForm.tw && <span className="sc sc-tw"><Icon name="twitter" /> @{profileForm.tw.replace(/^@/, "")}</span>}
                  </div>
                </div>
              )}
              <button type="submit" className="bp" disabled={profileSaving} aria-busy={profileSaving}>
                {profileSaving ? "Saving contact details…" : "Save Contact Details →"}
              </button>
            </form>
          )}

          {ldTab === "media" && (
            <div className="fcard">
              <h3>Upload Photos & Videos</h3>
              <p className="sub">
                Photos and videos are optimized automatically when you save the listing. Upload up to 20 files, maximum 50 MB each.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                multiple
                className="sr-only-file"
                onChange={e => {
                  handleFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <div
                className={`upzone${dragOv ? " ov" : ""}`}
                role="button"
                tabIndex={0}
                aria-label="Choose photos and videos to upload"
                onClick={() => fileRef.current.click()}
                onKeyDown={event => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    fileRef.current.click();
                  }
                }}
                onDragOver={e => {
                  e.preventDefault();
                  setDragOv(true);
                }}
                onDragLeave={() => setDragOv(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragOv(false);
                  handleFiles(e.dataTransfer.files);
                }}
              >
                <div className="upicon"><Icon name="image" /></div>
                <h4>Drag & Drop or Click to Upload</h4>
                <p>Photos and short video tours</p>
                <div className="uptypes">
                  {["JPG", "PNG", "WEBP", "AVIF", "MP4", "WEBM", "MOV", "Max 50MB"].map(t => (
                    <span key={t} className="utb">{t}</span>
                  ))}
                </div>
              </div>
              {pendMedia.length > 0 && (
                <>
                  <div className="media-summary-row">
                    <p>
                      {pendMedia.length} file{pendMedia.length > 1 ? "s" : ""}{" "}
                      {pendMedia.some(item => item.file) ? "ready to upload" : "uploaded"}
                    </p>
                    <button
                      type="button"
                      className="media-clear-button"
                      onClick={() => {
                        releaseMediaPreviews(pendMedia);
                        setPendMedia([]);
                      }}
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="mgrid">
                    {pendMedia.map((m, i) => (
                      <div key={i} className="mitem">
                        {m.type === "image" ? <img src={m.url} alt="" /> : <video src={m.url} muted loop />}
                        <button
                          type="button"
                          className="mrm"
                          aria-label={`Remove uploaded media ${i + 1}`}
                          onClick={() => {
                            releaseMediaPreviews([m]);
                            setPendMedia(l => l.filter((_, j) => j !== i));
                          }}
                        >
                          ✕
                        </button>
                        <span className="mtlbl">{m.type === "video" ? <Icon name="camera" /> : <Icon name="image" />}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {ldTab === "listing" && (
            <form className="fcard" onSubmit={event => { event.preventDefault(); void addProp(); }}>
              <h3>{editingProperty ? "Edit Listing" : "Add New Listing"}</h3>
              <p className="sub">
                Free to post. New listings are reviewed before going live. {pendMedia.length > 0 && `${pendMedia.length} media file(s) ready.`}
              </p>
              {formError && <div className="form-error" role="alert">{formError}</div>}
              {cwarn && (
                <div className="cwarn">
                  <p>⚠️ Your content contains inappropriate language. Please revise before submitting.</p>
                </div>
              )}
              <div className="frow">
                <div className={`fg${formInvalid.title ? " invalid" : ""}`}>
                  <label htmlFor="listing-title">Property Title *</label>
                  <input
                    id="listing-title"
                    placeholder="e.g. 2 Bedroom in Westlands"
                    value={form.title}
                    onChange={e => {
                      setForm({ ...form, title: e.target.value });
                      setCwarn(false);
                      setFormInvalid({ ...formInvalid, title: false });
                      setFormError("");
                    }}
                    disabled={propLoading}
                    aria-invalid={Boolean(formInvalid.title)}
                  />
                </div>
                <div className={`fg${formInvalid.location ? " invalid" : ""}`}>
                  <label htmlFor="listing-location">Location *</label>
                  <input
                    id="listing-location"
                    placeholder="Westlands, Nairobi"
                    value={form.location}
                    onChange={e => {
                      setForm({ ...form, location: e.target.value });
                      setFormInvalid({ ...formInvalid, location: false });
                      setFormError("");
                    }}
                    disabled={propLoading}
                    aria-invalid={Boolean(formInvalid.location)}
                  />
                </div>
              </div>
              <div className="frow">
                <div className={`fg${formInvalid.rent ? " invalid" : ""}`}>
                  <label htmlFor="listing-rent">Monthly Rent (KES) *</label>
                  <input
                    id="listing-rent"
                    type="number"
                    placeholder="25000"
                    value={form.rent}
                    onChange={e => {
                      setForm({ ...form, rent: e.target.value });
                      setFormInvalid({ ...formInvalid, rent: false });
                      setFormError("");
                    }}
                    disabled={propLoading}
                    aria-invalid={Boolean(formInvalid.rent)}
                  />
                </div>
                <div className="fg">
                  <label htmlFor="listing-type">Property Type</label>
                  <select
                    id="listing-type"
                    value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value })}
                    disabled={propLoading}
                  >
                    {["Bedsitter", "Room", "Apartment", "House", "Penthouse"].map(t => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="fg">
                <label htmlFor="listing-rooms">Bedrooms & Facilities</label>
                <input
                  id="listing-rooms"
                  placeholder="2 Bed · 1 Bath · DSQ"
                  value={form.rooms}
                  onChange={e => setForm({ ...form, rooms: e.target.value })}
                  disabled={propLoading}
                />
              </div>
              <fieldset className="listing-amenities" disabled={propLoading}>
                <legend>Property amenities</legend>
                <p>Select the features available at this property.</p>
                <div className="listing-amenity-options">
                  {amenityOptions.map(([key, label]) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={Boolean(form.amenities?.[key])}
                        onChange={event => setForm(current => ({
                          ...current,
                          amenities: { ...current.amenities, [key]: event.target.checked },
                        }))}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="fg">
                <label htmlFor="listing-rules">House Rules</label>
                <textarea
                  id="listing-rules"
                  placeholder="No pets. 2 months deposit."
                  value={form.rules}
                  onChange={e => {
                    setForm({ ...form, rules: e.target.value });
                    setCwarn(false);
                  }}
                  disabled={propLoading}
                />
              </div>
              {pendMedia.length > 0 && (
                <div className="pending-media-preview">
                  {pendMedia.slice(0, 5).map((m, i) => (
                    <div key={i} className="pending-media-thumbnail">
                      {m.type === "image" ? <img src={m.url} alt="" /> : <video src={m.url} muted />}
                    </div>
                  ))}
                  {pendMedia.length > 5 && (
                    <div className="pending-media-overflow">
                      +{pendMedia.length - 5}
                    </div>
                  )}
                </div>
              )}
              <div className="listing-submit-row">
                <button
                  type="submit"
                  className="bp listing-submit-button"
                  disabled={propLoading}
                  aria-busy={propLoading}
                >
                  {propLoading ? pendMedia.some(item => item.file) ? "Uploading media & saving…" : "Saving…" : editingProperty ? "Save Listing →" : "Post Listing Free →"}
                </button>
                {editingProperty && (
                  <button
                    type="button"
                    className="bghost"
                    onClick={() => {
                      releaseMediaPreviews(pendMedia);
                      setEditingProperty(null);
                      setForm(emptyPropertyForm());
                      setPendMedia([]);
                    }}
                    disabled={propLoading}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          {ldTab === "mylistings" && (
            <div className="fcard">
              <h3>My Listings</h3>
              <p className="sub">{myProps.length} listing{myProps.length !== 1 ? "s" : ""}.</p>
              {myProps.length === 0 && (
                <p className="landlord-empty-message">
                  No listings yet. Go to Add Listing.
                </p>
              )}
              {myProps.map(p => {
                const externalTenancy = externalTenancyFor(p);
                const externalTermEnd = externalLeaseTermEndsAt(externalTenancy);
                const canConfirmExternalVacancy = Boolean(externalTermEnd && currentTime >= externalTermEnd.getTime());
                return (
                  <div key={p.id} className="lrow">
                    <div className="lclr" style={{ background: p.color }}>{p.initials}</div>
                    <div className="linfo">
                      <div className="ltitle">{p.title}</div>
                      <div className="lmeta">
                        <Icon name="mapPin" /> {p.location} · {p.type} · {p.media?.length || 0} media{p.approved === false ? " · ⏳ Pending" : ""}
                      </div>
                      {p.approved && (
                        <div className="lmeta">
                          Availability last confirmed: {formatAvailabilityConfirmation(p.availabilityConfirmedAt)}
                        </div>
                      )}
                      {externalTenancy && (
                        <div className="lmeta">
                          External tenant: {externalTenancy.tenantName} · Move-in {externalDateLabel(externalTenancy.moveInDate)} · {externalTenancy.leaseMonths} month{externalTenancy.leaseMonths === 1 ? "" : "s"} · lease through {externalLeaseEndLabel(externalTenancy)}
                        </div>
                      )}
                      {p.status === "taken" && !externalTenancy && (
                        <div className="lmeta">
                          Manage HABITATIONVIEW CONNECT tenancies through Booking Requests. If there is no active booking, record the existing external tenancy here.
                        </div>
                      )}
                    </div>
                    <div className="lacts">
                      <div className="lstatus-group">
                        <span className={`sbadge sb-${p.status === "available" ? "av" : p.status === "pending" ? "pd" : "tk"}`}>
                          {p.status === "available" ? "✓ Available" : p.status === "pending" ? "⏳ Pending" : p.status === "hidden" ? "Hidden" : "Occupied"}
                        </span>
                        {p.approved === false && <span className="sbadge sb-pd">⏳ Pending</span>}
                        {p.boosted && <span className="sbadge sb-bo"><Icon name="star" /> Boosted</span>}
                      </div>
                      <div className="lrent">{KES(p.rent)}</div>
                      {p.approved && p.status === "available" && (
                        <>
                          <button
                            type="button"
                            className="bghost"
                            onClick={() => void confirmAvailability(p.id)}
                            disabled={availabilityConfirmingId === p.id}
                            aria-busy={availabilityConfirmingId === p.id}
                          >
                            {availabilityConfirmingId === p.id ? "Confirming…" : "Confirm available"}
                          </button>
                          <button
                            type="button"
                            className="bghost"
                            onClick={() => markTaken(p.id)}
                            disabled={propertyStatusUpdatingId === p.id}
                          >
                            Record external tenancy
                          </button>
                        </>
                      )}
                      {p.approved && p.status === "taken" && externalTenancy && (
                        <button
                          type="button"
                          className="bghost"
                          onClick={() => markAvailable(p.id)}
                          disabled={!canConfirmExternalVacancy || propertyStatusUpdatingId === p.id}
                          title={!canConfirmExternalVacancy ? `Available after ${externalLeaseEndLabel(externalTenancy)}` : undefined}
                        >
                          {propertyStatusUpdatingId === p.id
                            ? "Updating…"
                            : canConfirmExternalVacancy
                              ? "Confirm vacant & mark available"
                              : `Available after ${externalLeaseEndLabel(externalTenancy)}`}
                        </button>
                      )}
                      {p.approved && p.status === "taken" && !externalTenancy && (
                        <button
                          type="button"
                          className="bghost"
                          onClick={() => markTaken(p.id)}
                          disabled={propertyStatusUpdatingId === p.id}
                        >
                          Record external tenancy
                        </button>
                      )}
                      {p.approved && p.status === "available" && !p.boosted && (
                        <button
                          type="button"
                          className="bboost"
                          onClick={() => void openPropertyPayment({ type: "boost", propId: p.id })}
                        >
                          Boost listing · KSh {settings.boostFee}
                        </button>
                      )}
                      <button type="button" className="bghost" onClick={() => beginEditProperty(p)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="bdel"
                        aria-label={`Delete listing: ${p.title}`}
                        onClick={() => deleteProp(p.id)}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {selectedAgreementBooking && (
        <TenancyAgreementModal
          booking={selectedAgreementBooking}
          onClose={() => setSelectedAgreementBooking(null)}
        />
      )}
    </div>
  );
}

