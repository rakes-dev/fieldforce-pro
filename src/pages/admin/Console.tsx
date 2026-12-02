import React, { useState, useEffect } from 'react';
import { getAuditLogs } from '../../lib/api';
import { 
  ShieldAlert, 
  Search, 
  FileText, 
  User, 
  Calendar, 
  Activity, 
  RefreshCw,
  Database
} from 'lucide-react';
import { format } from 'date-fns';

export default function Console() {
  const [logs, setLogs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await getAuditLogs();
      setLogs(data);
    } catch (error) {
      console.error("Failed to load audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    const term = searchTerm.toLowerCase();
    return !term || 
      log.action.toLowerCase().includes(term) ||
      log.entity.toLowerCase().includes(term) ||
      log.actorEmail?.toLowerCase().includes(term) ||
      log.actorName?.toLowerCase().includes(term);
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-red-500" />
          Production Control Console
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Access enterprise utilities including real-time security Audit Logs.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm flex flex-col min-h-[500px]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Real-Time Audit Trails</h3>
              <p className="text-xs text-slate-400">Total system operations live logs</p>
            </div>
          </div>
          <button onClick={fetchLogs} className="p-2 hover:bg-slate-50 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
        </div>

        <div className="py-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search logs, emails, entities..."
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-100 text-sm rounded-xl outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto max-h-[500px] space-y-3">
          {loading ? (
            <div className="py-20 text-center"><RefreshCw className="w-6 h-6 animate-spin mx-auto" /></div>
          ) : filteredLogs.map((log) => (
            <div key={log.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-md uppercase bg-indigo-100 text-indigo-800">
                  {log.action}
                </span>
                <span className="text-[10px] text-slate-400">
                  {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-700">{log.entity} ID: {log.entityId}</p>
              <p className="text-[10px] text-slate-500 mt-1">Actor: {log.actorName} ({log.actorEmail})</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}