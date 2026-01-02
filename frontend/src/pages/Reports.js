import { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Download, Calendar } from "lucide-react";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Reports() {
  const [transactions, setTransactions] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Set default dates (today)
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      fetchTransactions();
    }
  }, [startDate, endDate]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const start = new Date(startDate).toISOString();
      const end = new Date(endDate + "T23:59:59").toISOString();
      const response = await axios.get(`${API_URL}/transactions?start_date=${start}&end_date=${end}`);
      setTransactions(response.data);
    } catch (error) {
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (transactions.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = ["Date", "Cashier", "Items", "Subtotal", "Discount", "Tax", "Total", "Payment Method"];
    const rows = transactions.map((t) => [
      new Date(t.created_at).toLocaleString(),
      t.cashier_name,
      t.items.length,
      t.subtotal.toFixed(2),
      t.discount.toFixed(2),
      t.tax.toFixed(2),
      t.total.toFixed(2),
      t.payment_method,
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-report-${startDate}-to-${endDate}.csv`;
    a.click();
    toast.success("Report exported successfully!");
  };

  const totalRevenue = transactions.reduce((sum, t) => sum + t.total, 0);
  const totalDiscount = transactions.reduce((sum, t) => sum + t.discount, 0);
  const totalTax = transactions.reduce((sum, t) => sum + t.tax, 0);

  return (
    <div className="p-4 md:p-6" data-testid="reports-page">
      <div className="mb-4 md:mb-6">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Sales Reports</h1>
        <p className="text-sm md:text-base text-muted-foreground">View and export detailed sales reports</p>
      </div>

      {/* Date Range Filter */}
      <Card className="mb-4 md:mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Calendar className="w-4 h-4 md:w-5 md:h-5" />
            Date Range
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-3 md:gap-4">
            <div className="flex-1">
              <Label htmlFor="start-date" className="text-sm">Start Date</Label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="flex h-10 md:h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                data-testid="start-date-input"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="end-date" className="text-sm">End Date</Label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="flex h-10 md:h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                data-testid="end-date-input"
              />
            </div>
            <div className="md:self-end">
              <Button onClick={exportToCSV} className="w-full md:w-auto h-10 md:h-12" data-testid="export-button">
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-4 md:mb-6">
        <Card data-testid="summary-transactions">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm">Total Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl md:text-3xl font-bold">{transactions.length}</p>
          </CardContent>
        </Card>
        <Card data-testid="summary-revenue">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl md:text-3xl font-bold">${totalRevenue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card data-testid="summary-discount">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm">Total Discount</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl md:text-3xl font-bold text-destructive">-${totalDiscount.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card data-testid="summary-tax">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs md:text-sm">Total Tax</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl md:text-3xl font-bold">${totalTax.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base md:text-lg">Transaction Details</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : transactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No transactions found for the selected period</p>
          ) : (
            <div className="overflow-x-auto -mx-4 md:mx-0">
              <div className="inline-block min-w-full align-middle">
                <table className="w-full text-xs md:text-sm">
                  <thead className="border-b">
                    <tr className="text-left">
                      <th className="py-3 px-2 md:px-4 font-medium">Date & Time</th>
                      <th className="py-3 px-2 md:px-4 font-medium hidden sm:table-cell">Cashier</th>
                      <th className="py-3 px-2 md:px-4 font-medium">Items</th>
                      <th className="py-3 px-2 md:px-4 font-medium text-right hidden md:table-cell">Subtotal</th>
                      <th className="py-3 px-2 md:px-4 font-medium text-right hidden lg:table-cell">Discount</th>
                      <th className="py-3 px-2 md:px-4 font-medium text-right hidden lg:table-cell">Tax</th>
                      <th className="py-3 px-2 md:px-4 font-medium text-right">Total</th>
                      <th className="py-3 px-2 md:px-4 font-medium hidden sm:table-cell">Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction, index) => (
                      <tr key={transaction.id} className="border-b hover:bg-zinc-50" data-testid={`transaction-row-${index}`}>
                        <td className="py-3 px-2 md:px-4 text-xs">
                          {new Date(transaction.created_at).toLocaleDateString()}
                          <span className="block text-muted-foreground">
                            {new Date(transaction.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-3 px-2 md:px-4 hidden sm:table-cell">{transaction.cashier_name}</td>
                        <td className="py-3 px-2 md:px-4">{transaction.items.length}</td>
                        <td className="py-3 px-2 md:px-4 text-right hidden md:table-cell">${transaction.subtotal.toFixed(2)}</td>
                        <td className="py-3 px-2 md:px-4 text-right text-destructive hidden lg:table-cell">-${transaction.discount.toFixed(2)}</td>
                        <td className="py-3 px-2 md:px-4 text-right hidden lg:table-cell">${transaction.tax.toFixed(2)}</td>
                        <td className="py-3 px-2 md:px-4 text-right font-bold">${transaction.total.toFixed(2)}</td>
                        <td className="py-3 px-2 md:px-4 capitalize hidden sm:table-cell">{transaction.payment_method}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
