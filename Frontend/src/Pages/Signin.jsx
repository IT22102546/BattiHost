import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { signInSuccess } from '../redux/user/userSlice';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function Signin() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side validation
    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields', { position: 'top-right' });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('https://bc.battiads.com/api/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || 'Invalid credentials', { position: 'top-right' });
        return;
      }

      dispatch(signInSuccess(data));
      toast.success('Successfully logged in!', { position: 'top-right' });
      navigate('/app/dashboard');
    } catch (error) {
      toast.error('Something went wrong. Please try again.', { position: 'top-right' });
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-[#121821] p-4">
        <div className="w-full max-w-md space-y-8">
          {/* Logo & Title */}
          <div className="text-center">
            <div className="mx-auto w-24 h-24 bg-gradient-to-br from-[#f9e94e] to-[#f9e94ecc] rounded-2xl flex items-center justify-center mb-6 shadow-[0_10px_25px_-5px_rgba(249,233,78,0.2)]">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-[#121821]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-[#f1f3f7]">Batticaloa Ads</h1>
            <p className="text-[#99a1b2] mt-2">Admin Panel Login</p>
          </div>

          {/* Form */}
          <div className="rounded-lg border border-[#2c3344] bg-[#121821] text-[#f1f3f7] shadow-[0_4px_20px_-2px_rgba(4,8,14,0.5)] p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#f1f3f7]" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    id="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="flex h-10 w-full rounded-md border border-[#2c3344] px-3 py-2 text-base bg-[#1e2639] text-[#f1f3f7] placeholder-[#99a1b2] focus:outline-none focus:ring-2 focus:ring-[#f9e94e] focus:ring-offset-2 focus:ring-offset-[#121821] pl-10"
                    placeholder="Enter your email"
                  />
                  <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-3 top-3 h-4 w-4 text-[#99a1b2]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <rect width="20" height="16" x="2" y="4" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#f1f3f7]" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="flex h-10 w-full rounded-md border border-[#2c3344] px-3 py-2 text-base bg-[#1e2639] text-[#f1f3f7] placeholder-[#99a1b2] focus:outline-none focus:ring-2 focus:ring-[#f9e94e] focus:ring-offset-2 focus:ring-offset-[#121821] pl-10 pr-10"
                    placeholder="Enter your password"
                  />
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute left-3 top-3 h-4 w-4 text-[#99a1b2]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>

                  <button
                    type="button"
                    className="absolute right-3 top-3 text-[#99a1b2] hover:text-[#f1f3f7]"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                   {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path>
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"></path>
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"></path>
                        <line x1="2" x2="22" y1="2" y2="22"></line>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0a1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Forgot password */}
              <div className="flex items-center justify-between">
                <button type="button" className="text-sm text-[#f9e94e] hover:text-[#f9e94ecc]">
                  Forgot Password?
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="inline-flex items-center justify-center w-full h-10 px-4 py-2 text-sm font-medium text-[#121821] bg-gradient-to-r from-[#f9e94e] to-[#ebd330] rounded-md hover:shadow-[0_10px_25px_-5px_rgba(249,233,78,0.2)] transition-all duration-300"
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-[#99a1b2]">
            <p>© 2024 Batticaloa Ads. All rights reserved.</p>
          </div>
        </div>
      </div>

      {/* Toast container */}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar />
    </>
  );
}
