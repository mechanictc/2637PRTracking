import React, { useEffect, useState } from 'react';
import { Table, Button } from 'antd';
import 'antd/dist/reset.css';
import './index.css';

// CLIENT_ID and API_KEY will be passed as props
const DISCOVERY_DOC = 'https://sheets.googleapis.com/$discovery/rest?version=v4';
const SCOPES = 'https://www.googleapis.com/auth/spreadsheets.readonly';

function loadScript(src, onload) {
  const script = document.createElement('script');
  script.src = src;
  script.async = true;
  script.defer = true;
  script.onload = onload;
  document.body.appendChild(script);
}

function getPRNumGroup(prNum) {
  // Extract numeric part, pad left, group by 10
  const num = parseInt(prNum.replace(/\D/g, ''), 10);
  if (isNaN(num)) return 1;
  return Math.floor((num - 1) / 10) + 1;
}

function App({ clientId, apiKey }) {
  const [gapiInited, setGapiInited] = useState(false);
  const [gisInited, setGisInited] = useState(false);
  const [tokenClient, setTokenClient] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);
  const [signoutVisible, setSignoutVisible] = useState(false);
  const [authText, setAuthText] = useState('Authorize');
  const [currentPage, setCurrentPage] = useState(1);

  const gapiLoaded = () => {
    window.gapi.load('client', initializeGapiClient);
  };

  const initializeGapiClient = async () => {
    await window.gapi.client.init({
      apiKey: apiKey,
      discoveryDocs: [DISCOVERY_DOC],
    });
    setGapiInited(true);
  };

  const gisLoaded = () => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: '', // defined later
    });
    setTokenClient(client);
    setGisInited(true);
  };

  useEffect(() => {
    loadScript('https://apis.google.com/js/api.js', gapiLoaded);
    loadScript('https://accounts.google.com/gsi/client', gisLoaded);
  });

  useEffect(() => {
    if (gapiInited && gisInited) {
      setAuthVisible(true);
    }
  }, [gapiInited, gisInited]);

  const handleAuthClick = () => {
    if (!tokenClient) return;
    tokenClient.callback = async (resp) => {
      if (resp.error !== undefined) {
        setTableData([]);
        return;
      }
      setSignoutVisible(true);
      setAuthText('Refresh');
      await listMajors();
    };
    if (window.gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  };

  const handleSignoutClick = () => {
    const token = window.gapi.client.getToken();
    if (token !== null) {
      window.google.accounts.oauth2.revoke(token.access_token);
      window.gapi.client.setToken('');
      setTableData([]);
      setAuthText('Authorize');
      setSignoutVisible(false);
    }
  };

  const listMajors = async () => {
    setTableLoading(true);
    let response;
    try {
      response = await window.gapi.client.sheets.spreadsheets.values.get({
        spreadsheetId: '1g_gC22OhumQwUh2RPdo7cCXY9QO92K--cRLEAW7x320',
        range: 'Log!A3:M',
      });
    } catch (err) {
      setTableData([]);
      setTableLoading(false);
      return;
    }
    const range = response.result;
    if (!range || !range.values || range.values.length === 0) {
      setTableData([]);
      setTableLoading(false);
      return;
    }
    const headers = [
      'PR #', 'Requester', 'PR State', 'Submit Date',
      'Appr Date', 'Approver', 'Purpose', 'Order Date',
      'Vendor', 'PR Cost', 'Final Cost', 'PR Link', 'Comments'
    ];
    const data = range.values.map((row, idx) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] || '';
      });
      obj.key = idx;
      return obj;
    });
    setTableData(data);
    setTableLoading(false);
    setCurrentPage(1); // Reset to first page
  };

  // Custom pagination logic
  const getPagedData = () => {
    // For current page, show PRs whose group matches currentPage
    return tableData.filter(d => getPRNumGroup(d['PR #']) === currentPage);
  };

  // Get total pages
  const getTotalPages = () => {
    const prNums = tableData.map(d => d['PR #']).filter(Boolean);
    const prNumGroups = prNums.map(getPRNumGroup);
    return Math.max(...prNumGroups, 1);
  };

  const columns = [
    { title: 'PR #', dataIndex: 'PR #', key: 'PR #', responsive: ['xs', 'sm', 'md', 'lg'] },
    { title: 'Requester', dataIndex: 'Requester', key: 'Requester', responsive: ['sm', 'md', 'lg'] },
    { title: 'PR State', dataIndex: 'PR State', key: 'PR State', responsive: ['md', 'lg'] },
    { title: 'Submit Date', dataIndex: 'Submit Date', key: 'Submit Date', responsive: ['md', 'lg'] },
    { title: 'Appr Date', dataIndex: 'Appr Date', key: 'Appr Date', responsive: ['lg'] },
    { title: 'Approver', dataIndex: 'Approver', key: 'Approver', responsive: ['lg'] },
    { title: 'Purpose', dataIndex: 'Purpose', key: 'Purpose', responsive: ['lg'] },
    { title: 'Order Date', dataIndex: 'Order Date', key: 'Order Date', responsive: ['lg'] },
    { title: 'Vendor', dataIndex: 'Vendor', key: 'Vendor', responsive: ['lg'] },
    { title: 'PR Cost', dataIndex: 'PR Cost', key: 'PR Cost', responsive: ['lg'] },
    { title: 'Final Cost', dataIndex: 'Final Cost', key: 'Final Cost', responsive: ['lg'] },
    {
      title: 'PR Link',
      dataIndex: 'PR Link',
      key: 'PR Link',
      render: (text) => text ? <a href={text} target="_blank" rel="noopener noreferrer">{text}</a> : '',
      responsive: ['lg']
    },
    { title: 'Comments', dataIndex: 'Comments', key: 'Comments', responsive: ['lg'] },
  ];

  // Responsive styles
  const appStyle = {
    padding: 24,
    maxWidth: 900,
    margin: '0 auto',
  };

  const mobileStyle = {
    padding: 12,
    maxWidth: '100%',
    margin: '0 auto',
  };

  // Detect mobile
  const isMobile = window.innerWidth < 600;

    return (
      <div className="App" style={isMobile ? mobileStyle : appStyle}>
        <p style={{ fontSize: isMobile ? 16 : 18, fontWeight: 500, textAlign: isMobile ? 'center' : 'left' }}>
          Sheets API Quickstart
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {authVisible && (
            <Button type="primary" onClick={handleAuthClick} style={{ marginRight: 8 }}>{authText}</Button>
          )}
          {signoutVisible && (
            <Button danger onClick={handleSignoutClick}>Sign Out</Button>
          )}
        </div>
        <div style={{ marginTop: 24 }}>
          <Table
            columns={columns}
            dataSource={getPagedData()}
            loading={tableLoading}
            bordered
            pagination={{
              current: currentPage,
              pageSize: 10,
              total: getTotalPages() * 10,
              showSizeChanger: false,
              onChange: (page) => setCurrentPage(page),
              showTotal: () => {
                const startNum = (currentPage - 1) * 10 + 1;
                const endNum = currentPage * 10;
                return `Showing PR num ${String(startNum).padStart(4, '0')} to ${String(endNum).padStart(4, '0')}`;
              }
            }}
            scroll={{ x: true }}
            rowClassName={(record) => record['PR State'] === 'Rejected' ? 'pr-row-rejected' : ''}
          />
        </div>
        <style>
          {`
            @media (max-width: 600px) {
              .App {
                padding: 12px !important;
                font-size: 14px;
              }
              .ant-table {
                font-size: 12px;
              }
              .ant-table-cell {
                padding: 4px 6px !important;
              }
            }
          `}
        </style>
      </div>
    );
}

export default App;