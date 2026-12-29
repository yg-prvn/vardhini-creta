import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { ROLES } from './constants';

import { LoginPage } from './pages/Login/LoginPage';
import { SearchPage } from './pages/Search/SearchPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { ClientsListPage } from './pages/Clients/ClientsListPage';
import { ClientProfilePage } from './pages/Clients/ClientProfilePage';
import { ClientFormPage } from './pages/Clients/ClientFormPage';
import { ProductsListPage } from './pages/Products/ProductsListPage';
import { ProductProfilePage } from './pages/Products/ProductProfilePage';
import { ProductFormPage } from './pages/Products/ProductFormPage';
import { NewOrderPage } from './pages/Orders/NewOrderPage';
import { OrdersListPage } from './pages/Orders/OrdersListPage';
import { OrderDetailPage } from './pages/Orders/OrderDetailPage';
import { PaymentsPage } from './pages/Payments/PaymentsPage';
import { UsersPage } from './pages/Users/UsersPage';
import { SettingsPage } from './pages/Settings/SettingsPage';

function App() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected App Shell */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/search" replace />} />
        <Route path="search" element={<SearchPage />} />

        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Clients */}
        <Route path="clients" element={<ClientsListPage />} />
        <Route path="clients/new" element={<ClientFormPage />} />
        <Route path="clients/:clientId" element={<ClientProfilePage />} />
        <Route path="clients/:clientId/edit" element={<ClientFormPage />} />

        {/* Products */}
        <Route path="products" element={<ProductsListPage />} />
        <Route
          path="products/new"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />
        <Route path="products/:productId" element={<ProductProfilePage />} />
        <Route
          path="products/:productId/edit"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />

        {/* Orders */}
        <Route path="orders" element={<OrdersListPage />} />
        <Route path="orders/new" element={<NewOrderPage />} />
        <Route path="orders/:orderId" element={<OrderDetailPage />} />

        {/* Payments */}
        <Route path="payments" element={<PaymentsPage />} />

        {/* Users (Admin & Manager) */}
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]}>
              <UsersPage />
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/search" replace />} />
    </Routes>
  );
}

export default App;
