import Icon from "../components/common/Icon";
import EmptyState from "../components/common/EmptyState";
import Pagination from "../components/common/Pagination";
import AdminActivityLog from "../components/admin/AdminActivityLog";
import AdminAvailabilityReports from "../components/admin/AdminAvailabilityReports";
import AdminListingQualityReview from "../components/admin/AdminListingQualityReview";
import { KES, bookingStatusLabel } from "../utils/helpers";

export default function Admin({
  user,
  setAuthModal,
  adTab,
  setAdTab,
  propertiesLoading,
  propertiesError,
  adminPropertyStats,
  adminUsersLoading,
  adminUsersError = null,
  adminUserCounts,
  adminPropertyStatusReady,
  adminPropertySetComplete,
  flagged,
  pending,
  taken,
  activeAnns,
  props: listings,
  landlords,
  tenants,
  anns,
  setAnns,
  approveProp,
  flagProp,
  deleteProp,
  externalTenancyFor,
  externalLeaseEndLabel,
  resolveLegacyOccupancy,
  propertyStatusUpdatingId,
  toggleAdminUserStatus,
  deleteAdminUser,
  setConfModal,
  annF,
  setAnnF,
  postAnn,
  annLoading,
  admFileRef,
  handleFiles,
  admMedia,
  setAdmMedia,
  admListF,
  setAdmListF,
  adminPostListing,
  adminListingLoading,
  settings,
  setSettings,
  bannedWords = [],
  msg,
  openProperty,
  updatePropertyStatusApi,
  refreshProperties,
  adminBookings = [],
  adminBookingsLoading = false,
  adminBookingsError = null,
  adminBookingsPagination = null,
  loadAdminBookings,
  completionLoadingId = null,
  requestResolveBooking,
  requestResolveEarlyTermination,
  requestCloseTestBooking,
  requestMarkTestBooking,
}) {
  if (!user || user.role !== "admin") {
    return (
      <div className="page access-required-page">
        <h2>
          Admin Access Required
        </h2>
        <p>
          Restricted to platform administrators only.
        </p>
        <button className="bp" onClick={() => setAuthModal("admin")}>
          Admin Login →
        </button>
      </div>
    );
  }

  const adminNavItems = [
    ["overview", "barChart", "Overview"],
    ["listings", "home", "All Listings", propertiesLoading || propertiesError ? null : adminPropertyStats.total],
    ["flagged", "flag", "Flagged", adminPropertyStatusReady ? flagged.length : null],
    ["pending", "clock", "Pending", adminPropertyStatusReady ? pending.length : null],
    ["verify", "checkCircle", "Verify Taken", adminPropertyStatusReady ? taken.length : null],
    ["availability-reports", "bell", "Availability Reports"],
    ["quality-review", "sliders", "Listing Quality Review"],
    ["test-bookings", "refresh", "Test Bookings"],
    ["users", "users", "Users", adminUsersLoading ? null : adminUserCounts.total],
    ["announce", "message", "Announcements", activeAnns.length],
    ["post", "plus", "Post New Listing"],
    ["settings", "settings", "Site Settings"],
    ["activity", "list", "Activity Log"],
  ];

  return (
    <div className="admin-wrap">
      <div className="admin-topbar">
        <Icon name="settings" />
        <div>
          <div className="atb-title">HABITATIONVIEW CONNECT 💫 — Admin Control Centre</div>
          <div className="atb-sub">Full control over listings, users, content & site settings.</div>
          <div className="admin-topbar-summary">
            <span className="admin-pill">{propertiesLoading || propertiesError ? "—" : adminPropertyStats.total} Listings</span>
            <span className="admin-pill">{adminUsersLoading ? "—" : adminUserCounts.total} Users</span>
            <span className="admin-pill">{adminPropertyStats.pending ?? "—"} Pending</span>
            <span className="admin-pill">{adminPropertyStats.hidden ?? "—"} Hidden</span>
          </div>
        </div>
      </div>

      <div className="admin-page">
        <div className="dlayout">
          <div className="dside adm">
            <div className="dshead adm">
              <div className="dav adm">A</div>
              <div className="duname admin-profile-name">Administrator</div>
              <div className="durole adm">Super Admin · Full Access</div>
            </div>
            <nav className="dsnav" aria-label="Admin dashboard">
              {adminNavItems.map(([k, icName, lb, cnt]) => (
                <button
                  key={k}
                  type="button"
                  className={`snb${adTab === k ? " on" : ""}`}
                  aria-current={adTab === k ? "page" : undefined}
                  onClick={() => setAdTab(k)}
                >
                  <span className="snbi"><Icon name={icName} /></span>
                  {lb}
                  {cnt != null && <span className="snbc">{cnt}</span>}
                </button>
              ))}
            </nav>
          </div>

          <div>
            {/* OVERVIEW */}
            {adTab === "overview" && (
              <div className="atab">
                <h3>Platform Overview</h3>
                <p className="sub">Live snapshot of HABITATIONVIEW CONNECT 💫.</p>
                <div className="admin-summary-grid">
                  <div className="admin-summary-card">
                    <div className="admin-card-title">Platform health</div>
                    <div className="admin-card-value">{propertiesLoading ? "Loading…" : `${adminPropertyStats.total} listings`}</div>
                    <div className="admin-card-meta">{propertiesLoading ? "Loading listing status…" : `${adminPropertyStats.pending ?? "—"} pending review · ${adminPropertyStats.hidden ?? "—"} hidden`}</div>
                  </div>
                  <div className="admin-summary-card">
                    <div className="admin-card-title">User base</div>
                    <div className="admin-card-value">{adminUsersLoading ? "Loading…" : `${adminUserCounts.total} users`}</div>
                    <div className="admin-card-meta">{adminUsersLoading ? "Loading user counts…" : `${adminUserCounts.landlords} landlords · ${adminUserCounts.tenants} tenants`}</div>
                  </div>
                  <div className="admin-summary-card">
                    <div className="admin-card-title">Content trust</div>
                    <div className="admin-card-value">{activeAnns.length} announcements</div>
                    <div className="admin-card-meta">{adminPropertyStatusReady ? `${taken.length} taken units need verification` : "Listing status is loading"}</div>
                  </div>
                </div>

                <div className="admin-quick-actions">
                  <button className="bboost" onClick={() => setAdTab("post")}><Icon name="plus" /> Create Listing</button>
                  <button className="bapp" onClick={() => setAdTab("pending")}><Icon name="clock" /> Review Pending</button>
                  <button className="bban" onClick={() => setAdTab("flagged")}><Icon name="flag" /> Review Flagged</button>
                </div>

                <div className="akpis">
                  <div className="akpi"><div className="akpi-icon"><Icon name="home" /></div><div className="akpi-val">{propertiesLoading ? "—" : adminPropertyStats.total}</div><div className="akpi-lbl">Total Listings</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="checkCircle" /></div><div className="akpi-val grn">{adminPropertyStats.available ?? "—"}</div><div className="akpi-lbl">Available</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="eyeOff" /></div><div className="akpi-val red">{adminPropertyStats.occupied ?? "—"}</div><div className="akpi-lbl">Taken</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="star" /></div><div className="akpi-val">{propertiesLoading || propertiesError ? "—" : listings.filter(p => p.boosted).length}</div><div className="akpi-lbl">Boosted</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="flag" /></div><div className="akpi-val red">{adminPropertyStats.hidden ?? "—"}</div><div className="akpi-lbl">Hidden</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="briefcase" /></div><div className="akpi-val blu">{adminUsersLoading ? "—" : adminUserCounts.landlords}</div><div className="akpi-lbl">Landlords</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="user" /></div><div className="akpi-val blu">{adminUsersLoading ? "—" : adminUserCounts.tenants}</div><div className="akpi-lbl">Tenants</div></div>
                  <div className="akpi"><div className="akpi-icon"><Icon name="message" /></div><div className="akpi-val">{activeAnns.length}</div><div className="akpi-lbl">Announcements</div></div>
                </div>
              </div>
            )}

            {/* ALL LISTINGS */}
            {adTab === "listings" && (
              <div className="atab">
                <h3>All Listings</h3>
                <p className="sub">Approve, flag, or delete any listing on the platform.</p>
                {propertiesLoading && <EmptyState role="status">Loading listings…</EmptyState>}
                {adminPropertyStatusReady && listings.length === 0 && <EmptyState>No listings yet.</EmptyState>}
                {listings.map(p => (
                  <div key={p.id} className="arow">
                    <div className="arow-icon" style={{ background: p.color }}>{p.initials}</div>
                    <div className="arow-info">
                      <div className="arow-title">{p.title}</div>
                      <div className="arow-meta">📍 {p.location} · {p.type} · {KES(p.rent)}/mo · LandlordID: {p.landlordId}</div>
                    </div>
                    <div className="arow-acts">
                      <span className={`sbadge sb-${p.status === "available" ? "av" : "tk"}`}>{p.status}</span>
                      {p.flagged && <span className="sbadge sb-fl">🚩 Flagged</span>}
                      {p.approved === false && <span className="sbadge sb-pd">⏳ Pending</span>}
                      {p.boosted && <span className="sbadge sb-bo">⭐ Boosted</span>}
                      {p.approved === false && <button className="bapp" onClick={() => approveProp(p.id)}>✓ Approve</button>}
                      {!p.flagged && <button className="bban" onClick={() => flagProp(p.id)}>🚩 Flag</button>}
                      {p.flagged && <button className="bapp" onClick={() => approveProp(p.id)}>↩ Restore</button>}
                      <button className="bdel" onClick={() => deleteProp(p.id)}>🗑 Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* FLAGGED */}
            {adTab === "flagged" && (
              <div className="atab">
                <h3>Flagged Content</h3>
                <p className="sub">Listings detected or manually flagged for inappropriate content.</p>
                {propertiesLoading && <EmptyState role="status">Loading listings…</EmptyState>}
                {!propertiesLoading && !propertiesError && !adminPropertySetComplete && <EmptyState role="status">Some listings are still loading. Flagged status cannot be confirmed yet.</EmptyState>}
                {adminPropertyStatusReady && flagged.length === 0 && <EmptyState>✅ No flagged content. Platform is clean.</EmptyState>}
                {flagged.map(p => (
                  <div key={p.id} className="arow" style={{ borderLeft: "3px solid #dc2626" }}>
                    <div className="arow-icon" style={{ background: p.color }}>{p.initials}</div>
                    <div className="arow-info">
                      <div className="arow-title">{p.title}</div>
                      <div className="arow-meta">📍 {p.location} · Landlord: {p.landlordId}</div>
                    </div>
                    <div className="arow-acts">
                      <span className="sbadge sb-fl">🚩 Flagged</span>
                      <button className="bapp" onClick={() => approveProp(p.id)}>✓ Restore</button>
                      <button className="bdel" onClick={() => deleteProp(p.id)}>🗑 Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PENDING */}
            {adTab === "pending" && (
              <div className="atab">
                <h3>Pending Approval</h3>
                <p className="sub">Listings awaiting admin review before going live.</p>
                {propertiesLoading && <EmptyState role="status">Loading listings…</EmptyState>}
                {!propertiesLoading && !propertiesError && !adminPropertySetComplete && <EmptyState role="status">Some listings are still loading. Pending status cannot be confirmed yet.</EmptyState>}
                {adminPropertyStatusReady && pending.length === 0 && <EmptyState>✅ No listings awaiting approval.</EmptyState>}
                {pending.map(p => (
                  <div key={p.id} className="arow" style={{ borderLeft: "3px solid var(--amber, #C4991A)" }}>
                    <div className="arow-icon" style={{ background: p.color }}>{p.initials}</div>
                    <div className="arow-info">
                      <div className="arow-title">{p.title}</div>
                      <div className="arow-meta">📍 {p.location} · {p.type} · {KES(p.rent)}/mo</div>
                    </div>
                    <div className="arow-acts">
                      <span className="sbadge sb-pd">⏳ Pending</span>
                      <button className="bapp" onClick={() => approveProp(p.id)}>✓ Approve</button>
                      <button className="bdel" onClick={() => deleteProp(p.id)}>🗑 Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* VERIFY TAKEN */}
            {adTab === "verify" && (
              <div className="atab">
                <h3>Verify Taken Listings</h3>
                <p className="sub">Admin is the final authority. Verifying confirms a listing is off-market.</p>
                {propertiesLoading && <EmptyState role="status">Loading listings…</EmptyState>}
                {!propertiesLoading && !propertiesError && !adminPropertySetComplete && <EmptyState role="status">Some listings are still loading. Taken status cannot be confirmed yet.</EmptyState>}
                {adminPropertyStatusReady && taken.length === 0 && <EmptyState>No listings marked as taken yet.</EmptyState>}
                {taken.map(p => (
                  <div key={p.id} className="arow" style={{ borderLeft: "3px solid #dc2626" }}>
                    <div className="arow-icon" style={{ background: p.color }}>{p.initials}</div>
                    <div className="arow-info">
                      <div className="arow-title">{p.title}</div>
                      <div className="arow-meta">📍 {p.location} · Occupied; availability follows its active booking or external tenancy.</div>
                      {externalTenancyFor(p) && (
                        <div className="arow-meta">External tenant: {externalTenancyFor(p).tenantName} · Lease through {externalLeaseEndLabel(externalTenancyFor(p))}</div>
                      )}
                    </div>
                    <div className="arow-acts">
                      <span className="sbadge sb-tk">⊘ Taken</span>
                      {!externalTenancyFor(p) && (
                        <button
                          className="bghost"
                          onClick={() => resolveLegacyOccupancy(p.id)}
                          disabled={propertyStatusUpdatingId === p.id}
                        >
                          Resolve legacy status
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* USERS */}
            {adTab === "users" && (
              <div className="atab">
                <h3>Manage Users</h3>
                <p className="sub">Review, activate, deactivate, or remove users from the platform.</p>
                {adminUsersLoading && <EmptyState role="status">Loading users…</EmptyState>}
                {!adminUsersLoading && adminUsersError && <div className="form-error" role="alert">{adminUsersError}</div>}
                {!adminUsersLoading && !adminUsersError && landlords.length === 0 && tenants.length === 0 && (
                  <EmptyState>No users found.</EmptyState>
                )}
                {!adminUsersLoading && !adminUsersError && landlords.length > 0 && (
                  <>
                    <div className="divlbl"><span className="admin-section-label">Landlords ({adminUserCounts.landlords})</span></div>
                    {landlords.map(l => (
                      <div key={l.id} className="arow">
                        <div className="dav admin-user-avatar landlord-avatar">
                          {(l.name || "U").charAt(0).toUpperCase()}
                        </div>
                        <div className="arow-info"><div className="arow-title">{l.name}</div><div className="arow-meta">{l.email} · Joined {l.joined}</div></div>
                        <div className="arow-acts">
                          {!l.isActive && <span className="sbadge sb-bn">🚫 Inactive</span>}
                          <button
                            className={l.isActive ? "bban" : "bapp"}
                            onClick={() => setConfModal({
                              type: "ban",
                              title: l.isActive ? "Deactivate User" : "Activate User",
                              msg2: l.isActive ? `Deactivate ${l.name}? This will revoke their login access.` : `Restore access for ${l.name}?`,
                              onConfirm: () => toggleAdminUserStatus(l),
                            })}
                          >
                            {l.isActive ? "🚫 Deactivate" : "↩ Activate"}
                          </button>
                          <button
                            className="bdel"
                            onClick={() => setConfModal({
                              type: "delete",
                              title: "Delete User",
                              msg2: `Delete ${l.name}? This action is permanent and protected by backend rules.`,
                              onConfirm: () => deleteAdminUser(l),
                            })}
                          >
                            🗑 Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
                {!adminUsersLoading && !adminUsersError && tenants.length > 0 && (
                  <>
                    <div className="divlbl admin-section-group"><span className="admin-section-label">Tenants ({adminUserCounts.tenants})</span></div>
                    {tenants.map(t => (
                      <div key={t.id} className="arow">
                        <div className="dav admin-user-avatar tenant-avatar">
                          {(t.name || "U").charAt(0).toUpperCase()}
                        </div>
                        <div className="arow-info"><div className="arow-title">{t.name}</div><div className="arow-meta">{t.email} · Joined {t.joined}</div></div>
                        <div className="arow-acts">
                          {!t.isActive && <span className="sbadge sb-bn">🚫 Inactive</span>}
                          <button
                            className={t.isActive ? "bban" : "bapp"}
                            onClick={() => setConfModal({
                              type: "ban",
                              title: t.isActive ? "Deactivate User" : "Activate User",
                              msg2: t.isActive ? `Deactivate ${t.name}? This will revoke their login access.` : `Restore access for ${t.name}?`,
                              onConfirm: () => toggleAdminUserStatus(t),
                            })}
                          >
                            {t.isActive ? "🚫 Deactivate" : "↩ Activate"}
                          </button>
                          <button
                            className="bdel"
                            onClick={() => setConfModal({
                              type: "delete",
                              title: "Delete User",
                              msg2: `Delete ${t.name}? This action is permanent and protected by backend rules.`,
                              onConfirm: () => deleteAdminUser(t),
                            })}
                          >
                            🗑 Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            {/* TEST BOOKINGS & AVAILABILITY */}
            {adTab === "test-bookings" && (
              <div className="atab">
                <h3>Booking & Availability Administration</h3>
                <p className="sub">Requests do not reserve a property. A landlord confirmation marks it taken; rent and deposits stay between landlord and tenant. Resolve disputed availability here when needed.</p>
                <button className="bghost" type="button" onClick={() => void loadAdminBookings(adminBookingsPagination?.page || 1)} disabled={adminBookingsLoading}>
                  {adminBookingsLoading ? "Loading…" : "Refresh bookings"}
                </button>
                {adminBookingsError && <div className="form-error" role="alert">{adminBookingsError}</div>}
                {adminBookingsLoading && <EmptyState role="status">Loading bookings…</EmptyState>}
                {!adminBookingsLoading && !adminBookingsError && adminBookings.length === 0 && <EmptyState>No bookings found.</EmptyState>}
                {!adminBookingsLoading && adminBookings.map(booking => (
                  <div key={booking.id} className="arow">
                    <div className="arow-info">
                      <div className="arow-title">{booking.property?.title || "Property booking"}</div>
                      <div className="arow-meta">Booking {booking.id} · {bookingStatusLabel(booking.status)}</div>
                      {booking.terminationRequestStatus === "DISPUTED" && (
                        <div className="arow-meta">Early termination dispute · Reason: {booking.terminationReason}</div>
                      )}
                      {booking.isTestData && <div className="arow-meta">Explicitly marked as test data</div>}
                    </div>
                    <div className="arow-acts">
                      {booking.status === "APPROVED" && !["PENDING", "DISPUTED"].includes(booking.terminationRequestStatus) && (
                        <button className="bban" onClick={() => requestResolveBooking(booking)}>Resolve booking</button>
                      )}
                      {booking.status === "APPROVED" && booking.terminationRequestStatus === "DISPUTED" && (
                        <>
                          <button className="bdel" disabled={completionLoadingId === booking.id} onClick={() => requestResolveEarlyTermination(booking, "END_TENANCY")}>End tenancy</button>
                          <button className="bapp" disabled={completionLoadingId === booking.id} onClick={() => requestResolveEarlyTermination(booking, "KEEP_ACTIVE")}>Keep active</button>
                        </>
                      )}
                      {booking.isTestData
                        ? <button className="bdel" disabled={booking.status !== "PENDING" && booking.status !== "APPROVED"} onClick={() => requestCloseTestBooking(booking)}>Close test booking</button>
                        : <button className="bapp" disabled={booking.status === "COMPLETED"} onClick={() => requestMarkTestBooking(booking)}>Mark as test data</button>}
                    </div>
                  </div>
                ))}
                <Pagination
                  pagination={adminBookingsPagination}
                  loading={adminBookingsLoading}
                  onPageChange={page => void loadAdminBookings(page)}
                  ariaLabel="Booking pages"
                  totalLabel="bookings"
                  className="arow-acts admin-pagination"
                  summaryClassName="arow-meta"
                />
              </div>
            )}

            {/* ANNOUNCEMENTS */}
            {adTab === "announce" && (
              <div className="atab">
                <h3>Announcements & Banners</h3>
                <p className="sub">Platform-wide notices shown to all users on every page.</p>
                <form onSubmit={event => { event.preventDefault(); void postAnn(); }}>
                  <div className="divlbl"><span className="admin-section-label">New Announcement</span></div>
                  <div className="fg admin-fg"><label htmlFor="announcement-title">Title</label><input id="announcement-title" placeholder="e.g. New listings in Kisumu!" value={annF.title} onChange={e => setAnnF({ ...annF, title: e.target.value })} /></div>
                  <div className="fg admin-fg"><label htmlFor="announcement-message">Message</label><textarea id="announcement-message" placeholder="Full announcement text..." value={annF.body} onChange={e => setAnnF({ ...annF, body: e.target.value })} /></div>
                  <div className="admin-type-section">
                    <div className="admin-type-label">Type</div>
                    <div className="ann-type-row" role="group" aria-label="Announcement type">
                      {["success", "info", "warning"].map(t => (
                        <button key={t} type="button" aria-pressed={annF.type === t} className={`attbtn ${t}${annF.type === t ? " sel" : ""}`} onClick={() => setAnnF({ ...annF, type: t })}>
                          {t === "success" ? "🎉 News" : t === "info" ? "📢 Info" : "⚠️ Warning"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button type="submit" className="bp admin-accent-button admin-publish-button" disabled={annLoading}>
                    {annLoading ? "Publishing…" : "📢 Publish Announcement"}
                  </button>
                </form>
                <div className="divlbl"><span className="admin-section-label">Active ({activeAnns.length})</span></div>
                {anns.length === 0 && <EmptyState>No announcements yet.</EmptyState>}
                {anns.map(a => (
                  <div key={a.id} className="arow">
                    <div className="announcement-icon">{a.type === "success" ? "🎉" : a.type === "info" ? "📢" : "⚠️"}</div>
                    <div className="arow-info"><div className="arow-title">{a.title}</div><div className="arow-meta">{a.body.slice(0, 60)}… · {a.date}</div></div>
                    <div className="arow-acts">
                      <span className={`sbadge ${a.active ? "sb-bo" : "sb-tk"}`}>{a.active ? "Live" : "Hidden"}</span>
                      <button className={a.active ? "bban" : "bapp"} onClick={() => { setAnns(l => l.map(x => x.id === a.id ? { ...x, active: !x.active } : x)); msg(a.active ? "Announcement hidden." : "Restored.", "info"); }}>{a.active ? "Hide" : "Show"}</button>
                      <button type="button" className="bdel" aria-label={`Delete announcement: ${a.title}`} onClick={() => { setAnns(l => l.filter(x => x.id !== a.id)); msg("Deleted.", "warn"); }}>🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* POST NEW LISTING */}
            {adTab === "post" && (
              <div className="atab">
                <h3>Post New Listing</h3>
                <p className="sub">Admin listings are auto-approved and boosted to the top.</p>
                <form onSubmit={event => { event.preventDefault(); void adminPostListing(); }}>
                  <input ref={admFileRef} type="file" accept="image/*,video/*" multiple className="sr-only-file" onChange={e => handleFiles(e.target.files, setAdmMedia)} />
                  <div className="frow">
                    <div className="fg admin-fg"><label htmlFor="admin-listing-title">Title *</label><input id="admin-listing-title" placeholder="Premium 3BR in Kilimani" value={admListF.title} onChange={e => setAdmListF({ ...admListF, title: e.target.value })} /></div>
                    <div className="fg admin-fg"><label htmlFor="admin-listing-location">Location *</label><input id="admin-listing-location" placeholder="Kilimani, Nairobi" value={admListF.location} onChange={e => setAdmListF({ ...admListF, location: e.target.value })} /></div>
                  </div>
                  <div className="frow">
                    <div className="fg admin-fg"><label htmlFor="admin-listing-rent">Monthly Rent (KES) *</label><input id="admin-listing-rent" type="number" placeholder="30000" value={admListF.rent} onChange={e => setAdmListF({ ...admListF, rent: e.target.value })} /></div>
                    <div className="fg admin-fg"><label htmlFor="admin-listing-type">Type</label>
                      <select id="admin-listing-type" value={admListF.type} onChange={e => setAdmListF({ ...admListF, type: e.target.value })}>
                        {["Bedsitter", "Room", "Apartment", "House", "Penthouse"].map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="fg admin-fg"><label htmlFor="admin-listing-rooms">Rooms & Facilities</label><input id="admin-listing-rooms" placeholder="3 Bed · 2 Bath" value={admListF.rooms} onChange={e => setAdmListF({ ...admListF, rooms: e.target.value })} /></div>
                  <div className="fg admin-fg"><label htmlFor="admin-listing-tags">Tags (comma-separated)</label><input id="admin-listing-tags" placeholder="WiFi, Pool, Parking, Borehole" value={admListF.tags} onChange={e => setAdmListF({ ...admListF, tags: e.target.value })} /></div>
                  <div className="fg admin-fg"><label htmlFor="admin-listing-rules">House Rules</label><textarea id="admin-listing-rules" placeholder="No pets. 2 months deposit." value={admListF.rules} onChange={e => setAdmListF({ ...admListF, rules: e.target.value })} /></div>
                  <div className="admin-upload-section">
                    <button type="button" className="bghost admin-upload-button" onClick={() => admFileRef.current.click()}>
                      <Icon name="upload" /> Upload Photos & Videos
                    </button>
                    {admMedia.length > 0 && (
                      <div className="mgrid">
                        {admMedia.map((m, i) => (
                          <div key={i} className="mitem">
                            {m.type === "image" ? <img src={m.url} alt="" /> : <video src={m.url} muted loop />}
                            <button type="button" className="mrm" aria-label={`Remove uploaded media ${i + 1}`} onClick={() => setAdmMedia(l => l.filter((_, j) => j !== i))}>✕</button>
                            <span className="mtlbl"><Icon name="image" /></span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button type="submit" className="bp admin-accent-button admin-full-button" disabled={adminListingLoading}>
                    {adminListingLoading ? "Posting…" : <><Icon name="home" /> Post & Auto-Boost <Icon name="arrowRight" /></>}
                  </button>
                </form>
              </div>
            )}

            {/* SETTINGS */}
            {adTab === "settings" && (
              <form className="atab" onSubmit={event => { event.preventDefault(); msg("✅ Settings saved!", "ok"); }}>
                <h3>Site Settings</h3>
                <p className="sub">Control platform-wide behaviour, pricing, and moderation.</p>
                <div className="divlbl"><span className="admin-section-label">Pricing</span></div>
                <div className="frow">
                  <div className="fg admin-fg"><label htmlFor="setting-boost-fee">Boost Fee (KES)</label><input id="setting-boost-fee" type="number" value={settings.boostFee} readOnly /></div>
                  <div className="fg admin-fg"><label htmlFor="setting-unlock-fee">Unlock Fee (KES)</label><input id="setting-unlock-fee" type="number" value={settings.unlockFee} readOnly /></div>
                </div>
                <p className="paynote">M-PESA prices are set by the server using PROPERTY_BOOST_FEE_KES and PROPERTY_UNLOCK_FEE_KES.</p>
                <div className="divlbl"><span className="admin-section-label">Moderation</span></div>
                <div className="toggle-row">
                  <div className="toggle-info">
                    <div className="toggle-label">Require Admin Approval for New Listings</div>
                    <div className="toggle-desc">When ON, all new listings must be approved before going live.</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.requireApproval}
                    aria-label="Require admin approval for new listings"
                    className={`toggle${settings.requireApproval ? " on" : ""}`}
                    onClick={() => setSettings(s => ({ ...s, requireApproval: !s.requireApproval }))}
                  >
                    <div className="toggle-knob" />
                  </button>
                </div>
                <div className="mod-notice">
                  <p><Icon name="shield" /> Content Moderation (Always Active)</p>
                  <p>Automatic profanity and inappropriate content filter runs on all text inputs. Listings with banned words are automatically blocked. {bannedWords.length} banned terms monitored continuously.</p>
                </div>
                <button type="submit" className="bp admin-accent-button">
                  Save Settings →
                </button>
              </form>
            )}

            {/* ACTIVITY LOG & SUB-COMPONENTS */}
            {adTab === "activity" && <AdminActivityLog />}
            {adTab === "availability-reports" && <AdminAvailabilityReports />}
            {adTab === "quality-review" && (
              <AdminListingQualityReview
                onView={openProperty}
                onTakeOffline={async id => {
                  await updatePropertyStatusApi(id, "HIDDEN");
                  void refreshProperties();
                  msg("Listing taken offline for admin review.", "warn");
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

