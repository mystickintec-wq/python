import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Loader2, Printer, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { verifyPublicCertificate } from '../lib/gamification';
import {
  verifyCertificateSealStatus,
  type CertificateSealCheckStatus,
} from '../lib/serverGraderClient';
import type { PublicCertificateRecord } from '../types';

export const VerifyCertificateView: React.FC = () => {
  const { initialVerifyCert } = useApp();
  const [certInput, setCertInput] = useState(initialVerifyCert || '');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [record, setRecord] = useState<PublicCertificateRecord | null>(null);
  const [sealStatus, setSealStatus] = useState<CertificateSealCheckStatus | null>(null);

  const runLookup = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    setSealStatus(null);
    const result = await verifyPublicCertificate(clean);
    setRecord(result);
    if (result?.verificationHash) {
      const status = await verifyCertificateSealStatus({
        certificateNumber: result.certificateNumber,
        studentName: result.studentName,
        courseTitle: result.courseTitle,
        verificationHash: result.verificationHash,
      });
      setSealStatus(status);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (initialVerifyCert) {
      void runLookup(initialVerifyCert);
    }
  }, [initialVerifyCert]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(certInput);
  };

  const formattedDate = (() => {
    if (!record?.issuedAt) return 'Verified Digital Record';
    const ts = record.issuedAt as { toDate?: () => Date };
    if (typeof ts?.toDate === 'function') {
      return ts.toDate().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
    return 'Verified Digital Record';
  })();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3 no-print">
        <img
          src={BRAND_LOGO_URL}
          alt="30 Days of Python Code Quest logo"
          className="w-16 h-16 mx-auto rounded-full object-cover ring-2 ring-[#D4A84B]/70"
          referrerPolicy="no-referrer"
        />
        <h1 className="font-display text-3xl font-bold text-[#0A1931] dark:text-white">
          Official Certificate Verification
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Verify the authenticity of any 30 Days of Python — Code Quest credential using its unique certificate number. No login required.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="no-print max-w-xl mx-auto flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={certInput}
            onChange={(e) => setCertInput(e.target.value)}
            placeholder="Enter Certificate ID (e.g., PY30-ABC123-2026)"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1C38] font-mono text-sm text-[#0A1931] dark:text-white focus:outline-none focus:border-[#D4A84B]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Verify Credential
        </button>
      </form>

      {/* Result Display */}
      {searched && !loading && (
        <>
          {record ? (
            <div className="space-y-5">
              <div
                className={`no-print rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
                  record.status !== 'valid'
                    ? 'border-rose-500/60 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                    : sealStatus === 'verified'
                    ? 'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-[#5FFFA8]'
                    : 'border-amber-500/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                }`}
              >
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  {record.status !== 'valid' ? (
                    <>
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      This certificate has been revoked by an administrator.
                    </>
                  ) : sealStatus === 'verified' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      Verified Authentic Certificate · Server Cryptographic Seal Confirmed
                    </>
                  ) : sealStatus === 'backend-unavailable' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      Public Registry Record Found (Status: Valid) — Cryptographic HMAC seal verification requires the optional signing backend.
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      Unverified Server Seal — Record found, but cryptographic server signature could not be confirmed.
                    </>
                  )}
                </div>

                {record.status === 'valid' && (sealStatus === 'verified' || sealStatus === 'backend-unavailable') && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0A1931] dark:bg-[#D4A84B] text-white dark:text-[#060E1F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Verification
                  </button>
                )}
              </div>

              {/* Official Printable Certificate Card */}
              <div className="rounded-2xl border-2 border-[#D4A84B] bg-[#060E1F] text-white p-8 sm:p-12 text-center space-y-6 shadow-xl">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Code Quest Official Seal"
                  className="w-20 h-20 mx-auto rounded-full object-cover ring-2 ring-[#D4A84B]"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#E4BA5E]">
                    Certificate of Python Mastery
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                    {record.studentName}
                  </h2>
                  <p className="text-sm text-slate-300 max-w-lg mx-auto">
                    Has successfully completed the curriculum, automated coding challenges, and assessment milestones of
                  </p>
                  <p className="font-display text-xl font-bold text-[#5FFFA8]">
                    {record.courseTitle}
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-around gap-4 text-xs font-mono text-slate-400">
                  <div>
                    <span className="block text-slate-500 uppercase">Certificate ID</span>
                    <span className="text-[#E4BA5E] font-semibold">{record.certificateNumber}</span>
                  </div>
                  <div>
                    <span className="block text-slate-500 uppercase">Issued Date</span>
                    <span className="text-slate-200">{formattedDate}</span>
                  </div>
                  <div>
                    <span className="block text-slate-500 uppercase">Status</span>
                    <span
                      className={
                        record.status === 'valid'
                          ? 'text-[#5FFFA8] font-semibold uppercase'
                          : 'text-rose-400 font-semibold uppercase'
                      }
                    >
                      {record.status}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 uppercase">Server Seal</span>
                    <span className={sealStatus === 'verified' ? 'text-[#5FFFA8] font-semibold' : 'text-amber-400 font-semibold'}>
                      {sealStatus === 'verified' && record.verificationHash
                        ? `HMAC Verified (${record.verificationHash.slice(0, 10)}…)`
                        : sealStatus === 'backend-unavailable' && record.verificationHash
                          ? `Seal Present (${record.verificationHash.slice(0, 10)}…) · Needs Signing API`
                          : 'Unverified / Missing Seal'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 p-8 text-center space-y-2">
              <Award className="w-8 h-8 text-rose-500 mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#0A1931] dark:text-white">
                Certificate Not Found
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No verified certificate matched <code className="font-mono">{certInput}</code>. Double-check the ID format (e.g., PY30-XXXXXX-2026).
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
