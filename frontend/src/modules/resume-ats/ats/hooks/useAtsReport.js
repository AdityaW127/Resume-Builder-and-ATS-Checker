import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../../../core/api/apiClient';
import { getReport } from '../services/atsService';

/** status: loading | ready | notfound | error */
export default function useAtsReport(id) {
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    getReport(id)
      .then((r) => { if (alive) { setReport(r); setStatus('ready'); } })
      .catch((err) => {
        if (!alive) return;
        const code = err.response?.status;
        setStatus(code === 404 || code === 403 || code === 400 ? 'notfound' : 'error');
        setError(getErrorMessage(err, 'Could not load this report.'));
      });
    return () => { alive = false; };
  }, [id]);

  return { report, status, error };
}
