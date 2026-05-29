
import { NavLink, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  MapPinPlus, 
  Layers, 
  Tags,
  ShieldCheck,
  Mail,
  MessageSquare,
  ClipboardList,
  LogOut,
  BookOpen,
  Megaphone,
} from "lucide-react";

import "../../styles/admin/AdminSidebar.css";
import { authService } from "../../services/authService";

function AdminSidebar() {
  const navigate = useNavigate();

  const navItems = [
    { name: "Dashboard",            url: "/admindashboard",     icon: <LayoutDashboard size={20} /> },
    { name: "Packages",             url: "/admin/packages",     icon: <Layers size={20} /> },
    { name: "Promo Pages",          url: "/admin/promos",       icon: <Megaphone size={20} /> },
    { name: "Tour Categories",      url: "/admin/categories",   icon: <Tags size={20} /> },
    { name: "Add Destination",      url: "/admin/add-destination", icon: <MapPinPlus size={20} /> },
    { name: "Inquiries / Leads",    url: "/admin/inquiries",    icon: <ClipboardList size={20} /> },
    { name: "Blogs",                url: "/admin/blogs",        icon: <BookOpen size={20} /> },
    { name: "Newsletter",           url: "/admin/newsletter",   icon: <Mail size={20} /> },
    { name: "Queries",              url: "/admin/queries",      icon: <MessageSquare size={20} /> },
  ];

  const logout = async () => {
    await authService.logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon"><ShieldCheck size={22} /></div>
          <span>Admin</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item, index) => (
          <NavLink 
            key={index} 
            to={item.url} 
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <span className="icon-container">{item.icon}</span>
            <span className="link-text">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={logout}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export default AdminSidebar;
