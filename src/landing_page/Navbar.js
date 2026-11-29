import React from "react";
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav
      className="navbar navbar-expand-lg sticky-top border-bottom"
      style={{ backgroundColor: "#FFF", borderBottom: "2 " }}
    >
      <div className="container p-2 d-flex align-items-center">
        <Link className="navbar-brand" to="/">
          <img
            src="/images/logo.svg"
            style={{ width: "25%" }}
            alt="Logo"
          />
        </Link>

        <div className="d-flex align-items-center ms-auto">
          <ul className="navbar-nav flex-row gap-4 mb-0">
            <li className="nav-item">
              <Link className="nav-link active" aria-current="page" to="/signup">
                Signup
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link active" to="/about">
                About
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link active" to="/product">
                Product
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link active" to="/pricing">
                Pricing
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link active" to="/support">
                Support
              </Link>
            </li>
          </ul>

          <button
            className="btn p-0 ms-4"
            type="button"
            aria-label="Toggle navigation"
            style={{ backgroundColor: "#FFF", border: "none" }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#424242"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
