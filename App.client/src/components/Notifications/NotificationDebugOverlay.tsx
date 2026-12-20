import React, { useState, useMemo } from 'react';
import { useDebugStore } from '@/stores/DebugStore';
import { useAuthStore } from '@/features/authentication/stores/AuthStore';
import {
    Bug, X, Trash2, CheckCircle2, AlertCircle, Radio,
    Copy, Check, Search, ChevronDown, ChevronRight, Maximize2, Minimize2
} from 'lucide-react';

type DebugLog = {
    id: string;
    type: 'success' | 'error' | 'signalr' | 'system' | string;
    message: string;
    timestamp: string;
    data?: unknown;
};
type DebugUser = { id?: string; email?: string } | null;

export const NotificationDebugOverlay: React.FC<{ connectionState: string }> = ({ connectionState }) => {
    const { logs, isOpen, toggleOpen, clearLogs } = useDebugStore();
    const { user, isAuthenticated } = useAuthStore();

    // Interactive Toolbar States
    const [filterType, setFilterType] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
    const [isMaximized, setIsMaximized] = useState<boolean>(false);

    const typedLogs = logs as DebugLog[];

    // Filter logs based on category and live search query
    const filteredLogs = useMemo(() => {
        return typedLogs.filter((log) => {
            const matchesType =
                filterType === 'all' ? true :
                    filterType === 'errors' ? log.type === 'error' :
                        filterType === 'signalr' ? log.type === 'signalr' :
                            filterType === 'http' ? (log.type === 'success' || log.type === 'error') : true;

            const q = searchQuery.toLowerCase();
            const matchesSearch = !q ||
                log.message.toLowerCase().includes(q) ||
                (log.data && JSON.stringify(log.data).toLowerCase().includes(q));

            return matchesType && matchesSearch;
        });
    }, [typedLogs, filterType, searchQuery]);

    const toggleExpand = (id: string) => {
        setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <div className="fixed bottom-4 right-4 z-[9999] font-sans">
            {!isOpen ? (
                <button
                    onClick={toggleOpen}
                    className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 text-white rounded-full shadow-2xl border border-slate-700 text-xs font-mono hover:bg-slate-800 transition-all hover:scale-105 active:scale-95"
                >
                    <Bug className="w-4 h-4 text-amber-400" />
                    <span>Debug Pipeline</span>
                    <span className={`w-2.5 h-2.5 rounded-full ${connectionState === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                </button>
            ) : (
                <div
                    className={`
                        bg-slate-950/95 backdrop-blur-md text-slate-100 rounded-xl shadow-2xl border border-slate-800 flex flex-col overflow-hidden text-xs transition-all duration-200
                        ${isMaximized ? 'w-[calc(100vw-2rem)] max-w-4xl h-[calc(100vh-2rem)]' : 'w-[92vw] sm:w-[500px] h-[550px] max-h-[85vh]'}
                    `}
                >
                    {/* Header */}
                    <div className="p-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0 select-none">
                        <div className="flex items-center gap-2 font-mono font-semibold text-amber-400">
                            <Bug className="w-4 h-4" />
                            <span>Notification Pipeline Debugger</span>
                            <span className="text-[10px] bg-amber-400/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-400/20">
                                {typedLogs.length} events
                            </span>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setIsMaximized(!isMaximized)}
                                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                                title={isMaximized ? "Restore size" : "Maximize"}
                            >
                                {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                            </button>
                            <button
                                onClick={clearLogs}
                                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                                title="Clear all logs"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                                onClick={toggleOpen}
                                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                                title="Close debugger"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    {/* Status Dashboard */}
                    <div className="p-2.5 bg-slate-900/40 border-b border-slate-800 grid grid-cols-2 gap-2 font-mono text-[11px] shrink-0">
                            <div className="p-2 bg-slate-900/80 rounded border border-slate-800">
                                <span className="text-slate-500 block text-[10px]">Auth Status</span>
                                <span className={isAuthenticated ? 'text-emerald-400 font-bold truncate block' : 'text-rose-400 font-bold block'}>
                                    {isAuthenticated
                                        ? `AUTH (${(user as DebugUser)?.id ? `ID: ${String((user as DebugUser)?.id).substring(0, 8)}...` : (user as DebugUser)?.email})`
                                        : 'UNAUTHENTICATED'}
                                </span>
                            </div>
                        <div className="p-2 bg-slate-900/80 rounded border border-slate-800">
                            <span className="text-slate-500 block text-[10px]">SignalR Hub</span>
                            <span className={`font-bold uppercase ${connectionState === 'connected' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {connectionState}
                            </span>
                        </div>
                    </div>

                    {/* Interactive Filter & Search Toolbar */}
                    <div className="p-2 bg-slate-900/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                            {['all', 'signalr', 'http', 'errors'].map((type) => (
                                <button
                                    key={type}
                                    onClick={() => setFilterType(type)}
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono capitalize transition-all ${filterType === type
                                            ? 'bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30'
                                            : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>

                        <div className="relative flex-1 min-w-[120px]">
                            <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search logs..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded pl-7 pr-2 py-1 text-[11px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-slate-700"
                            />
                        </div>
                    </div>

                    {/* Scrollable Feed Container */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 font-mono">
                        {filteredLogs.length === 0 ? (
                            <div className="text-center text-slate-600 py-12 text-xs">
                                {typedLogs.length === 0 ? 'No pipeline events recorded.' : 'No matching logs for current filters.'}
                            </div>
                        ) : (
                            filteredLogs.map((log) => {
                                const isExpanded = expandedLogIds[log.id] ?? true;
                                const jsonString = log.data !== undefined ? JSON.stringify(log.data, null, 2) : '';

                                return (
                                    <div
                                        key={log.id}
                                        className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/90 hover:border-slate-700 transition-all space-y-1.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-start gap-1.5 flex-1 min-w-0">
                                                <button
                                                    onClick={() => toggleExpand(log.id)}
                                                    className="mt-0.5 text-slate-500 hover:text-slate-300 shrink-0"
                                                >
                                                    {log.data !== undefined ? (
                                                        isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
                                                    ) : (
                                                        <span className="w-3 block" />
                                                    )}
                                                </button>

                                                <span className="mt-0.5 shrink-0">
                                                    {log.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                                                    {log.type === 'error' && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
                                                    {log.type === 'signalr' && <Radio className="w-3.5 h-3.5 text-sky-400" />}
                                                    {log.type === 'system' && <Bug className="w-3.5 h-3.5 text-amber-400" />}
                                                </span>

                                                <span className="text-slate-200 break-all font-medium text-[11px] leading-relaxed">
                                                    {String(log.message)}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0">
                                                <span className="text-[10px] text-slate-500 font-normal">{String(log.timestamp)}</span>
                                                <button
                                                    onClick={() => copyToClipboard(
                                                        `[${log.timestamp}] ${log.message}${jsonString ? `\nData: ${jsonString}` : ''}`,
                                                        log.id
                                                    )}
                                                    className="p-1 text-slate-500 hover:text-slate-300 rounded hover:bg-slate-800 transition-colors"
                                                    title="Copy log entry"
                                                >
                                                    {copiedId === log.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Payload Data Drawer */}
                                        {log.data !== undefined && isExpanded && (
                                            <div className="mt-1 relative group">
                                                <pre className="p-2 bg-slate-950 rounded-md text-[10px] text-amber-200/90 overflow-x-auto max-h-40 border border-slate-900 whitespace-pre-wrap break-all leading-normal">
                                                    {jsonString}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};