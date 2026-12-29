import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./styles/reset.css";
import "./styles/variables.css";
import "./styles/global.css";
import "./styles/forms.css";
import { HomePage } from "./pages/HomePage.js";
import { LoginPage } from "./pages/LoginPage.js";
import { RegisterPage } from "./pages/RegisterPage.js";
import { JoinPage } from "./pages/JoinPage.js";
import { initSyncListener } from "./services/syncService.js";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage.js";
import { ResetPasswordPage } from "./pages/ResetPasswordPage.js";
import { VerifyEmailPage } from "./pages/VerifyEmailPage.js";
import { AuthProvider, useAuth } from "./context/AuthContext.js";
import { LoadingScreen } from "./components/LoadingScreen.js";
import { UpdateBanner } from "./components/UpdateBanner.js";
import { OfflineBanner } from "./components/OfflineBanner.js";

// Pantallas secundarias (se entra desde el menú): se descargan recién
// cuando el usuario las abre, en vez de venir en el JavaScript inicial.
// Importar/Exportar es la más pesada, porque trae SheetJS.
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage.js").then((m) => ({ default: m.SettingsPage })),
);
const TeamPage = lazy(() =>
  import("./pages/TeamPage.js").then((m) => ({ default: m.TeamPage })),
);
const ImportExportPage = lazy(() =>
  import("./pages/ImportExportPage.js").then((m) => ({
    default: m.ImportExportPage,
  })),
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage.js").then((m) => ({ default: m.ContactPage })),
);

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (isAuthenticated) return <Navigate to="/" replace />;

  return <>{children}</>;
};

initSyncListener();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <UpdateBanner />
    <BrowserRouter>
      <AuthProvider>
        <OfflineBanner />
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <RegisterPage />
                </PublicRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <AdminRoute>
                  <SettingsPage />
                </AdminRoute>
              }
            />
            <Route
              path="/team"
              element={
                <AdminRoute>
                  <TeamPage />
                </AdminRoute>
              }
            />
            <Route
              path="/join"
              element={
                <PublicRoute>
                  <JoinPage />
                </PublicRoute>
              }
            />
            <Route
              path="/import-export"
              element={
                <ProtectedRoute>
                  <ImportExportPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicRoute>
                  <ForgotPasswordPage />
                </PublicRoute>
              }
            />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route
              path="/contact"
              element={
                <ProtectedRoute>
                  <ContactPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);