#!/usr/bin/env python3
"""
Backend API Testing for Shooting Range Mobile App
Tests all API endpoints and Expo manifest functionality
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, List

class ShootingRangeAPITester:
    def __init__(self, base_url="https://4b609c9b-18f9-49e4-9650-c5b9be14d1a1.preview.emergentagent.com"):
        self.base_url = base_url.rstrip('/')
        self.api_base = f"{self.base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.user_id = None

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict = None, headers: Dict = None, expected_count: int = None) -> tuple:
        """Run a single API test"""
        url = f"{self.api_base}/{endpoint.lstrip('/')}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return False, {}

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text[:500]}

            details = ""
            if not success:
                details = f"Expected {expected_status}, got {response.status_code}"
                if response.text:
                    details += f" - {response.text[:200]}"
            
            # Check expected count if specified
            if success and expected_count is not None:
                if isinstance(response_data, list):
                    actual_count = len(response_data)
                    if actual_count != expected_count:
                        success = False
                        details = f"Expected {expected_count} items, got {actual_count}"

            self.log_test(name, success, details, response_data)
            return success, response_data

        except requests.exceptions.RequestException as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root Endpoint", "GET", "/", 200)

    def test_catalogs(self):
        """Test catalogs endpoint - should return 4 catalogs"""
        return self.run_test("Get Catalogs", "GET", "/catalogs", 200, expected_count=4)

    def test_products(self):
        """Test products endpoint - should return 3 products"""
        return self.run_test("Get Products", "GET", "/products", 200, expected_count=3)

    def test_services(self):
        """Test services endpoint - should return 3 services"""
        return self.run_test("Get Services", "GET", "/services", 200, expected_count=3)

    def test_masters(self):
        """Test masters endpoint - should return 2 masters"""
        return self.run_test("Get Masters", "GET", "/masters", 200, expected_count=2)

    def test_settings(self):
        """Test settings endpoint"""
        return self.run_test("Get Settings", "GET", "/settings", 200)

    def test_loyalty_rules(self):
        """Test loyalty rules endpoint"""
        return self.run_test("Get Loyalty Rules", "GET", "/loyalty-rules", 200)

    def test_user_login(self):
        """Test user login/registration"""
        test_user_data = {
            "phone": "+380501234567",
            "full_name": "Test User"
        }
        success, response_data = self.run_test("User Login/Register", "POST", "/users/login", 200, test_user_data)
        
        if success and response_data.get('id'):
            self.user_id = response_data['id']
            print(f"   Created/found user with ID: {self.user_id}")
        
        return success, response_data

    def test_user_cart(self):
        """Test user cart endpoint"""
        if not self.user_id:
            self.log_test("Get User Cart", False, "No user ID available")
            return False, {}
        
        return self.run_test("Get User Cart", "GET", f"/cart/{self.user_id}", 200)

    def test_create_order(self):
        """Test order creation"""
        if not self.user_id:
            self.log_test("Create Order", False, "No user ID available")
            return False, {}
        
        order_data = {
            "user_id": self.user_id,
            "items": [
                {
                    "type": "product",
                    "item_id": "test-product-id",
                    "name": "Test Product",
                    "base_price": 100.0,
                    "item_discount_percent": 0,
                    "quantity": 1,
                    "total_amount": 100.0
                }
            ],
            "total_amount": 100.0,
            "discount_percent": 0,
            "bonus_points_earned": 0
        }
        
        return self.run_test("Create Order", "POST", "/orders", 200, order_data)

    def test_expo_manifest(self):
        """Test Expo manifest endpoint with proper headers"""
        headers = {
            'expo-platform': 'android',
            'Accept': 'application/json'
        }
        
        try:
            response = requests.get(self.base_url, headers=headers, timeout=30)
            success = response.status_code == 200
            
            response_data = {}
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text[:500]}
            
            details = ""
            if not success:
                details = f"Expected 200, got {response.status_code}"
            else:
                # Check if manifest has required fields and no port numbers in URLs
                if isinstance(response_data, dict):
                    if 'launchAsset' in response_data and 'url' in response_data['launchAsset']:
                        launch_url = response_data['launchAsset']['url']
                        if ':3000' in launch_url or ':8081' in launch_url:
                            success = False
                            details = f"Manifest contains port numbers: {launch_url}"
                        else:
                            details = f"Launch URL: {launch_url}"
                    else:
                        details = "Manifest structure looks valid"
                else:
                    success = False
                    details = "Response is not valid JSON"
            
            self.log_test("Expo Manifest", success, details, response_data)
            return success, response_data
            
        except requests.exceptions.RequestException as e:
            self.log_test("Expo Manifest", False, f"Request failed: {str(e)}")
            return False, {}

    def test_expo_bundle(self):
        """Test if Expo bundle URL is accessible"""
        # Try to get the bundle URL from manifest first
        headers = {'expo-platform': 'android'}
        
        try:
            manifest_response = requests.get(self.base_url, headers=headers, timeout=30)
            if manifest_response.status_code == 200:
                manifest = manifest_response.json()
                if 'launchAsset' in manifest and 'url' in manifest['launchAsset']:
                    bundle_url = manifest['launchAsset']['url']
                    
                    # Test if bundle URL is accessible
                    bundle_response = requests.get(bundle_url, timeout=60)  # Bundle compilation can take time
                    success = bundle_response.status_code == 200
                    
                    details = f"Bundle URL: {bundle_url}"
                    if not success:
                        details += f" - Status: {bundle_response.status_code}"
                    
                    self.log_test("Expo Bundle Accessibility", success, details)
                    return success, {"bundle_url": bundle_url}
                else:
                    self.log_test("Expo Bundle Accessibility", False, "No bundle URL in manifest")
                    return False, {}
            else:
                self.log_test("Expo Bundle Accessibility", False, "Could not get manifest")
                return False, {}
                
        except requests.exceptions.RequestException as e:
            self.log_test("Expo Bundle Accessibility", False, f"Request failed: {str(e)}")
            return False, {}

    def run_all_tests(self):
        """Run all tests in sequence"""
        print(f"🎯 Testing Shooting Range API at: {self.base_url}")
        print("=" * 60)
        
        # Basic API tests
        self.test_root_endpoint()
        self.test_catalogs()
        self.test_products()
        self.test_services()
        self.test_masters()
        self.test_settings()
        self.test_loyalty_rules()
        
        # User and order tests
        self.test_user_login()
        self.test_user_cart()
        self.test_create_order()
        
        # Expo-specific tests
        self.test_expo_manifest()
        self.test_expo_bundle()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed")
            return 1

    def get_test_summary(self):
        """Get detailed test summary"""
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0,
            "test_results": self.test_results
        }

def main():
    """Main test execution"""
    tester = ShootingRangeAPITester()
    exit_code = tester.run_all_tests()
    
    # Save detailed results
    summary = tester.get_test_summary()
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(summary, f, indent=2, default=str)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    return exit_code

if __name__ == "__main__":
    sys.exit(main())