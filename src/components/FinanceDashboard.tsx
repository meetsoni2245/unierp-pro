import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { FinanceCard } from "./FinanceCard";
import { RevenueChart } from "./RevenueChart";
import { FeeDefaulterTable, DefaulterStudent } from "./FeeDefaulterTable";
import { PaymentHistoryTable, TransactionItem } from "./PaymentHistoryTable";
import {
  CreditCard, Landmark, DollarSign, Users, TrendingUp,
  AlertCircle, CheckCircle, Smartphone, Mail, ShieldAlert,
  Wallet, Sparkles, RefreshCw, Layers, Calendar
} from "lucide-react";

interface FinanceDashboardProps {
  user: {
    id: number;
    email: string;
    fullName: string;
    role: "admin" | "faculty" | "student";
  };
  darkMode: boolean;
}

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

export const FinanceDashboard: React.FC<FinanceDashboardProps> = ({ user, darkMode }) => {
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState("");

  // Student specific parameters
  const [studentProps, setStudentProps] = useState<{
    outstandingBalance: number;
    paidAmount: number;
    dueAmount: number;
    totalRequired: number;
    daysOverdue: number;
    paymentHistory: TransactionItem[];
    upcomingDeadlines: Array<{ name: string; amount: number; dueDate: string; status: string }>;
  } | null>(null);

  // Custom single-payment quantity state
  const [customPaymentAmount, setCustomPaymentAmount] = useState<string>("");
  const [customPaymentDesc, setCustomPaymentDesc] = useState<string>("");

  // Admin / Faculty parameters
  const [adminSummary, setAdminSummary] = useState<{
    totalRevenue: number;
    outstandingRevenue: number;
    feeDefaultersCount: number;
    paymentCompletionRate: number;
    monthlyCollections: Array<{ name: string; value: number }>;
    departmentRevenue: Array<{ name: string; value: number }>;
  } | null>(null);

  const [defaulters, setDefaulters] = useState<DefaulterStudent[]>([]);
  const [adminTxns, setAdminTxns] = useState<TransactionItem[]>([]);

  const fetchFinanceState = useCallback(async () => {
    setLoading(true);
    try {
      if (user.role === "student") {
        const studentRes = await api.get(`/finance/student/${user.id}`);
        const resData = studentRes.data || {};
        const cleanedData = {
          ...resData,
          upcomingDeadlines: Array.isArray(resData.upcomingDeadlines) ? resData.upcomingDeadlines : [],
          paymentHistory: Array.isArray(resData.paymentHistory) ? resData.paymentHistory : []
        };
        setStudentProps(cleanedData);
        if (cleanedData.outstandingBalance > 0) {
          setCustomPaymentAmount(cleanedData.outstandingBalance.toString());
        }
      } else {
        // Admin summary and lists
        const [sumRes, defRes, txRes] = await Promise.all([
          api.get("/finance/summary"),
          api.get("/finance/defaulters"),
          api.get("/finance/transactions?limit=50")
        ]);

        setAdminSummary(sumRes.data);
        setDefaulters(defRes.data);
        setAdminTxns(txRes.data.results || []);
      }
    } catch (err) {
      console.error("Failed to load ERP financial data registers:", err);
    } finally {
      setLoading(false);
    }
  }, [user.role, user.id]);

  // Ledger adjustment administrative console states
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [txnAmount, setTxnAmount] = useState<string>("");
  const [txnType, setTxnType] = useState<string>("credit");
  const [txnDesc, setTxnDesc] = useState<string>("");
  const [txnSuccess, setTxnSuccess] = useState<string>("");
  const [txnError, setTxnError] = useState<string>("");
  const [txnLoading, setTxnLoading] = useState<boolean>(false);
  /**
   * Initial data loading effect.
   * Loads finance state and student roster when the authenticated
   * user context becomes available.
   */
  useEffect(() => {
    fetchFinanceState();
    if (user.role !== "student") {
      api.get("/students?limit=100")
        .then(res => {
          setStudentsList(res.data.results || res.data || []);
        })
        .catch(err => console.error("Could not fetch erp roster list:", err));
    }
  }, [fetchFinanceState, user.role]);

  const handlePostManualTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxnSuccess("");
    setTxnError("");
    if (!selectedStudentId) {
      setTxnError("Please select a student record.");
      return;
    }
    const amountVal = parseFloat(txnAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      setTxnError("Please specify a valid monetary amount.");
      return;
    }

    setTxnLoading(true);
    try {
      const res = await api.post("/finance/transaction", {
        studentId: selectedStudentId,
        amount: amountVal,
        type: txnType,
        description: txnDesc.trim() || `Manual erp ledger hold override (${txnType.toUpperCase()})`
      });
      setTxnSuccess(res.data.message || `Success: Ledger adjustment posted successfully!`);
      setTxnAmount("");
      setTxnDesc("");
      setSelectedStudentId("");
      await fetchFinanceState();
    } catch (err: any) {
      setTxnError(err.response?.data?.message || err.message || "Failed to post ledger transaction.");
    } finally {
      setTxnLoading(false);
    }
  };

  const handleMakePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountFloat = parseFloat(customPaymentAmount);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      alert("Please designate a valid numeric amount to clear.");
      return;
    }

    setPaymentLoading(true);
    setPaymentSuccessMsg("");
    try {
      const res = await api.post("/finance/payment", {
        amount: amountFloat,
        description: customPaymentDesc.trim() || `Online portal fee clearing - ${user.fullName}`
      });

      setPaymentSuccessMsg(`✓ ₹${amountFloat.toLocaleString()} transferred successfully! Clearing ledger recalculation triggered.`);
      setCustomPaymentAmount("");
      setCustomPaymentDesc("");

      // Reload financial records
      await fetchFinanceState();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to finalize payment processing.");
    } finally {
      setPaymentLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Landmark className="text-emerald-500" size={24} />
            <span className="text-emerald-600 dark:text-emerald-400 font-mono text-xs font-semibold uppercase tracking-wider">
              UniERP Treasury Console
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight mt-1 text-gray-900 dark:text-gray-50">
            Billing & Operations Dashboard
          </h2>
          <p className="text-xs text-gray-500 mt-1 font-mono">
            Secure administrative fees portal synchronizing tuition ledger holds.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchFinanceState}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold border border-black/[0.05] bg-white text-black hover:bg-gray-50 dark:border-white/10 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700 transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span>Sync Register</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <Landmark className="text-emerald-400 animate-bounce" size={40} />
          <p className="text-xs text-gray-500 font-mono tracking-wider">
            Fetching central bank transactional records and fee structure lists...
          </p>
        </div>
      ) : user.role === "student" && studentProps ? (
        /* ================= STUDENT FINANCE DASHBOARD ================= */
        <div className="space-y-6">
          {/* STATS HIGHLIGHTS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FinanceCard
              title="Outstanding Balance"
              value={`₹${studentProps.outstandingBalance.toLocaleString()}`}
              subtext={
                studentProps.outstandingBalance > 0
                  ? `❗ Account Hold pending clearing: ${studentProps.daysOverdue} days overdue`
                  : "✓ All liabilities cleared"
              }
              icon={<AlertCircle size={20} />}
              accentClass={
                studentProps.outstandingBalance > 0
                  ? "text-red-500 dark:text-red-400"
                  : "text-emerald-500 dark:text-emerald-400"
              }
              darkMode={darkMode}
            />

            <FinanceCard
              title="Total Paid Amount"
              value={`₹${studentProps.paidAmount.toLocaleString()}`}
              subtext="Accumulative verified receipts"
              icon={<CheckCircle size={20} />}
              accentClass="text-emerald-600"
              darkMode={darkMode}
            />

            <FinanceCard
              title="Fee Structure Standing"
              value={`₹${studentProps.totalRequired.toLocaleString()}`}
              subtext="Assessed total course value"
              icon={<Layers size={20} />}
              darkMode={darkMode}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* PAYMENT CONSOLE FORM */}
            <div className="lg:col-span-1 space-y-6">
              <div
                className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
                  }`}
              >
                <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-black/[0.04] dark:border-white/5">
                  <Wallet size={18} className="text-indigo-500" />
                  <h4 className="text-sm font-semibold tracking-tight">Make Secured Payment</h4>
                </div>

                {studentProps.outstandingBalance <= 0 ? (
                  <div className="bg-emerald-50 dark:bg-emerald-500/10 p-4 rounded-xl text-center">
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      ✓ No outstanding dues recorded. All modules fully funded.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleMakePayment} className="space-y-4">
                    {paymentSuccessMsg && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-mono">
                        {paymentSuccessMsg}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                        Clearing Fee Quantity (₹)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 5000"
                        value={customPaymentAmount}
                        onChange={(e) => setCustomPaymentAmount(e.target.value)}
                        className="w-full text-sm p-3 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 font-mono"
                        required
                        max={studentProps.outstandingBalance}
                      />
                      <span className="text-[9px] text-gray-400 font-mono">
                        Max clearance allowance: ₹{studentProps.outstandingBalance.toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                        Description / Ref
                      </label>
                      <input
                        type="text"
                        placeholder="Semester tuition clearance, lab dues etc."
                        value={customPaymentDesc}
                        onChange={(e) => setCustomPaymentDesc(e.target.value)}
                        className="w-full text-sm p-3 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={paymentLoading}
                      className="w-full font-bold p-3 text-xs uppercase bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 rounded-xl transition-all flex items-center justify-center space-x-1.5"
                    >
                      <CreditCard size={14} />
                      <span>{paymentLoading ? "Processing secure token..." : "Transmit Payment"}</span>
                    </button>
                    <p className="text-[9px] text-gray-400 text-center font-mono uppercase tracking-wide">
                      🔒 Secured via UniERP Instantly Verified Ledger Clearance
                    </p>
                  </form>
                )}
              </div>

              {/* UPCOMING DEADLINES PANEL */}
              <div
                className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
                  }`}
              >
                <div className="flex items-center space-x-2 pb-3 mb-3 border-b border-black/[0.04] dark:border-white/5">
                  <Calendar size={18} className="text-amber-500" />
                  <h4 className="text-sm font-semibold tracking-tight">Active Upcoming Deadlines</h4>
                </div>

                <div className="space-y-3">
                  {(studentProps?.upcomingDeadlines || []).map((dl) => {
                    const dueDateObj = dl?.dueDate ? new Date(dl.dueDate) : null;
                    const isPaid = dl?.status === "paid";

                    return (
                      <div
                        key={`${dl.name}-${dl.dueDate}`}
                        className="flex justify-between items-start p-3 bg-gray-50/50 dark:bg-white/[0.01] border border-black/[0.02] dark:border-white/5 rounded-xl text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-gray-900 dark:text-gray-100">
                            {dl?.name || "Deadline"}
                          </p>

                          <p className="text-[10px] text-gray-400 font-mono">
                            Due: {dueDateObj && typeof dueDateObj.toLocaleDateString === "function"
                              ? dueDateObj.toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                        <div className="text-right font-mono">
                          <p className="font-bold text-gray-800 dark:text-gray-200">
                            ₹{(dl?.amount || 0).toLocaleString()}
                          </p>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isPaid
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400"
                              }`}
                          >
                            {isPaid ? "CLEARED" : "PENDING"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* PAYMENT TRANSACTION LOG MODULE */}
            <div className="lg:col-span-2">
              <PaymentHistoryTable transactions={studentProps.paymentHistory} darkMode={darkMode} />
            </div>
          </div>
        </div>
      ) : (
        /* ================= ADMIN / FACULTY FINANCE VIEW ================= */
        <div className="space-y-6">
          {adminSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
              <FinanceCard
                title="Total Collections"
                value={`₹${adminSummary.totalRevenue.toLocaleString()}`}
                subtext="Verified Tuition Payments Posted"
                icon={<DollarSign size={20} />}
                darkMode={darkMode}
              />

              <FinanceCard
                title="Outstanding Revenue"
                value={`₹${adminSummary.outstandingRevenue.toLocaleString()}`}
                subtext="Institutional balance pending"
                icon={<AlertCircle size={20} />}
                accentClass="text-red-500"
                darkMode={darkMode}
              />

              <FinanceCard
                title="Fee Defaulters"
                value={`${adminSummary.feeDefaultersCount} Students`}
                subtext="Outstanding Balance > ₹0"
                icon={<Users size={20} />}
                accentClass="text-orange-500"
                darkMode={darkMode}
              />

              <FinanceCard
                title="Fund Completion Rate"
                value={`${adminSummary.paymentCompletionRate}%`}
                subtext="Ratio of fully cleared ledger holds"
                icon={<TrendingUp size={20} />}
                accentClass="text-emerald-500"
                darkMode={darkMode}
              />
            </div>
          )}

          {/* DUAL STREAM CHARTS */}
          {adminSummary && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <RevenueChart
                  monthlyData={adminSummary.monthlyCollections}
                  departmentData={adminSummary.departmentRevenue}
                  darkMode={darkMode}
                />
              </div>

              {/* REVENUE HIGHLIGHTING STATS PANEL */}
              <div className="lg:col-span-1">
                <div
                  className={`p-6 border rounded-2xl h-full flex flex-col justify-between ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
                    }`}
                >
                  <div>
                    <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-black/[0.04] dark:border-white/5">
                      <ShieldAlert size={18} className="text-indigo-500" />
                      <h4 className="text-sm font-semibold tracking-tight">Institutional Compliance</h4>
                    </div>

                    <div className="space-y-4 text-xs">
                      <div className="p-3.5 bg-gray-50 dark:bg-white/[0.01] border border-black/[0.02] dark:border-white/5 rounded-xl">
                        <p className="font-bold text-gray-700 dark:text-gray-300">Revenue Performance</p>
                        <p className="text-gray-400 text-[10px] uppercase font-mono mt-0.5">
                          Realized Collection rate
                        </p>
                        <div className="flex items-center space-x-3 mt-1.5 font-mono">
                          <div className="w-full bg-gray-200 dark:bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-emerald-500 h-1.5 rounded-full"
                              style={{ width: `${adminSummary.paymentCompletionRate || 50}%` }}
                            />
                          </div>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                            {adminSummary.paymentCompletionRate || 50}%
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 bg-gray-50 dark:bg-white/[0.01] border border-black/[0.02] dark:border-white/5 rounded-xl space-y-1">
                        <p className="font-bold text-gray-700 dark:text-gray-300">Auto Enforcement Checks</p>
                        <ul className="list-disc pl-4 space-y-1 text-gray-400 text-[11px] font-sans">
                          <li>Balance clearance sets enrollment unlocks.</li>
                          <li>Hold warnings direct system reminders.</li>
                          <li>Risk scores increase +10 on hold lists.</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-black/[0.04] dark:border-white/5 font-mono text-[10px] text-gray-400 uppercase tracking-wider text-center">
                    Treasury system checked: Live sync active
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ADMINISTRATIVE MASTER LEDGER ADJUSTMENT CONSOLE */}
          <div
            className={`p-6 border rounded-2xl ${darkMode ? "border-white/10 bg-neutral-900 text-gray-100" : "border-black/[0.05] bg-white text-gray-900"
              }`}
          >
            <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-black/[0.04] dark:border-white/5">
              <Sparkles className="text-amber-500" size={18} />
              <h4 className="text-sm font-semibold tracking-tight">Active Student Ledger Adjustments & Holds Release Console</h4>
            </div>

            <p className="text-xs text-gray-500 mb-6 font-mono">
              Process secure cashier entries under standard GAAP accounting ledger principles. Adjustments immediately recalculate outstanding hold restrictions for Exams, Transcripts, and Degree releases.
            </p>

            <form onSubmit={handlePostManualTransaction} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5 col-span-1">
                <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                  Select Student Account
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
                  required
                >
                  <option value="">-- Choose student profile --</option>
                  {studentsList.map((stu) => (
                    <option key={stu.id} value={stu.id}>
                      {stu.fullName} ({stu.rollNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 col-span-1">
                <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                  Adjust Action Type
                </label>
                <select
                  value={txnType}
                  onChange={(e) => setTxnType(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
                  required
                >
                  <option value="credit">Secure Cash Payment Check-In (Credit)</option>
                  <option value="debit">Post Charge / Custom Surcharge (Debit)</option>
                  <option value="refund">Issue Refund Outflow (Refund)</option>
                  <option value="scholarship">Grant Institutional Scholarship (Scholarship)</option>
                </select>
              </div>

              <div className="space-y-1.5 col-span-1 border-black/[0.05]">
                <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                  Transaction Amount (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 15000"
                  value={txnAmount}
                  onChange={(e) => setTxnAmount(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100 font-mono"
                  required
                  min="1"
                />
              </div>

              <div className="space-y-1.5 col-span-1 flex flex-col justify-end">
                <button
                  type="submit"
                  disabled={txnLoading}
                  className="font-bold p-2.5 text-xs uppercase bg-black text-white hover:bg-neutral-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <CreditCard size={12} />
                  <span>{txnLoading ? "Transmitting..." : "Apply Adjustment"}</span>
                </button>
              </div>

              <div className="col-span-1 md:col-span-4 space-y-1.5">
                <label className="text-[10px] font-mono tracking-wider font-bold text-gray-400 uppercase">
                  Description / Administrative Justification Ref
                </label>
                <input
                  type="text"
                  placeholder="e.g. Merit scholarship award, Hostel accommodation surcharge, Overpayment refund release"
                  value={txnDesc}
                  onChange={(e) => setTxnDesc(e.target.value)}
                  className="w-full text-xs p-3 border rounded-xl focus:outline-none focus:ring-1 focus:ring-black dark:border-white/10 dark:bg-neutral-800 dark:text-gray-100"
                  required
                />
              </div>

              {txnSuccess && (
                <div className="col-span-1 md:col-span-4 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-800/30 rounded-xl text-xs font-mono">
                  {txnSuccess}
                </div>
              )}
              {txnError && (
                <div className="col-span-1 md:col-span-4 p-3 bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-800/30 rounded-xl text-xs font-mono">
                  {txnError}
                </div>
              )}
            </form>
          </div>

          {/* ACTIVE DEFAULTERS ENFORCEMENT TABLE */}
          <FeeDefaulterTable
            data={defaulters}
            darkMode={darkMode}
            onRefresh={fetchFinanceState}
          />

          {/* TRANSACTION HISTORY TABLE */}
          <PaymentHistoryTable transactions={adminTxns} darkMode={darkMode} />
        </div>
      )}
    </div>
  );
};
