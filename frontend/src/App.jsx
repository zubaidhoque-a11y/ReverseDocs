import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MyGuidesPage from './pages/MyGuidesPage';
import CreateGuidePage from './pages/CreateGuidePage';
import EditGuidePage from './pages/EditGuidePage';
import GuideReaderPage from './pages/GuideReaderPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AISuggestionsPage from './pages/AISuggestionsPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/my-guides" element={<MyGuidesPage />} />
        <Route path="/create-guide" element={<CreateGuidePage />} />
        <Route path="/edit-guide/:id" element={<EditGuidePage />} />
        <Route path="/guide/:slug" element={<GuideReaderPage />} />
        <Route path="/analytics/:id" element={<AnalyticsPage />} />
        <Route path="/ai-suggestions/:id" element={<AISuggestionsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
