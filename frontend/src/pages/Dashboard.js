import { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, ShoppingBag, Package, TrendingUp, AlertTriangle } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { toast } from "sonner";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const [salesSummary, setSalesSummary] = useState(null);
  const [bestSellers, setBestSellers] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [salesTrend, setSalesTrend] = useState([]);
  const [period, setPeriod] = useState("today");

  useEffect(() => {
    fetchDashboardData();
  }, [period]);

  const fetchDashboardData = async () => {
    try {
      const [summary, sellers, stock, trend] = await Promise.all([
        axios.get(`${API_URL}/analytics/sales-summary?period=${period}`),
        axios.get(`${API_URL}/analytics/best-sellers?limit=5`),
        axios.get(`${API_URL}/analytics/low-stock`),
        axios.get(`${API_URL}/analytics/sales-trend?days=7`),
      ]);
      setSalesSummary(summary.data);
      setBestSellers(sellers.data);
      setLowStock(stock.data);
      setSalesTrend(trend.data);
    } catch (error) {
      toast.error("Failed to load dashboard data");
    }
  };

  return (
    <div className="p-4 md:p-6" data-testid="dashboard-page">
      <div className="mb-4 md:mb-6">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground">Overview of your supermarket performance</p>
      </div>

      {/* Period Selector */}
      <Tabs value={period} onValueChange={setPeriod} className="mb-4 md:mb-6">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="today" data-testid="period-today" className="text-xs md:text-sm">Today</TabsTrigger>
          <TabsTrigger value="week" data-testid="period-week" className="text-xs md:text-sm">This Week</TabsTrigger>
          <TabsTrigger value="month" data-testid="period-month" className="text-xs md:text-sm">This Month</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Stats Cards */}
      {salesSummary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-6 md:mb-8">
          <Card data-testid="card-revenue">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs md:text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-3xl font-bold" data-testid="total-revenue">
                ${salesSummary.total_sales.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {period === "today" ? "Today's" : period === "week" ? "This week's" : "This month's"} sales
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-transactions">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs md:text-sm font-medium">Transactions</CardTitle>
              <ShoppingBag className="w-4 h-4 md:w-5 md:h-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-3xl font-bold" data-testid="total-transactions">
                {salesSummary.total_transactions}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Avg: ${salesSummary.average_transaction.toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-items">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs md:text-sm font-medium">Items Sold</CardTitle>
              <Package className="w-4 h-4 md:w-5 md:h-5 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-3xl font-bold" data-testid="total-items">
                {salesSummary.total_items}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Products sold
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-profit">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs md:text-sm font-medium">Profit</CardTitle>
              <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-3xl font-bold" data-testid="total-profit">
                ${salesSummary.total_profit.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Gross profit
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-8">
        {/* Sales Trend Chart */}
        <Card data-testid="card-sales-trend">
          <CardHeader>
            <CardTitle className="text-base md:text-lg">Sales Trend (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="sales" stroke="#16A34A" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Best Sellers */}
        <Card data-testid="card-best-sellers">
          <CardHeader>
            <CardTitle className="text-base md:text-lg">Top 5 Best Sellers</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={bestSellers}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="product_name" angle={-45} textAnchor="end" height={100} tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="quantity_sold" fill="#18181B" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alert */}
      <Card data-testid="card-low-stock">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            Low Stock Alert
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lowStock.length === 0 ? (
            <p className="text-muted-foreground">All products are well stocked!</p>
          ) : (
            <div className="space-y-3">
              {lowStock.map((product) => (
                <div
                  key={product.id}
                  className="flex justify-between items-center p-3 bg-orange-50 border border-orange-200 rounded-md"
                  data-testid={`low-stock-${product.sku}`}
                >
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-muted-foreground">{product.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-destructive">{product.stock} left</p>
                    <p className="text-xs text-muted-foreground">Threshold: {product.low_stock_threshold}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
