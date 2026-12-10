import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, App as AntApp } from 'antd';
import faIR from 'antd/locale/fa_IR';
import 'dayjs/locale/fa';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider direction="rtl" locale={faIR} theme={{
      token: { colorPrimary: '#2563eb', colorInfo: '#2563eb', borderRadius: 12, fontFamily: 'Vazirmatn, sans-serif', colorBgLayout: '#f5f8fc' },
      components: { Layout: { bodyBg: '#f5f8fc', siderBg: '#fff', headerBg: '#fff' }, Menu: { itemBorderRadius: 10, itemSelectedBg: '#eff6ff', itemSelectedColor: '#1d4ed8' }, Table: { headerBg: '#f8fafc', rowHoverBg: '#f8fbff' }, Card: { borderRadiusLG: 16 } }
    }}>
      <AntApp><App /></AntApp>
    </ConfigProvider>
  </React.StrictMode>
);