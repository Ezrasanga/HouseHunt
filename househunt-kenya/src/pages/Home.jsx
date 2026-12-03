import { useState } from "react";
import Hero from "../components/layout/Hero";
import SearchBar from "../components/layout/SearchBar";
import PropertyGrid from "../components/property/PropertyGrid";
import PropertyPagination from "../components/property/PropertyPagination";
import PropertySkeletons from "../components/property/PropertySkeletons";
import PropertyMap from "../components/property/PropertyMap";
import Icon from "../components/common/Icon";

export default function Home({
  user,
  setTab,
  setAuthModal,
  propertiesLoading,
  propertyPagination,
  props = [],
  settings = {},
  clearPropertyFilters,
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
  propertiesError,
  featuredProps = [],
  openProperty,
  deleteProp,
  favorites = [],
  toggleFavorite,
  filtered = [],
  remainingProps = [],
  setPropertyPage,
}) {
  const [viewMode, setViewMode] = useState("grid");

  return (
    <>
      <Hero user={user} setTab={setTab} setAuthModal={setAuthModal} />

      <div className="statsbar">
        <div className="stitem">
          <span className="stnum">{propertiesLoading ? "…" : propertyPagination?.total ?? props.length}</span>
          <span className="stlbl">Matching homes</span>
        </div>
        <div className="stitem">
          <span className="stnum">{propertiesLoading ? "…" : props.filter(p => p.status === "available" && p.approved !== false).length}</span>
          <span className="stlbl">Available on this page</span>
        </div>
        <div className="stitem">
          <span className="stnum">KSh {Number(settings?.unlockFee || 100).toLocaleString()}</span>
          <span className="stlbl">M-PESA contact unlock</span>
        </div>
        <div className="stitem">
          <span className="stnum">Free</span>
          <span className="stlbl">To browse listings</span>
        </div>
      </div>

      <div className="home-trust" aria-label="Why use HABITATIONVIEW CONNECT 💫">
        <div className="trust-item">
          <Icon name="checkCircle" />
          <div>
            <strong>Admin-reviewed listings</strong>
            <span>Listings marked reviewed have passed admin approval</span>
          </div>
        </div>
        <div className="trust-item">
          <Icon name="phone" />
          <div>
            <strong>Contact landlords directly</strong>
            <span>Unlock contact details when you find a home</span>
          </div>
        </div>
        <div className="trust-item">
          <Icon name="creditCard" />
          <div>
            <strong>Pay landlords directly</strong>
            <span>Rent and deposits are arranged between tenant and landlord</span>
          </div>
        </div>
      </div>

      <div className="page">
        <div className="home-search-head">
          <div className="sh">
            <div className="shey">Browse homes</div>
            <div className="shtt">Find your next home</div>
          </div>
          <button type="button" className="bghost" onClick={clearPropertyFilters}>
            Clear filters
          </button>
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
          onSearch={() => document.getElementById("home-results")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />

        {propertiesLoading && <PropertySkeletons />}

        {!propertiesLoading && !propertiesError && (
          <>
            {featuredProps.length > 0 && (
              <>
                <div className="sh featured-heading">
                  <div className="shey">Featured & Boosted</div>
                  <div className="shtt">A few places worth seeing</div>
                </div>
                <PropertyGrid
                  className="pgrid featured-grid"
                  properties={featuredProps}
                  onView={openProperty}
                  user={user}
                  onDel={deleteProp}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                />
              </>
            )}

            <div id="home-results" className="home-results-head">
              <div className="sh">
                <div className="shey">Browse listings</div>
                <div className="shtt">Homes matching your search</div>
              </div>
              <div className="home-results-actions">
                <div className="view-toggle-group" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className={`view-toggle-btn${viewMode === "grid" ? " active" : ""}`}
                    onClick={() => setViewMode("grid")}
                  >
                    <Icon name="list" /> Grid
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn${viewMode === "map" ? " active" : ""}`}
                    onClick={() => setViewMode("map")}
                  >
                    <Icon name="mapPin" /> Map View
                  </button>
                </div>
                <span className="result-count">
                  {propertyPagination?.total ?? filtered.length} {(propertyPagination?.total ?? filtered.length) === 1 ? "home" : "homes"}
                </span>
              </div>
            </div>

            {viewMode === "map" ? (
              <PropertyMap properties={filtered.length > 0 ? filtered : props} onView={openProperty} />
            ) : remainingProps.length === 0 ? (
              <div className="noresult">
                <h3>{filtered.length === 0 ? "No listings found" : "You are viewing all matching featured listings"}</h3>
                <p>
                  {filtered.length === 0
                    ? "Try adjusting your filters or clear the search to see all available homes."
                    : "Try another search to discover more homes."}
                </p>
                {filtered.length === 0 && (
                  <button type="button" onClick={clearPropertyFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <PropertyGrid
                  properties={remainingProps}
                  onView={openProperty}
                  user={user}
                  onDel={deleteProp}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                />
                <PropertyPagination
                  pagination={propertyPagination}
                  loading={propertiesLoading}
                  onPageChange={setPropertyPage}
                />
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

