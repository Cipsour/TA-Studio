import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { ChatPage } from "./pages/ChatPage";
import { ConfirmPage } from "./pages/ConfirmPage";
import { LandingPage } from "./pages/LandingPage";
import { PolicyPage } from "./pages/PolicyPage";
import { ProjectPage } from "./pages/ProjectPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:sessionToken" element={<ChatPage />} />
        <Route path="/xac-nhan/:emailToken" element={<ConfirmPage />} />
        <Route path="/du-an/:projectToken" element={<ProjectPage />} />
        <Route path="/chinh-sach" element={<PolicyPage />} />
        <Route path="/admin/dang-nhap" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/yeu-cau/:id" element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
