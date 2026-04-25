import React, { useState } from "react";
import Register from "./components/Register";
import Login from "./components/Login";
import CustomerDashboard from "./components/CustomerDashboard";
import ContractorDashboard from "./components/ContractorDashboard";
import './App.css';

function App() {
  const [view, setView] = useState("login");
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState(null);

  const handleLoginSuccess = (role, name, id) => {
    setUserRole(role);
    setUserName(name);
    setUserId(id);
    setView("dashboard");
  };

  const handleLogout = () => {
    setUserRole(null);
    setUserName("");
    setUserId(null);
    setView("login");
  };

  return (
      <div className="App">
        <h1>ToolBox - Your Contractor Marketplace</h1>
        {view === "login" && (
            <Login
                onLoginSuccess={handleLoginSuccess}
                onSwitchToRegister={() => setView("register")}
            />
        )}
        {view === "register" && (
            <Register onSwitchToLogin={() => setView("login")} />
        )}
        {view === "dashboard" && userRole === "customer" && (
            <CustomerDashboard
                name={userName}
                userId={userId}
                onLogout={handleLogout}
            />
        )}
        {view === "dashboard" && userRole === "contractor" && (
            <ContractorDashboard
                name={userName}
                userId={userId}
                onLogout={handleLogout}
            />
        )}
      </div>
  );
}

export default App;