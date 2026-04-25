import React, { useState } from "react";
import { registerUser } from "../services/api";
import './Register.css';

const Register = ({ onSwitchToLogin }) => {
    const [formData, setFormData] = useState({
        name: "",
        address: "",
        age: "",
        email: "",
        phone: "",
        password: "",
        role: "customer"
    });
    const [message, setMessage] = useState("");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const response = await registerUser(formData);
        setMessage(response.message);
        if (response.message === "User registered successfully!") {
            setTimeout(() => onSwitchToLogin(), 2000);
        }
    };

    return (
        <div className="register-container">
            <h2>Register for ToolBox</h2>
            {message && <p className="message">{message}</p>}
            <form onSubmit={handleSubmit}>
                <input name="name" placeholder="Full Name" onChange={handleChange} required />
                <input name="address" placeholder="Address" onChange={handleChange} required />
                <input name="age" type="number" placeholder="Age" onChange={handleChange} required />
                <input name="email" type="email" placeholder="Email" onChange={handleChange} required />
                <input name="phone" placeholder="Phone Number" onChange={handleChange} required />
                <input name="password" type="password" placeholder="Password" onChange={handleChange} required />

                <label>Register as:</label>
                <select name="role" onChange={handleChange} value={formData.role}>
                    <option value="customer">Customer</option>
                    <option value="contractor">Contractor</option>
                </select>

                <button type="submit">Register</button>
            </form>
            <p>Already have an account? <button onClick={onSwitchToLogin}>Login</button></p>
        </div>
    );
};

export default Register;