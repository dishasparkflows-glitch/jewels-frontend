import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './styles/index.css';
import Home from './pages/Home';
import Shop from './pages/Shop';

export default function App({ storeSettings }) {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Home storeSettings={storeSettings} />} />
        <Route path="/shop" element={<Shop storeSettings={storeSettings} />} />
        <Route path="/stores" element={<Home storeSettings={storeSettings} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
