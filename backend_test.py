import requests
import sys
import json
from datetime import datetime, timedelta

class SupermarketAPITester:
    def __init__(self, base_url="https://market-pulse-593.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.cashier_token = None
        self.admin_user = None
        self.cashier_user = None
        self.test_product_id = None
        self.test_transaction_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth_register_admin(self):
        """Test admin registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        admin_data = {
            "email": f"admin_{timestamp}@market.com",
            "password": "AdminPass123!",
            "name": f"Admin User {timestamp}",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            data=admin_data
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.admin_user = response['user']
            print(f"   Admin registered: {self.admin_user['email']}")
            return True
        return False

    def test_auth_register_cashier(self):
        """Test cashier registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        cashier_data = {
            "email": f"cashier_{timestamp}@market.com",
            "password": "CashierPass123!",
            "name": f"Cashier User {timestamp}",
            "role": "cashier"
        }
        
        success, response = self.run_test(
            "Cashier Registration",
            "POST",
            "auth/register",
            200,
            data=cashier_data
        )
        
        if success and 'access_token' in response:
            self.cashier_token = response['access_token']
            self.cashier_user = response['user']
            print(f"   Cashier registered: {self.cashier_user['email']}")
            return True
        return False

    def test_auth_login(self):
        """Test login functionality"""
        if not self.admin_user:
            return False
            
        login_data = {
            "email": self.admin_user['email'],
            "password": "AdminPass123!"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        return success and 'access_token' in response

    def test_auth_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            token=self.admin_token
        )
        
        return success and response.get('email') == self.admin_user['email']

    def test_product_create(self):
        """Test product creation (admin only)"""
        product_data = {
            "name": "Test Product",
            "sku": f"TEST-{datetime.now().strftime('%H%M%S')}",
            "barcode": "1234567890123",
            "price": 9.99,
            "cost": 5.50,
            "stock": 100,
            "category": "Test Category",
            "image": "https://example.com/test.jpg",
            "low_stock_threshold": 10
        }
        
        success, response = self.run_test(
            "Create Product (Admin)",
            "POST",
            "products",
            200,
            data=product_data,
            token=self.admin_token
        )
        
        if success and 'id' in response:
            self.test_product_id = response['id']
            print(f"   Product created: {response['name']} (ID: {self.test_product_id})")
            return True
        return False

    def test_product_create_cashier_forbidden(self):
        """Test product creation fails for cashier"""
        product_data = {
            "name": "Forbidden Product",
            "sku": f"FORBIDDEN-{datetime.now().strftime('%H%M%S')}",
            "price": 1.99,
            "stock": 10,
            "category": "Test"
        }
        
        success, response = self.run_test(
            "Create Product (Cashier - Should Fail)",
            "POST",
            "products",
            403,
            data=product_data,
            token=self.cashier_token
        )
        
        return success  # Success means we got the expected 403

    def test_product_list(self):
        """Test getting product list"""
        success, response = self.run_test(
            "Get Products List",
            "GET",
            "products",
            200,
            token=self.admin_token
        )
        
        return success and isinstance(response, list)

    def test_product_get_by_id(self):
        """Test getting product by ID"""
        if not self.test_product_id:
            return False
            
        success, response = self.run_test(
            "Get Product by ID",
            "GET",
            f"products/{self.test_product_id}",
            200,
            token=self.admin_token
        )
        
        return success and response.get('id') == self.test_product_id

    def test_product_get_by_barcode(self):
        """Test getting product by barcode"""
        success, response = self.run_test(
            "Get Product by Barcode",
            "GET",
            "products/barcode/1234567890123",
            200,
            token=self.admin_token
        )
        
        return success and response.get('barcode') == "1234567890123"

    def test_product_update(self):
        """Test product update"""
        if not self.test_product_id:
            return False
            
        update_data = {
            "name": "Updated Test Product",
            "sku": f"TEST-{datetime.now().strftime('%H%M%S')}",
            "price": 12.99,
            "cost": 6.50,
            "stock": 150,
            "category": "Updated Category",
            "low_stock_threshold": 15
        }
        
        success, response = self.run_test(
            "Update Product",
            "PUT",
            f"products/{self.test_product_id}",
            200,
            data=update_data,
            token=self.admin_token
        )
        
        return success and response.get('name') == "Updated Test Product"

    def test_transaction_create(self):
        """Test transaction creation"""
        if not self.test_product_id:
            return False
            
        transaction_data = {
            "items": [
                {
                    "product_id": self.test_product_id,
                    "product_name": "Test Product",
                    "quantity": 2,
                    "price": 12.99,
                    "total": 25.98
                }
            ],
            "subtotal": 25.98,
            "discount": 0,
            "tax": 2.60,
            "total": 28.58,
            "payment_method": "cash",
            "cashier_id": self.cashier_user['id'],
            "cashier_name": self.cashier_user['name']
        }
        
        success, response = self.run_test(
            "Create Transaction",
            "POST",
            "transactions",
            200,
            data=transaction_data,
            token=self.cashier_token
        )
        
        if success and 'id' in response:
            self.test_transaction_id = response['id']
            print(f"   Transaction created: ID {self.test_transaction_id}")
            return True
        return False

    def test_transaction_list(self):
        """Test getting transactions list"""
        success, response = self.run_test(
            "Get Transactions List",
            "GET",
            "transactions",
            200,
            token=self.admin_token
        )
        
        return success and isinstance(response, list)

    def test_analytics_sales_summary(self):
        """Test sales summary analytics"""
        success, response = self.run_test(
            "Get Sales Summary (Today)",
            "GET",
            "analytics/sales-summary?period=today",
            200,
            token=self.admin_token
        )
        
        expected_keys = ['period', 'total_sales', 'total_transactions', 'total_items', 'total_profit']
        return success and all(key in response for key in expected_keys)

    def test_analytics_best_sellers(self):
        """Test best sellers analytics"""
        success, response = self.run_test(
            "Get Best Sellers",
            "GET",
            "analytics/best-sellers?limit=5",
            200,
            token=self.admin_token
        )
        
        return success and isinstance(response, list)

    def test_analytics_low_stock(self):
        """Test low stock analytics"""
        success, response = self.run_test(
            "Get Low Stock Products",
            "GET",
            "analytics/low-stock",
            200,
            token=self.admin_token
        )
        
        return success and isinstance(response, list)

    def test_analytics_sales_trend(self):
        """Test sales trend analytics"""
        success, response = self.run_test(
            "Get Sales Trend",
            "GET",
            "analytics/sales-trend?days=7",
            200,
            token=self.admin_token
        )
        
        return success and isinstance(response, list)

    def test_product_delete(self):
        """Test product deletion (should be last)"""
        if not self.test_product_id:
            return False
            
        success, response = self.run_test(
            "Delete Product",
            "DELETE",
            f"products/{self.test_product_id}",
            200,
            token=self.admin_token
        )
        
        return success

def main():
    print("🚀 Starting Supermarket API Testing...")
    print("=" * 50)
    
    tester = SupermarketAPITester()
    
    # Test sequence
    test_sequence = [
        # Authentication tests
        ("Admin Registration", tester.test_auth_register_admin),
        ("Cashier Registration", tester.test_auth_register_cashier),
        ("Admin Login", tester.test_auth_login),
        ("Get Current User", tester.test_auth_me),
        
        # Product management tests
        ("Create Product (Admin)", tester.test_product_create),
        ("Create Product (Cashier Forbidden)", tester.test_product_create_cashier_forbidden),
        ("Get Products List", tester.test_product_list),
        ("Get Product by ID", tester.test_product_get_by_id),
        ("Get Product by Barcode", tester.test_product_get_by_barcode),
        ("Update Product", tester.test_product_update),
        
        # Transaction tests
        ("Create Transaction", tester.test_transaction_create),
        ("Get Transactions List", tester.test_transaction_list),
        
        # Analytics tests
        ("Sales Summary Analytics", tester.test_analytics_sales_summary),
        ("Best Sellers Analytics", tester.test_analytics_best_sellers),
        ("Low Stock Analytics", tester.test_analytics_low_stock),
        ("Sales Trend Analytics", tester.test_analytics_sales_trend),
        
        # Cleanup
        ("Delete Product", tester.test_product_delete),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if failed_tests:
        print(f"\n❌ Failed tests ({len(failed_tests)}):")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print("\n✅ All tests passed!")
    
    print(f"\n🔑 Test Credentials:")
    if tester.admin_user:
        print(f"   Admin: {tester.admin_user['email']} / AdminPass123!")
    if tester.cashier_user:
        print(f"   Cashier: {tester.cashier_user['email']} / CashierPass123!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())