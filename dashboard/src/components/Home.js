import React from "react";

import AuthGate from "./AuthGate";
import Dashboard from "./Dashboard";
import TopBar from "./TopBar";
import { useAuth } from "../context/AuthContext";

const Home = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#666",
        }}
      >
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <>
      <TopBar />
      <Dashboard />
    </>
  );
};

export default Home;
