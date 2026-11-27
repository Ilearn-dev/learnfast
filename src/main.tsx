import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {SubscriptionProvider} from './context/SubscriptionContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <SubscriptionProvider>
    <App />
  </SubscriptionProvider>
);
