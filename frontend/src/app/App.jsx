import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../core/auth/LoginPage.jsx';
import ProtectedRoute from '../core/auth/ProtectedRoute.jsx';
import RegisterPage from '../core/auth/RegisterPage.jsx';
import ATSChecker from '../modules/resume-ats/ats/pages/ATSChecker.jsx';
import ATSReport from '../modules/resume-ats/ats/pages/ATSReport.jsx';
import CreateResume from '../modules/resume-ats/resume-builder/pages/CreateResume.jsx';
import EditResume from '../modules/resume-ats/resume-builder/pages/EditResume.jsx';
import ResumeDashboard from '../modules/resume-ats/resume-builder/pages/ResumeDashboard.jsx';
import ResumePreview from '../modules/resume-ats/resume-builder/pages/ResumePreview.jsx';
import Layout from './Layout.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/resume" element={<ResumeDashboard />} />
          <Route path="/resume/create" element={<CreateResume />} />
          <Route path="/resume/:id/edit" element={<EditResume />} />
          <Route path="/resume/:id/preview" element={<ResumePreview />} />
          <Route path="/ats" element={<ATSChecker />} />
          <Route path="/ats/report/:id" element={<ATSReport />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/resume" replace />} />
      <Route path="*" element={<Navigate to="/resume" replace />} />
    </Routes>
  );
}
