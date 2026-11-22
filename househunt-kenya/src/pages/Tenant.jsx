import { useState } from "react";
import SearchBar from "../components/layout/SearchBar";
import PropertyGrid from "../components/property/PropertyGrid";
import PropertyPagination from "../components/property/PropertyPagination";
import PropertySkeletons from "../components/property/PropertySkeletons";
import EmptyState from "../components/common/EmptyState";
import Icon from "../components/common/Icon";
import TenancyAgreementModal from "../components/tenancy/TenancyAgreementModal";
import { KES, bookingLocation, bookingStatusLabel, bookingStatusTone } from "../utils/helpers";

export default function Tenant({
  user,
  setTab,
  setAuthModal,
  tenantFirstName,
  tenantUnlockedProps = [],
  unlockedRent = 0,
  propertyPagination,
  filtered = [],
  tenantLoading,
  tenantError,
  tenantBookings = [],
  renderCompletionControls,
  renderTerminationControls,
  handleTenantCancelBooking,
  openProperty,
  search,
  updateSearch,
  budget,
  updateBudget,
  ptype,
  updatePropertyType,
  county,
  updateCounty,
  town,
  updateTown,
  bedrooms,
  updateBedrooms,
  amenities,
  updateAmenities,
  sort,
  updateSort,
  removePropertyFilter,
  clearPropertyFilters,
  propertiesLoading,
  propertiesError,
  refreshProperties,
  deleteProp,
  favorites = [],
  toggleFavorite,
  setPropertyPage,
}) {
  const [selectedAgreementBooking, setSelectedAgreementBooking] = useState(null);

  return (
    <div className="page">
      {!user && (
        <div className="guestbanner">
          <p>
            <strong><Icon name="unlock" /> Guest browsing.</strong> Browse homes freely. Login only when you want to unlock landlord contacts.
          </p>
          <button
            type="button"
            className="bp tenant-login-button"
            onClick={() => setAuthModal("tenant")}
          >
            Login / Sign Up Free
          </button>
        </div>
      )}

      {user && (
        <>
          <div className="thdr">
            <div>
              <div className="shey">Tenant Dashboard</div>
              <div className="shtt">Your home search, unlocks and latest activity</div>
            </div>
            <button type="button" className="bghost" onClick={clearPropertyFilters}>
              Clear filters
            </button>
          </div>

          <div className="tkpis">
            <div className="tkpi">
              <div className="tkpi-label">Welcome back</div>
              <strong>{tenantFirstName}</strong>
              <div className="tkpi-note">Browse homes, unlock contacts, and move faster.</div>
            </div>
            <div className="tkpi">
              <div className="tkpi-label">Unlocked contacts</div>
              <strong>{tenantUnlockedProps.length}</strong>
              <div className="tkpi-note">
                {tenantUnlockedProps.length
                  ? `${tenantUnlockedProps.length} listing${tenantUnlockedProps.length > 1 ? "s" : ""} unlocked`
                  : "Unlock a listing to reveal contact details."}
              </div>
            </div>
            <div className="tkpi">
              <div className="tkpi-label">Homes matching filters</div>
              <strong>{propertyPagination?.total ?? filtered.length}</strong>
              <div className="tkpi-note">
                {filtered.filter(p => p.status === "available").length} available on this page.
              </div>
            </div>
          </div>

          {tenantUnlockedProps.length > 0 ? (
            <div className="tunlock">
              <div className="tunlock-head">
                <div>
                  <h3>Unlocked contacts</h3>
                  <p>Review your unlocked homes and quickly jump back to landlord contact details.</p>
                </div>
                <div className="tunlock-meta">{KES(unlockedRent)} total rent</div>
              </div>
              <div className="tunlock-grid">
                {tenantUnlockedProps.map(p => (
                  <div key={p.id} className="tunlock-card">
                    <div className="tunlock-title">{p.title}</div>
                    <div className="tunlock-meta">
                      <Icon name="mapPin" /> {p.location}
                    </div>
                    <div className="tunlock-short">
                      {p.rooms} · {p.type}
                    </div>
                    <div className="tunlock-actions">
                      <span className={`sbadge sb-${p.status === "available" ? "av" : "tk"}`}>
                        {p.status === "available" ? "Available" : "Taken"}
                      </span>
                      <span className="tunlock-rent">{KES(p.rent)}/mo</span>
                    </div>
                    <button
                      type="button"
                      className="bp tenant-view-button"
                      onClick={() => openProperty(p)}
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="tbanner">
              <strong>No unlocked contacts yet.</strong> Browse listings freely, then unlock landlord contact details with a one-time M-PESA payment.
            </div>
          )}

          <div className="fcard tenant-bookings-card">
            <h3>My Bookings</h3>
            <p className="sub">
              A request records interest. The listing stays available until the landlord confirms an arrangement and marks it taken. Rent and deposits are arranged directly with the landlord.
            </p>
            {tenantLoading && <EmptyState role="status">Loading bookings…</EmptyState>}
            {!tenantLoading && tenantError && <div className="form-error" role="alert">{tenantError}</div>}
            {!tenantLoading && !tenantError && tenantBookings.length === 0 && (
              <EmptyState>No bookings yet.</EmptyState>
            )}
            {!tenantLoading && !tenantError && tenantBookings.length > 0 && (
              <div className="tenant-bookings-list">
                {tenantBookings.map(booking => (
                  <div key={booking.id} className="arow tenant-booking-row">
                    <div className="arow-icon tenant-booking-icon">
                      {(booking.property?.title || "B").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="arow-info">
                      <div className="arow-title">{booking.property?.title || "Property booking"}</div>
                      <div className="arow-meta">
                        <Icon name="mapPin" /> {bookingLocation(booking.property?.location) || "Location not available"} · Move-in {booking.moveInDate ? new Date(booking.moveInDate).toLocaleDateString("en-KE") : "N/A"} · {booking.leaseMonths || 0} month{(booking.leaseMonths || 0) === 1 ? "" : "s"}
                      </div>
                      <div className="booking-journey" aria-label={`Request status: ${bookingStatusLabel(booking.status)}`}>
                        {["Request sent", "Landlord confirms & marks taken"].map((step, index) => {
                          const activeStep = booking.status === "PENDING" ? 0
                            : booking.status === "APPROVED" ? 1 : -1;
                          return <span key={step} className={index <= activeStep ? "complete" : ""}>{step}</span>;
                        })}
                      </div>
                      {booking.status === "APPROVED" && (
                        <div className="arow-meta">The listing is marked taken. Coordinate next steps directly with the landlord.</div>
                      )}
                      {booking.terminationRequestStatus === "PENDING" && (
                        <div className="arow-meta" role="status">
                          Landlord requested early termination: {booking.terminationReason}
                        </div>
                      )}
                      {booking.terminationRequestStatus === "DISPUTED" && (
                        <div className="arow-meta" role="status">Your dispute is awaiting admin review. The tenancy remains active.</div>
                      )}
                      {booking.terminationRequestStatus === "RESOLVED" && booking.terminationResolution === "KEEP_ACTIVE" && (
                        <div className="arow-meta">Admin reviewed the request; this tenancy remains active.</div>
                      )}
                      {["CANCELLED", "REJECTED", "COMPLETED"].includes(booking.status) && (
                        <div className="arow-meta">
                          {booking.status === "COMPLETED"
                            ? "You’ve completed this tenancy."
                            : booking.status === "CANCELLED"
                              ? "This request was cancelled."
                              : "This request wasn’t approved."}
                        </div>
                      )}
                    </div>
                    <div className="arow-acts">
                      <span className={`sbadge ${bookingStatusTone(booking.status)}`}>
                        {bookingStatusLabel(booking.status)}
                      </span>
                      {booking.status === "APPROVED" && (
                        <button
                          type="button"
                          className="bghost tenant-agreement-button"
                          onClick={() => setSelectedAgreementBooking(booking)}
                          title="Generate Residential Tenancy Agreement"
                        >
                          <Icon name="list" /> Agreement
                        </button>
                      )}
                      {renderCompletionControls?.(booking)}
                      {renderTerminationControls?.(booking)}
                      {booking.status === "PENDING" && (
                        <button type="button" className="bdel" onClick={() => handleTenantCancelBooking?.(booking.id)}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <div className="sh tenant-search-heading">
        <div className="shey">Browse listings</div>
        <div className="shtt">Find Your Home</div>
      </div>

      <SearchBar
        search={search}
        setSearch={updateSearch}
        budget={budget}
        setBudget={updateBudget}
        ptype={ptype}
        setPtype={updatePropertyType}
        county={county}
        setCounty={updateCounty}
        town={town}
        setTown={updateTown}
        bedrooms={bedrooms}
        setBedrooms={updateBedrooms}
        amenities={amenities}
        toggleAmenity={updateAmenities}
        sort={sort}
        setSort={updateSort}
        onRemoveFilter={removePropertyFilter}
        onClearFilters={clearPropertyFilters}
      />

      {propertiesLoading ? (
        <PropertySkeletons />
      ) : propertiesError ? (
        <div className="form-error" role="alert">
          Unable to load tenant properties: {propertiesError}{" "}
          <button type="button" className="bghost" onClick={refreshProperties}>
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="noresult">
          <h3>No listings found</h3>
          <p>There are no homes matching these filters right now.</p>
          <div className="empty-actions">
            <button type="button" onClick={clearPropertyFilters}>
              Clear filters
            </button>
            <button type="button" onClick={() => { clearPropertyFilters(); setTab("home"); }}>
              Browse all homes
            </button>
          </div>
        </div>
      ) : (
        <PropertyGrid
          properties={filtered}
          onView={openProperty}
          user={user}
          onDel={deleteProp}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}

      <PropertyPagination
        pagination={propertyPagination}
        loading={propertiesLoading}
        onPageChange={setPropertyPage}
      />

      {selectedAgreementBooking && (
        <TenancyAgreementModal
          booking={selectedAgreementBooking}
          onClose={() => setSelectedAgreementBooking(null)}
        />
      )}
    </div>
  );
}

