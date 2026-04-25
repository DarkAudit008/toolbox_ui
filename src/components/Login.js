import React, { useState } from "react";
import { loginUser } from "../services/api";
import './Login.css';

const Login = ({ onLoginSuccess, onSwitchToRegister }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        const response = await loginUser({ email, password });
        if (response.role) {
            setMessage(`Login Successful! Welcome ${response.name}`);
            onLoginSuccess(response.role, response.name, response.user_id);
        } else {
            setMessage("Login Failed: " + response.message);
        }
    };

    return (
        <div className="login-container">
            <h2>Login to ToolBox</h2>
            {message && <p className="message">{message}</p>}
            <form onSubmit={handleSubmit}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <button type="submit">Login</button>
            </form>
            <p>Don't have an account? <button onClick={onSwitchToRegister}>Register</button></p>
        </div>
    );
};

export default Login;