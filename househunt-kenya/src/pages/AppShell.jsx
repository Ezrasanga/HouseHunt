import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Icon from "../components/common/Icon";
import useAuth from "../hooks/useAuth";
import useBookings from "../hooks/useBookings";
import useProperties from "../hooks/useProperties";
import useSavedHomes from "../hooks/useSavedHomes";
import { getAnnouncements } from "../services/announcementService";
import {
  changePassword,
  completePasswordReset,
  requestPasswordReset,
} from "../services/authService";
import {
  closeTestBooking,
  getAdminBookings,
  markBookingAsTestData,
  resolveEarlyTermination,
  resolveBookingAvailability,
} from "../services/bookingService";
import {
  createPropertyPayment,
  getPropertyPaymentById,
  getPropertyPayment,
  getPropertyPaymentFees,
  getUnlockedPropertyIds,
  initiateStkPush,
  queryStkPushStatus,
} from "../services/paymentService";
import { uploadPropertyMedia } from "../services/mediaUploadService";
import { deleteUser, getUsers, updateUserStatus } from "../services/userService";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import PropertyGallery from "../components/property/PropertyGallery";
import PropertyDetails from "../components/property/PropertyDetails";
import SavedHomes from "../components/property/SavedHomes";
import PropertyActions from "../components/property/PropertyActions";
import NotFound from "./NotFound";
import Modal from "../components/common/Modal";
import Toast from "../components/common/Toast";
import Home from "./Home";
import Tenant from "./Tenant";
import Landlord from "./Landlord";
import Admin from "./Admin";
import "../styles/app.css";

// ── MODERATION ────────────────────────────────────────────────────────────────
const BANNED = ["porn","pornography","xxx","nude","naked","pussy","dick","cock","fuck","shit","bitch","whore","slut","nigger","faggot","bastard","cunt","retard","escort","prostitute","hooker","cocaine","heroin","kill yourself","kys","insult","stupid idiot"];
const dirty = t => { if(!t) return false; const l=t.toLowerCase(); return BANNED.some(w=>l.includes(w)); };
const dirtyObj = o => [o.title,o.location,o.rules,o.rooms,...(o.tags||[])].some(dirty);
const profileFields = user => ({
  firstName: user?.data?.firstName || user?.data?.name?.split(" ")[0] || "",
  lastName: user?.data?.lastName || user?.data?.name?.split(" ").slice(1).join(" ") || "",
  phone: user?.data?.phone || "",
  whatsapp: user?.data?.whatsapp || "",
  ig: user?.data?.ig || "",
  fb: user?.data?.fb || "",
  tt: user?.data?.tt || "",
  tw: user?.data?.tw || "",
  profileImage: user?.data?.profileImage || "",
});

// ── DATA ──────────────────────────────────────────────────────────────────────
const APP_INITIALIZED_AT = Date.now();
const KES = n=>`KSh ${Number(n).toLocaleString()}`;
const todayStr = ()=>new Date().toISOString().split("T")[0];
const leaseTermEndsAt = booking => {
  const moveInDate = new Date(booking?.moveInDate);
  const leaseMonths = Number(booking?.leaseMonths);
  if (Number.isNaN(moveInDate.getTime()) || !Number.isInteger(leaseMonths) || leaseMonths < 1) return null;

  const monthStart = new Date(Date.UTC(
    moveInDate.getUTCFullYear(),
    moveInDate.getUTCMonth() + leaseMonths,
    1
  ));
  const lastDayOfMonth = new Date(Date.UTC(
    monthStart.getUTCFullYear(),
    monthStart.getUTCMonth() + 1,
    0
  )).getUTCDate();
  return new Date(Date.UTC(
    monthStart.getUTCFullYear(),
    monthStart.getUTCMonth(),
    Math.min(moveInDate.getUTCDate(), lastDayOfMonth) + 1
  ));
};
const leaseTermEndLabel = booking => {
  const endsAt = leaseTermEndsAt(booking);
  return endsAt
    ? new Date(endsAt.getTime() - 24 * 60 * 60 * 1000).toLocaleDateString("en-KE", { dateStyle: "medium", timeZone: "UTC" })
    : "";
};
const externalTenancyFor = property => property?.externalTenancies?.find(tenancy => !tenancy.endedAt) || null;
const externalLeaseTermEndsAt = tenancy => tenancy ? leaseTermEndsAt(tenancy) : null;
const externalLeaseEndLabel = tenancy => {
  const endsAt = externalLeaseTermEndsAt(tenancy);
  return endsAt
    ? new Date(endsAt.getTime() - 24 * 60 * 60 * 1000).toLocaleDateString("en-KE", { dateStyle: "medium", timeZone: "UTC" })
    : "";
};
const externalDateLabel = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : date.toLocaleDateString("en-KE", { dateStyle: "medium", timeZone: "UTC" });
};
const propertyTypeForApi = type => type === "House" || type === "Penthouse" ? "Apartment" : type === "Room" ? "Single Room" : type;
const amenityOptions = [
  ["wifi", "Wi-Fi"],
  ["parking", "Parking"],
  ["water", "Water"],
  ["electricity", "Electricity"],
  ["security", "Security"],
  ["balcony", "Balcony"],
  ["furnished", "Furnished"],
  ["petFriendly", "Pet friendly"],
];
const emptyAmenitySelection = () => Object.fromEntries(amenityOptions.map(([key]) => [key, false]));
const emptyPropertyForm = () => ({
  title: "",
  location: "",
  rent: "",
  rooms: "",
  rules: "",
  type: "Apartment",
  tags: "",
  amenities: emptyAmenitySelection(),
});
const amenityTagKey = value => String(value || "").toLowerCase().replace(/[^a-z]/g, "");
const propertySearchQuery = (search, budget, type, page, filters) => {
  const query = { page, search: search.trim() };
  if (type) query.propertyType = type;
  if (filters.county.trim()) query.county = filters.county.trim();
  if (filters.town.trim()) query.town = filters.town.trim();
  if (filters.bedrooms !== "") query.bedrooms = filters.bedrooms;
  if (filters.amenities.length) query.amenities = filters.amenities.join(",");
  if (filters.sort !== "featured") query.sort = filters.sort;
  if (budget === "low") query.maxPrice = 14999;
  if (budget === "mid") {
    query.minPrice = 15000;
    query.maxPrice = 35000;
  }
  if (budget === "high") query.minPrice = 35001;
  return query;
};
const propertyPayload = (form, media) => {
  const locationParts = form.location.split(",").map(part => part.trim()).filter(Boolean);
  const rooms = String(form.rooms || "");
  const bedroomMatch = rooms.match(/(\d+)\s*bed/i);
  const bathroomMatch = rooms.match(/(\d+)\s*bath/i);
  const description = [form.rules, rooms].filter(Boolean).join(" ").trim() || `${form.title} property listing.`;
  const tags = form.tags ? form.tags.split(",").map(tag => amenityTagKey(tag.trim())).filter(Boolean) : [];
  const amenities = form.amenities || Object.fromEntries(
    amenityOptions.map(([key]) => [key, tags.includes(amenityTagKey(key))])
  );

  return {
    title: form.title,
    description: description.length >= 20 ? description : `${description} Available for viewing and enquiries.`,
    price: Number(form.rent),
    propertyType: propertyTypeForApi(form.type),
    location: {
      county: locationParts.at(-1) || form.location,
      town: locationParts[0] || form.location,
      estate: locationParts.length > 2 ? locationParts[0] : "",
    },
    bedrooms: Number(bedroomMatch?.[1] || 0),
    bathrooms: Number(bathroomMatch?.[1] || 0),
    amenities: Object.fromEntries(amenityOptions.map(([key]) => [key, Boolean(amenities[key])])),
    images: media.filter(item => item.type === "image" && !item.url.startsWith("blob:")).map(item => item.url),
    media: media.filter(item => item.publicId && !item.url.startsWith("blob:")).map(({ url, type, publicId }) => ({ url, type, publicId })),
  };
};

