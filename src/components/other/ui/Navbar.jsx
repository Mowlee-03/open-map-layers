import React from 'react'
import Navlogo from "../../../assets/images/others/Navlogo.png"
import { Link, NavLink } from 'react-router-dom'
import { ChevronDown, Languages } from 'lucide-react';
const Navbar = () => {
    const navLinks = [
        { name: "Home", path: "/home" },
        { name: "About Us", path: "/about" },
        { name: "Blog", path: "/services" },
        { name: "Service", path: "/services" },
        { name: "Terms and Condition", path: "/contact" },
        { name: "Privacy Policy", path: "/contact" },
        { name: "Contact Us", path: "/contact" },
    ];
  return (
    <div className='w-full  h-16 flex items-center justify-between'>
        <div className='w-[190px] h-[46px]'>
            <img className='w-full h-full' src={Navlogo} alt="logo" />
        </div>

               {/* Desktop Menu */}
        <ul className="flex items-center justify-between w-[60%]  text-black gap-5">
          {navLinks.map((link) => (
            <li key={link.name}>
              <NavLink
                to={link.path}
                className={({ isActive }) =>
                  `transition-colors duration-200 ${
                    isActive
                      ? "text-[#800080] text-xl font-semibold"
                      : "hover:text-[#800080] text-lg"
                  }`
                }
              >
                {link.name}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className='flex items-center justify-center gap-2'> 
            <button className='flex'><Languages/>Eng<ChevronDown/></button>
            <button className='bg-[#800080] text-white font-medium px-8 py-2 rounded-3xl'>Join Us </button>
        </div>
    </div>
  )
}

export default Navbar