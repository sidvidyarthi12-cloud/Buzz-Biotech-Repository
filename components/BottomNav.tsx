

import React from 'react';
import { NavLink } from 'react-router-dom';
import { HomeIcon, PillIcon, UserCircleIcon } from './Icons';

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `item w-full pt-2 pb-1 transition-colors duration-200 ${isActive ? 'active' : ''}`
      }
    >
      {/* Ensure SVGs inherit color via currentColor */}
      <div className="w-6 h-6">{icon}</div>
      <span className="text-xs mt-1">{label}</span>
    </NavLink>
  );
};

const BottomNav: React.FC = () => {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <NavItem to="/home" icon={<HomeIcon />} label="Home" />
      <NavItem to="/medicines" icon={<PillIcon />} label="Medicines" />
      <NavItem to="/profile" icon={<UserCircleIcon />} label="Profile" />
    </nav>
  );
};

export default BottomNav;