function releaseMediaPreviews(media) {
  media.forEach(item => {
    if (item.file && item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
  });
}

// ── PROP CARD COMPONENT ───────────────────────────────────────────────────────


// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function AppShell({ initialTab = "home", authMode = null, propertyId = null, notFound = false }) {
  const { user, login, register, updateProfile, logout: logoutUser, isLoading: authLoading } = useAuth();
  const {
    favorites,
    loading: savedHomesLoading,
    error: savedHomesError,
    retry: retrySavedHomes,
    toggleFavorite: toggleSavedHome,
    clearSavedHomes: clearSavedHomesRequest,
  } = useSavedHomes(user);
  const navigate = useNavigate();
  const location = useLocation();
  const tab = initialTab;
  const setTab = nextTab => {
    const pathByTab = { home: "/", guide: "/guide", tenant: "/tenant", saved: "/saved", landlord: "/landlord", admin: "/admin" };
    navigate(pathByTab[nextTab] || "/");
  };
  const [search, setSearch] = useState("");
  const [budget, setBudget] = useState("");
  const [ptype, setPtype] = useState("");
  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [amenities, setAmenities] = useState([]);
  const [sort, setSort] = useState("featured");
  const [propertyPage, setPropertyPage] = useState(1);
  const [currentTime, setCurrentTime] = useState(APP_INITIALIZED_AT);
  const propertyFilters = { county, town, bedrooms, amenities, sort };
  const publicPropertyQuery = user?.role === "admin" || user?.role === "landlord"
    ? {}
    : propertySearchQuery(search, budget, ptype, propertyPage, propertyFilters);
  const {
    properties: props,
    pagination: propertyPagination,
    loading: propertiesLoading,
    error: propertiesError,
    refresh: refreshProperties,
    loadProperty,
    addProperty,
    removeProperty,
    updateProperty: updatePropertyApi,
    approveProperty: approvePropertyApi,
    confirmPropertyAvailability: confirmPropertyAvailabilityApi,
    updatePropertyStatus: updatePropertyStatusApi,
    featureProperty: featurePropertyApi,
  } = useProperties({
    limit: user?.role === "admin" ? 100 : user?.role === "landlord" ? 50 : 12,
    loadAll: user?.role === "admin",
    query: publicPropertyQuery,
  });
  const {
    tenantBookings,
    landlordBookings,
    activeLandlordBookings,
    landlordBookingsPagination,
    activeTenancyLoading,
    activeTenancyError,
    tenantLoading,
    landlordLoading,
    tenantError,
    landlordError,
    loadLandlordBookings,
    loadActiveLandlordBookings,
    createBooking,
    cancelBooking,
    approveBooking,
    rejectBooking,
    updateBookingCompletion,
    updateEarlyTermination,
  } = useBookings();
  const [landlords, setLandlords] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminBookingsPagination, setAdminBookingsPagination] = useState(null);
  const [adminBookingsLoading, setAdminBookingsLoading] = useState(false);
  const [adminBookingsError, setAdminBookingsError] = useState("");
  const [adminUsersLoading, setAdminUsersLoading] = useState(false);
  const [adminUsersError, setAdminUsersError] = useState("");
  const [adminUserCounts, setAdminUserCounts] = useState({ total: 0, landlords: 0, tenants: 0 });
  const [anns, setAnns] = useState([]);
  const [tenantAnnouncements, setTenantAnnouncements] = useState([]);
  const [announcementError, setAnnouncementError] = useState("");
  const [paymentConfigError, setPaymentConfigError] = useState("");
  const [unlockedPropertiesError, setUnlockedPropertiesError] = useState("");
  const [toast, setToast] = useState(null);

  const [selProp, setSelProp] = useState(null);
  const [midx, setMidx] = useState(0);
  const authRole = location.state?.role
    || ({ "/admin": "admin", "/landlord": "landlord", "/tenant": "tenant" }[location.state?.from?.pathname])
    || "tenant";
  const [authModalState, setAuthModalState] = useState(null);
  const authModal = authMode ? authRole : authModalState;
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payPhone, setPayPhone] = useState(user?.data?.phone || "");
  const [payError, setPayError] = useState("");
  const [unlockedPropertyAccess, setUnlockedPropertyAccess] = useState({ userId: null, ids: [] });
  const unlockedPropertyIds = unlockedPropertyAccess.userId === user?.data?.id ? unlockedPropertyAccess.ids : [];
  const [completionLoadingId, setCompletionLoadingId] = useState("");
  const [terminationReason, setTerminationReason] = useState("");
  const [confModal, setConfModal] = useState(null);
  const [externalTenancyForm, setExternalTenancyForm] = useState({ tenantName: "", moveInDate: "", leaseMonths: "6" });
  const externalTenancyFormRef = useRef(externalTenancyForm);
  const [externalTenancyError, setExternalTenancyError] = useState("");
  const [propertyStatusUpdatingId, setPropertyStatusUpdatingId] = useState("");
  const [bookingProperty, setBookingProperty] = useState(null);
  const [bookingFormOpen, setBookingFormOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({ moveInDate: "", leaseMonths: "6", notes: "" });
  const [bookingFormError, setBookingFormError] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [ldTab, setLdTab] = useState("profile");
  const [adTab, setAdTab] = useState("overview");
  const [bookingConflictId, setBookingConflictId] = useState("");
  const [pendMedia, setPendMedia] = useState([]);
  const [dragOv, setDragOv] = useState(false);
  const [form, setForm] = useState(emptyPropertyForm);
  const [editingProperty, setEditingProperty] = useState(null);
  const [profileForm, setProfileForm] = useState(() => profileFields(user));
  const [cwarn, setCwarn] = useState(false);
  const [authF, setAuthF] = useState({
    name: "",
    email: "",
    password: "",
    mode: authMode === "register" && authRole === "admin" ? "login" : authMode ?? "login",
  });
  const [authErr, setAuthErr] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authFieldErrors, setAuthFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [passwordResetForm, setPasswordResetForm] = useState({ newPassword: "", confirmPassword: "" });
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formInvalid, setFormInvalid] = useState({});
  const [propLoading, setPropLoading] = useState(false);
  const [availabilityConfirmingId, setAvailabilityConfirmingId] = useState("");
  const [payLoading, setPayLoading] = useState(false);
  const [annLoading, setAnnLoading] = useState(false);
  const [adminListingLoading, setAdminListingLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [annF, setAnnF] = useState({title:"",body:"",type:"success"});
  const [admListF, setAdmListF] = useState({title:"",location:"",rent:"",rooms:"",type:"Apartment",rules:"",tags:""});
  const [admMedia, setAdmMedia] = useState([]);
  const [settings, setSettings] = useState({boostFee:200,unlockFee:100,requireApproval:false});
  const fileRef = useRef();
  const admFileRef = useRef();
  const modalRef = useRef(null);
  const authNameRef = useRef(null);
  const authEmailRef = useRef(null);
  const authPasswordRef = useRef(null);
  const propertyPaymentStatusCheckInFlight = useRef(false);
  const previousAuthModal = useRef(authModal);
  const modalOpenerRef = useRef(null);
  const mainRef = useRef(null);
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const closeModal = useCallback(() => {
    setSelProp(null);
    if (location.pathname.startsWith("/property/")) {
      const returnTo = location.state?.from;
      navigate(returnTo?.pathname
        ? { pathname: returnTo.pathname, search: returnTo.search, hash: returnTo.hash }
        : typeof returnTo === "string" ? returnTo : "/", { replace: true });
    }
  }, [location.pathname, location.state, navigate]);

  const setAuthModal = useCallback(nextModal => {
    if (authMode) {
      if (nextModal) {
        navigate(location.pathname, { replace: true, state: { ...location.state, role: nextModal } });
      } else {
        navigate("/", { replace: true });
      }
      return;
    }
    setAuthModalState(nextModal);
  }, [authMode, location.pathname, location.state, navigate]);

  useEffect(() => {
    if (previousAuthModal.current === authModal) return;
    previousAuthModal.current = authModal;
    setAuthF(current => ({
      name: "",
      email: "",
      password: "",
      mode: authModal === "admin" ? "login" : authMode || (current.mode === "register" ? "register" : "login"),
    }));
    setAuthErr("");
    setAuthNotice("");
    setAuthFieldErrors({});
    setShowPassword(false);
  }, [authModal, authMode]);

  useEffect(() => {
    const modalOpen = Boolean(authModal || payModal || confModal || passwordModalOpen || bookingFormOpen || selProp);
    if (!modalOpen) {
      modalOpenerRef.current?.focus?.();
      modalOpenerRef.current = null;
      return undefined;
    }
    if (!modalOpenerRef.current) modalOpenerRef.current = document.activeElement;
    const modal = modalRef.current;
    modal?.focus();
    const handleKeyDown = event => {
      if (event.key === "Escape") {
        if (confModal) setConfModal(null);
        else if (bookingFormOpen) setBookingFormOpen(false);
        else if (authModal) setAuthModal(null);
        else if (passwordModalOpen && !passwordSaving) setPasswordModalOpen(false);
        else if (payModal) setPayModal(null);
        else if (propertyId || selProp) closeModal();
      }
      if (event.key !== "Tab" || !modal) return;
      const focusable = modal.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])");
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!modal.contains(document.activeElement)) { event.preventDefault(); first.focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [authModal, bookingFormOpen, closeModal, confModal, passwordModalOpen, passwordSaving, payModal, propertyId, selProp, setAuthModal]);

  useEffect(() => {
    const titles = {
      home: "Find a Home",
      saved: "Saved Homes",
      guide: "How It Works",
      tenant: "Tenant Dashboard",
      landlord: "Landlord Dashboard",
      admin: "Admin Dashboard",
    };
    document.title = notFound
      ? "Page Not Found | HABITATIONVIEW CONNECT 💫"
      : propertyId && selProp
        ? `${selProp.title} | HABITATIONVIEW CONNECT 💫`
        : authMode
          ? `${authMode === "register" ? "Create Account" : authMode === "reset" ? "Reset Password" : "Sign In"} | HABITATIONVIEW CONNECT 💫`
          : `${titles[tab] || "HABITATIONVIEW CONNECT 💫"} | HABITATIONVIEW CONNECT 💫`;
  }, [authMode, notFound, propertyId, selProp, tab]);

  useEffect(() => {
    if (previousPathname.current === location.pathname) return;
    const previous = previousPathname.current;
    previousPathname.current = location.pathname;
    if (location.pathname.startsWith("/property/") || previous.startsWith("/property/")) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    mainRef.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [location.pathname, tab]);

  useEffect(() => {
    if (!propertyId) return undefined;

    let active = true;
    loadProperty(propertyId)
      .then(property => { if (active) setSelProp(property); })
      .catch(() => { if (active) setSelProp(null); });

    return () => { active = false; };
  }, [loadProperty, propertyId]);

  useEffect(() => {
    let active = true;
    getAnnouncements()
      .then(items => { if (active) setTenantAnnouncements(items); })
      .catch(error => { if (active) setAnnouncementError(error.response?.data?.message || error.message || "Unable to load announcements."); });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getPropertyPaymentFees()
      .then(fees => {
        if (active) setSettings(current => ({ ...current, ...fees }));
      })
      .catch(error => {
        if (active) setPaymentConfigError(error.response?.data?.message || error.message || "Unable to load payment pricing.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (user?.role !== "tenant") return undefined;
    getUnlockedPropertyIds()
      .then(ids => {
        if (active) {
          setUnlockedPropertyAccess({ userId: user.data.id, ids });
          setUnlockedPropertiesError("");
        }
      })
      .catch(error => {
        if (active) setUnlockedPropertiesError(error.response?.data?.message || error.message || "Unable to load unlocked properties.");
      });
    return () => { active = false; };
  }, [user?.role, user?.data?.id]);

  const clearAdminCollections = useCallback(() => {
    setAdminUsers([]);
    setLandlords([]);
    setTenants([]);
    setAdminUserCounts({ total: 0, landlords: 0, tenants: 0 });
    setAdminUsersError("");
  }, []);

  const loadAdminUsers = useCallback(async (page = 1) => {
    if (user?.role !== "admin") return;

    setAdminUsersLoading(true);
    setAdminUsersError("");

    try {
      const [usersResponse, landlordResponse, tenantResponse] = await Promise.all([
        getUsers({ page, limit: 100 }),
        getUsers({ role: "LANDLORD", page: 1, limit: 100 }),
        getUsers({ role: "TENANT", page: 1, limit: 100 }),
      ]);

      const nextUsers = usersResponse.users || [];
      setAdminUsers(nextUsers);
      setLandlords((landlordResponse.users || []).filter(userEntry => userEntry.role === "LANDLORD"));
      setTenants((tenantResponse.users || []).filter(userEntry => userEntry.role === "TENANT"));
      setAdminUserCounts({
        total: usersResponse.pagination?.total ?? nextUsers.length,
        landlords: landlordResponse.pagination?.total ?? (landlordResponse.users || []).length,
        tenants: tenantResponse.pagination?.total ?? (tenantResponse.users || []).length,
      });
    } catch (error) {
      const status = error.response?.status;
      const message = status === 403
        ? "Admin access is required to load users."
        : error.response?.data?.message || error.message || "Unable to load users.";
      setAdminUsersError(message);
    } finally {
      setAdminUsersLoading(false);
    }
  }, [user?.role]);

  const loadAdminBookings = useCallback(async (page = 1) => {
    if (user?.role !== "admin") return;
    setAdminBookingsLoading(true);
    setAdminBookingsError("");
    try {
      const result = await getAdminBookings({ page, limit: 100 });
      setAdminBookings(result.bookings || []);
      setAdminBookingsPagination(result.pagination);
    } catch (error) {
      setAdminBookingsError(error.response?.data?.message || error.message || "Unable to load bookings.");
    } finally {
      setAdminBookingsLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== "admin") return undefined;

    const timeoutId = setTimeout(() => {
      void loadAdminUsers();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadAdminUsers, user?.role]);

  useEffect(() => {
    if (user?.role !== "admin" || adTab !== "test-bookings") return;
    const timeoutId = setTimeout(() => {
      void loadAdminBookings();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [adTab, loadAdminBookings, user?.role]);

  const msg = (m, k="ok") => { setToast({m,k}); setTimeout(()=>setToast(null),3000); };
  const updateSearch = value => { setSearch(value); setPropertyPage(1); };
  const updateBudget = value => { setBudget(value); setPropertyPage(1); };
  const updatePropertyType = value => { setPtype(value); setPropertyPage(1); };
  const updateCounty = value => { setCounty(value); setPropertyPage(1); };
  const updateTown = value => { setTown(value); setPropertyPage(1); };
  const updateBedrooms = value => { setBedrooms(value); setPropertyPage(1); };
  const updateAmenities = value => {
    setAmenities(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
    setPropertyPage(1);
  };
  const updateSort = value => { setSort(value); setPropertyPage(1); };
  const clearPropertyFilters = () => {
    setSearch("");
    setBudget("");
    setPtype("");
    setCounty("");
    setTown("");
    setBedrooms("");
    setAmenities([]);
    setSort("featured");
    setPropertyPage(1);
  };
  const removePropertyFilter = key => {
    if (key === "search") updateSearch("");
    else if (key === "budget") updateBudget("");
    else if (key === "type") updatePropertyType("");
    else if (key === "county") updateCounty("");
    else if (key === "town") updateTown("");
    else if (key === "bedrooms") updateBedrooms("");
    else if (key === "sort") updateSort("featured");
    else if (key.startsWith("amenity:")) updateAmenities(key.slice("amenity:".length));
  };
  const switchAuthMode = mode => {
    setAuthF(current => ({name:"",email:current.email,password:"",mode}));
    setAuthErr("");
    setAuthNotice("");
    setAuthFieldErrors({});
    setShowPassword(false);
    setPasswordResetForm({ newPassword: "", confirmPassword: "" });
  };
  const sendPasswordResetLink = async () => {
    setAuthErr("");
    setAuthNotice("");
    if (!authF.email || !/^\S+@\S+\.\S+$/.test(authF.email)) {
      setAuthErr("Enter a valid email address.");
      return;
    }

    setPasswordResetLoading(true);
    try {
      const response = await requestPasswordReset(authF.email);
      setAuthNotice(response.data.message || "If an account exists for that email, password reset instructions will be sent.");
    } catch (error) {
      setAuthErr(error.response?.data?.message || error.message || "Unable to request a password reset.");
    } finally {
      setPasswordResetLoading(false);
    }
  };
  const submitPasswordReset = async () => {
    setAuthErr("");
    setAuthNotice("");
    if (passwordResetForm.newPassword.length < 8) {
      setAuthErr("New password must be at least 8 characters.");
      return;
    }
    if (passwordResetForm.newPassword !== passwordResetForm.confirmPassword) {
      setAuthErr("New password and confirmation do not match.");
      return;
    }

    const token = new URLSearchParams(location.search).get("token");
    if (!token) {
      setAuthErr("This password reset link is missing its token. Request a new reset link.");
      return;
    }

    setPasswordResetLoading(true);
    try {
      const response = await completePasswordReset({
        token,
        newPassword: passwordResetForm.newPassword,
      });
      setPasswordResetForm({ newPassword: "", confirmPassword: "" });
      switchAuthMode("login");
      setAuthNotice(response.data.message || "Password reset successfully. You can now sign in.");
      navigate("/login", { replace: true });
    } catch (error) {
      setAuthErr(error.response?.data?.message || error.message || "Unable to reset password.");
    } finally {
      setPasswordResetLoading(false);
    }
  };
  const validateAuth = () => {
    if (authF.mode === "register" && !authF.name.trim()) { authNameRef.current?.focus(); return "Full name is required."; }
    if (!authF.email || !/^\S+@\S+\.\S+$/.test(authF.email)) { authEmailRef.current?.focus(); return "Enter a valid email address."; }
    if (!authF.password || authF.password.length < 8) { authPasswordRef.current?.focus(); return "Password must be at least 8 characters."; }
    return "";
  };

  const sorted = [...props]
    .filter(p => user?.role==="admin" ? true : p.approved!==false)
    .sort((a,b) => sort === "featured" ? (b.boosted?1:0)-(a.boosted?1:0) : 0);

  const filtered = sorted;
  const featuredProps = propertyPage === 1 && sort === "featured" ? filtered.filter(p=>p.boosted).slice(0,4) : [];
  const featuredIds = new Set(featuredProps.map(property => property.id));
  const remainingProps = filtered.filter(property => !featuredIds.has(property.id));

  const myProps = user?.role==="landlord" ? props.filter(p=>p.landlordId===user.data.id) : [];
  const myAvailable = myProps.filter(p=>p.status==="available");
  const myTaken = myProps.filter(p=>p.status==="taken");
  const myBoosted = myProps.filter(p=>p.boosted);
  const myPending = myProps.filter(p=>p.approved===false);
  const landlordDashboardNow = currentTime;
  const availabilityReminderMs = 30 * 24 * 60 * 60 * 1000;
  const boostReminderMs = 7 * 24 * 60 * 60 * 1000;
  const myAvailabilityDue = myProps.filter(property => {
    if (!property.approved || property.status !== "available") return false;
    const confirmedAt = property.availabilityConfirmedAt ? new Date(property.availabilityConfirmedAt).getTime() : NaN;
    return !Number.isFinite(confirmedAt) || landlordDashboardNow - confirmedAt >= availabilityReminderMs;
  });
  const myBoostsExpiring = myProps.filter(property => {
    if (!property.boosted || !property.featuredUntil) return false;
    const expiresAt = new Date(property.featuredUntil).getTime();
    return Number.isFinite(expiresAt) && expiresAt > landlordDashboardNow && expiresAt - landlordDashboardNow <= boostReminderMs;
  });
  const myListingsNeedingDetails = myProps.map(property => {
    const missingDetails = [];
    if ((property.description || property.rules || "").trim().length < 80) missingDetails.push("Add more description");
    if (!property.media?.length) missingDetails.push("Add photos");
    if (!property.locationDetails?.estate) missingDetails.push("Add estate or neighbourhood");
    return { property, missingDetails };
  }).filter(item => item.missingDetails.length > 0);
  const isUnlocked = id => user?.role === "tenant" && unlockedPropertyIds.includes(id);
  const tenantUnlockedProps = user?.role==="tenant" ? props.filter(p=>isUnlocked(p.id)) : [];
  const unlockedRent = tenantUnlockedProps.reduce((sum,p)=>sum+p.rent,0);
  const tenantFirstName = user?.data?.name?.split(" ")[0] || "Tenant";
  const landFirstName = user?.data?.name?.split(" ")[0] || "Landlord";
  const totalAdminProperties = propertyPagination?.total ?? props.length;
  const adminPropertySetComplete = !propertyPagination || props.length >= totalAdminProperties;
  const adminPropertyStatusReady = !propertiesLoading && !propertiesError && adminPropertySetComplete;
  const flagged = adminPropertySetComplete ? props.filter(p=>p.status === "hidden" || p.flagged) : [];
  const pending = adminPropertySetComplete ? props.filter(p=>p.approved===false) : [];
  const taken = adminPropertySetComplete ? props.filter(p=>p.status === "taken") : [];
  const available = adminPropertySetComplete ? props.filter(p=>p.status === "available") : [];
  const hidden = adminPropertySetComplete ? props.filter(p=>p.status === "hidden") : [];
  const approved = adminPropertySetComplete ? props.filter(p=>p.approved !== false) : [];
  const adminPropertyStats = {
    total: totalAdminProperties,
    pending: adminPropertyStatusReady ? pending.length : null,
    approved: adminPropertyStatusReady ? approved.length : null,
    occupied: adminPropertyStatusReady ? taken.length : null,
    hidden: adminPropertyStatusReady ? hidden.length : null,
    available: adminPropertyStatusReady ? available.length : null,
  };

  // AUTH
  const doLogin = async role => {
    setAuthErr("");
    setAuthFieldErrors({});
    const validationError = validateAuth();
    if (validationError) {
      setAuthErr(validationError);
      return;
    }

    try {
      const nextUser = await login({
        email: authF.email,
        password: authF.password,
        role: String(role).toUpperCase(),
      });
      if (nextUser.role !== "admin") clearAdminCollections();
      setProfileForm(profileFields(nextUser));
      setAuthModalState(null);
      const requestedPath = location.state?.from;
      const dashboardPath = { admin: "/admin", landlord: "/landlord", tenant: "/tenant" }[nextUser.role] || "/";
      navigate(requestedPath?.pathname
        ? { pathname: requestedPath.pathname, search: requestedPath.search, hash: requestedPath.hash }
        : dashboardPath, { replace: true });
      msg(`Welcome back, ${nextUser.data.name.split(" ")[0]}!`, "ok");
    } catch (err) {
      setAuthErr(err.message || "Login failed.");
      setAuthFieldErrors(Object.fromEntries((err.fieldErrors || []).map(item => [item.field, item.message])));
    }
  };

  const doRegister = async role => {
    setAuthErr("");
    setAuthFieldErrors({});
    const validationError = validateAuth();
    if (validationError) {
      setAuthErr(validationError);
      return;
    }
    if (dirty(authF.name)) {
      setAuthErr("Name contains inappropriate content.");
      return;
    }

    try {
      const nextUser = await register({
        name: authF.name,
        email: authF.email,
        password: authF.password,
        role,
      });
      if (nextUser.role === "landlord") setProfileForm(profileFields(nextUser));
      clearAdminCollections();

      if (role === "landlord") {
        setLandlords(l => [...l, nextUser.data]);
      } else {
        setTenants(t => [...t, nextUser.data]);
      }

      setAuthModalState(null);
      navigate(nextUser.role === "landlord" ? "/landlord" : "/tenant", { replace: true });
      msg("Account created! Welcome 🎉", "ok");
    } catch (err) {
      setAuthErr(err.message || "Registration failed.");
      setAuthFieldErrors(Object.fromEntries((err.fieldErrors || []).map(item => [item.field, item.message])));
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      clearAdminCollections();
      setTab("home");
      msg("Signed out.", "info");
    } catch (error) {
      msg(error.message || "Unable to sign out. Please try again.", "err");
    }
  };
  const toggleFavorite = id => {
    if (!user) {
      setAuthModal("tenant");
      return;
    }
    void toggleSavedHome(id).catch(error => msg(error.message || "Could not update saved homes.", "err"));
  };
  const shareProperty = async property => {
    const url = new URL(`/property/${encodeURIComponent(property.id)}`, window.location.origin).toString();
    const shareData = { title: property.title, text: `Take a look at ${property.title} on HABITATIONVIEW CONNECT 💫.`, url };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("Sharing is not available in this browser.");
      }
      await navigator.clipboard.writeText(url);
      msg("Listing link copied. You can share it with anyone.", "ok");
    } catch (error) {
      if (error.name !== "AbortError") msg(error.message || "Could not share this listing.", "err");
    }
  };

  // PROPERTY CRUD
  const deleteProp = (id, direct=false) => {
    if(direct){
      removeProperty(id)
        .then(() => {
          if(selProp?.id===id) setSelProp(null);
          msg("Listing deleted.","warn");
        })
        .catch(error => msg(error.response?.data?.message || error.message, "err"));
      return;
    }
    setConfModal({type:"delete",title:"Delete Listing",
      msg2:"This listing will be permanently removed.",
      onConfirm:()=>{ deleteProp(id,true); setConfModal(null); }});
  };

  const markTaken = id => {
    const initialForm = { tenantName: "", moveInDate: todayStr(), leaseMonths: "6" };
    externalTenancyFormRef.current = initialForm;
    setExternalTenancyForm(initialForm);
    setExternalTenancyError("");
    setConfModal({
      type: "external-tenancy",
      propertyId: id,
      title: "Record an external tenancy?",
      msg2: "Use this for a tenancy arranged outside HABITATIONVIEW CONNECT. The listing will be marked or remain taken, and the tenant name and lease term recorded privately for you and admins. Active HABITATIONVIEW CONNECT bookings cannot be replaced with an external record.",
      confirmLabel: "Record tenancy & mark taken",
      onConfirm: async () => {
        const formData = externalTenancyFormRef.current;
        const leaseMonths = Number(formData.leaseMonths);
        if (!formData.tenantName.trim() || !formData.moveInDate ||
            !Number.isInteger(leaseMonths) || leaseMonths < 1) {
          setExternalTenancyError("Enter the tenant name, move-in date, and a whole lease duration of at least one month.");
          return;
        }

        setExternalTenancyError("");
        setPropertyStatusUpdatingId(id);
        try {
          await updatePropertyStatusApi(id, "OCCUPIED", {
            externalTenancy: {
              tenantName: formData.tenantName.trim(),
              moveInDate: formData.moveInDate,
              leaseMonths,
            },
          });
          setConfModal(null);
          msg("External tenancy recorded. The listing is now marked taken.", "ok");
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to record the external tenancy.", "err");
        } finally {
          setPropertyStatusUpdatingId("");
        }
      },
    });
  };

  const markAvailable = id => {
    setConfModal({
      type: "external-vacancy",
      propertyId: id,
      title: "Confirm the property is vacant?",
      msg2: "Confirm that the recorded external tenancy has ended and the property is physically vacant. HABITATIONVIEW CONNECT will keep the tenancy record and mark the listing available.",
      confirmLabel: "Confirm vacant & mark available",
      onConfirm: async () => {
        setPropertyStatusUpdatingId(id);
        try {
          await updatePropertyStatusApi(id, "AVAILABLE", { confirmVacant: true });
          setConfModal(null);
          msg("Vacancy confirmed. The listing is now available.", "ok");
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to confirm vacancy.", "err");
        } finally {
          setPropertyStatusUpdatingId("");
        }
      },
    });
  };

  const resolveLegacyOccupancy = id => {
    setConfModal({
      type: "admin-vacancy",
      propertyId: id,
      title: "Resolve an untracked occupied listing?",
      msg2: "Use this only after confirming there is no active HABITATIONVIEW CONNECT booking and the property is physically vacant. The server blocks this correction while an active booking or external tenancy remains.",
      confirmLabel: "Confirm vacant & reopen listing",
      onConfirm: async () => {
        setPropertyStatusUpdatingId(id);
        try {
          await updatePropertyStatusApi(id, "AVAILABLE", { confirmVacant: true });
          setConfModal(null);
          msg("Legacy occupancy resolved. The listing is now available.", "ok");
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to resolve the listing status.", "err");
        } finally {
          setPropertyStatusUpdatingId("");
        }
      },
    });
  };

  const confirmAvailability = async id => {
    setAvailabilityConfirmingId(id);
    try {
      const updatedProperty = await confirmPropertyAvailabilityApi(id);
      if (selProp?.id === id) setSelProp(updatedProperty);
      msg("Availability confirmation updated.", "ok");
    } catch (error) {
      msg(error.response?.data?.message || error.message, "err");
    } finally {
      setAvailabilityConfirmingId("");
    }
  };

  const approveProp = id => {
    approvePropertyApi(id, true)
      .then(() => {
        msg("✅ Listing approved and live.","ok");
      })
      .catch(error => msg(error.response?.data?.message || error.message, "err"));
  };

  const flagProp = id => {
    approvePropertyApi(id, false)
      .then(() => {
        msg("🚩 Listing flagged and hidden.","warn");
      })
      .catch(error => msg(error.response?.data?.message || error.message, "err"));
  };

  const toggleAdminUserStatus = async (userEntry) => {
    if (!userEntry) return;

    const nextState = !userEntry.isActive;

    try {
      const updatedUser = await updateUserStatus(userEntry.id, nextState);
      setAdminUsers(current => current.map(item => item.id === updatedUser.id ? updatedUser : item));
      setLandlords(current => current.map(item => item.id === updatedUser.id ? updatedUser : item));
      setTenants(current => current.map(item => item.id === updatedUser.id ? updatedUser : item));
      msg(nextState ? "✅ User activated." : "🚫 User deactivated.", nextState ? "ok" : "warn");
    } catch (error) {
      msg(error.response?.data?.message || error.message || "Unable to update user status.", "err");
    } finally {
      setConfModal(null);
    }
  };

  const deleteAdminUser = async userEntry => {
    if (!userEntry) return;

    try {
      await deleteUser(userEntry.id);
      const nextUsers = adminUsers.filter(item => item.id !== userEntry.id);
      setAdminUsers(nextUsers);
      setLandlords(current => current.filter(item => item.id !== userEntry.id));
      setTenants(current => current.filter(item => item.id !== userEntry.id));
      setAdminUserCounts(current => ({
        total: Math.max(0, current.total - 1),
        landlords: userEntry.role === "LANDLORD" ? Math.max(0, current.landlords - 1) : current.landlords,
        tenants: userEntry.role === "TENANT" ? Math.max(0, current.tenants - 1) : current.tenants,
      }));
      msg("🗑️ User deleted.", "warn");
    } catch (error) {
      msg(error.response?.data?.message || error.message || "Unable to delete user.", "err");
    } finally {
      setConfModal(null);
    }
  };

  const addProp = async () => {
    setFormError("");
    setFormInvalid({});

    if(!form.title||!form.location||!form.rent){
      setFormInvalid({ title: !form.title, location: !form.location, rent: !form.rent });
      setFormError("Please complete all required fields before posting.");
      return;
    }
    if(dirtyObj(form)){
      setCwarn(true);
      setFormError("Inappropriate content detected. Please revise your listing.");
      msg("❌ Inappropriate content detected.","err");
      return;
    }

    setPropLoading(true);
    try {
      const mediaToSave = [...pendMedia];
      for (let index = 0; index < mediaToSave.length; index += 1) {
        if (!mediaToSave[index].file) continue;
        const uploadedMedia = await uploadPropertyMedia(mediaToSave[index].file);
        mediaToSave[index] = uploadedMedia;
        setPendMedia([...mediaToSave]);
      }
      if (editingProperty) {
        await updatePropertyApi(editingProperty.id, propertyPayload(form, mediaToSave));
      } else {
        await addProperty(propertyPayload(form, mediaToSave));
      }
      releaseMediaPreviews(pendMedia);
      setForm(emptyPropertyForm());
      setPendMedia([]); setCwarn(false); setEditingProperty(null);
      msg(editingProperty ? "Listing updated." : "Submitted for review.","ok");
      setLdTab("mylistings");
    } catch (error) {
      setFormError(error.response?.data?.message || error.message || "Unable to post listing.");
    } finally {
      setPropLoading(false);
    }
  };

  const saveProfile = async () => {
    const displayName = `${profileForm.firstName} ${profileForm.lastName}`.trim();
    if(dirty(displayName)){
      msg("❌ Name contains inappropriate content.","err");
      return;
    }
    setProfileSaving(true);
    try {
      await updateProfile(profileForm);
      msg("Profile saved!","ok");
    } catch (error) {
      msg(error.message || "Unable to save profile.","err");
    } finally {
      setProfileSaving(false);
    }
  };

  const submitPasswordChange = async event => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      const response = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (!response.data.success) {
        throw new Error(response.data.message || "Unable to change password.");
      }
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordSuccess("Password changed successfully.");
    } catch (error) {
      const responseData = error.response?.data;
      const details = responseData?.errors?.map(item => item.message).filter(Boolean) || [];
      setPasswordError(
        details.length
          ? `${responseData.message || "Validation failed"}: ${details.join(", ")}`
          : responseData?.message || error.message || "Unable to change password."
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const beginEditProperty = property => {
    setEditingProperty(property);
    setForm({
      title: property.title || "",
      location: property.location || "",
      rent: String(property.rent || ""),
      rooms: property.rooms || "",
      rules: property.rules || "",
      type: property.type || "Apartment",
      tags: (property.tags || []).join(", "),
      amenities: property.amenities || Object.fromEntries(
        amenityOptions.map(([key]) => [
          key,
          (property.tags || []).some(tag => amenityTagKey(tag) === amenityTagKey(key)),
        ])
      ),
    });
    setPendMedia(property.media || []);
    setFormError("");
    setFormInvalid({});
    setCwarn(false);
    setLdTab("listing");
  };

  const handleFiles = (files, setter) => {
    const selectedFiles = Array.from(files || []);
    const validFiles = selectedFiles.filter(file => (
      ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4", "video/webm", "video/quicktime"].includes(file.type)
      && file.size <= 50 * 1024 * 1024
    ));
    if (validFiles.length !== selectedFiles.length) {
      msg("Choose JPEG, PNG, WebP, or AVIF photos, or MP4, WebM, or MOV videos up to 50 MB each.", "err");
    }
    const addToMedia = setter || setPendMedia;
    const currentMedia = setter ? admMedia : pendMedia;
    const remainingSlots = Math.max(0, 20 - currentMedia.length);
    if (validFiles.length > remainingSlots) msg("A listing can have up to 20 photos and videos.", "err");
    addToMedia(current => [
      ...current,
      ...validFiles.slice(0, remainingSlots).map(file => ({
        url: URL.createObjectURL(file),
        type: file.type.startsWith("video/") ? "video" : "image",
        name: file.name,
        file,
      })),
    ]);
  };

  const openPropertyPayment = async ({ type, propId }) => {
    const purpose = type === "boost" ? "LISTING_BOOST" : "CONTACT_UNLOCK";
    setPayModal({ type, propId, paymentId: null, hasStkPush: false, status: null, amount: null, paymentLookupLoading: true });
    setPayPhone(user?.data?.phone || "");
    setPayError("");
    try {
      const pending = await getPropertyPayment(propId, purpose);
      if (pending) {
        setPayModal(current => current?.propId === propId && current?.type === type
          ? {
              ...current,
              paymentId: pending.id,
              hasStkPush: pending.hasStkPush,
              status: pending.status,
              amount: pending.amount,
              paymentLookupLoading: false,
            }
          : current);
      } else {
        setPayModal(current => current?.propId === propId && current?.type === type
          ? { ...current, paymentLookupLoading: false }
          : current);
      }
    } catch (error) {
      setPayError(error.response?.data?.message || error.message || "Unable to check for a pending payment.");
      setPayModal(current => current?.propId === propId && current?.type === type
        ? { ...current, paymentLookupLoading: false }
        : current);
    }
  };

  const handlePropertyPayment = async () => {
    if (!payModal || !payPhone.trim()) {
      setPayError("Enter the phone number that should receive the M-PESA prompt.");
      return;
    }
    if (payModal.hasStkPush && payModal.status === "PENDING") {
      setPayError("An M-PESA request is already active. Check its status instead of sending another prompt.");
      return;
    }

    setPayLoading(true);
    setPayError("");
    try {
      let paymentId = payModal.paymentId;
      if (!paymentId || payModal.status === "FAILED") {
        const payment = await createPropertyPayment({
          purpose: payModal.type === "boost" ? "LISTING_BOOST" : "CONTACT_UNLOCK",
          propertyId: payModal.propId,
          currency: "KES",
          method: "MPESA",
          phone: payPhone.trim(),
        });
        paymentId = payment.id;
        setPayModal(current => current ? {
          ...current,
          paymentId,
          amount: payment.amount,
          status: payment.status,
          hasStkPush: payment.hasStkPush,
        } : current);
        if (payment.status === "PENDING" && payment.hasStkPush) {
          setPayModal(current => current ? {
            ...current,
            message: "An M-PESA request is already active. Approve it on your phone or check its status.",
          } : current);
          return;
        }
      }

      const result = await initiateStkPush(paymentId, payPhone.trim());
      setPayModal(current => current ? {
        ...current,
        hasStkPush: true,
        status: "PENDING",
        message: result.responseDescription || "STK Push sent. Approve the request on your phone.",
      } : current);
    } catch (error) {
      setPayError(error.response?.data?.message || error.message || "Unable to initiate M-PESA STK Push.");
    } finally {
      setPayLoading(false);
    }
  };

  const refreshPropertyPaymentStatus = useCallback(async (queryDaraja = false) => {
    if (!payModal?.paymentId || propertyPaymentStatusCheckInFlight.current) return;
    propertyPaymentStatusCheckInFlight.current = true;
    setPayError("");
    try {
      const queryResult = queryDaraja ? await queryStkPushStatus(payModal.paymentId) : null;
      const payment = queryResult?.payment || await getPropertyPaymentById(payModal.paymentId);
      if (payment.status === "SUCCESS") {
        if (payment.purpose === "CONTACT_UNLOCK") {
          setUnlockedPropertyAccess(current => {
            const ids = current.userId === user?.data?.id ? current.ids : [];
            return {
              userId: user?.data?.id || null,
              ids: ids.includes(payment.property) ? ids : [...ids, payment.property],
            };
          });
        }
        setPayModal(null);
        msg(payment.purpose === "LISTING_BOOST"
          ? "M-PESA payment confirmed. Your listing is boosted for 30 days."
          : "M-PESA payment confirmed. Property contacts and full location are unlocked.", "ok");
        try {
          const updatedProperty = await loadProperty(payment.property);
          if (selProp?.id === payment.property) setSelProp(updatedProperty);
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Payment was confirmed, but listing details could not be refreshed.", "err");
        }
      } else {
        setPayModal(current => current ? {
          ...current,
          status: payment.status,
          hasStkPush: payment.status === "FAILED" ? false : Boolean(payment.hasStkPush),
          message: payment.status === "FAILED"
            ? queryResult?.resultDescription || "Payment was not completed. You can try again."
            : queryResult?.resultDescription
              ? `Daraja reports: ${queryResult.resultDescription}. Waiting for final confirmation.`
              : "Payment is still pending. Approve the request on your phone if it is waiting there.",
        } : current);
      }
    } catch (error) {
      setPayError(error.response?.data?.message || error.message || "Unable to refresh payment status.");
    } finally {
      propertyPaymentStatusCheckInFlight.current = false;
    }
  }, [loadProperty, payModal, refreshProperties, selProp?.id, user?.data?.id]);

  const openBookingForm = property => {
    if (!user || user.role !== "tenant") {
      setAuthModal("tenant");
      return;
    }

    if (!property || property.approved === false || property.status !== "available") {
      msg("This property is not currently available for booking.", "warn");
      return;
    }

    setBookingProperty(property);
    setBookingForm({ moveInDate: "", leaseMonths: "6", notes: "" });
    setBookingFormError("");
    setBookingFormOpen(true);
  };

  const resetBookingForm = () => {
    setBookingProperty(null);
    setBookingForm({ moveInDate: "", leaseMonths: "6", notes: "" });
    setBookingFormError("");
    setBookingFormOpen(false);
  };

  const submitBooking = async event => {
    if (event) event.preventDefault();

    if (!user || user.role !== "tenant") {
      setAuthModal("tenant");
      return;
    }

    if (!bookingProperty) {
      setBookingFormError("Select a property before submitting a booking request.");
      return;
    }

    if (!bookingForm.moveInDate) {
      setBookingFormError("Please choose a move-in date.");
      return;
    }

    const leaseMonths = Number(bookingForm.leaseMonths);
    if (!Number.isInteger(leaseMonths) || leaseMonths < 1) {
      setBookingFormError("Lease duration must be at least 1 month.");
      return;
    }

    setBookingSubmitting(true);
    setBookingFormError("");

    try {
      await createBooking({
        propertyId: bookingProperty.id,
        moveInDate: bookingForm.moveInDate,
        leaseMonths,
        notes: bookingForm.notes.trim(),
      });
      msg("Request sent. The listing stays available until the landlord confirms an arrangement.", "ok");
      resetBookingForm();
      await refreshProperties();
    } catch (error) {
      setBookingFormError(error.response?.data?.message || error.message || "Unable to submit booking.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleTenantCancelBooking = async bookingId => {
    try {
      await cancelBooking(bookingId);
      msg("Booking cancelled successfully.", "ok");
      await refreshProperties();
    } catch (error) {
      msg(error.response?.data?.message || error.message || "Unable to cancel booking.", "err");
    }
  };

  const requestBookingCompletion = (booking, action) => {
    const labels = {
      REQUEST: {
        title: "Request booking completion",
        confirmLabel: "Send request",
        message: "The other party must confirm before this booking closes. The property stays taken until the booking is completed.",
      },
      CONFIRM: {
        title: "Confirm booking completion",
        confirmLabel: "Confirm completion",
        message: "This closes the booking after both parties confirm. The listing is marked available again if no other confirmed booking remains.",
      },
      WITHDRAW: {
        title: "Withdraw completion request",
        confirmLabel: "Withdraw request",
        message: "The booking will remain active, and the other party will no longer be able to confirm this request.",
      },
    };
    const prompt = labels[action];
    setConfModal({
      type: "completion",
      title: prompt.title,
      msg2: prompt.message,
      confirmLabel: prompt.confirmLabel,
      onConfirm: async () => {
        setConfModal(null);
        setCompletionLoadingId(booking.id);
        try {
          const updated = await updateBookingCompletion(booking.id, action);
          msg(updated.status === "COMPLETED"
            ? "Booking completed. Availability was updated if no other confirmed booking remains."
            : action === "WITHDRAW"
              ? "Completion request withdrawn."
              : "Completion request sent. The other party must confirm.");
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to update tenancy completion.", "err");
        } finally {
          setCompletionLoadingId("");
        }
      },
    });
  };

  const renderCompletionControls = booking => {
    if (booking.status !== "APPROVED") return null;
    if (["PENDING", "DISPUTED"].includes(booking.terminationRequestStatus)) return null;
    const role = String(user?.role || "").toUpperCase();
    const requester = booking.completionRequestedBy;
    const leaseEnd = leaseTermEndsAt(booking);
    if (!leaseEnd || APP_INITIALIZED_AT < leaseEnd.getTime()) {
      return (
        <>
          <span className="arow-meta" role="status">
            {requester ? "A completion request is pending, but it cannot be confirmed yet. " : ""}
            Completion becomes available after {leaseTermEndLabel(booking) || "the agreed lease end date"}. For an earlier end, use the early termination process.
          </span>
          {requester === role && (
            <button
              className="bghost"
              disabled={completionLoadingId === booking.id}
              onClick={() => requestBookingCompletion(booking, "WITHDRAW")}
            >
              Withdraw request
            </button>
          )}
        </>
      );
    }
    if (requester === role) {
      return (
        <>
          <span className="arow-meta" role="status">Waiting for the other party to confirm completion.</span>
          <button
            className="bghost"
            disabled={completionLoadingId === booking.id}
            onClick={() => requestBookingCompletion(booking, "WITHDRAW")}
          >
            Withdraw request
          </button>
        </>
      );
    }
    return (
      <>
        <button
          className={requester ? "bapp" : "bghost"}
          disabled={completionLoadingId === booking.id}
          onClick={() => requestBookingCompletion(booking, requester ? "CONFIRM" : "REQUEST")}
        >
          {completionLoadingId === booking.id
            ? "Updating…"
            : requester
              ? "Confirm completion"
              : "Request completion"}
        </button>
      </>
    );
  };

  const requestEarlyTerminationAction = (booking, action) => {
    const prompts = {
      REQUEST: {
        title: "Request early tenancy termination?",
        message: "Share a clear reason with the tenant. The tenancy remains active unless the tenant agrees or an admin resolves a dispute.",
        confirmLabel: "Send request",
      },
      AGREE: {
        title: "Agree to end the tenancy?",
        message: "This ends the active tenancy by mutual agreement. The listing becomes available only if no other active tenancy remains.",
        confirmLabel: "Agree and end tenancy",
      },
      DISPUTE: {
        title: "Ask an admin to review?",
        message: "The tenancy will remain active while an admin reviews the landlord’s early termination request.",
        confirmLabel: "Dispute request",
      },
      WITHDRAW: {
        title: "Withdraw early termination request?",
        message: "The request will close and the tenancy will remain active.",
        confirmLabel: "Withdraw request",
      },
    };
    const prompt = prompts[action];
    if (action === "REQUEST") setTerminationReason("");
    setConfModal({
      type: "completion",
      title: prompt.title,
      msg2: prompt.message,
      confirmLabel: prompt.confirmLabel,
      terminationAction: action,
      onConfirm: async () => {
        if (action === "REQUEST" && terminationReason.trim().length < 10) {
          msg("Please provide a reason of at least 10 characters.", "err");
          return;
        }
        setConfModal(null);
        setCompletionLoadingId(booking.id);
        try {
          const updated = await updateEarlyTermination(
            booking.id,
            action,
            action === "REQUEST" ? terminationReason.trim() : ""
          );
          msg(updated.status === "COMPLETED"
            ? "Tenancy ended by agreement. Availability was updated if no other active tenancy remains."
            : action === "REQUEST"
              ? "Early termination request sent to the tenant."
              : action === "DISPUTE"
                ? "The request is disputed and awaiting admin review."
                : action === "WITHDRAW"
                  ? "Early termination request withdrawn."
                  : "You agreed to end the tenancy.");
          await refreshProperties();
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to update early termination request.", "err");
        } finally {
          setCompletionLoadingId("");
        }
      },
    });
  };

  const renderTerminationControls = booking => {
    if (booking.status !== "APPROVED") return null;
    const requestStatus = booking.terminationRequestStatus || "NONE";
    const role = String(user?.role || "").toUpperCase();
    if (requestStatus === "PENDING") {
      if (role === "LANDLORD") {
        return <button className="bghost" disabled={completionLoadingId === booking.id} onClick={() => requestEarlyTerminationAction(booking, "WITHDRAW")}>Withdraw request</button>;
      }
      if (role === "TENANT") {
        return (
          <>
            <button className="bapp" disabled={completionLoadingId === booking.id} onClick={() => requestEarlyTerminationAction(booking, "AGREE")}>Agree to end tenancy</button>
            <button className="bdel" disabled={completionLoadingId === booking.id} onClick={() => requestEarlyTerminationAction(booking, "DISPUTE")}>Dispute request</button>
          </>
        );
      }
    }
    if (requestStatus === "DISPUTED") {
      return <span className="arow-meta" role="status">Disputed · awaiting admin review</span>;
    }
    if (role === "LANDLORD" && !booking.completionRequestedBy) {
      return <button className="bdel" disabled={completionLoadingId === booking.id} onClick={() => requestEarlyTerminationAction(booking, "REQUEST")}>Request early termination</button>;
    }
    return null;
  };

  useEffect(() => {
    if (!payModal?.paymentId || !payModal.hasStkPush || payModal.status !== "PENDING") return undefined;
    const timer = window.setInterval(() => {
      void refreshPropertyPaymentStatus();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [payModal?.paymentId, payModal?.hasStkPush, payModal?.status, refreshPropertyPaymentStatus]);

  const handleApproveBooking = async bookingId => {
    setBookingConflictId("");
    try {
      await approveBooking(bookingId);
      msg("Request confirmed; the property is now marked taken.", "ok");
      await refreshProperties();
    } catch (error) {
      const conflictId = error.response?.data?.data?.conflictingBooking?.id;
      if (error.response?.status === 409 && conflictId) {
        setBookingConflictId(conflictId);
        await loadLandlordBookings({ limit: 100 });
      }
      msg(error.response?.data?.message || error.message || "Unable to approve booking.", "err");
    }
  };

  const requestMarkTestBooking = booking => {
    setConfModal({
      type: "test-data",
      title: "Mark this booking as test data?",
      msg2: "This admin-only label is explicit and auditable. Completed bookings cannot be marked.",
      onConfirm: async () => {
        try {
          await markBookingAsTestData(booking.id);
          await loadAdminBookings(adminBookingsPagination?.page || 1);
          msg("Booking marked as test data.", "ok");
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to mark booking.", "err");
        } finally {
          setConfModal(null);
        }
      },
    });
  };

  const requestResolveBooking = booking => {
    setConfModal({
      type: "completion",
      title: "Resolve this booking and availability?",
      confirmLabel: "Close booking",
      msg2: "This admin action closes the active booking. The property is marked available only if no other confirmed booking remains. Use this after reviewing a dispute or verifying the tenancy has ended.",
      onConfirm: async () => {
        setConfModal(null);
        try {
          await resolveBookingAvailability(booking.id);
          await Promise.all([
            loadAdminBookings(adminBookingsPagination?.page || 1),
            refreshProperties(),
          ]);
          msg("Booking resolved. Availability changed only if no other confirmed booking remains.", "ok");
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to resolve booking availability.", "err");
        }
      },
    });
  };

  const requestResolveEarlyTermination = (booking, resolution) => {
    const endsTenancy = resolution === "END_TENANCY";
    setConfModal({
      type: "completion",
      title: endsTenancy ? "End this tenancy?" : "Keep this tenancy active?",
      confirmLabel: endsTenancy ? "End tenancy" : "Keep active",
      msg2: endsTenancy
        ? "This resolves the dispute in favor of ending the tenancy. The listing becomes available only if no other active tenancy remains."
        : "This closes the termination request. The tenancy remains active and the listing stays occupied.",
      onConfirm: async () => {
        setConfModal(null);
        setCompletionLoadingId(booking.id);
        try {
          await resolveEarlyTermination(booking.id, resolution);
          await Promise.all([
            loadAdminBookings(adminBookingsPagination?.page || 1),
            refreshProperties(),
          ]);
          msg(endsTenancy
            ? "Dispute resolved. Tenancy ended and availability updated if appropriate."
            : "Dispute resolved. The tenancy remains active.", "ok");
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to resolve early termination dispute.", "err");
        } finally {
          setCompletionLoadingId("");
        }
      },
    });
  };

  const requestCloseTestBooking = booking => {
    setConfModal({
      type: "close-test",
      title: "Close this test booking?",
      msg2: "The booking will be cancelled and the listing released if no other confirmed booking remains.",
      onConfirm: async () => {
        try {
          await closeTestBooking(booking.id);
          await loadAdminBookings(adminBookingsPagination?.page || 1);
          await refreshProperties();
          msg("Test booking closed.", "ok");
        } catch (error) {
          msg(error.response?.data?.message || error.message || "Unable to close test booking.", "err");
        } finally {
          setConfModal(null);
        }
      },
    });
  };

  const handleRejectBooking = async bookingId => {
    try {
      await rejectBooking(bookingId);
      msg("Booking rejected.", "ok");
      await refreshProperties();
    } catch (error) {
      msg(error.response?.data?.message || error.message || "Unable to reject booking.", "err");
    }
  };

  const postAnn = async () => {
    if(!annF.title||!annF.body){ msg("Fill all fields.","warn"); return; }
    if(dirty(annF.title)||dirty(annF.body)){ msg("❌ Inappropriate content.","err"); return; }
    setAnnLoading(true);
    try {
      await Promise.resolve();
      setAnns(l=>[{id:"A"+Date.now(),...annF,date:todayStr(),active:true},...l]);
      setAnnF({title:"",body:"",type:"success"});
      msg("✅ Announcement published!","ok");
    } finally {
      setAnnLoading(false);
    }
  };

  const adminPostListing = async () => {
    if(!admListF.title||!admListF.location||!admListF.rent){ msg("Fill required fields.","warn"); return; }
    if(dirtyObj(admListF)){ msg("❌ Inappropriate content.","err"); return; }
    setAdminListingLoading(true);
    try {
      const np = await addProperty(propertyPayload(admListF, admMedia));
      await approvePropertyApi(np.id, true);
      await featurePropertyApi(np.id, true);
      setAdmListF({title:"",location:"",rent:"",rooms:"",type:"Apartment",rules:"",tags:""});
      setAdmMedia([]);
      msg("✅ Admin listing live & boosted!","ok");
    } catch (error) {
      msg(error.response?.data?.message || error.message || "Unable to post listing.", "err");
    } finally {
      setAdminListingLoading(false);
    }
  };

  const liveProp = propertyId && selProp && String(selProp.id) === String(propertyId)
    ? selProp
    : null;
  const selectedLandlord = liveProp?.landlord ? {
    name: [liveProp.landlord.firstName, liveProp.landlord.lastName].filter(Boolean).join(" "),
    email: liveProp.landlord.email,
    phone: liveProp.landlord.phone,
    joined: liveProp.landlord.createdAt,
  } : (liveProp ? landlords.find(l=>l.id===liveProp.landlordId) : null);
  const canManage = liveProp && (user?.role==="admin"||(user?.role==="landlord"&&liveProp.landlordId===user?.data?.id));
  const activeAnns = anns.filter(a=>a.active);
  const activeTab = tab;
  const openProperty = property => {
    modalOpenerRef.current = document.activeElement;
    setSelProp(property);
    setMidx(0);
    if (!location.pathname.startsWith("/property/")) {
      navigate(`/property/${property.id}`, {
        state: { from: { pathname: location.pathname, search: location.search, hash: location.hash } },
      });
    }
  };

  useEffect(() => {
    if (liveProp) {
      document.body.style.overflow = "hidden";
      modalRef.current?.focus();
      return () => { document.body.style.overflow = ""; };
    }
    return undefined;
  }, [liveProp]);

  // ── RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {/* HEADER */}
      <Navbar
        tab={tab}
        setTab={setTab}
        favoritesCount={favorites.length}
        user={user}
        logout={logout}
        setAuthModal={setAuthModal}
        onChangePassword={() => {
          setPasswordError("");
          setPasswordSuccess("");
          setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setPasswordModalOpen(true);
        }}
      />

      {notFound ? (
        <main id="main-content" ref={mainRef} className="not-found-main">
          <NotFound />
        </main>
      ) : (
      <main id="main-content" ref={mainRef}>
      {tab !== "home" && <h1 className="sr-only" tabIndex={-1}>
        {tab === "guide" ? "How HABITATIONVIEW CONNECT 💫 Works" : tab === "tenant" ? "Find a Home" : tab === "saved" ? "Saved Homes" : tab === "landlord" ? "Landlord Dashboard" : "Admin Dashboard"}
      </h1>}
      {/* ANN BAR */}
      {tenantAnnouncements.length>0 && tab!=="admin" && (
        <div className="annbar">
          {tenantAnnouncements.map(a=>(
            <div key={a.id} className={`anntag at-${a.type}`}>
              {a.type==="success" ? <Icon name="checkCircle" /> : a.type==="info" ? <Icon name="info" /> : <Icon name="alert" />} {a.title}: {a.body}
            </div>
          ))}
        </div>
      )}

      {announcementError && tab === "tenant" && (
        <div className="form-error content-status-error" role="alert">
          Unable to load announcements: {announcementError}
        </div>
      )}

      {propertiesError && (
        <div className="form-error content-status-error" role="alert">
          Unable to load properties: {propertiesError}
          <button type="button" className="bghost retry-inline-button" onClick={() => refreshProperties()}>Retry</button>
        </div>
      )}
      {paymentConfigError && <div className="form-error content-status-error" role="alert">Unable to load M-PESA pricing: {paymentConfigError}</div>}
      {unlockedPropertiesError && user?.role === "tenant" && <div className="form-error content-status-error" role="alert">Unable to load your unlocked properties: {unlockedPropertiesError}</div>}
      {propertyId && !propertiesLoading && !liveProp && !propertiesError && (
        <div className="page" role="alert"><div className="noresult"><h3>Property not found</h3><p>This listing is unavailable or no longer visible.</p></div></div>
      )}

      {/* ─── HOME ─── */}
      {activeTab === "home" && (
        <Home
          user={user}
          setTab={setTab}
          setAuthModal={setAuthModal}
          propertiesLoading={propertiesLoading}
          propertyPagination={propertyPagination}
          props={props}
          settings={settings}
          clearPropertyFilters={clearPropertyFilters}
          search={search}
          updateSearch={updateSearch}
          budget={budget}
          updateBudget={updateBudget}
          ptype={ptype}
          updatePropertyType={updatePropertyType}
          county={county}
          updateCounty={updateCounty}
          town={town}
          updateTown={updateTown}
          bedrooms={bedrooms}
          updateBedrooms={updateBedrooms}
          amenities={amenities}
          updateAmenities={updateAmenities}
          sort={sort}
          updateSort={updateSort}
          removePropertyFilter={removePropertyFilter}
          propertiesError={propertiesError}
          featuredProps={featuredProps}
          openProperty={openProperty}
          deleteProp={deleteProp}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          filtered={filtered}
          remainingProps={remainingProps}
          setPropertyPage={setPropertyPage}
        />
      )}

      {/* ─── TENANT BROWSE ─── */}
      {activeTab === "tenant" && (
        <Tenant
          user={user}
          setTab={setTab}
          setAuthModal={setAuthModal}
          tenantFirstName={tenantFirstName}
          tenantUnlockedProps={tenantUnlockedProps}
          unlockedRent={unlockedRent}
          propertyPagination={propertyPagination}
          filtered={filtered}
          tenantLoading={tenantLoading}
          tenantError={tenantError}
          tenantBookings={tenantBookings}
          renderCompletionControls={renderCompletionControls}
          renderTerminationControls={renderTerminationControls}
          handleTenantCancelBooking={handleTenantCancelBooking}
          openProperty={openProperty}
          search={search}
          updateSearch={updateSearch}
          budget={budget}
          updateBudget={updateBudget}
          ptype={ptype}
          updatePropertyType={updatePropertyType}
          county={county}
          updateCounty={updateCounty}
          town={town}
          updateTown={updateTown}
          bedrooms={bedrooms}
          updateBedrooms={updateBedrooms}
          amenities={amenities}
          updateAmenities={updateAmenities}
          sort={sort}
          updateSort={updateSort}
          removePropertyFilter={removePropertyFilter}
          clearPropertyFilters={clearPropertyFilters}
          propertiesLoading={propertiesLoading}
          propertiesError={propertiesError}
          refreshProperties={refreshProperties}
          deleteProp={deleteProp}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          setPropertyPage={setPropertyPage}
        />
      )}

      {activeTab==="saved" && (
        <SavedHomes
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onView={openProperty}
          onBrowse={() => setTab("home")}
          user={user}
          loadingSavedHomes={savedHomesLoading}
          savedHomesError={savedHomesError}
          onRetrySavedHomes={retrySavedHomes}
          onClearSavedHomes={clearSavedHomesRequest}
          onSignIn={() => setAuthModal("tenant")}
        />
      )}

      {/* ─── LANDLORD DASHBOARD ─── */}
      {activeTab === "landlord" && user?.role === "landlord" && (
        <Landlord
          user={user}
          landFirstName={landFirstName}
          setLdTab={setLdTab}
          ldTab={ldTab}
          myProps={myProps}
          myAvailable={myAvailable}
          myTaken={myTaken}
          myBoosted={myBoosted}
          myPending={myPending}
          myAvailabilityDue={myAvailabilityDue}
          myListingsNeedingDetails={myListingsNeedingDetails}
          myBoostsExpiring={myBoostsExpiring}
          confirmAvailability={confirmAvailability}
          availabilityConfirmingId={availabilityConfirmingId}
          beginEditProperty={beginEditProperty}
          openPropertyPayment={openPropertyPayment}
          activeTenancyLoading={activeTenancyLoading}
          activeTenancyError={activeTenancyError}
          loadActiveLandlordBookings={loadActiveLandlordBookings}
          activeLandlordBookings={activeLandlordBookings}
          renderCompletionControls={renderCompletionControls}
          renderTerminationControls={renderTerminationControls}
          bookingConflictId={bookingConflictId}
          landlordLoading={landlordLoading}
          landlordError={landlordError}
          landlordBookings={landlordBookings}
          handleApproveBooking={handleApproveBooking}
          handleRejectBooking={handleRejectBooking}
          landlordBookingsPagination={landlordBookingsPagination}
          loadLandlordBookings={loadLandlordBookings}
          profileForm={profileForm}
          setProfileForm={setProfileForm}
          profileSaving={profileSaving}
          saveProfile={saveProfile}
          fileRef={fileRef}
          dragOv={dragOv}
          setDragOv={setDragOv}
          handleFiles={handleFiles}
          pendMedia={pendMedia}
          setPendMedia={setPendMedia}
          releaseMediaPreviews={releaseMediaPreviews}
          editingProperty={editingProperty}
          setEditingProperty={setEditingProperty}
          form={form}
          setForm={setForm}
          formInvalid={formInvalid}
          setFormInvalid={setFormInvalid}
          formError={formError}
          setFormError={setFormError}
          cwarn={cwarn}
          setCwarn={setCwarn}
          propLoading={propLoading}
          addProp={addProp}
          emptyPropertyForm={emptyPropertyForm}
          amenityOptions={amenityOptions}
          externalTenancyFor={externalTenancyFor}
          externalLeaseTermEndsAt={externalLeaseTermEndsAt}
          externalLeaseEndLabel={externalLeaseEndLabel}
          externalDateLabel={externalDateLabel}
          currentTime={currentTime}
          markTaken={markTaken}
          markAvailable={markAvailable}
          propertyStatusUpdatingId={propertyStatusUpdatingId}
          settings={settings}
          deleteProp={deleteProp}
        />
      )}
      {activeTab === "landlord" && !user && (
        <div className="page access-required-page">
          <h2>
            Landlord Dashboard
          </h2>
          <p>Log in to manage your listings.</p>
          <button className="bp" onClick={() => setAuthModal("landlord")}>Login / Sign Up Free →</button>
        </div>
      )}

      {/* ─── ADMIN PANEL ─── */}
      {activeTab === "admin" && (
        <Admin
          user={user}
          setAuthModal={setAuthModal}
          adTab={adTab}
          setAdTab={setAdTab}
          propertiesLoading={propertiesLoading}
          propertiesError={propertiesError}
          adminPropertyStats={adminPropertyStats}
          adminUsersLoading={adminUsersLoading}
          adminUsersError={adminUsersError}
          adminUserCounts={adminUserCounts}
          adminPropertyStatusReady={adminPropertyStatusReady}
          adminPropertySetComplete={adminPropertySetComplete}
          flagged={flagged}
          pending={pending}
          taken={taken}
          activeAnns={activeAnns}
          props={props}
          landlords={landlords}
          tenants={tenants}
          anns={anns}
          setAnns={setAnns}
          approveProp={approveProp}
          flagProp={flagProp}
          deleteProp={deleteProp}
          externalTenancyFor={externalTenancyFor}
          externalLeaseEndLabel={externalLeaseEndLabel}
          resolveLegacyOccupancy={resolveLegacyOccupancy}
          propertyStatusUpdatingId={propertyStatusUpdatingId}
          toggleAdminUserStatus={toggleAdminUserStatus}
          deleteAdminUser={deleteAdminUser}
          setConfModal={setConfModal}
          annF={annF}
          setAnnF={setAnnF}
          postAnn={postAnn}
          annLoading={annLoading}
          admFileRef={admFileRef}
          handleFiles={handleFiles}
          admMedia={admMedia}
          setAdmMedia={setAdmMedia}
          admListF={admListF}
          setAdmListF={setAdmListF}
          adminPostListing={adminPostListing}
          adminListingLoading={adminListingLoading}
          settings={settings}
          setSettings={setSettings}
          bannedWords={BANNED}
          msg={msg}
          openProperty={openProperty}
          updatePropertyStatusApi={updatePropertyStatusApi}
          refreshProperties={refreshProperties}
          adminBookings={adminBookings}
          adminBookingsLoading={adminBookingsLoading}
          adminBookingsError={adminBookingsError}
          adminBookingsPagination={adminBookingsPagination}
          loadAdminBookings={loadAdminBookings}
          completionLoadingId={completionLoadingId}
          requestResolveBooking={requestResolveBooking}
          requestResolveEarlyTermination={requestResolveEarlyTermination}
          requestCloseTestBooking={requestCloseTestBooking}
          requestMarkTestBooking={requestMarkTestBooking}
        />
      )}

      {/* ─── GUIDE ─── */}
      {tab==="guide" && <div className="page">
        <div className="sh"><div className="shey">Get Started</div><div className="shtt">How HABITATIONVIEW CONNECT 💫 Works</div></div>
        <div className="ggrid">
          {[
            {n:"01",t:"Free Tenant Login",d:"Sign up as a tenant for free. Browse all listings with photos, videos, and property details instantly."},
            {n:"02",t:"Unlock Contacts",d:`Pay KSh ${settings.unlockFee} through a server-initiated M-PESA STK prompt to reveal the landlord's contact details and full property location. Access is granted after Daraja confirms payment.`},
            {n:"03",t:"Free Landlord Listing",d:"Landlords sign up and list properties for free with photos, videos, contact info, and social media links."},
            {n:"04",t:"Boost Your Listing",d:`Pay KSh ${settings.boostFee} through M-PESA to feature an approved available listing for 30 days. The boost is applied after Daraja confirms payment.`},
            {n:"05",t:"Booking & Availability",d:"A booking request records interest but does not reserve a home. The landlord confirms only after arrangements are agreed; this marks the listing taken. For an agreement made outside HABITATIONVIEW CONNECT, landlords record the tenant and lease dates when marking it taken, including existing untracked tenancies."},
            {n:"06",t:"Platform Payments Only",d:"HABITATIONVIEW CONNECT only processes payments for contact unlocks and optional listing boosts. Tenants and landlords coordinate all other arrangements directly."},
            {n:"07",t:"Mark Available Again",d:"Both parties confirm completion for a HABITATIONVIEW CONNECT tenancy. For an external tenancy, the landlord can confirm vacancy only after the recorded lease term ends. Admins can resolve disputed HABITATIONVIEW CONNECT tenancies after review."},
            {n:"08",t:"Save & Share Homes",d:"Use the heart on a listing to keep it in Saved Homes on this browser, or share its listing link with friends and family."},
          ].map(s=>(
            <div key={s.n} className="gcard">
              <div className="gnum">{s.n}</div><h4>{s.t}</h4><p>{s.d}</p>
            </div>
          ))}
        </div>
      </div>}
      </main>
      )}

      <Footer user={user} setTab={setTab} setAuthModal={setAuthModal} />

      {/* ─── PROPERTY MODAL ─── */}
      {liveProp && (
        <Modal dialogRef={modalRef} labelledBy="property-details-title" onBackdropClick={closeModal}>
            <div className="mhero" style={{background:`linear-gradient(135deg,${liveProp.color}cc,${liveProp.color}77)`}}>
              {liveProp.media?.length>0 ? (
                liveProp.media[midx]?.type==="video"
                  ? <video src={liveProp.media[midx].url} autoPlay muted loop playsInline preload="metadata" aria-label={liveProp.title} />
                  : <img src={liveProp.media[midx].url} alt={liveProp.title} decoding="async" />
              ) : (
                <div className="mhero-empty" aria-label={`${liveProp.title} image unavailable`}>
                  <span className="fallback-mark">⌂</span><strong>{liveProp.initials}</strong><small>Image coming soon</small>
                </div>
              )}
              <div className="mhero-ov" />
              {canManage && <button className="bdel" aria-label={`Delete listing: ${liveProp.title}`} style={{position:"absolute",top:12,left:12,zIndex:10}} onClick={()=>deleteProp(liveProp.id)}><Icon name="trash" /> Delete</button>}
              <button className="mclose" aria-label="Close property details" onClick={closeModal}>✕</button>
            </div>
            <PropertyGallery media={liveProp.media} midx={midx} setMidx={setMidx} />
            <PropertyDetails
              liveProp={liveProp}
              landlord={selectedLandlord}
              user={user}
              isUnlocked={isUnlocked}
              settings={settings}
              onRequestPayment={openPropertyPayment}
              setAuthModal={setAuthModal}
              closeModal={closeModal}
              canBook={Boolean(user && user.role === "tenant" && liveProp?.status === "available" && liveProp?.approved !== false)}
              onBookRequest={() => openBookingForm(liveProp)}
              onShare={shareProperty}
            />
            {canManage && (
              <PropertyActions
                canManage={canManage}
                liveProp={liveProp}
                markTaken={markTaken}
                markAvailable={markAvailable}
                canConfirmExternalVacancy={Boolean(
                  externalLeaseTermEndsAt(externalTenancyFor(liveProp)) &&
                  currentTime >= externalLeaseTermEndsAt(externalTenancyFor(liveProp)).getTime()
                )}
                flagProp={flagProp}
                approveProp={approveProp}
                setSelProp={setSelProp}
                user={user}
              />
            )}
        </Modal>
      )}

      {/* ─── BOOKING MODAL ─── */}
      {bookingFormOpen && bookingProperty && (
        <Modal dialogRef={modalRef} labelledBy="booking-title" className="auth" onBackdropClick={resetBookingForm}>
            <button className="mclose" aria-label="Close booking form" onClick={resetBookingForm}>✕</button>
            <div className="auth-head">
              <div className="auth-icon"><Icon name="calendar" /></div>
              <div>
                <h2 id="booking-title" className="auth-title">Request Booking</h2>
                <p className="auth-subtitle">{bookingProperty.title}</p>
              </div>
            </div>

            <form onSubmit={submitBooking}>
              <div className="fg">
                <label htmlFor="booking-move-in-date">Move-in date</label>
                <input id="booking-move-in-date" type="date" min={todayStr()} value={bookingForm.moveInDate} onChange={e=>setBookingForm({...bookingForm, moveInDate: e.target.value})} disabled={bookingSubmitting} />
              </div>
              <div className="fg">
                <label htmlFor="booking-lease-months">Lease duration (months)</label>
                <input id="booking-lease-months" type="number" min="1" step="1" value={bookingForm.leaseMonths} onChange={e=>setBookingForm({...bookingForm, leaseMonths: e.target.value})} disabled={bookingSubmitting} />
              </div>
              <div className="fg">
                <label htmlFor="booking-notes">Notes</label>
                <textarea id="booking-notes" rows="4" value={bookingForm.notes} onChange={e=>setBookingForm({...bookingForm, notes: e.target.value})} disabled={bookingSubmitting} placeholder="Optional notes for the landlord" />
              </div>
              {bookingFormError && <div className="aerr">⚠️ {bookingFormError}</div>}
              <button className="bp auth-submit" type="submit" disabled={bookingSubmitting} aria-busy={bookingSubmitting}>
                {bookingSubmitting ? "Submitting booking…" : "Submit Booking Request →"}
              </button>
            </form>
        </Modal>
      )}

      {/* ─── AUTH MODAL ─── */}
      {authModal && (
        <Modal dialogRef={modalRef} labelledBy="auth-title" className="auth" onBackdropClick={() => setAuthModal(null)}>
            <button className="mclose" aria-label="Close authentication" onClick={()=>setAuthModal(null)}>✕</button>
            <div className="auth-head">
              <div className="auth-icon"><Icon name={authF.mode==="forgot"||authF.mode==="reset"||authModal==="admin" ? "key" : authModal==="landlord" ? "home" : "user"} /></div>
              <div>
                <h2 id="auth-title" className="auth-title">
                  {authF.mode==="forgot" ? "Reset your password"
                    : authF.mode==="reset" ? "Choose a new password"
                      : authModal==="admin" ? "Admin Access"
                        : authModal==="landlord" ? "Landlord Portal" : "Tenant Portal"}
                </h2>
                <p className="auth-subtitle">
                  {authF.mode==="forgot"
                    ? "Enter your account email and we’ll send a secure, time-limited reset link if an account exists."
                    : authF.mode==="reset"
                      ? "Choose a new password with at least 8 characters."
                      : authModal==="admin"
                        ? "Restricted access for administrators only."
                        : authModal==="landlord"
                          ? "Join free to list properties, manage bookings and share your space."
                          : `Browse homes and unlock landlord contacts for KSh ${settings.unlockFee}.`}
                </p>
              </div>
            </div>
            {(authF.mode==="login" || authF.mode==="register") && (
              <div className="auth-role-tabs" role="group" aria-label="Account type">
                {["tenant","landlord","admin"].map(role => (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={authModal===role}
                    className={authModal===role ? "selected" : ""}
                    onClick={() => setAuthModal(role)}
                  >
                    {role === "tenant" ? "Tenant" : role === "landlord" ? "Landlord" : "Admin"}
                  </button>
                ))}
              </div>
            )}
            {(authF.mode==="login" || authF.mode==="register") && authModal!=="admin" && (
              <div className="auth-tabs">
                <button type="button" className={`at${authF.mode==="login"?" on":""}`} onClick={()=>switchAuthMode("login")}>Sign In</button>
                <button type="button" className={`at${authF.mode==="register"?" on":""}`} onClick={()=>switchAuthMode("register")}>Sign Up Free</button>
              </div>
            )}
            {authErr && <div className="aerr">⚠️ {authErr}</div>}
            {authNotice && <div className="field-success" role="status">{authNotice}</div>}
            {authF.mode==="register" && authModal!=="admin" && (
              <div className="fg">
                <label htmlFor="auth-full-name">Full Name</label>
                <input id="auth-full-name" ref={authNameRef} maxLength={80} placeholder="e.g. Jane Doe" value={authF.name} onChange={e=>{setAuthF({...authF,name:e.target.value});setAuthFieldErrors(current=>({...current,name:undefined}));}} disabled={authLoading} aria-invalid={Boolean(authFieldErrors.name)} />
                {authFieldErrors.name && <div className="field-error" role="alert">{authFieldErrors.name}</div>}
              </div>
            )}
            {authF.mode!=="reset" && (
              <div className="fg">
                <label htmlFor="auth-email">Email</label>
                <input id="auth-email" ref={authEmailRef} maxLength={120} type="email" autoComplete="email" placeholder="you@example.com" value={authF.email} onChange={e=>{setAuthF({...authF,email:e.target.value});setAuthErr("");setAuthNotice("");setAuthFieldErrors(current=>({...current,email:undefined}));}} disabled={authLoading || passwordResetLoading} aria-invalid={Boolean(authFieldErrors.email || (authErr && authF.email && !/^\S+@\S+\.\S+$/.test(authF.email)))} />
                {authFieldErrors.email && <div className="field-error" role="alert">{authFieldErrors.email}</div>}
              </div>
            )}
            {(authF.mode==="login" || authF.mode==="register") && (
              <div className="fg">
                <label htmlFor="auth-password">Password</label>
                <div className="password-field"><input id="auth-password" ref={authPasswordRef} maxLength={128} type={showPassword ? "text" : "password"} autoComplete={authF.mode==="register"?"new-password":"current-password"} placeholder="••••••••" value={authF.password} onChange={e=>{setAuthF({...authF,password:e.target.value});setAuthErr("");setAuthNotice("");setAuthFieldErrors(current=>({...current,password:undefined}));}} disabled={authLoading} aria-invalid={Boolean(authFieldErrors.password || (authErr && authF.password.length < 8))} /><button type="button" className="password-toggle" onClick={() => setShowPassword(visible => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}><Icon name={showPassword ? "eyeOff" : "eye"} /></button></div>
                {authFieldErrors.password && <div className="field-error" role="alert">{authFieldErrors.password}</div>}
                {authF.mode==="login" && (
                  <div className="auth-forgot-row">
                    <button type="button" className="auth-forgot-link" onClick={()=>switchAuthMode("forgot")}>Forgot password?</button>
                  </div>
                )}
              </div>
            )}
            {authF.mode==="reset" && new URLSearchParams(location.search).get("token") && (
              <>
                <div className="fg">
                  <label htmlFor="reset-new-password">New password</label>
                  <input id="reset-new-password" type="password" autoComplete="new-password" minLength={8} value={passwordResetForm.newPassword} onChange={event=>setPasswordResetForm(current=>({...current,newPassword:event.target.value}))} disabled={passwordResetLoading} required />
                </div>
                <div className="fg">
                  <label htmlFor="reset-confirm-password">Confirm new password</label>
                  <input id="reset-confirm-password" type="password" autoComplete="new-password" minLength={8} value={passwordResetForm.confirmPassword} onChange={event=>setPasswordResetForm(current=>({...current,confirmPassword:event.target.value}))} disabled={passwordResetLoading} required />
                </div>
              </>
            )}
            {authF.mode==="reset" && !new URLSearchParams(location.search).get("token") && (
              <div className="aerr" role="alert">This reset link is missing its token. Request a new one.</div>
            )}
            {authF.mode==="forgot" && (
              <button className="bp auth-submit" type="button" onClick={()=>void sendPasswordResetLink()} disabled={passwordResetLoading} aria-busy={passwordResetLoading}>
                {passwordResetLoading ? "Sending reset link…" : "Send reset link"}
              </button>
            )}
            {authF.mode==="reset" && new URLSearchParams(location.search).get("token") && (
              <button className="bp auth-submit" type="button" onClick={()=>void submitPasswordReset()} disabled={passwordResetLoading} aria-busy={passwordResetLoading}>
                {passwordResetLoading ? "Updating password…" : "Reset password"}
              </button>
            )}
            {(authF.mode==="login" || authF.mode==="register") && (
              <button className="bp auth-submit" type="button" onClick={()=>authF.mode==="register"?doRegister(authModal):doLogin(authModal)} disabled={authLoading} aria-busy={authLoading}>
                {authLoading ? <><span className="button-spinner" aria-hidden="true" /> {authF.mode==="register" ? "Creating account…" : "Signing in…"}</> : authF.mode==="register" ? "Create Free Account →" : "Sign In →"}
              </button>
            )}
            {authF.mode==="forgot" && (
              <p className="auth-switch">
                Remembered it?
                <button type="button" className="auth-switch-btn" onClick={()=>switchAuthMode("login")}>Back to sign in</button>
              </p>
            )}
            {authF.mode==="reset" && (
              <p className="auth-switch">
                Need a different link?
                <button type="button" className="auth-switch-btn" onClick={()=>switchAuthMode("forgot")}>Request another</button>
              </p>
            )}
            {(authF.mode==="login" || authF.mode==="register") && authModal!=="admin" && (
              <p className="auth-switch">
                {authF.mode==="login" ? "New to HABITATIONVIEW CONNECT?" : "Already have an account?"}
                  <button type="button" className="auth-switch-btn" onClick={()=>switchAuthMode(authF.mode==="login"?"register":"login")}>
                  {authF.mode==="login" ? "Create one" : "Sign in"}
                </button>
              </p>
            )}
        </Modal>
      )}

      {passwordModalOpen && (
        <Modal dialogRef={modalRef} labelledBy="password-title" className="auth" onBackdropClick={() => !passwordSaving && setPasswordModalOpen(false)}>
            <button
              className="mclose"
              aria-label="Close change password"
              onClick={() => setPasswordModalOpen(false)}
              disabled={passwordSaving}
            >
              ✕
            </button>
            <div className="auth-head">
              <div className="auth-icon"><Icon name="key" /></div>
              <div>
                <h2 id="password-title" className="auth-title">Change password</h2>
                <p className="auth-subtitle">Enter your current password, then choose a new password with at least 8 characters.</p>
              </div>
            </div>
            <form onSubmit={submitPasswordChange}>
              <div className="fg">
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={passwordForm.currentPassword}
                  onChange={event => setPasswordForm(current => ({ ...current, currentPassword: event.target.value }))}
                  required
                  disabled={passwordSaving}
                />
              </div>
              <div className="fg">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={passwordForm.newPassword}
                  onChange={event => setPasswordForm(current => ({ ...current, newPassword: event.target.value }))}
                  required
                  disabled={passwordSaving}
                />
              </div>
              <div className="fg">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={passwordForm.confirmPassword}
                  onChange={event => setPasswordForm(current => ({ ...current, confirmPassword: event.target.value }))}
                  required
                  disabled={passwordSaving}
                />
              </div>
              {passwordError && <div className="form-error" role="alert">{passwordError}</div>}
              {passwordSuccess && <div className="field-success" role="status">{passwordSuccess}</div>}
              <button className="bp auth-submit" type="submit" disabled={passwordSaving} aria-busy={passwordSaving}>
                {passwordSaving ? "Updating password…" : "Update password"}
              </button>
            </form>
        </Modal>
      )}

      {/* ─── PAYMENT MODAL ─── */}
      {payModal && (
        <Modal dialogRef={modalRef} labelledBy="property-payment-title" className="pay" onBackdropClick={() => !payLoading && setPayModal(null)}>
            <button className="mclose payment-modal-close" aria-label="Close payment" onClick={()=>!payLoading && setPayModal(null)} disabled={payLoading}>✕</button>
            <div className="payment-modal-icon"><Icon name={payModal.type==="boost" ? "star" : "unlock"} /></div>
            <h2 id="property-payment-title" className="payment-modal-title">{payModal.type==="boost"?"Boost Your Listing":"Unlock This Listing"}</h2>
            <p className="payment-modal-description">{payModal.type==="boost"?"Feature this approved listing in search results for 30 days.":"Reveal the full property location and landlord contact details."}</p>
            <div className="payamt">{KES(payModal.amount || (payModal.type==="boost" ? settings.boostFee : settings.unlockFee))} <small>KES</small></div>
            {!payModal.hasStkPush && (
              <div className="fg payment-phone-field">
                <label htmlFor="property-payment-phone">M-PESA phone number</label>
                <input
                  id="property-payment-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0712345678"
                  value={payPhone}
                  onChange={event => setPayPhone(event.target.value)}
                  disabled={payLoading}
                />
              </div>
            )}
            {payError && <div className="form-error" role="alert">{payError}</div>}
            {payModal.message && <p className="paynote" role="status">{payModal.message}</p>}
            {payModal.hasStkPush && payModal.status === "PENDING" ? (
              <button className="mpesabtn" type="button" onClick={() => void refreshPropertyPaymentStatus(true)} disabled={payLoading || payModal.paymentLookupLoading} aria-busy={payLoading || payModal.paymentLookupLoading}>
                {payModal.paymentLookupLoading ? "Checking for payment…" : payLoading ? "Checking payment…" : "Check payment status"}
              </button>
            ) : (
              <button className="mpesabtn" type="button" onClick={() => void handlePropertyPayment()} disabled={payLoading || payModal.paymentLookupLoading || !payPhone.trim()} aria-busy={payLoading || payModal.paymentLookupLoading}>
              {payModal.paymentLookupLoading ? "Checking for payment…" : payLoading ? "Sending STK Push…" : payModal.status === "FAILED" ? "Try M-PESA again" : "Send M-PESA STK Push"}
              </button>
            )}
            <p className="paynote">An M-PESA prompt will be sent to this phone. Approve it on your device; access or the boost is applied only after the server confirms payment with Daraja.</p>
        </Modal>
      )}

      {/* ─── CONFIRM MODAL ─── */}
      {confModal && (
        <Modal dialogRef={modalRef} labelledBy="confirmation-title" className="conf" onBackdropClick={() => setConfModal(null)}>
            <div style={{fontSize:"2.3rem",marginBottom:"0.7rem"}}><Icon name={confModal.type==="ban" ? "shield" : confModal.type==="completion" ? "checkCircle" : "trash"} /></div>
            <h2 id="confirmation-title" style={{fontFamily:"Cormorant Garamond,serif",fontSize:"1.4rem",fontWeight:700,marginBottom:"0.5rem"}}>{confModal.title}</h2>
            <p style={{fontSize:"0.81rem",color:"var(--text-muted)",lineHeight:1.6}}>{confModal.msg2}</p>
            {confModal.terminationAction === "REQUEST" && (
              <div className="fg" style={{textAlign:"left",marginTop:"1rem"}}>
                <label htmlFor="early-termination-reason">Reason for requesting early termination</label>
                <textarea
                  id="early-termination-reason"
                  rows={4}
                  maxLength={1000}
                  value={terminationReason}
                  onChange={event => setTerminationReason(event.target.value)}
                  placeholder="Explain why you are requesting to end the tenancy early."
                />
                <small>{terminationReason.trim().length}/1000 characters · at least 10 required</small>
              </div>
            )}
            {confModal.type === "external-tenancy" && (
              <div className="fg" style={{textAlign:"left",marginTop:"1rem"}}>
                <label htmlFor="external-tenant-name">Tenant name</label>
                <input
                  id="external-tenant-name"
                  type="text"
                  maxLength={120}
                  value={externalTenancyForm.tenantName}
                  onChange={event => {
                    const next = { ...externalTenancyForm, tenantName: event.target.value };
                    externalTenancyFormRef.current = next;
                    setExternalTenancyForm(next);
                    setExternalTenancyError("");
                  }}
                  disabled={propertyStatusUpdatingId === confModal.propertyId}
                />
                <label htmlFor="external-tenancy-move-in">Move-in date</label>
                <input
                  id="external-tenancy-move-in"
                  type="date"
                  max={todayStr()}
                  value={externalTenancyForm.moveInDate}
                  onChange={event => {
                    const next = { ...externalTenancyForm, moveInDate: event.target.value };
                    externalTenancyFormRef.current = next;
                    setExternalTenancyForm(next);
                    setExternalTenancyError("");
                  }}
                  disabled={propertyStatusUpdatingId === confModal.propertyId}
                />
                <label htmlFor="external-tenancy-months">Lease duration (months)</label>
                <input
                  id="external-tenancy-months"
                  type="number"
                  min="1"
                  step="1"
                  value={externalTenancyForm.leaseMonths}
                  onChange={event => {
                    const next = { ...externalTenancyForm, leaseMonths: event.target.value };
                    externalTenancyFormRef.current = next;
                    setExternalTenancyForm(next);
                    setExternalTenancyError("");
                  }}
                  disabled={propertyStatusUpdatingId === confModal.propertyId}
                />
                {externalTenancyError && <p className="form-error" role="alert">{externalTenancyError}</p>}
              </div>
            )}
            <div className="confbtns">
              <button className="confcancel" onClick={()=>setConfModal(null)} disabled={propertyStatusUpdatingId === confModal.propertyId}>Cancel</button>
              <button
                className={confModal.type==="ban"||confModal.type==="completion"?"confban":"confdel"}
                disabled={confModal.terminationAction === "REQUEST" && terminationReason.trim().length < 10}
                onClick={confModal.onConfirm}
              >
                {propertyStatusUpdatingId === confModal.propertyId
                  ? "Updating…"
                  : confModal.confirmLabel || (confModal.type==="ban"?"Confirm":confModal.type==="close-test"?"Close booking":confModal.type==="test-data"?"Mark as test":"Delete")}
              </button>
            </div>
        </Modal>
      )}

      {toast && <Toast variant={toast.k}>{toast.m}</Toast>}
    </div>
  );
}
