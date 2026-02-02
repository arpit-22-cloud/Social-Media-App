import React from "react";
import { menuItemsData } from "../assets/assets";
import { NavLink } from "react-router-dom";

const Menuitems = ({ setSidebarOpen }) => {
  return (
    <div className=" px-6 text-grey-600 space-y-1 font-medium">
      {menuItemsData.map(({to, label, Icon}) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `px-3.5 py-2 flex items-center gap-3 rounded-xl ${isActive ? "bg-indigo-50 text-indigo-700" : "hover:bg-grey-50"}`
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
