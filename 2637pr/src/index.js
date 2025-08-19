import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './login';
import { BrowserRouter } from 'react-router-dom';

const CLIENT_ID = process.env.REACT_APP_CLIENT_ID;
const API_KEY = process.env.REACT_APP_API_KEY;

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App clientId={CLIENT_ID} apiKey={API_KEY} />
    </BrowserRouter>
  </React.StrictMode>
);