import { Navigate, Route, Routes } from 'react-router-dom';
import './matrice/matrice.css';
import { CarnetPage } from './matrice/CarnetPage';
import { Layout } from './components/Layout';
import { EnquetePage } from './enquete/EnquetePage';
import { LanguageProvider } from './i18n/LanguageContext';
import { EphemeralPage } from './pages/EphemeralPage';
import { ExhibitPage } from './pages/ExhibitPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { QuizPage } from './pages/QuizPage';
import { RoomPage } from './pages/RoomPage';
import { RoomsPage } from './pages/RoomsPage';
import { TourEndPage } from './pages/TourEndPage';
import { TraverseePage } from './pages/TraverseePage';
import { tourStartPath } from './routes';
import { TraverseeProvider } from './traversee/TraverseeContext';
import { MethodePage } from './verificateur/MethodePage';
import { RegistrePage } from './verificateur/RegistrePage';
import { VerifierPage } from './verificateur/VerifierPage';

export function App() {
  return (
    <TraverseeProvider>
      <LanguageProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="salles" element={<RoomsPage />} />
            <Route path="salle/:room" element={<RoomPage />} />
            <Route path="expo/:id" element={<ExhibitPage />} />
            <Route path="expo/:id/enquete" element={<EnquetePage />} />
            <Route path="ephemere" element={<EphemeralPage />} />
            {/* curl prints /visite: a juror may paste it in a browser. */}
            <Route path="visite" element={<Navigate to={tourStartPath()} replace />} />
            <Route path="visite/fin" element={<TourEndPage />} />
            <Route path="traversee" element={<TraverseePage />} />
            <Route path="traversee/quiz" element={<QuizPage />} />
            <Route path="verifier" element={<VerifierPage />} />
            <Route path="methode" element={<MethodePage />} />
            <Route path="registre" element={<RegistrePage />} />
            <Route path="carnet" element={<CarnetPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </LanguageProvider>
    </TraverseeProvider>
  );
}
