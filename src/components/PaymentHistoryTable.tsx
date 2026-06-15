import React from "react";
import { CreditCard, CheckCircle, Clock } from "lucide-react";

export interface TransactionItem {
  id: number;
  amount: number;
  type: string;
  status: string;
  description: string;
  createdAt: string | number;
}

interface PaymentHistoryTableProps {
  transactions: TransactionItem[];
  darkMode?: boolean;
}

export const PaymentHistoryTable: React.FC<PaymentHistoryTableProps> = ({
  transactions,
  darkMode
}) => {
  return (
    <div
      id="payment-history-ledger-table"
      className={`border rounded-2xl overflow-hidden ${
        darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
      }`}
    >
      <div className="p-6 border-b border-black/[0.05] dark:border-white/10">
        <h4 className="text-base font-semibold tracking-tight">Financial Transaction Log</h4>
        <p className="text-xs text-gray-500 font-mono mt-0.5">
          Verified tuition credits posted to campus clearance ledgers.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-white/[0.02] text-gray-500 text-[10px] font-semibold uppercase tracking-wider font-mono border-b border-black/[0.05] dark:border-white/10">
              <th className="px-6 py-4">Transaction ID</th>
              <th className="px-6 py-4">Date & Time</th>
              <th className="px-6 py-4">Description</th>
              <th className="px-6 py-4">Amount</th>
              <th className="px-6 py-4 text-right">Verification Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/10">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-xs font-mono text-gray-500">
                  No billing transactions logged.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => {
                const date = new Date(tx.createdAt);
                const isSuccess = tx.status === "success";

                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-gray-50/50 dark:hover:bg-white/[0.01] transition-colors"
                  >
                    <td className="px-6 py-4 font-mono text-xs font-bold text-gray-800 dark:text-gray-200">
                      #TX-{tx.id.toString().padStart(5, "0")}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-gray-500">
                      {date.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-700 dark:text-gray-300">
                      {tx.description}
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-xs text-gray-900 dark:text-gray-50">
                      ₹{tx.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span
                        className={`inline-flex items-center space-x-1.5 px-2.5 py-1 text-[10px] font-semibold font-mono rounded-full border ${
                          isSuccess
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
                            : "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
                        }`}
                      >
                        {isSuccess ? (
                          <>
                            <CheckCircle size={10} className="shrink-0" />
                            <span>CLEARED</span>
                          </>
                        ) : (
                          <>
                            <Clock size={10} className="shrink-0" />
                            <span>PENDING</span>
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
