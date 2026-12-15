import React from "react";
import { Link } from "react-router-dom";

function NotFound() {
  return (
    <>
      <div className="container my-5 py-5">
        <div className="row text-center">
          <h1 className="mt-5">404 Not Found</h1>
          <p className="text-muted">
            Sorry, the page you are looking for does not exist.
          </p>
          <Link
            to="/"
            className="p-2 btn btn-primary fs-5 mb-5"
            style={{ width: "20%", margin: "0 auto" }}
          >
            Go Home
          </Link>
        </div>
      </div>
    </>
  );
}

export default NotFound;
