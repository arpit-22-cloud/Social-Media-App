import React from "react";
import { menuItemsData } from "../assets/assets";
import { NavLink } from "react-router-dom";

const Menuitems = ({ setSidebarOpen }) => {
  const handleClick = () => {
    // close sidebar only on small screens
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="px-6 text-gray-600 space-y-1 font-medium">
      {menuItemsData.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={handleClick}
          className={({ isActive }) =>
            `px-3.5 py-2 flex items-center gap-3 rounded-xl transition
            ${
              isActive
                ? "bg-indigo-50 text-indigo-700"
                : "hover:bg-gray-50"
            }`
          }
        >
          <Icon className="w-5 h-5" />
          {label}
        </NavLink>
      ))}
    </div>
  );
};

export default Menuitems;
