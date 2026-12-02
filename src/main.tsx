import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Note: React.StrictMode is intentionally omitted because ketcher-react's
// internal createRoot/ketcherProvider singleton breaks under StrictMode's dev double-mount.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
