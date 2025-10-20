import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import FullscreenWrapper from './Components/FullscreenWrapper';
import Layout from './Components/Layout';

import Signin from './Pages/Signin';
import DashboardHome from './Pages/DashboardHome';
import Notifications from './Pages/Notifications';
import AdsDirectory from './Pages/AdsDirectory';
import UserManagement from './Pages/UserManagement';
import UserDetail from './Pages/UserDetail';
import Packages from './Pages/Packages';
import DataExtract from './Pages/DataExtract';
import Banners from './Pages/Banners';
import Bugs from './Pages/Bugs';

import OnlyAdminPrivateRoute from './Components/OnlyAdminPrivateRoute';
import Duties from './Pages/Duties';

export default function App() {
  return (
    <BrowserRouter>
      <FullscreenWrapper>
        <Routes>
          {/* Public route */}
          <Route path="/" element={<Signin />} />

          {/* Admin-only area: everything under /app requires admin */}
          <Route element={<OnlyAdminPrivateRoute />}>
            <Route element={<Layout />}>
              <Route path="/app/dashboard" element={<DashboardHome />} />
              <Route path="/app/notifications" element={<Notifications />} />
              <Route path="/app/ads-directory" element={<AdsDirectory />} />
              <Route path="/app/users" element={<UserManagement />} />
              <Route path="/app/users/:id" element={<UserDetail />} />
              <Route path="/app/packages" element={<Packages />} />
              <Route path="/app/data-extract" element={<DataExtract />} />
              <Route path="/app/banners" element={<Banners />} />
              <Route path="/app/bugs" element={<Bugs />} />
              <Route path="/app/duties" element={<Duties/>} />

            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
        </Routes>
      </FullscreenWrapper>
    </BrowserRouter>
  );
}
