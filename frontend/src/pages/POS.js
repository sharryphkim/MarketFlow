import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  Barcode,
  Trash2,
  Percent,
  CreditCard,
  Banknote,
  Printer,
  Plus,
  Minus,
  ShoppingCart,
} from "lucide-react";
import { useReactToPrint } from "react-to-print";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function POS() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const receiptRef = useRef();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error("Failed to load products");
    }
  };

  const handleBarcodeSearch = async () => {
    if (!barcodeInput.trim()) return;
    try {
      const response = await axios.get(`${API_URL}/products/barcode/${barcodeInput}`);
      addToCart(response.data);
      setBarcodeInput("");
    } catch (error) {
      toast.error("Product not found");
    }
  };

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        toast.error("Insufficient stock");
        return;
      }
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      if (product.stock < 1) {
        toast.error("Out of stock");
        return;
      }
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId, delta) => {
    setCart(
      cart
        .map((item) => {
          if (item.id === productId) {
            const newQuantity = item.quantity + delta;
            if (newQuantity < 1) return null;
            const product = products.find((p) => p.id === productId);
            if (newQuantity > product.stock) {
              toast.error("Insufficient stock");
              return item;
            }
            return { ...item, quantity: newQuantity };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = (subtotal * discount) / 100;
  const tax = (subtotal - discountAmount) * 0.1; // 10% tax
  const total = subtotal - discountAmount + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    try {
      const transactionData = {
        items: cart.map((item) => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity,
        })),
        subtotal: parseFloat(subtotal.toFixed(2)),
        discount: parseFloat(discountAmount.toFixed(2)),
        tax: parseFloat(tax.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        payment_method: paymentMethod,
        cashier_id: user.id,
        cashier_name: user.name,
      };

      await axios.post(`${API_URL}/transactions`, transactionData);
      toast.success("Transaction completed!");
      
      // Print receipt
      handlePrint();
      
      // Clear cart
      setCart([]);
      setDiscount(0);
      fetchProducts(); // Refresh product stock
    } catch (error) {
      toast.error("Transaction failed");
    }
  };

  const handlePrint = useReactToPrint({
    content: () => receiptRef.current,
  });

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row" data-testid="pos-page">
      {/* Products Section - Full width on mobile, 60% on desktop */}
      <div className="flex-1 md:flex-[0.6] p-4 md:p-6 overflow-auto">
        <div className="mb-4 md:mb-6">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Point of Sale</h1>
          <p className="text-sm md:text-base text-muted-foreground">Select products to add to cart</p>
        </div>

        {/* Search & Barcode */}
        <div className="flex flex-col md:flex-row gap-3 md:gap-4 mb-4 md:mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12"
              data-testid="search-input"
            />
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Scan barcode"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleBarcodeSearch()}
              className="h-12 flex-1 md:w-48"
              data-testid="barcode-input"
            />
            <Button onClick={handleBarcodeSearch} className="h-12" data-testid="barcode-scan-button">
              <Barcode className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {filteredProducts.map((product) => (
            <Card
              key={product.id}
              className="p-3 md:p-4 cursor-pointer hover:shadow-md transition-shadow border border-border hover:border-primary/50 active:scale-95 transition-transform"
              onClick={() => addToCart(product)}
              data-testid={`product-card-${product.sku}`}
            >
              <div className="aspect-square bg-zinc-100 rounded-md mb-2 md:mb-3 overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400">
                    No Image
                  </div>
                )}
              </div>
              <h3 className="font-semibold text-xs md:text-sm mb-1 line-clamp-2">{product.name}</h3>
              <p className="text-xs text-muted-foreground mb-2">{product.category}</p>
              <div className="flex justify-between items-center">
                <span className="text-base md:text-lg font-bold">${product.price.toFixed(2)}</span>
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    product.stock > product.low_stock_threshold
                      ? "bg-green-100 text-green-700"
                      : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {product.stock}
                </span>
              </div>
            </Card>
          ))}
        </div>

        {/* Mobile Cart Summary Button */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t p-4 shadow-lg z-20">
          <Button
            onClick={() => document.getElementById('mobile-cart')?.scrollIntoView({ behavior: 'smooth' })}
            className="w-full h-14 text-lg bg-accent hover:bg-accent/90"
          >
            View Cart ({cart.length} items) - ${total.toFixed(2)}
          </Button>
        </div>
      </div>

      {/* Cart Section - Full width on mobile (below products), 40% on desktop */}
      <div id="mobile-cart" className="w-full md:w-auto md:flex-[0.4] bg-white border-t md:border-l border-border p-4 md:p-6 flex flex-col pb-24 md:pb-6">
        <h2 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">Current Sale</h2>

        {/* Cart Items */}
        <div className="flex-1 overflow-auto mb-4 md:mb-6 space-y-2" data-testid="cart-items">
          {cart.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 md:py-12">
              <ShoppingCart className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-3 opacity-50" />
              <p>No items in cart</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="transaction-item flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-md border border-border"
                data-testid={`cart-item-${item.sku}`}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-xs md:text-sm truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">${item.price.toFixed(2)} each</p>
                </div>
                <div className="flex items-center gap-1 md:gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7 md:h-8 md:w-8"
                    onClick={() => updateQuantity(item.id, -1)}
                    data-testid={`decrease-${item.sku}`}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-6 md:w-8 text-center font-medium text-sm" data-testid={`quantity-${item.sku}`}>
                    {item.quantity}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7 md:h-8 md:w-8"
                    onClick={() => updateQuantity(item.id, 1)}
                    data-testid={`increase-${item.sku}`}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <div className="w-16 md:w-20 text-right font-semibold text-sm">
                  ${(item.price * item.quantity).toFixed(2)}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 md:h-8 md:w-8 text-destructive"
                  onClick={() => removeFromCart(item.id)}
                  data-testid={`remove-${item.sku}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </div>

        {/* Discount */}
        <div className="mb-3 md:mb-4">
          <label className="text-sm font-medium mb-2 flex items-center gap-2">
            <Percent className="w-4 h-4" />
            Discount (%)
          </label>
          <Input
            type="number"
            min="0"
            max="100"
            value={discount}
            onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
            className="h-10 md:h-12"
            data-testid="discount-input"
          />
        </div>

        {/* Payment Method */}
        <div className="mb-3 md:mb-4">
          <label className="text-sm font-medium mb-2 block">Payment Method</label>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={paymentMethod === "cash" ? "default" : "outline"}
              onClick={() => setPaymentMethod("cash")}
              className="h-10 md:h-12"
              data-testid="payment-cash-button"
            >
              <Banknote className="w-4 h-4 mr-2" />
              Cash
            </Button>
            <Button
              variant={paymentMethod === "card" ? "default" : "outline"}
              onClick={() => setPaymentMethod("card")}
              className="h-10 md:h-12"
              data-testid="payment-card-button"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Card
            </Button>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-2 mb-3 md:mb-4 pb-3 md:pb-4 border-t pt-3 md:pt-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span data-testid="subtotal">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm text-destructive">
            <span>Discount:</span>
            <span data-testid="discount-amount">-${discountAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax (10%):</span>
            <span data-testid="tax">${tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xl md:text-2xl font-bold pt-2 border-t">
            <span>Total:</span>
            <span data-testid="total">${total.toFixed(2)}</span>
          </div>
        </div>

        {/* Checkout Button */}
        <Button
          onClick={handleCheckout}
          className="w-full h-12 md:h-14 text-base md:text-lg bg-accent hover:bg-accent/90"
          disabled={cart.length === 0}
          data-testid="checkout-button"
        >
          <Printer className="w-4 h-4 md:w-5 md:h-5 mr-2" />
          Complete Sale
        </Button>
      </div>

      {/* Hidden Receipt for Printing */}
      <div style={{ display: "none" }}>
        <div ref={receiptRef} className="receipt-print p-8">
          <div className="text-center mb-4">
            <h2 className="text-2xl font-bold">MarketFlow</h2>
            <p className="text-sm">Supermarket</p>
            <p className="text-xs mt-2">{new Date().toLocaleString()}</p>
          </div>
          <div className="border-t border-b py-2 mb-2">
            <p className="text-sm">Cashier: {user?.name}</p>
            <p className="text-sm">Payment: {paymentMethod.toUpperCase()}</p>
          </div>
          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b">
                <th className="text-left py-1">Item</th>
                <th className="text-center py-1">Qty</th>
                <th className="text-right py-1">Price</th>
                <th className="text-right py-1">Total</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="py-1">{item.name}</td>
                  <td className="text-center py-1">{item.quantity}</td>
                  <td className="text-right py-1">${item.price.toFixed(2)}</td>
                  <td className="text-right py-1">${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount:</span>
              <span>-${discountAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax:</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t pt-2">
              <span>TOTAL:</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
          <div className="text-center mt-4 text-xs">
            <p>Thank you for your purchase!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
