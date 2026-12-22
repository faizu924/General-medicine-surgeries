import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { PatientRecordsPage } from './pages/PatientRecordsPage';
import { LabTestsPage } from './pages/LabTestsPage';
import { ImagingPage } from './pages/ImagingPage';
import { SurgeriesPage } from './pages/SurgeriesPage';
import { IPDWardRoundsPage } from './pages/IPDWardRoundsPage';
import { PrescriptionsPage } from './pages/PrescriptionsPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { ReportsPage } from './pages/ReportsPage';

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/patient-records" element={<PatientRecordsPage />} />
          <Route path="/patient-records/:patientId" element={<PatientRecordsPage />} />
          <Route path="/lab-tests" element={<LabTestsPage />} />
          <Route path="/imaging" element={<ImagingPage />} />
          <Route path="/surgeries" element={<SurgeriesPage />} />
          <Route path="/ipd-rounds" element={<IPDWardRoundsPage />} />
          <Route path="/prescriptions" element={<PrescriptionsPage />} />
          <Route path="/follow-ups" element={<FollowUpsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
