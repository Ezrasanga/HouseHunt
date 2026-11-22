import { useState } from "react";
import Icon from "../common/Icon";
import Modal from "../common/Modal";

const amenitiesList = [
  ["wifi", "Wi-Fi"],
  ["parking", "Parking"],
  ["water", "Water"],
  ["electricity", "Electricity"],
  ["security", "Security"],
  ["balcony", "Balcony"],
  ["furnished", "Furnished"],
  ["petFriendly", "Pet friendly"],
];

const budgetLabels = {
  low: "Below KSh 15,000",
  mid: "KSh 15,000–35,000",
  high: "Above KSh 35,000",
};

const bedroomOptions = [
  { value: "", label: "Any" },
  { value: "0", label: "Studio" },
  { value: "1", label: "1 Bed" },
  { value: "2", label: "2 Beds" },
  { value: "3", label: "3 Beds" },
  { value: "4", label: "4+ Beds" },
];

export default function SearchBar({
  search, setSearch, budget, setBudget, ptype, setPtype,
  county = "", setCounty = () => {},
  town = "", setTown = () => {},
  bedrooms = "", setBedrooms = () => {},
  amenities = [], toggleAmenity = () => {},
  sort = "featured", setSort = () => {},
  onRemoveFilter = () => {}, onClearFilters = () => {},
  onSearch = () => {},
}) {
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const advancedFilterCount = [
    county.trim(),
    town.trim(),
    bedrooms !== "",
    amenities.length > 0,
    sort !== "featured",
  ].filter(Boolean).length;

  const activeFilters = [
    search.trim() && { key: "search", label: `Search: ${search.trim()}` },
    budget && { key: "budget", label: budgetLabels[budget] || budget },
    ptype && { key: "type", label: ptype },
    county.trim() && { key: "county", label: `County: ${county.trim()}` },
    town.trim() && { key: "town", label: `Town: ${town.trim()}` },
    bedrooms !== "" && { key: "bedrooms", label: bedrooms === "0" ? "Studio" : `${bedrooms} bed${bedrooms === "1" ? "" : "s"}` },
    ...amenities.map(value => ({
      key: `amenity:${value}`,
      label: amenitiesList.find(([name]) => name === value)?.[1] || value,
    })),
    sort !== "featured" && {
      key: "sort",
      label: `Sort: ${sort === "newest" ? "Newest" : "Recently confirmed"}`,
    },
  ].filter(Boolean);

  return (
    <>
      <div className="sbar" role="search" aria-label="Search rental properties">
        <label className="search-field search-location">
          <Icon name="search" />
          <input
            aria-label="Search by location, estate, or property name"
            placeholder="Search location, estate, or property name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </label>

        <label className="search-field search-ptype">
          <Icon name="home" />
          <select aria-label="Property type" value={ptype} onChange={e => setPtype(e.target.value)}>
            <option value="">All property types</option>
            {["Bedsitter", "Room", "Apartment", "House", "Penthouse"].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="search-field search-budget">
          <Icon name="sliders" />
          <select aria-label="Budget" value={budget} onChange={e => setBudget(e.target.value)}>
            <option value="">Any budget</option>
            <option value="low">Below KSh 15,000</option>
            <option value="mid">KSh 15,000 – 35,000</option>
            <option value="high">Above KSh 35,000</option>
          </select>
        </label>

        <button
          type="button"
          className={`search-filter-trigger${advancedFilterCount > 0 ? " has-active" : ""}`}
          onClick={() => setFilterModalOpen(true)}
          aria-label={advancedFilterCount > 0 ? `Filters (${advancedFilterCount} active)` : "More filters"}
        >
          <Icon name="filter" />
          <span>Filters</span>
          {advancedFilterCount > 0 && <span className="filter-count-badge">{advancedFilterCount}</span>}
        </button>

        <button className="search-submit" type="button" onClick={onSearch}>
          <Icon name="search" />
          <span>Find Homes</span>
        </button>
      </div>

      {activeFilters.length > 0 && (
        <div className="active-filters" aria-label="Active search filters">
          <span className="active-filters-title">Active filters:</span>
          {activeFilters.map(filter => (
            <button
              key={filter.key}
              type="button"
              className="filter-chip"
              onClick={() => onRemoveFilter(filter.key)}
              aria-label={`Remove ${filter.label} filter`}
            >
              <span>{filter.label}</span>
              <Icon name="x" />
            </button>
          ))}
          <button type="button" className="clear-active-filters" onClick={onClearFilters}>
            Clear all
          </button>
        </div>
      )}

      {filterModalOpen && (
        <Modal
          labelledBy="filters-modal-title"
          className="filter-drawer-modal"
          onBackdropClick={() => setFilterModalOpen(false)}
        >
          <div className="filter-modal-header">
            <div>
              <h2 id="filters-modal-title" className="filter-modal-title">Refine Your Search</h2>
              <p className="filter-modal-subtitle">Narrow down listings by location, bedrooms, and amenities</p>
            </div>
            <button
              type="button"
              className="mclose"
              aria-label="Close filters"
              onClick={() => setFilterModalOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="filter-modal-body">
            {/* Location Section */}
            <div className="filter-section">
              <h3 className="filter-section-title">Location specifics</h3>
              <div className="filter-row">
                <label className="filter-input-group">
                  <span>County</span>
                  <input
                    placeholder="e.g. Nairobi, Kiambu, Machakos"
                    value={county}
                    onChange={e => setCounty(e.target.value)}
                  />
                </label>
                <label className="filter-input-group">
                  <span>Town / Area</span>
                  <input
                    placeholder="e.g. Westlands, Kilimani, Roysambu"
                    value={town}
                    onChange={e => setTown(e.target.value)}
                  />
                </label>
              </div>
            </div>

            {/* Bedrooms Section */}
            <div className="filter-section">
              <h3 className="filter-section-title">Bedrooms</h3>
              <div className="segmented-control" role="group" aria-label="Bedrooms">
                {bedroomOptions.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`segmented-btn${bedrooms === opt.value ? " selected" : ""}`}
                    aria-pressed={bedrooms === opt.value}
                    onClick={() => setBedrooms(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Section */}
            <div className="filter-section">
              <h3 className="filter-section-title">Sort listings</h3>
              <div className="segmented-control" role="group" aria-label="Sort listings">
                {[
                  ["featured", "Featured first"],
                  ["newest", "Newest added"],
                  ["recently-confirmed", "Recently confirmed"],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`segmented-btn${sort === val ? " selected" : ""}`}
                    aria-pressed={sort === val}
                    onClick={() => setSort(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amenities Section */}
            <div className="filter-section">
              <h3 className="filter-section-title">Amenities & Features</h3>
              <div className="amenity-chip-grid">
                {amenitiesList.map(([val, label]) => {
                  const isChecked = amenities.includes(val);
                  return (
                    <button
                      key={val}
                      type="button"
                      className={`amenity-chip-btn${isChecked ? " checked" : ""}`}
                      aria-pressed={isChecked}
                      onClick={() => toggleAmenity(val)}
                    >
                      <span className="amenity-chip-icon">{isChecked ? "✓" : "+"}</span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="filter-modal-footer">
            <button
              type="button"
              className="bghost"
              onClick={() => {
                setCounty("");
                setTown("");
                setBedrooms("");
                setSort("featured");
                amenities.forEach(a => toggleAmenity(a));
              }}
            >
              Reset filters
            </button>
            <button
              type="button"
              className="bp filter-apply-btn"
              onClick={() => {
                setFilterModalOpen(false);
                onSearch();
              }}
            >
              Apply Filters ({activeFilters.length})
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
