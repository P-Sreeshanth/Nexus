'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, X, Check, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UploadedDoc {
    id: string;
    filename: string;
    chunks_count: number;
    size_bytes: number;
}

export function DocumentUpload() {
    const [isOpen, setIsOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [documents, setDocuments] = useState<UploadedDoc[]>([]);
    const [message, setMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchDocuments = async () => {
        try {
            const res = await fetch('http://localhost:8000/api/documents');
            const data = await res.json();
            setDocuments(data.documents || []);
        } catch {
            console.error('Failed to fetch documents');
        }
    };

    const handleOpen = () => {
        setIsOpen(true);
        fetchDocuments();
    };

    const handleUpload = async (file: File) => {
        setIsUploading(true);
        setMessage(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('http://localhost:8000/api/documents/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();

            if (data.success) {
                setMessage(`✓ Uploaded "${data.document.filename}" (${data.document.chunks_count} chunks)`);
                fetchDocuments();
            } else {
                setMessage(`✗ Error: ${data.error}`);
            }
        } catch (err) {
            setMessage('✗ Failed to upload. Is the backend running?');
        } finally {
            setIsUploading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleUpload(file);
        }
    };

    const handleClearAll = async () => {
        try {
            await fetch('http://localhost:8000/api/documents', { method: 'DELETE' });
            setDocuments([]);
            setMessage('Knowledge base cleared');
        } catch {
            setMessage('Failed to clear');
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    return (
        <>
            {/* Upload Button */}
            <motion.button
                onClick={handleOpen}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={cn(
                    "fixed bottom-24 right-6 z-50",
                    "w-12 h-12 rounded-full",
                    "bg-indigo-500/20 border border-indigo-500/30",
                    "flex items-center justify-center",
                    "hover:bg-indigo-500/30 transition-colors",
                    "shadow-[0_0_20px_rgba(99,102,241,0.2)]"
                )}
                title="Upload Documents"
            >
                <Upload className="w-5 h-5 text-indigo-400" />
            </motion.button>

            {/* Modal */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                        onClick={() => setIsOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className={cn(
                                "w-full max-w-lg",
                                "bg-[#0a0a0a] border border-white/10 rounded-2xl",
                                "shadow-2xl overflow-hidden"
                            )}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between p-4 border-b border-white/5">
                                <h2 className="text-lg font-medium text-white">Upload Documents</h2>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1 rounded hover:bg-white/5 transition-colors"
                                >
                                    <X className="w-5 h-5 text-white/50" />
                                </button>
                            </div>

                            {/* Upload Area */}
                            <div className="p-4">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    accept=".txt,.md,.py,.json,.csv,.js,.ts,.html,.css"
                                    className="hidden"
                                />

                                <motion.button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                    className={cn(
                                        "w-full p-8 rounded-xl",
                                        "border-2 border-dashed border-white/10",
                                        "hover:border-indigo-500/30 hover:bg-indigo-500/5",
                                        "transition-colors cursor-pointer",
                                        "flex flex-col items-center gap-3",
                                        isUploading && "opacity-50 cursor-not-allowed"
                                    )}
                                >
                                    {isUploading ? (
                                        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                                    ) : (
                                        <Upload className="w-8 h-8 text-white/30" />
                                    )}
                                    <div className="text-center">
                                        <p className="text-sm text-white/70">
                                            {isUploading ? 'Uploading...' : 'Click to upload a file'}
                                        </p>
                                        <p className="text-xs text-white/30 mt-1">
                                            Supports: .txt, .md, .py, .json, .csv, .js, .ts
                                        </p>
                                    </div>
                                </motion.button>

                                {/* Message */}
                                {message && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className={cn(
                                            "mt-3 p-3 rounded-lg text-sm",
                                            message.startsWith('✓') ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                                        )}
                                    >
                                        {message}
                                    </motion.div>
                                )}
                            </div>

                            {/* Documents List */}
                            <div className="border-t border-white/5">
                                <div className="flex items-center justify-between p-3 px-4">
                                    <span className="text-xs text-white/50 uppercase tracking-wider">
                                        Knowledge Base ({documents.length} docs)
                                    </span>
                                    {documents.length > 0 && (
                                        <button
                                            onClick={handleClearAll}
                                            className="flex items-center gap-1 text-xs text-rose-400/70 hover:text-rose-400 transition-colors"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                            Clear All
                                        </button>
                                    )}
                                </div>

                                <div className="max-h-48 overflow-y-auto">
                                    {documents.length === 0 ? (
                                        <div className="p-4 text-center text-sm text-white/30">
                                            No documents uploaded yet
                                        </div>
                                    ) : (
                                        <div className="space-y-1 p-2">
                                            {documents.map((doc) => (
                                                <div
                                                    key={doc.id}
                                                    className="flex items-center gap-3 p-2 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                                                >
                                                    <FileText className="w-4 h-4 text-indigo-400" />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm text-white/80 truncate">{doc.filename}</p>
                                                        <p className="text-xs text-white/40">
                                                            {doc.chunks_count} chunks • {formatBytes(doc.size_bytes)}
                                                        </p>
                                                    </div>
                                                    <Check className="w-4 h-4 text-emerald-400" />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
