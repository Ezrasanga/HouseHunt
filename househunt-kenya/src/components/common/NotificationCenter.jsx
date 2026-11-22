import { useState, useEffect, useRef } from "react";
import Icon from "./Icon";

const STORAGE_KEY = "househunt_notifications_v1";

const DEFAULT_NOTIFICATIONS = [
  {
    id: "notif-1",
    type: "BOOKING",
    title: "Booking confirmed",
    message: "Landlord confirmed your viewing arrangement for 2BR Apartment in Kilimani.",
    date: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    read: false,
    tab: "tenant",
  },
  {
    id: "notif-2",
    type: "PAYMENT",
    title: "M-PESA Unlock Confirmed",
    message: "Contact details for Studio in Westlands have been unlocked successfully.",
    date: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    read: false,
    tab: "tenant",
  },
  {
    id: "notif-3",
    type: "SYSTEM",
    title: "Safety Reminder",
    message: "Remember to physically inspect houses before sending any deposit money.",
    date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: true,
    tab: "guide",
  },
];

function timeAgo(dateString) {
  const diffSec = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export default function NotificationCenter({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_NOTIFICATIONS;
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  const popoverRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // storage unavailable
    }
  }, [notifications]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markAsRead = id => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const removeNotification = (e, id) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleNotificationClick = notif => {
    markAsRead(notif.id);
    if (notif.tab && onNavigate) {
      onNavigate(notif.tab);
    }
    setOpen(false);
  };

  const getIconName = type => {
    switch (type) {
      case "BOOKING": return "checkCircle";
      case "PAYMENT": return "creditCard";
      case "PROPERTY": return "home";
      default: return "bell";
    }
  };

  return (
    <div className="notification-center-container" ref={popoverRef}>
      <button
        type="button"
        className={`nav-icon-btn nav-bell-btn${open ? " active" : ""}`}
        onClick={() => setOpen(prev => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <Icon name="bell" />
        {unreadCount > 0 && <span className="nav-unread-dot">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-popover" role="dialog" aria-label="Notifications popover">
          <div className="notif-header">
            <div className="notif-title">
              <strong>Notifications</strong>
              {unreadCount > 0 && <span className="notif-pill">{unreadCount} new</span>}
            </div>
            {unreadCount > 0 && (
              <button type="button" className="notif-mark-read" onClick={markAllAsRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                <Icon name="bell" />
                <p>No notifications yet</p>
                <small>Updates regarding your bookings and unlocks will appear here.</small>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  className={`notif-item${n.read ? " read" : " unread"}`}
                  onClick={() => handleNotificationClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => { if (e.key === "Enter") handleNotificationClick(n); }}
                >
                  <div className={`notif-icon ${n.type.toLowerCase()}`}>
                    <Icon name={getIconName(n.type)} />
                  </div>
                  <div className="notif-content">
                    <div className="notif-item-title">{n.title}</div>
                    <div className="notif-item-msg">{n.message}</div>
                    <div className="notif-item-time">{timeAgo(n.date)}</div>
                  </div>
                  <button
                    type="button"
                    className="notif-item-del"
                    onClick={e => removeNotification(e, n.id)}
                    aria-label="Dismiss notification"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
