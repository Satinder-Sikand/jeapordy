import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SetupPage } from './pages/SetupPage';
import { EditorPage } from './pages/EditorPage';
import { PlayPage } from './pages/PlayPage';
import { HostPage } from './pages/HostPage';
import { ReviewPage } from './pages/ReviewPage';
import { HelpPage } from './pages/HelpPage';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/setup" replace />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/play" element={<PlayPage />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
